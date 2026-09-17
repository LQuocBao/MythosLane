import { prisma } from "@/lib/prisma";
import type { Story, StoryPart } from "@/types/story";
import { stripHtml } from "@/lib/textUtils";

export interface GetStoriesPagedParams {
  page?: number;
  limit?: number;
  categorySlug?: string;
  search?: string;
  featured?: boolean;
}

export interface PaginatedStoriesResult {
  stories: Story[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

// Convert DB Story + Parts to TypeScript Story
function mapDbStoryToStory(
  dbStory: any,
  parts?: any[]
): Story {
  let parsedTags: string[] = [];
  try {
    parsedTags = typeof dbStory.tags === "string" ? JSON.parse(dbStory.tags) : dbStory.tags || [];
  } catch {
    parsedTags = [];
  }

  const mappedParts: StoryPart[] = parts
    ? parts.map((p) => {
        let paragraphs: string[] = [];
        try {
          paragraphs = typeof p.paragraphs === "string" ? JSON.parse(p.paragraphs) : p.paragraphs || [];
        } catch {
          paragraphs = [p.paragraphs];
        }
        return {
          partNumber: p.partNumber,
          partTitle: p.partTitle,
          paragraphs,
        };
      })
    : [];

  let safeCoverImage = dbStory.coverImage;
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
    id: dbStory.id,
    slug: dbStory.slug,
    title: dbStory.title,
    subtitle: dbStory.subtitle || undefined,
    category: dbStory.category,
    categorySlug: dbStory.categorySlug,
    coverImage: safeCoverImage,
    coverImageAlt: dbStory.coverImageAlt || dbStory.title,
    publishedDate: dbStory.publishedDate,
    publishedIso: dbStory.publishedIso,
    modifiedIso: dbStory.modifiedIso || undefined,
    readingTime: dbStory.readingTime || undefined,
    audioLength: dbStory.audioLength || undefined,
    location: dbStory.location || undefined,
    author: {
      name: dbStory.authorName,
      avatar: dbStory.authorAvatar,
      role: dbStory.authorRole,
    },
    excerpt: stripHtml(dbStory.excerpt),
    parts: mappedParts,
    tags: parsedTags,
    viewsCount: dbStory.viewsCount,
    likesCount: dbStory.likesCount,
    sharesCount: dbStory.sharesCount,
    featured: dbStory.featured,
    seriesId: dbStory.seriesId || undefined,
    seriesTitle: dbStory.seriesTitle || undefined,
    seriesSlug: dbStory.seriesSlug || undefined,
    chapterNumber: dbStory.chapterNumber || undefined,
    prevChapter: dbStory.prevChapterSlug
      ? { id: "prev", slug: dbStory.prevChapterSlug, title: "Previous Chapter" }
      : undefined,
    nextChapter: dbStory.nextChapterSlug
      ? { id: "next", slug: dbStory.nextChapterSlug, title: "Next Chapter" }
      : undefined,
  };
}

// 1. High-Performance Paginated Feed Query (Indexed & Lightweight)
export async function getStoriesPaged({
  page = 1,
  limit = 10,
  categorySlug,
  search,
  featured,
}: GetStoriesPagedParams): Promise<PaginatedStoriesResult> {
  const skip = (Math.max(1, page) - 1) * limit;

  const where: any = {};
  if (categorySlug && categorySlug !== "all") {
    where.categorySlug = categorySlug;
  }
  if (featured !== undefined) {
    where.featured = featured;
  }
  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { title: { contains: q } },
      { excerpt: { contains: q } },
      { category: { contains: q } },
    ];
  }

  // Ultra-fast query: Only select lightweight feed metadata, leaving heavy paragraphs in DB
  const [dbStories, total] = await Promise.all([
    prisma.story.findMany({
      where,
      skip,
      take: limit,
      orderBy: { publishedIso: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        category: true,
        categorySlug: true,
        coverImage: true,
        coverImageAlt: true,
        publishedDate: true,
        publishedIso: true,
        readingTime: true,
        audioLength: true,
        authorName: true,
        authorAvatar: true,
        authorRole: true,
        excerpt: true,
        tags: true,
        viewsCount: true,
        likesCount: true,
        sharesCount: true,
        featured: true,
        seriesId: true,
        seriesTitle: true,
        seriesSlug: true,
        chapterNumber: true,
      },
    }),
    prisma.story.count({ where }),
  ]);

  const stories = dbStories.map((s) => mapDbStoryToStory(s, []));
  const totalPages = Math.ceil(total / limit);
  const hasMore = page < totalPages;

  return {
    stories,
    total,
    page,
    limit,
    totalPages,
    hasMore,
  };
}

// 2. Fetch Single Story by Slug (with full paragraphs)
export async function getStoryBySlugFromDb(slug: string): Promise<Story | null> {
  const dbStory = await prisma.story.findUnique({
    where: { slug },
    include: {
      parts: {
        orderBy: { partNumber: "asc" },
      },
    },
  });

  if (!dbStory) return null;
  return mapDbStoryToStory(dbStory, dbStory.parts);
}

// 3. Fetch Single Story by ID (with full paragraphs)
export async function getStoryByIdFromDb(id: string): Promise<Story | null> {
  const dbStory = await prisma.story.findUnique({
    where: { id },
    include: {
      parts: {
        orderBy: { partNumber: "asc" },
      },
    },
  });

  if (!dbStory) return null;
  return mapDbStoryToStory(dbStory, dbStory.parts);
}

// 4. Create New Story
export async function createStoryInDb(data: Partial<Story> & { title: string; categorySlug: string; coverImage: string; parts: StoryPart[] }): Promise<Story> {
  const slug = data.slug?.trim() || data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const created = await prisma.story.create({
    data: {
      slug,
      title: data.title,
      subtitle: data.subtitle || null,
      category: data.category || "Drama",
      categorySlug: data.categorySlug,
      coverImage: data.coverImage,
      coverImageAlt: data.coverImageAlt || data.title,
      publishedDate:
        data.publishedDate ||
        new Date().toLocaleDateString("en-AU", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
      publishedIso: data.publishedIso || new Date().toISOString(),
      modifiedIso: new Date().toISOString(),
      readingTime: data.readingTime || "5 min",
      audioLength: data.audioLength || "6 min audio",
      location: data.location || null,
      authorName: data.author?.name || "Editorial Staff",
      authorAvatar: data.author?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120",
      authorRole: data.author?.role || "Senior Fiction Editor",
      excerpt:
        stripHtml(data.excerpt) ||
        stripHtml(data.parts[0]?.paragraphs[0])?.slice(0, 160) ||
        "Australian drama story.",
      tags: JSON.stringify(data.tags || []),
      viewsCount: data.viewsCount || 0,
      likesCount: data.likesCount || 0,
      sharesCount: data.sharesCount || 0,
      featured: data.featured || false,
      seriesId: data.seriesId || null,
      seriesTitle: data.seriesTitle || null,
      seriesSlug: data.seriesSlug || null,
      chapterNumber: data.chapterNumber || null,
      prevChapterSlug: data.prevChapter?.slug || null,
      nextChapterSlug: data.nextChapter?.slug || null,
      parts: {
        create: data.parts.map((p, idx) => ({
          partNumber: p.partNumber || idx + 1,
          partTitle: p.partTitle || `Part ${idx + 1}`,
          paragraphs: JSON.stringify(p.paragraphs || []),
        })),
      },
    },
    include: {
      parts: {
        orderBy: { partNumber: "asc" },
      },
    },
  });

  return mapDbStoryToStory(created, created.parts);
}

// 5. Update Existing Story
export async function updateStoryInDb(
  id: string,
  data: Partial<Story> & { parts?: StoryPart[] }
): Promise<Story> {
  const updateData: any = {
    modifiedIso: new Date().toISOString(),
  };

  if (data.title !== undefined) updateData.title = data.title;
  if (data.slug !== undefined) updateData.slug = data.slug;
  if (data.subtitle !== undefined) updateData.subtitle = data.subtitle;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.categorySlug !== undefined) updateData.categorySlug = data.categorySlug;
  if (data.coverImage !== undefined) updateData.coverImage = data.coverImage;
  if (data.coverImageAlt !== undefined) updateData.coverImageAlt = data.coverImageAlt;
  if (data.excerpt !== undefined) updateData.excerpt = data.excerpt;
  if (data.tags !== undefined) updateData.tags = JSON.stringify(data.tags);
  if (data.featured !== undefined) updateData.featured = data.featured;
  if (data.seriesId !== undefined) updateData.seriesId = data.seriesId;
  if (data.seriesTitle !== undefined) updateData.seriesTitle = data.seriesTitle;
  if (data.seriesSlug !== undefined) updateData.seriesSlug = data.seriesSlug;
  if (data.chapterNumber !== undefined) updateData.chapterNumber = data.chapterNumber;
  if (data.prevChapter?.slug !== undefined) updateData.prevChapterSlug = data.prevChapter.slug;
  if (data.nextChapter?.slug !== undefined) updateData.nextChapterSlug = data.nextChapter.slug;

  // If parts updated, recreate parts
  if (data.parts && data.parts.length > 0) {
    await prisma.storyPart.deleteMany({ where: { storyId: id } });
    await prisma.storyPart.createMany({
      data: data.parts.map((p, idx) => ({
        storyId: id,
        partNumber: p.partNumber || idx + 1,
        partTitle: p.partTitle || `Part ${idx + 1}`,
        paragraphs: JSON.stringify(p.paragraphs || []),
      })),
    });
  }

  const updated = await prisma.story.update({
    where: { id },
    data: updateData,
    include: {
      parts: {
        orderBy: { partNumber: "asc" },
      },
    },
  });

  return mapDbStoryToStory(updated, updated.parts);
}

// 6. Delete Story
export async function deleteStoryFromDb(id: string): Promise<void> {
  const existing = await prisma.story.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
  });

  if (existing) {
    await prisma.storyPart.deleteMany({ where: { storyId: existing.id } });
    await prisma.story.delete({ where: { id: existing.id } });
  }
}
