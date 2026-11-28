import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getSeriesBySlugFromDb } from "@/services/db/series";
import { SERIES } from "@/data/series";
import { STORIES } from "@/data/stories";
import { buildMetadata, canonicalUrl } from "@/services/seo";
import { breadcrumbListJsonLd } from "@/services/seo/structured-data";
import { BookOpen, Layers, Clock, ArrowRight, ArrowLeft } from "lucide-react";

export const dynamicParams = true;
export const revalidate = 86400; // Cache series daily to save Vercel ISR quota

interface SeriesPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  try {
    const { prisma } = await import("@/lib/prisma");
    const dbSeries = await prisma.series.findMany({ select: { slug: true } });
    if (dbSeries && dbSeries.length > 0) {
      return dbSeries.map((s) => ({ slug: s.slug }));
    }
  } catch { }
  return SERIES.map((s) => ({
    slug: s.slug,
  }));
}

export async function generateMetadata({ params }: SeriesPageProps) {
  const { slug } = await params;
  let series = null;
  try {
    series = await getSeriesBySlugFromDb(slug);
  } catch {
    // fallback
  }
  if (!series) {
    series = SERIES.find((s) => s.slug === slug) || null;
  }

  if (!series) {
    return {
      title: "Series Not Found",
    };
  }

  return buildMetadata({
    path: `/series/${series.slug}`,
    title: `${series.title} | Australian Fiction Series`,
    description: series.description,
    ogImage: series.coverImage,
  });
}

export default async function SeriesDetailPage({ params }: SeriesPageProps) {
  const { slug } = await params;
  let series = null;
  try {
    series = await getSeriesBySlugFromDb(slug);
  } catch {
    // fallback
  }
  if (!series) {
    series = SERIES.find((s) => s.slug === slug) || null;
  }

  if (!series) {
    notFound();
  }

  // Find all stories belonging to this series (lightweight query without heavy coverImage blobs)
  let seriesStories: {
    id: string;
    slug: string;
    title: string;
    seriesId?: string | null;
    seriesSlug?: string | null;
    chapterNumber?: number | null;
    publishedDate?: string | null;
    excerpt?: string | null;
  }[] = STORIES.filter(
    (s) => s.seriesSlug === series.slug || s.seriesId === series.id
  );
  try {
    const { prisma } = await import("@/lib/prisma");
    const dbSeriesStories = await prisma.story.findMany({
      where: {
        OR: [{ seriesSlug: series.slug }, { seriesId: series.id }],
      },
      select: {
        id: true,
        slug: true,
        title: true,
        seriesId: true,
        seriesSlug: true,
        chapterNumber: true,
        publishedDate: true,
        excerpt: true,
      },
      orderBy: { chapterNumber: "asc" },
    });
    if (dbSeriesStories && dbSeriesStories.length > 0) {
      seriesStories = dbSeriesStories;
    }
  } catch { }

  const chapters =
    series.chapters && series.chapters.length > 0
      ? series.chapters
      : seriesStories.map((s, idx) => ({
        id: s.id,
        slug: s.slug,
        title: s.title,
        chapterNumber: s.chapterNumber || idx + 1,
      }));

  const url = canonicalUrl(`/series/${series.slug}`);
  const breadcrumbSchema = breadcrumbListJsonLd([
    { name: "Home", url: canonicalUrl("/") },
    { name: "Series", url: canonicalUrl("/series") },
    { name: series.title, url },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        suppressHydrationWarning
      />

      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Top Back Link */}
        <div className="mb-4">
          <Link
            href="/series"
            className="inline-flex items-center gap-1.5 text-xs text-[#78716c] hover:text-[#221f1d] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2]" />
            <span>All Fiction Series</span>
          </Link>
        </div>

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-1.5 text-xs text-[#78716c]">
            <li>
              <Link href="/" className="hover:underline">
                Home
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link href="/series" className="hover:underline">
                Series
              </Link>
            </li>
            <li>/</li>
            <li className="font-semibold text-[#221f1d] truncate max-w-[200px] sm:max-w-xs">
              {series.title}
            </li>
          </ol>
        </nav>

        {/* Hero Card */}
        <div className="bg-white rounded-2xl border border-[#e2ddd5] p-6 sm:p-8 shadow-2xs mb-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="relative w-full sm:w-56 aspect-video sm:aspect-3/4 rounded-xl overflow-hidden bg-[#eee8df] shrink-0">
              <Image
                src={series.coverImage}
                alt={series.title}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 640px) 100vw, 224px"
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold">
                  {series.category}
                </span>
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${series.status === "Completed"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-blue-100 text-blue-800"
                    }`}
                >
                  {series.status}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#18181b] leading-tight">
                {series.title}
              </h1>

              <p className="text-sm text-[#52525b] font-serif leading-relaxed">
                {series.description}
              </p>

              <div className="flex items-center gap-4 text-xs text-[#78716c] pt-2">
                <span className="font-bold text-[#221f1d]">
                  {chapters.length} {chapters.length === 1 ? "Chapter" : "Chapters"}
                </span>
                <span>•</span>
                <span>{series.viewsCount.toLocaleString()} readers</span>
              </div>

              {chapters.length > 0 && (
                <div className="pt-3">
                  <Link
                    href={`/story/${chapters[0].slug}`}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold rounded-full shadow-md transition-all active:scale-95 uppercase tracking-wide cursor-pointer"
                  >
                    <span>Start Reading Chapter 1</span>
                    <span>→</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chapters Sequential Directory */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#ece7de] pb-3">
            <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#18181b] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-700" />
              <span>Table of Chapters</span>
            </h2>
            <span className="text-xs text-[#78716c]">
              Sequential Reading
            </span>
          </div>

          <div className="space-y-3">
            {chapters.map((ch, idx) => {
              const fullStory = seriesStories.find((s) => s.slug === ch.slug);
              return (
                <article
                  key={ch.id || idx}
                  className="bg-white rounded-xl border border-[#e2ddd5] p-4 sm:p-5 hover:border-blue-300 transition-colors shadow-2xs group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                          Chapter {ch.chapterNumber || idx + 1}
                        </span>
                        {fullStory?.publishedDate && (
                          <span className="text-[11px] text-[#78716c]">
                            {fullStory.publishedDate}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-[#18181b] uppercase tracking-tight group-hover:text-blue-700 transition-colors">
                        <Link href={`/story/${ch.slug}`}>
                          {ch.title}
                        </Link>
                      </h3>

                      {fullStory?.excerpt && (
                        <p className="text-xs text-[#52525b] line-clamp-2 leading-relaxed font-serif">
                          {fullStory.excerpt}
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/story/${ch.slug}`}
                      className="shrink-0 p-2 text-blue-700 hover:text-blue-900 group-hover:translate-x-0.5 transition-transform"
                      title="Read Chapter"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
