import {
  getStoredStories,
  getStoredSeries,
  getStoredCategories,
  getStoredComments,
  getStoredReports,
  getStoredUsers,
  getStoredSettings,
} from "./store";
import {
  AdminStats,
  AdminComment,
  AdminReport,
  AdminCategory,
  AdminUser,
  SiteSettings,
} from "@/types/admin";
import { Story, Series } from "@/types/story";

export const api = {
  async getAdminStats(): Promise<AdminStats> {
    if (typeof window === "undefined") {
      try {
        const { prisma } = await import("@/lib/prisma");
        const [totalStories, totalSeries, totalCategories, comments, reports] = await Promise.all([
          prisma.story.count(),
          prisma.series.count(),
          prisma.category.count(),
          prisma.comment.count({ where: { status: "Pending" } }).catch(() => 0),
          prisma.report.count({ where: { status: "Open" } }).catch(() => 0),
        ]);

        const storiesViews = await prisma.story.aggregate({
          _sum: { viewsCount: true, likesCount: true },
        });

        return {
          totalStories,
          totalSeries,
          totalCategories,
          totalViews: storiesViews._sum.viewsCount || 0,
          totalLikes: storiesViews._sum.likesCount || 0,
          pendingComments: comments,
          openReports: reports,
        };
      } catch {
        // Fall back to stored data
      }
    }

    const stories = getStoredStories();
    const series = getStoredSeries();
    const categories = getStoredCategories();
    const comments = getStoredComments();
    const reports = getStoredReports();

    const totalViews = stories.reduce((sum, s) => sum + (s.viewsCount || 0), 0);
    const totalLikes = stories.reduce((sum, s) => sum + (s.likesCount || 0), 0);

    return {
      totalStories: stories.length,
      totalSeries: series.length,
      totalCategories: categories.length,
      totalViews,
      totalLikes,
      pendingComments: comments.filter((c) => c.status === "Pending").length,
      openReports: reports.filter((r) => r.status === "Open").length,
    };
  },

  async getStories(): Promise<Story[]> {
    if (typeof window === "undefined") {
      try {
        const { getStoriesPaged } = await import("@/services/db/stories");
        const res = await getStoriesPaged({ page: 1, limit: 100 });
        if (res.stories && res.stories.length > 0) return res.stories;
      } catch { }
    }
    return getStoredStories();
  },

  async getSeries(): Promise<Series[]> {
    if (typeof window === "undefined") {
      try {
        const { getSeriesListFromDb } = await import("@/services/db/series");
        const list = await getSeriesListFromDb();
        if (list && list.length > 0) return list;
      } catch { }
    }
    return getStoredSeries();
  },

  async getCategories(): Promise<AdminCategory[]> {
    if (typeof window === "undefined") {
      try {
        const { getCategoriesFromDb } = await import("@/services/db/settings");
        const cats = await getCategoriesFromDb();
        if (cats && cats.length > 0) return cats;
      } catch { }
    }
    return getStoredCategories();
  },

  async getComments(): Promise<AdminComment[]> {
    return getStoredComments();
  },

  async getReports(): Promise<AdminReport[]> {
    return getStoredReports();
  },

  async getUsers(): Promise<AdminUser[]> {
    if (typeof window === "undefined") {
      try {
        const { getUsersFromDb } = await import("@/services/db/settings");
        const users = await getUsersFromDb();
        if (users && users.length > 0) return users;
      } catch { }
    }
    return getStoredUsers();
  },

  async getSiteSettings(): Promise<SiteSettings> {
    if (typeof window === "undefined") {
      try {
        const { getSettingsFromDb } = await import("@/services/db/settings");
        const s = await getSettingsFromDb();
        if (s) return s;
      } catch { }
    }
    return getStoredSettings();
  },
};
