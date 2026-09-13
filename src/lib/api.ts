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
    return getStoredStories();
  },

  async getSeries(): Promise<Series[]> {
    return getStoredSeries();
  },

  async getCategories(): Promise<AdminCategory[]> {
    return getStoredCategories();
  },

  async getComments(): Promise<AdminComment[]> {
    return getStoredComments();
  },

  async getReports(): Promise<AdminReport[]> {
    return getStoredReports();
  },

  async getUsers(): Promise<AdminUser[]> {
    return getStoredUsers();
  },

  async getSiteSettings(): Promise<SiteSettings> {
    return getStoredSettings();
  },
};
