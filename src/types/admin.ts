import { Story } from "./story";

export interface AdminStats {
  totalStories: number;
  totalSeries: number;
  totalCategories: number;
  totalViews: number;
  totalLikes: number;
  pendingComments: number;
  openReports: number;
}

export interface AdminComment {
  id: string;
  storySlug: string;
  storyTitle: string;
  author: string;
  date: string;
  text: string;
  status: "Approved" | "Pending" | "Hidden";
}

export interface AdminReport {
  id: string;
  storySlug: string;
  storyTitle: string;
  reporterName: string;
  reason: string;
  createdAt: string;
  status: "Open" | "Resolved" | "Dismissed";
  priority: "Low" | "Medium" | "High";
}

export interface AdminCategory {
  name: string;
  slug: string;
  description?: string;
  count: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: "Admin" | "Editor";
  status: "Active" | "Suspended";
  joinedAt: string;
  lastActive: string;
}

export interface AdminSession {
  id?: string;
  email: string;
  name: string;
  role: "Admin" | "Editor";
  loggedIn: boolean;
  expiresAt?: number;
  rememberMe?: boolean;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  description: string;
  siteUrl: string;
  contactEmail: string;
  defaultReadingFont: string;
  defaultFontSize: string;
  enableComments: boolean;
  enableReports: boolean;
  gaMeasurementId?: string;
}

export interface AdSlotConfig {
  id: string;
  name: string;
  placement: "header_leaderboard" | "in_article" | "floating_sticky" | "between_chapters" | "sidebar_skyscraper";
  enabled: boolean;
  type: "custom_html" | "adsense" | "shopping_feed" | "native_sponsor";
  customHtml?: string;
  format?: string;
  frequencyParagraphs?: number;
  impressions?: number;
  clicks?: number;
  revenue?: number;
}

export interface MonetagStatsSnapshot {
  impressions: number;
  clicks: number;
  revenue: number;
  updatedAt: string;
  source: "csv" | "manual";
}

export interface AdSettings {
  adsenseClientId: string;
  enableAutoAds: boolean;
  adsTxtContent: string;
  globalHeaderScript: string;
  slots: AdSlotConfig[];
  adsterraApiToken?: string;
  monetagStats?: MonetagStatsSnapshot;
}
