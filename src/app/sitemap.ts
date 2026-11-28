import type { MetadataRoute } from "next";
import { STORIES, CATEGORIES } from "@/data/stories";
import { SERIES } from "@/data/series";
import { canonicalUrl } from "@/services/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const currentDate = new Date();
  let activeCategories: { name: string; slug: string }[] = CATEGORIES;
  let activeSeries: { slug: string; updatedAt?: Date }[] = SERIES.map((s) => ({
    slug: s.slug,
  }));
  let activeStories: { slug: string; lastMod: Date }[] = STORIES.map((s) => ({
    slug: s.slug,
    lastMod: new Date(s.publishedIso),
  }));

  try {
    const { prisma } = await import("@/lib/prisma");
    const [dbCats, dbSeries, dbStories] = await Promise.all([
      prisma.category.findMany({ select: { name: true, slug: true } }),
      prisma.series.findMany({ select: { slug: true, updatedAt: true } }),
      prisma.story.findMany({
        select: {
          slug: true,
          modifiedIso: true,
          publishedIso: true,
          updatedAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    if (dbCats && dbCats.length > 0) {
      activeCategories = dbCats;
    }
    if (dbSeries && dbSeries.length > 0) {
      activeSeries = dbSeries;
    }
    if (dbStories && dbStories.length > 0) {
      activeStories = dbStories.map((s) => {
        const rawDate = s.modifiedIso || s.publishedIso;
        const parsed = rawDate ? new Date(rawDate) : s.updatedAt;
        const lastMod = Number.isNaN(parsed.getTime()) ? s.updatedAt : parsed;
        return { slug: s.slug, lastMod };
      });
    }
  } catch {
    // Fallback to static data when DB is unavailable
  }

  // Root and primary pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: canonicalUrl("/"),
      lastModified: currentDate,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: canonicalUrl("/series"),
      lastModified: currentDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: canonicalUrl("/about"),
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: canonicalUrl("/search"),
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: canonicalUrl("/terms"),
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: canonicalUrl("/privacy"),
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: canonicalUrl("/contact"),
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  // Category pages
  const categoryRoutes: MetadataRoute.Sitemap = activeCategories
    .filter((c) => c.slug !== "all")
    .map((cat) => ({
      url: canonicalUrl(`/category/${cat.slug}`),
      lastModified: currentDate,
      changeFrequency: "daily",
      priority: 0.8,
    }));

  // Series pages
  const seriesRoutes: MetadataRoute.Sitemap = activeSeries.map((s) => ({
    url: canonicalUrl(`/series/${s.slug}`),
    lastModified: s.updatedAt || currentDate,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  // Story detail pages (all stories from DB)
  const storyRoutes: MetadataRoute.Sitemap = activeStories.map((story) => ({
    url: canonicalUrl(`/story/${story.slug}`),
    lastModified: story.lastMod,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...seriesRoutes, ...storyRoutes];
}
