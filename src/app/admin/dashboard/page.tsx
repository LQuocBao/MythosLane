import React from "react";
import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DashboardAnalytics } from "@/components/admin/DashboardAnalytics";
import { api } from "@/lib/api";
import {
  BookOpen,
  Layers,
  MessageSquare,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard - Website Traffic & Ads",
};

export default async function AdminDashboardPage() {
  const [stats, stories, comments, reports] = await Promise.all([
    api.getAdminStats(),
    api.getStories(),
    api.getComments(),
    api.getReports(),
  ]);

  return (
    <AdminLayout
      title="Traffic & Editorial Dashboard"
      subtitle="Real-time website traffic, ad revenue trajectory, serialized stories, and moderation queue."
    >
      <div className="space-y-6">
        {/* Top Direct Shortcuts Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-haven-surface border border-haven-border rounded-haven-lg px-5 py-3 shadow-haven-xs">
          <div className="flex items-center gap-4 text-xs">
            <span className="font-bold text-haven-primary flex items-center gap-1.5">
              <BookOpen size={15} className="text-haven-accent" />
              <span>{stats.totalStories} Stories</span>
            </span>
            <span className="text-haven-border">•</span>
            <span className="font-bold text-purple-700 flex items-center gap-1.5">
              <Layers size={15} />
              <span>{stats.totalSeries} Series</span>
            </span>
            <span className="text-haven-border">•</span>
            <span className="font-bold text-amber-700 flex items-center gap-1.5">
              <MessageSquare size={15} />
              <span>{stats.pendingComments} Pending Comments</span>
            </span>
            <span className="text-haven-border">•</span>
            <span className="font-bold text-red-700 flex items-center gap-1.5">
              <AlertTriangle size={15} />
              <span>{stats.openReports} Reports</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/admin/ads">
              <Button variant="outline" size="sm" className="cursor-pointer">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>Manage Ads & Revenue</span>
              </Button>
            </Link>
            <Link href="/admin/stories/create">
              <Button size="sm" className="cursor-pointer">
                <Plus size={14} />
                <span>Write Story</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Website Traffic & Advertising Analytics (Primary Centerpiece) */}
        <DashboardAnalytics />

        {/* Two-column Recent Content & Moderation Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Latest Stories */}
          <div className="lg:col-span-7 bg-haven-surface border border-haven-border rounded-haven-lg overflow-hidden shadow-haven-sm">
            <div className="px-5 py-4 border-b border-haven-border flex items-center justify-between bg-haven-bg/50">
              <h3 className="text-xs font-bold uppercase tracking-wider text-haven-primary flex items-center gap-2">
                <BookOpen size={14} className="text-haven-accent" />
                <span>Published Stories ({stories.length})</span>
              </h3>
              <Link
                href="/admin/stories"
                className="text-xs font-semibold text-haven-primary hover:text-haven-accent"
              >
                Manage All →
              </Link>
            </div>

            <div className="divide-y divide-haven-border/60">
              {stories.slice(0, 5).map((story) => (
                <div
                  key={story.id}
                  className="p-4 flex items-center justify-between hover:bg-haven-bg transition-haven"
                >
                  <div className="min-w-0 pr-4">
                    <Link
                      href={`/story/${story.slug}`}
                      target="_blank"
                      className="text-xs sm:text-sm font-bold text-haven-primary hover:text-haven-accent truncate block"
                    >
                      {story.title}
                    </Link>
                    <p className="text-[11px] text-haven-text-muted mt-0.5">
                      {story.parts.length} parts • {story.category}
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-haven-sm bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    {story.featured ? "Featured" : "Published"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Reports & Moderation */}
          <div className="lg:col-span-5 bg-haven-surface border border-haven-border rounded-haven-lg overflow-hidden shadow-haven-sm">
            <div className="px-5 py-4 border-b border-haven-border flex items-center justify-between bg-haven-bg/50">
              <h3 className="text-xs font-bold uppercase tracking-wider text-haven-primary flex items-center gap-2">
                <AlertTriangle size={14} className="text-haven-accent" />
                <span>
                  Pending Reports ({reports.filter((r) => r.status === "Open").length})
                </span>
              </h3>
              <Link
                href="/admin/reports"
                className="text-xs font-semibold text-haven-primary hover:text-haven-accent"
              >
                Review →
              </Link>
            </div>

            <div className="divide-y divide-haven-border/60">
              {reports.length === 0 ? (
                <div className="p-6 text-center text-xs text-haven-text-muted">
                  No open reports. All clear!
                </div>
              ) : (
                reports.slice(0, 4).map((report) => (
                  <div
                    key={report.id}
                    className="p-4 space-y-1 hover:bg-haven-bg transition-haven"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-haven-primary">
                        {report.reason}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-haven-sm bg-red-50 text-haven-error border border-red-200">
                        {report.priority}
                      </span>
                    </div>
                    <p className="text-xs text-haven-text-muted line-clamp-1">
                      {report.storyTitle}
                    </p>
                    <p className="text-[10px] text-haven-text-muted/80">
                      Reported by {report.reporterName} • {report.createdAt}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
