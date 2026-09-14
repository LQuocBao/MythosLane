import { STORIES } from "@/data/stories";
import { SERIES } from "@/data/series";
import {
  AdminComment,
  AdminReport,
  AdminUser,
  SiteSettings,
  AdminCategory,
  AdSettings,
} from "@/types/admin";
import { Story, Series } from "@/types/story";

export const adminStories: Story[] = [...STORIES];
export const adminSeries: Series[] = [...SERIES];

export const adminCategories: AdminCategory[] = [
  {
    name: "All Stories",
    slug: "all",
    description: "Curated collection of All Stories fiction",
    count: 9,
  },
  {
    name: "Drama",
    slug: "drama",
    description: "Curated collection of Drama fiction",
    count: 3,
  },
];

// Clean moderation queue for client production handoff
export const adminComments: AdminComment[] = [];

// Clean incident reports for client production handoff
export const adminReports: AdminReport[] = [];

// Single Client Administrator Account
export const adminUsers: AdminUser[] = [
  {
    id: "usr-1",
    name: "Tuyết Sương",
    email: "tuyetsuongnguyenthi458@gmail.com",
    role: "Admin",
    status: "Active",
    joinedAt: "Mar 13, 2026",
    lastActive: "Just now",
  },
];

export const adminSiteSettings: SiteSettings = {
  siteName: "Mythos Lane",
  tagline: "Heartwarming, Drama & Outback Tales",
  description:
    "Captivating true-life dramas, heartwarming Outback Australian tales, family mysteries, and emotional journeys.",
  siteUrl: "https://mythoslane.com",
  contactEmail: "editor@mythoslane.com",
  defaultReadingFont: "Serif",
  defaultFontSize: "SM",
  enableComments: true,
  enableReports: true,
  gaMeasurementId: "G-B63HBLKHER",
};

export const adminAdSettings: AdSettings = {
  adsenseClientId: "ca-pub-3708236911757638",
  enableAutoAds: true,
  adsTxtContent: "google.com, pub-3708236911757638, DIRECT, f08c47fec0942fa0",
  globalHeaderScript: "<!-- Google AdSense / Header Script Tag -->\n<script async src=\"https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3708236911757638\" crossorigin=\"anonymous\"></script>",
  slots: [
    {
      id: "slot-header",
      name: "Top Header Leaderboard Banner",
      placement: "header_leaderboard",
      enabled: true,
      type: "custom_html",
      format: "728x90 Desktop / 320x50 Mobile",
      impressions: 0,
      clicks: 0,
      revenue: 0.0,
      customHtml: "",
    },
    {
      id: "slot-in-article",
      name: "In-Article Reader Ad (Between Paragraphs)",
      placement: "in_article",
      enabled: true,
      type: "shopping_feed",
      format: "Dynamic Shopping & Native Books",
      frequencyParagraphs: 2,
      impressions: 0,
      clicks: 0,
      revenue: 0.0,
    },
    {
      id: "slot-floating-sticky",
      name: "Sticky Bottom Anchor Ad (Mobile & Desktop)",
      placement: "floating_sticky",
      enabled: true,
      type: "custom_html",
      format: "320x50 Mobile / 728x90 Desktop Sticky",
      impressions: 0,
      clicks: 0,
      revenue: 0.0,
    },
    {
      id: "slot-between-chapters",
      name: "Between Chapters Next-Story Interstitial",
      placement: "between_chapters",
      enabled: true,
      type: "native_sponsor",
      format: "Sponsored Recommendation Card",
      impressions: 0,
      clicks: 0,
      revenue: 0.0,
    },
  ],
};
