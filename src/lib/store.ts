import { STORIES } from "@/data/stories";
import { SERIES } from "@/data/series";
import {
  adminCategories,
  adminComments,
  adminReports,
  adminUsers,
  adminSiteSettings,
  adminAdSettings,
} from "./mockData";
import { Story, Series } from "@/types/story";
import {
  AdminCategory,
  AdminComment,
  AdminReport,
  AdminUser,
  AdminSession,
  SiteSettings,
  AdSettings,
  AdSlotConfig,
} from "@/types/admin";

const STORAGE_KEYS = {
  STORIES: "mythos_stories_v1",
  SERIES: "mythos_series_v1",
  CATEGORIES: "mythos_categories_v1",
  COMMENTS: "mythos_comments_v1",
  REPORTS: "mythos_reports_v1",
  SETTINGS: "mythos_settings_v1",
  USERS: "mythos_users_v1",
  ADS: "mythos_ads_v1",
  BOOKMARKS: "mythos_bookmarks",
  LIKES: "mythos_story_likes",
  ADMIN_SESSION: "mythos_admin_session",
};

const LEGACY_KEY_MAP: Record<string, string> = {
  mythos_stories_v1: "aussie_novel_stories_v1",
  mythos_series_v1: "aussie_novel_series_v1",
  mythos_categories_v1: "aussie_novel_categories_v1",
  mythos_comments_v1: "aussie_novel_comments_v1",
  mythos_reports_v1: "aussie_novel_reports_v1",
  mythos_settings_v1: "aussie_novel_settings_v1",
  mythos_users_v1: "aussie_novel_users_v1",
  mythos_ads_v1: "aussie_novel_ads_v1",
  mythos_bookmarks: "aussie_bookmarks",
  mythos_story_likes: "aussie_story_likes",
  mythos_admin_session: "aussie_admin_session",
};

function safeGetItem<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    let raw = localStorage.getItem(key);
    if (!raw && LEGACY_KEY_MAP[key]) {
      raw = localStorage.getItem(LEGACY_KEY_MAP[key]);
    }
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`Failed to parse localStorage key ${key}`, err);
    return fallback;
  }
}

function safeSetItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Dispatch custom storage events for reactive updates across components
    window.dispatchEvent(new CustomEvent("mythos_storage_updated", { detail: { key } }));
    window.dispatchEvent(new CustomEvent("aussie_storage_updated", { detail: { key } }));
  } catch (err) {
    console.warn(`Failed to set localStorage key ${key}`, err);
  }
}

// ================= STORIES =================
export function getStoredStories(): Story[] {
  const stories = safeGetItem<Story[]>(STORAGE_KEYS.STORIES, STORIES);
  const deleted = safeGetItem<string[]>("mythos_deleted_story_ids", []);
  if (deleted.length > 0) {
    const deletedSet = new Set(deleted);
    return stories.filter((s) => !deletedSet.has(s.id) && !deletedSet.has(s.slug));
  }
  return stories;
}

export function getStoryBySlug(slug: string): Story | undefined {
  const stories = getStoredStories();
  return stories.find((s) => s.slug === slug);
}

export function getStoryById(id: string): Story | undefined {
  const stories = getStoredStories();
  return stories.find((s) => s.id === id);
}

export function saveStory(story: Story): Story {
  const stories = getStoredStories();
  const index = stories.findIndex((s) => s.id === story.id);
  let updated: Story[];
  if (index >= 0) {
    updated = [...stories];
    updated[index] = {
      ...story,
      modifiedIso: new Date().toISOString(),
    };
  } else {
    updated = [
      {
        ...story,
        id: story.id || `story-${Date.now()}`,
        publishedIso: story.publishedIso || new Date().toISOString(),
        publishedDate:
          story.publishedDate ||
          new Date().toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          }),
        viewsCount: story.viewsCount || 0,
        likesCount: story.likesCount || 0,
        sharesCount: story.sharesCount || 0,
      },
      ...stories,
    ];
  }
  safeSetItem(STORAGE_KEYS.STORIES, updated);

  // Un-mark from deleted set if re-saved
  const deleted = safeGetItem<string[]>("mythos_deleted_story_ids", []);
  if (deleted.length > 0) {
    const updatedDeleted = deleted.filter((d) => d !== story.id && d !== story.slug);
    safeSetItem("mythos_deleted_story_ids", updatedDeleted);
  }

  return index >= 0 ? updated[index] : updated[0];
}

export function deleteStory(id: string): void {
  const stories = getStoredStories();
  const storyToDelete = stories.find((s) => s.id === id || s.slug === id);
  const updated = stories.filter((s) => s.id !== id && s.slug !== id);
  safeSetItem(STORAGE_KEYS.STORIES, updated);

  const deleted = safeGetItem<string[]>("mythos_deleted_story_ids", []);
  if (id && !deleted.includes(id)) deleted.push(id);
  if (storyToDelete?.slug && !deleted.includes(storyToDelete.slug)) deleted.push(storyToDelete.slug);
  safeSetItem("mythos_deleted_story_ids", deleted);
}

// ================= SERIES =================
export function getStoredSeries(): Series[] {
  return safeGetItem<Series[]>(STORAGE_KEYS.SERIES, SERIES);
}

export function getSeriesBySlug(slug: string): Series | undefined {
  const seriesList = getStoredSeries();
  return seriesList.find((s) => s.slug === slug);
}

export function getSeriesById(id: string): Series | undefined {
  const seriesList = getStoredSeries();
  return seriesList.find((s) => s.id === id);
}

export function saveSeries(series: Series): Series {
  const seriesList = getStoredSeries();
  const index = seriesList.findIndex((s) => s.id === series.id);
  let updated: Series[];
  if (index >= 0) {
    updated = [...seriesList];
    updated[index] = series;
  } else {
    updated = [
      {
        ...series,
        id: series.id || `series-${Date.now()}`,
        viewsCount: series.viewsCount || 0,
      },
      ...seriesList,
    ];
  }
  safeSetItem(STORAGE_KEYS.SERIES, updated);
  return index >= 0 ? updated[index] : updated[0];
}

export function deleteSeries(id: string): void {
  const seriesList = getStoredSeries();
  const updated = seriesList.filter((s) => s.id !== id);
  safeSetItem(STORAGE_KEYS.SERIES, updated);
}

// ================= CATEGORIES =================
export function getStoredCategories(): AdminCategory[] {
  return safeGetItem<AdminCategory[]>(STORAGE_KEYS.CATEGORIES, adminCategories);
}

export function saveCategory(cat: AdminCategory): void {
  const categories = getStoredCategories();
  const index = categories.findIndex((c) => c.slug === cat.slug);
  let updated: AdminCategory[];
  if (index >= 0) {
    updated = [...categories];
    updated[index] = cat;
  } else {
    updated = [...categories, cat];
  }
  safeSetItem(STORAGE_KEYS.CATEGORIES, updated);
}

export function deleteCategory(slug: string): void {
  const categories = getStoredCategories();
  const updated = categories.filter((c) => c.slug !== slug);
  safeSetItem(STORAGE_KEYS.CATEGORIES, updated);
}

// ================= COMMENTS =================
export function getStoredComments(storySlug?: string): AdminComment[] {
  const comments = safeGetItem<AdminComment[]>(STORAGE_KEYS.COMMENTS, adminComments);
  if (storySlug) {
    return comments.filter((c) => c.storySlug === storySlug);
  }
  return comments;
}

export function saveComment(comment: Partial<AdminComment> & { text: string; storySlug: string; storyTitle: string; author: string }): AdminComment {
  const comments = getStoredComments();
  const newComment: AdminComment = {
    id: comment.id || `com-${Date.now()}`,
    storySlug: comment.storySlug,
    storyTitle: comment.storyTitle,
    author: comment.author || "Reader",
    date: comment.date || "Just now",
    text: comment.text,
    status: comment.status || "Approved",
  };
  const updated = [newComment, ...comments];
  safeSetItem(STORAGE_KEYS.COMMENTS, updated);
  return newComment;
}

export function updateCommentStatus(id: string, status: AdminComment["status"]): void {
  const comments = getStoredComments();
  const updated = comments.map((c) => (c.id === id ? { ...c, status } : c));
  safeSetItem(STORAGE_KEYS.COMMENTS, updated);
}

export function deleteComment(id: string): void {
  const comments = getStoredComments();
  const updated = comments.filter((c) => c.id !== id);
  safeSetItem(STORAGE_KEYS.COMMENTS, updated);
}

// ================= REPORTS =================
export function getStoredReports(): AdminReport[] {
  return safeGetItem<AdminReport[]>(STORAGE_KEYS.REPORTS, adminReports);
}

export function saveReport(report: Partial<AdminReport> & { storySlug: string; storyTitle: string; reason: string; reporterName?: string }): AdminReport {
  const reports = getStoredReports();
  const newReport: AdminReport = {
    id: report.id || `rep-${Date.now()}`,
    storySlug: report.storySlug,
    storyTitle: report.storyTitle,
    reporterName: report.reporterName || "Anonymous Reader",
    reason: report.reason,
    createdAt:
      report.createdAt ||
      new Date().toLocaleDateString("en-AU", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    status: report.status || "Open",
    priority: report.priority || "Medium",
  };
  const updated = [newReport, ...reports];
  safeSetItem(STORAGE_KEYS.REPORTS, updated);
  return newReport;
}

export function updateReportStatus(id: string, status: AdminReport["status"]): void {
  const reports = getStoredReports();
  const updated = reports.map((r) => (r.id === id ? { ...r, status } : r));
  safeSetItem(STORAGE_KEYS.REPORTS, updated);
}

export function deleteReport(id: string): void {
  const reports = getStoredReports();
  const updated = reports.filter((r) => r.id !== id);
  safeSetItem(STORAGE_KEYS.REPORTS, updated);
}

// ================= SITE SETTINGS =================
export function getStoredSettings(): SiteSettings {
  const settings = safeGetItem<SiteSettings>(STORAGE_KEYS.SETTINGS, adminSiteSettings);
  if (!settings.gaMeasurementId) {
    settings.gaMeasurementId = adminSiteSettings.gaMeasurementId;
  }
  return settings;
}

export function saveSettings(settings: SiteSettings): void {
  safeSetItem(STORAGE_KEYS.SETTINGS, settings);
}

// ================= ADVERTISING SETTINGS =================
export function getStoredAdSettings(): AdSettings {
  return safeGetItem<AdSettings>(STORAGE_KEYS.ADS, adminAdSettings);
}

export function saveAdSettings(settings: AdSettings): void {
  safeSetItem(STORAGE_KEYS.ADS, settings);
}

export function toggleAdSlot(slotId: string, enabled: boolean): AdSettings {
  const current = getStoredAdSettings();
  const updatedSlots = current.slots.map((s) =>
    s.id === slotId ? { ...s, enabled } : s
  );
  const updatedSettings: AdSettings = { ...current, slots: updatedSlots };
  saveAdSettings(updatedSettings);
  return updatedSettings;
}

// ================= USERS =================
export function getStoredUsers(): AdminUser[] {
  return safeGetItem<AdminUser[]>(STORAGE_KEYS.USERS, adminUsers);
}

export function saveUser(user: Partial<AdminUser> & { name: string; email: string }): AdminUser {
  const users = getStoredUsers();
  const index = users.findIndex((u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
  let updated: AdminUser[];
  let result: AdminUser;

  if (index >= 0) {
    updated = [...users];
    updated[index] = {
      ...updated[index],
      ...user,
    };
    result = updated[index];
  } else {
    result = {
      id: user.id || `usr-${Date.now()}`,
      name: user.name,
      email: user.email,
      role: user.role || "Editor",
      status: user.status || "Active",
      joinedAt: user.joinedAt || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      lastActive: user.lastActive || "Just now",
    };
    updated = [...users, result];
  }

  safeSetItem(STORAGE_KEYS.USERS, updated);
  return result;
}

export function updateUserStatus(id: string, status: AdminUser["status"]): void {
  const users = getStoredUsers();
  const updated = users.map((u) => (u.id === id ? { ...u, status } : u));
  safeSetItem(STORAGE_KEYS.USERS, updated);
}

export function updateUserRole(id: string, role: AdminUser["role"]): void {
  const users = getStoredUsers();
  const updated = users.map((u) => (u.id === id ? { ...u, role } : u));
  safeSetItem(STORAGE_KEYS.USERS, updated);
}

// ================= LIKES =================
export function getStoryLikes(storyId: string, initialCount: number = 0): { count: number; userLiked: boolean } {
  const likesData = safeGetItem<Record<string, { count: number; userLiked: boolean }>>(STORAGE_KEYS.LIKES, {});
  if (likesData[storyId]) {
    return likesData[storyId];
  }
  return { count: initialCount, userLiked: false };
}

export function toggleStoryLike(storyId: string, initialCount: number = 0): { count: number; userLiked: boolean } {
  const likesData = safeGetItem<Record<string, { count: number; userLiked: boolean }>>(STORAGE_KEYS.LIKES, {});
  const current = likesData[storyId] || { count: initialCount, userLiked: false };
  const userLiked = !current.userLiked;
  const count = userLiked ? current.count + 1 : Math.max(0, current.count - 1);
  likesData[storyId] = { count, userLiked };
  safeSetItem(STORAGE_KEYS.LIKES, likesData);

  // Also update stored stories count if present
  const stories = getStoredStories();
  const sIdx = stories.findIndex((s) => s.id === storyId);
  if (sIdx >= 0) {
    stories[sIdx] = { ...stories[sIdx], likesCount: count };
    safeSetItem(STORAGE_KEYS.STORIES, stories);
  }

  return { count, userLiked };
}

// ================= BOOKMARKS =================
export function getBookmarks(): string[] {
  return safeGetItem<string[]>(STORAGE_KEYS.BOOKMARKS, []);
}

export function isStoryBookmarked(slug: string): boolean {
  return getBookmarks().includes(slug);
}

export function toggleStoryBookmark(slug: string): boolean {
  const bookmarks = getBookmarks();
  let updated: string[];
  let bookmarked: boolean;
  if (bookmarks.includes(slug)) {
    updated = bookmarks.filter((s) => s !== slug);
    bookmarked = false;
  } else {
    updated = [...bookmarks, slug];
    bookmarked = true;
  }
  safeSetItem(STORAGE_KEYS.BOOKMARKS, updated);
  return bookmarked;
}

// ================= ADMIN SESSION =================
export const ADMIN_SESSION_DURATION_MS = 4 * 60 * 60 * 1000; // 4 hours

const EMPTY_ADMIN_SESSION: AdminSession = {
  id: "",
  email: "",
  name: "",
  role: "Editor",
  loggedIn: false,
};

export function getAdminSession(): AdminSession {
  if (typeof window === "undefined") return EMPTY_ADMIN_SESSION;

  try {
    const rawSession =
      window.sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) ||
      window.localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);

    if (!rawSession) return EMPTY_ADMIN_SESSION;

    const parsed = JSON.parse(rawSession) as AdminSession;
    if (!parsed || !parsed.loggedIn) return EMPTY_ADMIN_SESSION;

    // Enforce strict 4-hour expiration (also invalidates legacy sessions without expiresAt)
    if (!parsed.expiresAt || Date.now() >= parsed.expiresAt) {
      clearAdminSession();
      return EMPTY_ADMIN_SESSION;
    }

    return parsed;
  } catch {
    return EMPTY_ADMIN_SESSION;
  }
}

export function setAdminSession(
  session: AdminSession,
  rememberMe = true
): void {
  if (typeof window === "undefined") return;

  const sessionWithExpiry: AdminSession = {
    ...session,
    loggedIn: true,
    rememberMe,
    expiresAt: Date.now() + ADMIN_SESSION_DURATION_MS,
  };

  try {
    const serialized = JSON.stringify(sessionWithExpiry);
    if (rememberMe) {
      window.localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, serialized);
      window.sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    } else {
      window.sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, serialized);
      window.localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAdminSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    window.sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
  } catch {
    // ignore storage errors
  }
}

