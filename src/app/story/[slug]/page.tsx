import { notFound } from "next/navigation";
import { STORIES } from "@/data/stories";
import { getStoryBySlugFromDb, getStoriesPaged } from "@/services/db/stories";
import StoryReader from "@/components/StoryReader";
import RelatedStories from "@/components/RelatedStories";
import { buildMetadata, canonicalUrl } from "@/services/seo";
import {
  storyArticleJsonLd,
  breadcrumbListJsonLd,
} from "@/services/seo/structured-data";

export const dynamicParams = true;
export const revalidate = 86400; // Cache stories daily to prevent exceeding Vercel ISR write quota

interface StoryPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  try {
    const { prisma } = await import("@/lib/prisma");
    const dbStories = await prisma.story.findMany({
      select: { slug: true },
      orderBy: { createdAt: "desc" },
      take: 15,
    });
    if (dbStories && dbStories.length > 0) {
      // Avoid filesystem path-length limits on very long slugs; remaining stories render on-demand via ISR (dynamicParams = true)
      return dbStories
        .filter((s) => s.slug.length <= 120)
        .slice(0, 10)
        .map((s) => ({ slug: s.slug }));
    }
  } catch { }
  return STORIES.map((story) => ({
    slug: story.slug,
  }));
}

export async function generateMetadata({ params }: StoryPageProps) {
  const { slug } = await params;
  let story = null;
  try {
    story = await getStoryBySlugFromDb(slug);
  } catch { }

  if (!story) {
    story = STORIES.find((s) => s.slug === slug) || null;
  }

  if (!story) {
    return {
      title: "Story Not Found",
    };
  }

  return buildMetadata({
    path: `/story/${story.slug}`,
    title: story.title,
    description: story.excerpt,
    ogImage: story.coverImage,
    publishedTime: story.publishedIso,
    modifiedTime: story.modifiedIso,
    type: "article",
  });
}

export default async function StoryDetailPage({ params }: StoryPageProps) {
  const { slug } = await params;
  let story = null;

  try {
    story = await getStoryBySlugFromDb(slug);
  } catch { }

  if (!story) {
    story = STORIES.find((s) => s.slug === slug) || null;
  }

  if (!story) {
    notFound();
  }

  let allRelatedStories = STORIES;
  try {
    const paged = await getStoriesPaged({ page: 1, limit: 10 });
    if (paged.stories && paged.stories.length > 0) {
      allRelatedStories = paged.stories;
    }
  } catch { }

  const url = canonicalUrl(`/story/${story.slug}`);
  const articleSchema = storyArticleJsonLd(story, url);
  const breadcrumbSchema = breadcrumbListJsonLd([
    { name: "Home", url: canonicalUrl("/") },
    { name: story.category, url: canonicalUrl(`/category/${story.categorySlug}`) },
    { name: story.title, url },
  ]);

  return (
    <>
      {/* Article Schema & Breadcrumbs for Googlebot Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
        suppressHydrationWarning
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        suppressHydrationWarning
      />

      <StoryReader story={story} />
      <RelatedStories currentStoryId={story.id} allStories={allRelatedStories} />
    </>
  );
}
