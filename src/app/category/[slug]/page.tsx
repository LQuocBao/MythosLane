import { notFound } from "next/navigation";
import { STORIES, CATEGORIES } from "@/data/stories";
import StoryFeed from "@/components/StoryFeed";
import { buildMetadata, canonicalUrl } from "@/services/seo";
import { breadcrumbListJsonLd } from "@/services/seo/structured-data";
import { prisma } from "@/lib/prisma";
import { getStoriesPaged } from "@/services/db/stories";

export const revalidate = 3600; // Save Vercel ISR quota

interface CategoryPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  try {
    const dbCats = await prisma.category.findMany();
    if (dbCats && dbCats.length > 0) {
      return dbCats
        .filter((c) => c.slug !== "all")
        .map((cat) => ({ slug: cat.slug }));
    }
  } catch {}
  return CATEGORIES.filter((c) => c.slug !== "all").map((cat) => ({
    slug: cat.slug,
  }));
}

export async function generateMetadata({ params }: CategoryPageProps) {
  const { slug } = await params;
  let category: { name: string; slug: string } | null = null;

  try {
    const dbCat = await prisma.category.findUnique({ where: { slug } });
    if (dbCat) category = { name: dbCat.name, slug: dbCat.slug };
  } catch {}

  if (!category) {
    category = CATEGORIES.find((c) => c.slug === slug) || null;
  }

  if (!category) {
    return {
      title: "Category Not Found",
    };
  }

  return buildMetadata({
    path: `/category/${category.slug}`,
    title: `${category.name} Stories & Australian Tales`,
    description: `Read the most captivating ${category.name.toLowerCase()} stories, emotional dramas, and true-life accounts from across Australia.`,
  });
}

export default async function CategoryArchivePage({
  params,
}: CategoryPageProps) {
  const { slug } = await params;
  let category: { name: string; slug: string } | null = null;

  try {
    const dbCat = await prisma.category.findUnique({ where: { slug } });
    if (dbCat) category = { name: dbCat.name, slug: dbCat.slug };
  } catch {}

  if (!category) {
    category = CATEGORIES.find((c) => c.slug === slug) || null;
  }

  if (!category) {
    notFound();
  }

  let initialStories = [];
  let hasMore = false;

  try {
    const res = await getStoriesPaged({ categorySlug: slug, page: 1, limit: 5 });
    initialStories = res.stories;
    hasMore = res.hasMore;
  } catch {
    initialStories = STORIES.filter((s) => s.categorySlug === category.slug);
    hasMore = initialStories.length > 5;
  }

  const breadcrumbSchema = breadcrumbListJsonLd([
    { name: "Home", url: canonicalUrl("/") },
    { name: category.name, url: canonicalUrl(`/category/${category.slug}`) },
  ]);

  return (
    <div className="w-full max-w-xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        suppressHydrationWarning
      />

      <div className="mb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-[var(--foreground)]">
          {category.name}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted-text)] mt-1">
          Explore gripping Australian stories and real-life emotional dramas in{" "}
          {category.name}.
        </p>
      </div>

      <StoryFeed
        initialStories={initialStories}
        initialHasMore={hasMore}
        categorySlug={category.slug}
      />
    </div>
  );
}
