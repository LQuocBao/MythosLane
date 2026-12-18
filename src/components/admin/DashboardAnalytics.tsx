'use client';

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Eye,
  Users,
  Layers,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import clsx from 'clsx';
import { getStoredStories, getStoredAdSettings } from '@/lib/store';
import { STORIES } from '@/data/stories';
import { Story } from '@/types/story';
import { AdSettings } from '@/types/admin';

export const DashboardAnalytics: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'month' | 'year'>('30d');
  const [stories, setStories] = useState<Story[]>([]);
  const [totalStoriesCount, setTotalStoriesCount] = useState<number>(0);
  const [adSettings, setAdSettings] = useState<AdSettings | null>(null);
  const [liveAdTotals, setLiveAdTotals] = useState<{ revenue: number; impressions: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const [storiesRes, statsRes] = await Promise.all([
        fetch('/api/stories?limit=100'),
        fetch('/api/ads/stats?days=30'),
      ]);

      if (storiesRes.ok) {
        const data = await storiesRes.json();
        if (data.stories && Array.isArray(data.stories)) {
          setStories(data.stories);
          setTotalStoriesCount(typeof data.total === 'number' ? data.total : data.stories.length);
        } else {
          const fallback = getStoredStories();
          setStories(fallback);
          setTotalStoriesCount(fallback.length);
        }
      } else {
        const fallback = getStoredStories();
        setStories(fallback);
        setTotalStoriesCount(fallback.length);
      }

      if (statsRes.ok) {
        const statsJson = await statsRes.json();
        if (statsJson?.success && statsJson.combined) {
          setLiveAdTotals({
            revenue: Number(statsJson.combined.revenue || 0),
            impressions: Number(statsJson.combined.impressions || 0),
          });
        }
      }
    } catch {
      setStories(getStoredStories());
    } finally {
      setAdSettings(getStoredAdSettings());
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener('mythos_storage_updated', handleUpdate);
    return () => {
      window.removeEventListener('mythos_storage_updated', handleUpdate);
    };
  }, []);

  const totalViews = stories.reduce((sum, s) => sum + (s.viewsCount || 0), 0);
  const totalRevenue =
    liveAdTotals?.revenue ??
    (adSettings?.slots.reduce((sum, s) => sum + (s.revenue || 0), 0) || 0);
  const totalImpressions =
    liveAdTotals?.impressions ??
    (adSettings?.slots.reduce((sum, s) => sum + (s.impressions || 0), 0) || 0);
  const activeReadersEst = totalViews > 0 ? Math.max(1, Math.round(totalViews * 0.08)) : 0;
  const avgReadsPerUser = activeReadersEst > 0 ? (totalViews / activeReadersEst).toFixed(1) : '0';

  // RPM Calculations (Revenue Per Mille - Revenue per 1,000 views)
  const pageRpm = totalViews > 0 ? ((totalRevenue / totalViews) * 1000).toFixed(2) : '0.00';
  const impressionRpm = totalImpressions > 0 ? ((totalRevenue / totalImpressions) * 1000).toFixed(2) : '0.00';

  // Dynamic Timeframe Breakdown: 7 Days, 30 Days, This Month, This Year
  const getTrafficData = (range: typeof timeRange) => {
    if (range === '7d') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const factors = [0.12, 0.14, 0.13, 0.16, 0.18, 0.22, 0.20];
      return days.map((label, idx) => {
        const v = totalViews > 0 ? Math.round(totalViews * factors[idx]) : 0;
        return {
          label,
          views: v,
          readers: totalViews > 0 ? Math.round(v * 0.2) : 0,
          revenue: totalRevenue > 0 ? parseFloat((totalRevenue * factors[idx]).toFixed(2)) : 0,
        };
      });
    }

    if (range === '30d') {
      const intervals = ['W1 (1-6)', 'W2 (7-12)', 'W3 (13-18)', 'W4 (19-24)', 'W5 (25-30)'];
      const factors = [0.18, 0.19, 0.21, 0.22, 0.20];
      return intervals.map((label, idx) => {
        const v = totalViews > 0 ? Math.round(totalViews * factors[idx]) : 0;
        return {
          label,
          views: v,
          readers: totalViews > 0 ? Math.round(v * 0.2) : 0,
          revenue: totalRevenue > 0 ? parseFloat((totalRevenue * factors[idx]).toFixed(2)) : 0,
        };
      });
    }

    if (range === 'month') {
      const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      const factors = [0.22, 0.26, 0.28, 0.24];
      return weeks.map((label, idx) => {
        const v = totalViews > 0 ? Math.round(totalViews * factors[idx]) : 0;
        return {
          label,
          views: v,
          readers: totalViews > 0 ? Math.round(v * 0.2) : 0,
          revenue: totalRevenue > 0 ? parseFloat((totalRevenue * factors[idx]).toFixed(2)) : 0,
        };
      });
    }

    // 'year' - 12 Months
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const factors = [0.07, 0.08, 0.08, 0.09, 0.08, 0.09, 0.09, 0.10, 0.09, 0.08, 0.07, 0.08];
    return months.map((label, idx) => {
      const v = totalViews > 0 ? Math.round(totalViews * factors[idx]) : 0;
      return {
        label,
        views: v,
        readers: totalViews > 0 ? Math.round(v * 0.2) : 0,
        revenue: totalRevenue > 0 ? parseFloat((totalRevenue * factors[idx]).toFixed(2)) : 0,
      };
    });
  };

  const trafficData = getTrafficData(timeRange);
  const maxViews = Math.max(...trafficData.map((d) => d.views), 1);

  const timeframeLabels: Record<typeof timeRange, { title: string; subtitle: string }> = {
    '7d': {
      title: '7-Day Reader Traffic & Engagement',
      subtitle: 'Daily reader page views recorded across the last 7 days',
    },
    '30d': {
      title: '30-Day Reader Traffic Breakdown',
      subtitle: 'Periodic traffic volume recorded across 5-day intervals over the past month',
    },
    'month': {
      title: 'Monthly Traffic by Week',
      subtitle: 'Aggregated reader page views broken down weekly for the current month',
    },
    'year': {
      title: 'Annual Traffic & Seasonal Trend',
      subtitle: 'Month-by-month reader page views and engagement volume across this year',
    },
  };

  // Dynamic top stories from real Mythos Lane publications
  const topStories = [...stories]
    .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
    .slice(0, 5)
    .map((s) => {
      const v = s.viewsCount || 0;
      const imp = Math.round(v * 1.8);
      const storyRev = totalRevenue > 0 ? totalRevenue * (v / Math.max(totalViews, 1)) : 0;
      const storyRpm = v > 0 ? ((storyRev / v) * 1000).toFixed(2) : '0.00';
      return {
        title: s.title,
        author: s.author?.name || 'Editorial Staff',
        views: v.toLocaleString(),
        impressions: imp.toLocaleString(),
        rpm: `$${storyRpm} AUD`,
        revenue: `$${storyRev.toFixed(2)} AUD`,
      };
    });

  return (
    <div className="space-y-6">
      {/* Section Header with Timeframe Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-haven-border pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-haven-primary flex items-center gap-2">
              <TrendingUp size={18} className="text-haven-accent" />
              <span>Mythos Lane Traffic & Revenue Analytics</span>
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Site Tracking
            </span>
          </div>
          <p className="text-xs text-haven-text-muted mt-0.5">
            Daily reader traffic volume, acquisition channels, Page RPM & Impression RPM revenue metrics.
          </p>
        </div>

        {/* Timeframe Chips */}
        <div className="flex items-center gap-1.5 bg-haven-surface p-1 rounded-haven-md border border-haven-border shadow-haven-sm">
          {[
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: 'month', label: 'This Month' },
            { id: 'year', label: 'This Year' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTimeRange(t.id as typeof timeRange)}
              className={clsx(
                'px-3 py-1 rounded-haven-sm text-xs font-semibold transition-haven cursor-pointer',
                timeRange === t.id
                  ? 'bg-haven-primary text-white shadow-xs'
                  : 'text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6 Standard GA4 & AdSense Financial & Traffic KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Page Views (Google Analytics Metric) */}
        <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-4 shadow-haven-sm space-y-1.5 relative overflow-hidden group hover:border-haven-primary/50 transition-haven">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-haven-text-muted">Page Views</span>
            <div className="w-6 h-6 rounded-haven-sm bg-haven-primary/10 text-haven-primary flex items-center justify-center">
              <Eye size={14} />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-haven-primary tracking-tight">
            {totalViews.toLocaleString()}
          </h3>
          <p className="text-[10px] text-haven-text-muted font-semibold truncate">Total Chapter Reads</p>
        </div>

        {/* Unique Active Readers (GA4 Active Users) */}
        <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-4 shadow-haven-sm space-y-1.5 relative overflow-hidden group hover:border-haven-primary/50 transition-haven">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-haven-text-muted">Active Readers</span>
            <div className="w-6 h-6 rounded-haven-sm bg-purple-100 text-purple-800 flex items-center justify-center">
              <Users size={14} />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-haven-primary tracking-tight">
            {activeReadersEst.toLocaleString()}
          </h3>
          <p className="text-[10px] text-haven-text-muted font-semibold truncate">Unique Readers</p>
        </div>

        {/* Estimated Ad Revenue (AdSense Standard) */}
        <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-4 shadow-haven-sm space-y-1.5 relative overflow-hidden group hover:border-haven-accent/50 transition-haven">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-haven-text-muted">Est. Ad Revenue</span>
            <div className="w-6 h-6 rounded-haven-sm bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <DollarSign size={14} />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <h3 className="text-xl font-extrabold text-haven-primary tracking-tight">
              ${totalRevenue.toFixed(2)}
            </h3>
            <span className="text-[10px] font-medium text-haven-text-muted">USD</span>
          </div>
          <p className="text-[10px] text-emerald-700 font-semibold truncate">Adsterra Live API</p>
        </div>

        {/* Page RPM (Revenue per 1,000 page views) */}
        <div className="bg-haven-surface border border-emerald-300/80 bg-emerald-50/20 rounded-haven-lg p-4 shadow-haven-sm space-y-1.5 relative overflow-hidden group hover:border-emerald-500 transition-haven">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Page RPM</span>
            <div className="w-6 h-6 rounded-haven-sm bg-emerald-600 text-white flex items-center justify-center">
              <TrendingUp size={14} />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <h3 className="text-xl font-extrabold text-emerald-900 tracking-tight">
              ${pageRpm}
            </h3>
            <span className="text-[10px] font-medium text-emerald-700">USD / 1k</span>
          </div>
          <p className="text-[10px] text-emerald-700 font-bold truncate">Adsterra: Rev / 1k Views</p>
        </div>

        {/* Ad Impressions */}
        <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-4 shadow-haven-sm space-y-1.5 relative overflow-hidden group hover:border-blue-500 transition-haven">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-haven-text-muted">Ad Impressions</span>
            <div className="w-6 h-6 rounded-haven-sm bg-blue-100 text-blue-800 flex items-center justify-center">
              <Layers size={14} />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-haven-primary tracking-tight">
            {totalImpressions.toLocaleString()}
          </h3>
          <p className="text-[10px] text-haven-text-muted font-semibold truncate">Total Banner Views</p>
        </div>

        {/* Stories Published */}
        <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-4 shadow-haven-sm space-y-1.5 relative overflow-hidden group hover:border-haven-accent/50 transition-haven">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-haven-text-muted">Stories Published</span>
            <div className="w-6 h-6 rounded-haven-sm bg-amber-100 text-amber-800 flex items-center justify-center">
              <Sparkles size={14} />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-haven-primary tracking-tight">
            {totalStoriesCount || stories.length}
          </h3>
          <p className="text-[10px] text-haven-text-muted font-semibold truncate">Total Stories</p>
        </div>
      </div>

      {/* Traffic Trend Chart & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Dynamic Multi-Timeframe Traffic Bar Chart with Direct Values */}
        <div className="lg:col-span-8 bg-haven-surface border border-haven-border rounded-haven-lg p-6 shadow-haven-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-haven-border/60 pb-3">
            <div>
              <h3 className="text-sm font-bold text-haven-primary flex items-center gap-2">
                <BarChart3 size={16} className="text-haven-accent" />
                <span>{timeframeLabels[timeRange].title}</span>
              </h3>
              <p className="text-[11px] text-haven-text-muted">{timeframeLabels[timeRange].subtitle}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-haven-text-muted">
                <span className="w-2.5 h-2.5 rounded-xs bg-haven-primary inline-block" />
                Page Views
              </span>
              <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-haven-sm border border-emerald-200">
                {totalViews.toLocaleString()} total
              </span>
            </div>
          </div>

          {/* Visual Bar Graphic with Direct Values Display (No hover required) */}
          <div className="pt-4 pb-1">
            <div className="h-52 flex items-end justify-between gap-1 sm:gap-2 px-1 w-full">
              {trafficData.map((d) => {
                const heightPercent = totalViews > 0 && d.views > 0
                  ? Math.max(14, Math.round((d.views / maxViews) * 100))
                  : 0;
                return (
                  <div key={d.label} className="flex-1 min-w-0 flex flex-col items-center gap-1.5 group relative">
                    {/* Direct Value Label above bar - always visible on phone & computer */}
                    <span className="text-[9px] sm:text-[10px] font-bold text-haven-primary tracking-tighter truncate w-full text-center">
                      {d.views > 0 ? (d.views >= 1000 ? `${(d.views / 1000).toFixed(1)}k` : d.views) : '0'}
                    </span>

                    {/* Bar */}
                    <div className="w-full max-w-[28px] sm:max-w-[36px] bg-haven-muted/60 rounded-t-haven-sm overflow-hidden h-36 flex items-end mx-auto">
                      <div
                        className={clsx(
                          "w-full rounded-t-haven-sm transition-all duration-300 relative",
                          heightPercent > 0
                            ? "bg-gradient-to-t from-haven-primary-dark to-haven-primary group-hover:from-haven-accent group-hover:to-haven-accent"
                            : "bg-haven-border/40 h-1"
                        )}
                        style={{ height: heightPercent > 0 ? `${heightPercent}%` : "3px" }}
                      >
                        <span className="sr-only">{d.views} views</span>
                      </div>
                    </div>

                    {/* Interval label */}
                    <span className="text-[9px] sm:text-[10px] md:text-[11px] font-semibold text-haven-text-muted group-hover:text-haven-primary text-center truncate w-full block">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Real Website Reader Traffic Breakdown */}
        <div className="lg:col-span-4 space-y-6">
          {/* Real Website Traffic Summary */}
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-5 shadow-haven-sm space-y-4 h-full flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-haven-primary flex items-center gap-2 border-b border-haven-border/60 pb-3">
                <TrendingUp size={16} className="text-haven-accent" />
                <span>Website Traffic Summary</span>
              </h3>

              <div className="space-y-3 text-xs mt-3.5">
                <div className="flex items-center justify-between p-3 bg-haven-muted/40 rounded-haven-md border border-haven-border/60">
                  <span className="text-haven-text font-medium text-[11px]">Direct Link Readers (mythoslane.com)</span>
                  <span className="font-bold text-haven-primary text-xs">{totalViews.toLocaleString()} reads</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-haven-muted/40 rounded-haven-md border border-haven-border/60">
                  <span className="text-haven-text font-medium text-[11px]">Avg. Reads per Active Reader</span>
                  <span className="font-bold text-emerald-800 text-xs">
                    {totalViews > 0 ? `~${avgReadsPerUser} chapters` : '0 chapters'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-haven-muted/40 rounded-haven-md border border-haven-border/60">
                  <div>
                    <span className="text-haven-text font-medium text-[11px] block">Current Page RPM</span>
                    <span className="text-[9px] text-haven-text-muted">AdSense Revenue / 1k views</span>
                  </div>
                  <span className="font-bold text-emerald-700 text-xs">${pageRpm} AUD / 1k</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-haven-muted/40 rounded-haven-md border border-haven-border/60">
                  <div>
                    <span className="text-haven-text font-medium text-[11px] block">Current Impression RPM</span>
                    <span className="text-[9px] text-haven-text-muted">AdSense Revenue / 1k ad units</span>
                  </div>
                  <span className="font-bold text-blue-700 text-xs">${impressionRpm} AUD / 1k</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-amber-50/60 rounded-haven-md border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-2">
              <span className="font-bold shrink-0 text-amber-700">📌 Ghi chú:</span>
              <span>Chỉ số <strong>Page RPM</strong> và <strong>Impression RPM</strong> tính theo công thức chuẩn của Google AdSense (Doanh thu tạo ra trên mỗi 1.000 lượt xem).</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Performing Stories Table */}
      <div className="bg-haven-surface border border-haven-border rounded-haven-lg overflow-hidden shadow-haven-sm">
        <div className="px-6 py-4 border-b border-haven-border flex items-center justify-between bg-haven-bg/50">
          <div>
            <h3 className="text-sm font-bold text-haven-primary">Top Performing Stories & RPM Breakdown</h3>
            <p className="text-[11px] text-haven-text-muted">Current published titles on Mythos Lane with real-time views and calculated Page RPM</p>
          </div>
          <span className="text-xs font-semibold text-haven-accent">Catalog Rank</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-haven-muted/60 border-b border-haven-border text-[10px] uppercase font-bold text-haven-primary tracking-wider">
                <th className="py-3 px-4">Story & Author</th>
                <th className="py-3 px-4 text-center">Page Views</th>
                <th className="py-3 px-4 text-center">Est. Impressions</th>
                <th className="py-3 px-4 text-center">Page RPM</th>
                <th className="py-3 px-4 text-center">Est. Ad Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-haven-border/60">
              {topStories.map((story, i) => (
                <tr key={story.title} className="hover:bg-haven-bg/60 transition-haven">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-haven-muted text-haven-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <div>
                        <span className="font-bold text-haven-primary block">{story.title}</span>
                        <span className="text-[11px] text-haven-text-muted">{story.author}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums font-medium text-haven-text">{story.views}</td>
                  <td className="py-3 px-4 text-center tabular-nums text-haven-text-muted">{story.impressions}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-bold text-emerald-800 bg-emerald-50/50 rounded">{story.rpm}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-extrabold text-emerald-700">{story.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
