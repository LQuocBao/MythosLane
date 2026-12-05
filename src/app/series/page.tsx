import Link from "next/link";
import Image from "next/image";
import { getSeriesListFromDb } from "@/services/db/series";
import { buildMetadata, canonicalUrl } from "@/services/seo";
import { breadcrumbListJsonLd } from "@/services/seo/structured-data";
import { BookOpen, Layers, Clock, ArrowRight } from "lucide-react";

export const revalidate = 3600; // Save Vercel ISR quota

export const metadata = buildMetadata({
  path: "/series",
  title: "Fiction Series & Serialized Sagas | Mythos Lane",
  description:
    "Explore multi-chapter serialized Australian fiction, outback family sagas, and emotional rural dramas.",
});

export default async function SeriesIndexPage() {
  let seriesList: Awaited<ReturnType<typeof getSeriesListFromDb>> = [];
  try {
    seriesList = await getSeriesListFromDb();
  } catch {
    seriesList = [];
  }

  let allStories: {
    id: string;
    slug: string;
    title: string;
    seriesId?: string | null;
    seriesSlug?: string | null;
    chapterNumber?: number | null;
  }[] = [];
  try {
    const { prisma } = await import("@/lib/prisma");
    const dbStories = await prisma.story.findMany({
      where: {
        OR: [{ seriesId: { not: null } }, { seriesSlug: { not: null } }],
      },
      select: {
        id: true,
        slug: true,
        title: true,
        seriesId: true,
        seriesSlug: true,
        chapterNumber: true,
      },
    });
    if (dbStories && dbStories.length > 0) {
      allStories = dbStories;
    }
  } catch { }

  const url = canonicalUrl("/series");
  const breadcrumbs = breadcrumbListJsonLd([
    { name: "Home", url: canonicalUrl("/") },
    { name: "Series", url },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
        suppressHydrationWarning
      />

      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex items-center gap-1.5 text-xs text-[#78716c]">
            <li>
              <Link href="/" className="hover:underline text-[#78716c]">
                Home
              </Link>
            </li>
            <li>/</li>
            <li className="font-semibold text-[#221f1d]">Fiction Series</li>
          </ol>
        </nav>

        {/* Header */}
        <div className="mb-8 border-b border-[#ece7de] pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold mb-3">
            <Layers className="w-3.5 h-3.5" />
            <span>Serialized Fiction</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#18181b]">
            Australian Sagas & Series
          </h1>
          <p className="text-sm text-[#52525b] mt-2 font-serif leading-relaxed">
            Follow epic chapter-by-chapter Australian dramas from beginning to end.
          </p>
        </div>

        {/* Series List */}
        {seriesList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#e2ddd5] p-10 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#78716c] mx-auto opacity-60" />
            <h2 className="text-base font-bold text-[#18181b]">
              No Series Published Yet
            </h2>
            <p className="text-xs text-[#52525b] max-w-sm mx-auto">
              New multi-chapter story collections will appear here once published.
              In the meantime, explore our latest standalone stories.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#221f1d] text-white text-xs font-bold hover:opacity-90 transition-opacity"
              >
                <span>Browse Latest Stories</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
        <div className="space-y-8">
          {seriesList.map((series) => {
            const seriesStories = allStories.filter(
              (s) => s.seriesSlug === series.slug || s.seriesId === series.id
            );
            const chapters =
              series.chapters && series.chapters.length > 0
                ? series.chapters
                : seriesStories.map((s, idx) => ({
                  id: s.id,
                  slug: s.slug,
                  title: s.title,
                  chapterNumber: s.chapterNumber || idx + 1,
                }));

            return (
              <article
                key={series.id}
                className="bg-white rounded-2xl border border-[#e2ddd5] p-5 sm:p-6 shadow-2xs hover:shadow-xs transition-shadow"
              >
                <div className="flex flex-col sm:flex-row gap-5">
                  {/* Series Cover */}
                  <div className="relative w-full sm:w-48 aspect-video sm:aspect-3/4 rounded-xl overflow-hidden bg-[#eee8df] shrink-0">
                    <Image
                      src={series.coverImage}
                      alt={series.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, 192px"
                    />
                    <div className="absolute top-2 left-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs ${series.status === "Completed"
                          ? "bg-emerald-600 text-white"
                          : "bg-blue-600 text-white"
                          }`}
                      >
                        {series.status}
                      </span>
                    </div>
                  </div>

                  {/* Series Info */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2 text-xs">
                        <Link
                          href={`/category/${series.categorySlug}`}
                          className="font-bold text-blue-700 uppercase tracking-wide hover:underline"
                        >
                          {series.category}
                        </Link>
                        <span className="text-[#a8a29e]">•</span>
                        <span className="text-[#78716c]">
                          {series.totalChapters} {series.totalChapters === 1 ? "Chapter" : "Chapters"}
                        </span>
                      </div>

                      <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#18181b] leading-snug mb-2">
                        <Link
                          href={`/series/${series.slug}`}
                          className="hover:text-blue-700 transition-colors"
                        >
                          {series.title}
                        </Link>
                      </h2>

                      <p className="text-xs sm:text-sm text-[#52525b] font-serif leading-relaxed line-clamp-3 mb-4">
                        {series.description}
                      </p>
                    </div>

                    {/* Chapters Quick Links */}
                    {chapters.length > 0 && (
                      <div className="border-t border-[#ece7de] pt-3 mt-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716c] mb-2 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Chapters in Sequence:</span>
                        </p>
                        <ul className="space-y-1.5 mb-4 text-xs">
                          {chapters.map((ch, idx) => (
                            <li key={ch.id || idx}>
                              <Link
                                href={`/story/${ch.slug}`}
                                className="inline-flex items-center gap-2 text-[#221f1d] hover:text-blue-700 font-medium group"
                              >
                                <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                  {ch.chapterNumber || idx + 1}
                                </span>
                                <span className="line-clamp-1">{ch.title}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <Link
                        href={`/series/${series.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900 transition-colors uppercase tracking-wider"
                      >
                        <span>View Series Overview</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      {chapters[0] && (
                        <Link
                          href={`/story/${chapters[0].slug}`}
                          className="px-4 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold rounded-full shadow-2xs transition-all active:scale-95 uppercase tracking-wide flex items-center gap-1.5"
                        >
                          <span>Start Chapter 1</span>
                          <span>→</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </div>
    </>
  );
}
