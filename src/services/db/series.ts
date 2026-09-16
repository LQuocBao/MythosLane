import { prisma } from "@/lib/prisma";
import type { Series } from "@/types/story";

function mapDbSeries(dbSeries: any): Series {
  let chapters: any[] = [];
  try {
    chapters = typeof dbSeries.chaptersJson === "string" ? JSON.parse(dbSeries.chaptersJson) : dbSeries.chaptersJson || [];
  } catch {
    chapters = [];
  }

  let safeCoverImage = dbSeries.coverImage;
  // Guard: only strip truly uncompressed legacy base64 blobs (>500,000 chars ≈ >375KB raw).
  // Our client-side compressor caps output at 200KB (~270,000 base64 chars), so valid
  // compressed uploads are never stripped. This only catches old 30MB+ raw uploads.
  if (
    typeof safeCoverImage === "string" &&
    safeCoverImage.startsWith("data:image") &&
    safeCoverImage.length > 500000
  ) {
    safeCoverImage =
      "https://images.unsplash.com/photo-1595878715977-2e8f8df18ea8?w=800&h=600&fit=crop";
  }

  return {
    id: dbSeries.id,
    slug: dbSeries.slug,
    title: dbSeries.title,
    description: dbSeries.description,
    coverImage: safeCoverImage,
    category: dbSeries.category,
    categorySlug: dbSeries.categorySlug,
    totalChapters: dbSeries.totalChapters,
    viewsCount: dbSeries.viewsCount,
    status: dbSeries.status as "Ongoing" | "Completed",
    chapters,
  };
}

export async function getSeriesListFromDb(): Promise<Series[]> {
  const list = await prisma.series.findMany({
    orderBy: { viewsCount: "desc" },
  });
  return list.map(mapDbSeries);
}

export async function getSeriesBySlugFromDb(slug: string): Promise<Series | null> {
  const s = await prisma.series.findUnique({
    where: { slug },
  });
  if (!s) return null;
  return mapDbSeries(s);
}

export async function getSeriesByIdFromDb(id: string): Promise<Series | null> {
  const s = await prisma.series.findUnique({
    where: { id },
  });
  if (!s) return null;
  return mapDbSeries(s);
}

export async function createSeriesInDb(data: Partial<Series> & { title: string; categorySlug: string; coverImage: string }): Promise<Series> {
  const slug = data.slug?.trim() || data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const created = await prisma.series.create({
    data: {
      slug,
      title: data.title,
      description: data.description || "",
      coverImage: data.coverImage,
      category: data.category || "Outback & Farm",
      categorySlug: data.categorySlug,
      totalChapters: data.chapters?.length || data.totalChapters || 1,
      viewsCount: data.viewsCount || 0,
      status: data.status || "Ongoing",
      chaptersJson: JSON.stringify(data.chapters || []),
    },
  });

  return mapDbSeries(created);
}

export async function updateSeriesInDb(id: string, data: Partial<Series>): Promise<Series> {
  const updateData: any = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.slug !== undefined) updateData.slug = data.slug;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.coverImage !== undefined) updateData.coverImage = data.coverImage;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.categorySlug !== undefined) updateData.categorySlug = data.categorySlug;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.chapters !== undefined) {
    updateData.chaptersJson = JSON.stringify(data.chapters);
    updateData.totalChapters = data.chapters.length;
  }

  const updated = await prisma.series.update({
    where: { id },
    data: updateData,
  });

  return mapDbSeries(updated);
}

export async function deleteSeriesFromDb(id: string): Promise<void> {
  await prisma.series.delete({
    where: { id },
  });
}
