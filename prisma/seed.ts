import { PrismaClient } from "@prisma/client";
import { STORIES, CATEGORIES } from "../src/data/stories";
import { SERIES } from "../src/data/series";
import {
  adminComments,
  adminReports,
  adminUsers,
  adminSiteSettings,
} from "../src/lib/mockData";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SQLite database seeding...");

  // 1. Seed Categories
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: `Collection of ${cat.name} Australian stories`,
      },
      create: {
        slug: cat.slug,
        name: cat.name,
        description: `Collection of ${cat.name} Australian stories`,
      },
    });
  }
  console.log(`✅ Seeded ${CATEGORIES.length} categories.`);

  // 2. Seed Series
  for (const s of SERIES) {
    await prisma.series.upsert({
      where: { slug: s.slug },
      update: {
        title: s.title,
        description: s.description,
        coverImage: s.coverImage,
        category: s.category,
        categorySlug: s.categorySlug,
        totalChapters: s.totalChapters,
        viewsCount: s.viewsCount,
        status: s.status,
        chaptersJson: JSON.stringify(s.chapters || []),
      },
      create: {
        id: s.id,
        slug: s.slug,
        title: s.title,
        description: s.description,
        coverImage: s.coverImage,
        category: s.category,
        categorySlug: s.categorySlug,
        totalChapters: s.totalChapters,
        viewsCount: s.viewsCount,
        status: s.status,
        chaptersJson: JSON.stringify(s.chapters || []),
      },
    });
  }
  console.log(`✅ Seeded ${SERIES.length} series.`);

  // 3. Seed Stories & Parts
  for (const st of STORIES) {
    const createdStory = await prisma.story.upsert({
      where: { slug: st.slug },
      update: {
        title: st.title,
        subtitle: st.subtitle || null,
        category: st.category,
        categorySlug: st.categorySlug,
        coverImage: st.coverImage,
        coverImageAlt: st.coverImageAlt || st.title,
        publishedDate: st.publishedDate,
        publishedIso: st.publishedIso,
        modifiedIso: st.modifiedIso || null,
        readingTime: st.readingTime || null,
        audioLength: st.audioLength || null,
        location: st.location || null,
        authorName: st.author.name,
        authorAvatar: st.author.avatar,
        authorRole: st.author.role,
        excerpt: st.excerpt,
        tags: JSON.stringify(st.tags || []),
        viewsCount: st.viewsCount,
        likesCount: st.likesCount,
        sharesCount: st.sharesCount,
        featured: st.featured || false,
        seriesId: st.seriesId || null,
        seriesTitle: st.seriesTitle || null,
        seriesSlug: st.seriesSlug || null,
        chapterNumber: st.chapterNumber || null,
        prevChapterSlug: st.prevChapter?.slug || null,
        nextChapterSlug: st.nextChapter?.slug || null,
      },
      create: {
        id: st.id,
        slug: st.slug,
        title: st.title,
        subtitle: st.subtitle || null,
        category: st.category,
        categorySlug: st.categorySlug,
        coverImage: st.coverImage,
        coverImageAlt: st.coverImageAlt || st.title,
        publishedDate: st.publishedDate,
        publishedIso: st.publishedIso,
        modifiedIso: st.modifiedIso || null,
        readingTime: st.readingTime || null,
        audioLength: st.audioLength || null,
        location: st.location || null,
        authorName: st.author.name,
        authorAvatar: st.author.avatar,
        authorRole: st.author.role,
        excerpt: st.excerpt,
        tags: JSON.stringify(st.tags || []),
        viewsCount: st.viewsCount,
        likesCount: st.likesCount,
        sharesCount: st.sharesCount,
        featured: st.featured || false,
        seriesId: st.seriesId || null,
        seriesTitle: st.seriesTitle || null,
        seriesSlug: st.seriesSlug || null,
        chapterNumber: st.chapterNumber || null,
        prevChapterSlug: st.prevChapter?.slug || null,
        nextChapterSlug: st.nextChapter?.slug || null,
      },
    });

    // Delete existing parts to prevent duplicates on re-seed
    await prisma.storyPart.deleteMany({
      where: { storyId: createdStory.id },
    });

    // Insert parts
    for (const part of st.parts) {
      await prisma.storyPart.create({
        data: {
          storyId: createdStory.id,
          partNumber: part.partNumber,
          partTitle: part.partTitle,
          paragraphs: JSON.stringify(part.paragraphs),
        },
      });
    }
  }
  console.log(`✅ Seeded ${STORIES.length} stories with multi-part paragraphs.`);

  // 4. Seed Comments
  for (const c of adminComments) {
    await prisma.comment.upsert({
      where: { id: c.id },
      update: {
        storySlug: c.storySlug,
        storyTitle: c.storyTitle,
        author: c.author,
        date: c.date,
        text: c.text,
        status: c.status,
      },
      create: {
        id: c.id,
        storySlug: c.storySlug,
        storyTitle: c.storyTitle,
        author: c.author,
        date: c.date,
        text: c.text,
        status: c.status,
      },
    });
  }
  console.log(`✅ Seeded ${adminComments.length} comments.`);

  // 5. Seed Reports
  for (const r of adminReports) {
    await prisma.report.upsert({
      where: { id: r.id },
      update: {
        storySlug: r.storySlug,
        storyTitle: r.storyTitle,
        reporterName: r.reporterName,
        reason: r.reason,
        status: r.status,
        priority: r.priority,
      },
      create: {
        id: r.id,
        storySlug: r.storySlug,
        storyTitle: r.storyTitle,
        reporterName: r.reporterName,
        reason: r.reason,
        status: r.status,
        priority: r.priority,
      },
    });
  }
  console.log(`✅ Seeded ${adminReports.length} reports.`);

  // 6. Seed Site Settings
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {
      siteName: adminSiteSettings.siteName,
      tagline: adminSiteSettings.tagline,
      description: adminSiteSettings.description,
      siteUrl: adminSiteSettings.siteUrl,
      contactEmail: adminSiteSettings.contactEmail,
      defaultReadingFont: adminSiteSettings.defaultReadingFont,
      defaultFontSize: adminSiteSettings.defaultFontSize,
      enableComments: adminSiteSettings.enableComments,
      enableReports: adminSiteSettings.enableReports,
    },
    create: {
      id: "default",
      siteName: adminSiteSettings.siteName,
      tagline: adminSiteSettings.tagline,
      description: adminSiteSettings.description,
      siteUrl: adminSiteSettings.siteUrl,
      contactEmail: adminSiteSettings.contactEmail,
      defaultReadingFont: adminSiteSettings.defaultReadingFont,
      defaultFontSize: adminSiteSettings.defaultFontSize,
      enableComments: adminSiteSettings.enableComments,
      enableReports: adminSiteSettings.enableReports,
    },
  });
  console.log("✅ Seeded Site Settings.");

  // 7. Seed Admin Users
  for (const u of adminUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role,
        status: u.status,
        joinedAt: u.joinedAt,
        lastActive: u.lastActive,
      },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        joinedAt: u.joinedAt,
        lastActive: u.lastActive,
      },
    });
  }
  console.log(`✅ Seeded ${adminUsers.length} admin users.`);

  console.log("🎉 Database seeding successfully completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
