"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  getStoredAdSettings,
  saveAdSettings,
  toggleAdSlot,
} from "@/lib/store";
import { AdSettings, AdSlotConfig } from "@/types/admin";
import {
  Megaphone,
  DollarSign,
  TrendingUp,
  Settings,
  Layers,
  Code,
  CheckCircle2,
  AlertCircle,
  Eye,
  MousePointerClick,
  Sparkles,
  Save,
  HelpCircle,
  Smartphone,
  Monitor,
  ToggleLeft,
  ToggleRight,
  FileCode,
  ExternalLink,
  RefreshCw,
  Upload,
} from "lucide-react";
import clsx from "clsx";

interface LivePlacementStat {
  placementId: number;
  slotId: string;
  label: string;
  impressions: number;
  clicks: number;
  ctr: number;
  cpm: number;
  revenue: number;
}

interface LiveStatsResponse {
  adsterra: {
    connected: boolean;
    error: string | null;
    lastUpdated: string | null;
    impressions: number;
    clicks: number;
    revenue: number;
    placements: LivePlacementStat[];
  };
  monetag: {
    impressions: number;
    clicks: number;
    revenue: number;
    updatedAt: string;
    source: "csv" | "manual";
  };
  combined: {
    impressions: number;
    clicks: number;
    ctr: number;
    revenue: number;
  };
}

function parseMonetagCsv(csvText: string): { impressions: number; clicks: number; revenue: number } | null {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const sep = lines[0].includes(";") ? ";" : ",";
  const splitRow = (row: string) =>
    row.split(sep).map((cell) => cell.replace(/^"|"$/g, "").trim());

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const impIdx = headers.findIndex((h) => h.includes("impression"));
  const clickIdx = headers.findIndex((h) => h.includes("click"));
  const revIdx = headers.findIndex(
    (h) => h.includes("profit") || h.includes("revenue") || h.includes("earning") || h.includes("money")
  );

  if (impIdx === -1 && revIdx === -1) return null;

  let impressions = 0;
  let clicks = 0;
  let revenue = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    if (cols.length < 2) continue;
    // Skip summary/total row if present to avoid double counting
    if (cols[0].toLowerCase().includes("total")) continue;

    if (impIdx !== -1) {
      const val = Number(cols[impIdx].replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(val)) impressions += val;
    }
    if (clickIdx !== -1) {
      const val = Number(cols[clickIdx].replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(val)) clicks += val;
    }
    if (revIdx !== -1) {
      const val = Number(cols[revIdx].replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(val)) revenue += val;
    }
  }

  return {
    impressions: Math.round(impressions),
    clicks: Math.round(clicks),
    revenue: Math.round(revenue * 1000) / 1000,
  };
}

export default function AdminAdsPage() {
  const [adSettings, setAdSettings] = useState<AdSettings | null>(() => {
    if (typeof window !== "undefined") {
      return getStoredAdSettings();
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<"slots" | "networks" | "adstxt">("slots");
  const [editingSlot, setEditingSlot] = useState<AdSlotConfig | null>(null);
  const [saved, setSaved] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [monetagImp, setMonetagImp] = useState("0");
  const [monetagClicks, setMonetagClicks] = useState("0");
  const [monetagRev, setMonetagRev] = useState("0");
  const [monetagSaving, setMonetagSaving] = useState(false);

  const loadLiveStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/ads/stats?days=30");
      if (res.ok) {
        const data = await res.json();
        if (data?.success) {
          setLiveStats(data);
          if (data.monetag) {
            setMonetagImp(String(data.monetag.impressions || 0));
            setMonetagClicks(String(data.monetag.clicks || 0));
            setMonetagRev(String(data.monetag.revenue || 0));
          }
        }
      }
    } catch {
      // ignore network errors
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    fetch("/api/ads")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.settings) {
          setAdSettings(data.settings);
          saveAdSettings(data.settings);
        } else {
          setAdSettings(getStoredAdSettings());
        }
      })
      .catch(() => {
        setAdSettings(getStoredAdSettings());
      });
    loadLiveStats();
  }, []);

  if (!adSettings) {
    return (
      <AdminLayout title="Advertising Management" subtitle="Loading configurations...">
        <div className="p-8 text-center text-xs text-haven-text-muted">
          Loading advertising settings...
        </div>
      </AdminLayout>
    );
  }

  const persistAdSettingsToDb = async (updated: AdSettings) => {
    saveAdSettings(updated);
    try {
      await fetch("/api/ads", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
    } catch (err) {
      console.warn("Failed to persist ad settings to DB:", err);
    }
  };

  const handleToggleSlot = (slotId: string, currentStatus: boolean) => {
    const updated = toggleAdSlot(slotId, !currentStatus);
    setAdSettings(updated);
    persistAdSettingsToDb(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSaveAll = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (adSettings) {
      persistAdSettingsToDb(adSettings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const handleSaveSlotEdit = (updatedSlot: AdSlotConfig) => {
    const updatedSlots = adSettings.slots.map((s) =>
      s.id === updatedSlot.id ? updatedSlot : s
    );
    const updated: AdSettings = { ...adSettings, slots: updatedSlots };
    setAdSettings(updated);
    persistAdSettingsToDb(updated);
    setEditingSlot(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSaveMonetagStats = async (
    stats: { impressions: number; clicks: number; revenue: number; source: "csv" | "manual" }
  ) => {
    setMonetagSaving(true);
    try {
      const res = await fetch("/api/ads/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monetagStats: stats }),
      });
      if (res.ok) {
        await loadLiveStats();
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } finally {
      setMonetagSaving(false);
    }
  };

  const handleMonetagCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseMonetagCsv(text);
    if (parsed) {
      setMonetagImp(String(parsed.impressions));
      setMonetagClicks(String(parsed.clicks));
      setMonetagRev(String(parsed.revenue));
      await handleSaveMonetagStats({ ...parsed, source: "csv" });
    } else {
      alert("Could not recognize Impressions/Profit columns in this CSV file. Please enter the numbers manually.");
    }
    e.target.value = "";
  };

  // Live combined totals from Adsterra API + Monetag snapshot
  const totalRevenue = liveStats?.combined.revenue ?? 0;
  const totalImpressions = liveStats?.combined.impressions ?? 0;
  const totalClicks = liveStats?.combined.clicks ?? 0;
  const averageCtr = (liveStats?.combined.ctr ?? 0).toFixed(2);
  const activeSlotsCount = adSettings.slots.filter((s) => s.enabled).length;

  return (
    <AdminLayout
      title="Advertising & Monetisation Manager"
      subtitle="Control ad unit placements, Google AdSense integration, automated story injection, and track traffic revenue."
    >
      <div className="space-y-6">
        {/* Top Summary Notification */}
        {saved && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-haven-md flex items-center justify-between text-xs text-emerald-800 font-semibold animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span>Advertising configurations updated & synced across public story reader!</span>
            </div>
          </div>
        )}

        {/* 4 Financial & Inventory KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-5 shadow-haven-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-haven-text-muted">Total Ad Revenue</span>
              <div className="w-7 h-7 rounded-haven-sm bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <DollarSign size={16} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-haven-primary tracking-tight">
              ${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} <span className="text-xs font-normal text-haven-text-muted">USD</span>
            </p>
            <p className="text-[11px] text-emerald-700 font-medium">
              Adsterra: ${(liveStats?.adsterra.revenue ?? 0).toFixed(3)} • Monetag: ${(liveStats?.monetag.revenue ?? 0).toFixed(3)}
            </p>
          </div>

          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-5 shadow-haven-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-haven-text-muted">Total Impressions</span>
              <div className="w-7 h-7 rounded-haven-sm bg-haven-primary/10 text-haven-primary flex items-center justify-center">
                <Eye size={16} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-haven-primary tracking-tight">
              {totalImpressions.toLocaleString()}
            </p>
            <p className="text-[11px] text-haven-text-muted font-medium">Ad unit views delivered to readers</p>
          </div>

          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-5 shadow-haven-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-haven-text-muted">Average CTR</span>
              <div className="w-7 h-7 rounded-haven-sm bg-blue-50 text-blue-700 flex items-center justify-center">
                <MousePointerClick size={16} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-haven-primary tracking-tight">
              {averageCtr}%
            </p>
            <p className="text-[11px] text-haven-text-muted font-medium">{totalClicks.toLocaleString()} total verified clicks</p>
          </div>

          <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-5 shadow-haven-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-haven-text-muted">Active Placements</span>
              <div className="w-7 h-7 rounded-haven-sm bg-purple-50 text-purple-700 flex items-center justify-center">
                <Layers size={16} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-haven-primary tracking-tight">
              {activeSlotsCount} / {adSettings.slots.length}
            </p>
            <p className="text-[11px] text-haven-text-muted font-medium">Ad slots currently live on website</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-haven-border pb-2">
          <button
            type="button"
            onClick={() => setActiveTab("slots")}
            className={clsx(
              "px-4 py-2 text-xs font-bold rounded-haven-md transition-haven flex items-center gap-2 cursor-pointer",
              activeTab === "slots"
                ? "bg-haven-primary text-white shadow-haven-xs"
                : "text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted"
            )}
          >
            <Layers size={15} />
            <span>Ad Units & Placements ({adSettings.slots.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("networks")}
            className={clsx(
              "px-4 py-2 text-xs font-bold rounded-haven-md transition-haven flex items-center gap-2 cursor-pointer",
              activeTab === "networks"
                ? "bg-haven-primary text-white shadow-haven-xs"
                : "text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted"
            )}
          >
            <Code size={15} />
            <span>Google AdSense & Header Scripts</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("adstxt")}
            className={clsx(
              "px-4 py-2 text-xs font-bold rounded-haven-md transition-haven flex items-center gap-2 cursor-pointer",
              activeTab === "adstxt"
                ? "bg-haven-primary text-white shadow-haven-xs"
                : "text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted"
            )}
          >
            <FileCode size={15} />
            <span>ads.txt File Manager</span>
          </button>
        </div>

        {/* TAB 1: Ad Slots Controller */}
        {activeTab === "slots" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-haven-primary">Monetisation Inventory & Ad Slots</h3>
                <p className="text-xs text-haven-text-muted">
                  Live stats synced from Adsterra API ({liveStats?.adsterra.connected ? "Connected" : "Offline"}) • {liveStats?.adsterra.lastUpdated ? `Updated: ${liveStats.adsterra.lastUpdated}` : "Real-time 30-day window"}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadLiveStats}
                disabled={statsLoading}
                className="flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw size={14} className={statsLoading ? "animate-spin" : ""} />
                <span>{statsLoading ? "Syncing..." : "Sync Live Stats"}</span>
              </Button>
            </div>

            {/* Monetag Revenue Tracker (CSV Import or Quick Update) */}
            <div className="bg-haven-surface border border-haven-border rounded-haven-lg p-4 shadow-haven-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-haven-primary uppercase tracking-wider flex items-center gap-2">
                    <span>Monetag Revenue Tracker</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 normal-case">
                      CSV Import / Quick Sync
                    </span>
                  </h4>
                  <p className="text-[11px] text-haven-text-muted mt-0.5">
                    Monetag Free does not provide a live API. Export CSV from Monetag Statistics or enter totals below to combine with Adsterra API revenue.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-haven-md border border-haven-border bg-haven-muted hover:bg-haven-muted/80 text-xs font-bold text-haven-primary cursor-pointer shrink-0">
                  <Upload size={13} />
                  <span>Import Monetag CSV</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleMonetagCsvUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-haven-text-muted mb-1">
                    Monetag Impressions
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={monetagImp}
                    onChange={(e) => setMonetagImp(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-haven-md border border-haven-border bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-haven-text-muted mb-1">
                    Monetag Clicks
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={monetagClicks}
                    onChange={(e) => setMonetagClicks(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-haven-md border border-haven-border bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-haven-text-muted mb-1">
                    Monetag Profit ($ USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={monetagRev}
                    onChange={(e) => setMonetagRev(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-haven-md border border-haven-border bg-white"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={monetagSaving}
                  onClick={() =>
                    handleSaveMonetagStats({
                      impressions: Number(monetagImp) || 0,
                      clicks: Number(monetagClicks) || 0,
                      revenue: Number(monetagRev) || 0,
                      source: "manual",
                    })
                  }
                  className="cursor-pointer py-2"
                >
                  <Save size={13} />
                  <span>{monetagSaving ? "Saving..." : "Save Monetag"}</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {adSettings.slots.map((slot) => {
                const livePlacement = liveStats?.adsterra.placements.find(
                  (p) => p.slotId === slot.id
                );
                const slotImpressions = livePlacement?.impressions ?? slot.impressions ?? 0;
                const slotClicks = livePlacement?.clicks ?? slot.clicks ?? 0;
                const slotRevenue = livePlacement?.revenue ?? slot.revenue ?? 0;

                const ctr = slotImpressions > 0 && slotClicks > 0
                  ? ((slotClicks / slotImpressions) * 100).toFixed(2)
                  : "0.00";

                const slotRpm = slotImpressions > 0 && slotRevenue > 0
                  ? ((slotRevenue / slotImpressions) * 1000).toFixed(2)
                  : "0.00";

                return (
                  <div
                    key={slot.id}
                    className={clsx(
                      "bg-haven-surface border rounded-haven-lg p-5 shadow-haven-sm transition-haven",
                      slot.enabled
                        ? "border-haven-border hover:border-haven-primary/40"
                        : "border-haven-border/50 opacity-70 bg-haven-muted/20"
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={clsx(
                              "w-2.5 h-2.5 rounded-full inline-block",
                              slot.enabled ? "bg-emerald-500 animate-pulse" : "bg-neutral-400"
                            )}
                          />
                          <h4 className="text-sm font-bold text-haven-primary">
                            {slot.name}
                          </h4>
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-haven-muted text-haven-text-muted border border-haven-border">
                            {slot.format || "Responsive"}
                          </span>
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-haven-primary/10 text-haven-primary">
                            {slot.type.replace("_", " ")}
                          </span>
                        </div>
                        <p className="text-xs text-haven-text-muted">
                          Placement: <strong className="text-haven-text font-semibold">{slot.placement}</strong>
                          {slot.frequencyParagraphs && (
                            <span> • Frequency: every {slot.frequencyParagraphs} story parts</span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Metrics pill */}
                        <div className="hidden md:flex items-center gap-4 bg-haven-muted/50 px-3.5 py-1.5 rounded-haven-md border border-haven-border/60 text-xs">
                          <div>
                            <span className="text-[10px] text-haven-text-muted block">Impressions</span>
                            <span className="font-bold text-haven-primary">{slotImpressions.toLocaleString()}</span>
                          </div>
                          <div className="w-[1px] h-6 bg-haven-border" />
                          <div>
                            <span className="text-[10px] text-haven-text-muted block">CTR</span>
                            <span className="font-bold text-haven-primary">{ctr}%</span>
                          </div>
                          <div className="w-[1px] h-6 bg-haven-border" />
                          <div>
                            <span className="text-[10px] text-haven-text-muted block">Slot RPM</span>
                            <span className="font-bold text-emerald-800">${slotRpm}</span>
                          </div>
                          <div className="w-[1px] h-6 bg-haven-border" />
                          <div>
                            <span className="text-[10px] text-haven-text-muted block">Revenue</span>
                            <span className="font-bold text-emerald-700">${slotRevenue.toFixed(3)}</span>
                          </div>
                        </div>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => setEditingSlot(slot)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-haven-md bg-haven-muted border border-haven-border hover:bg-haven-border/50 text-haven-text transition-haven cursor-pointer"
                        >
                          Configure
                        </button>

                        {/* Fast Toggle Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleSlot(slot.id, slot.enabled)}
                          className={clsx(
                            "px-3.5 py-1.5 text-xs font-bold rounded-haven-md transition-haven flex items-center gap-1.5 cursor-pointer",
                            slot.enabled
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "bg-neutral-200 text-neutral-700 hover:bg-neutral-300"
                          )}
                        >
                          {slot.enabled ? "Active" : "Disabled"}
                        </button>
                      </div>
                    </div>

                    {/* Quick Code Preview if configured */}
                    {slot.customHtml && (
                      <div className="mt-3 pt-3 border-t border-haven-border/50 text-[11px] text-haven-text-muted font-mono bg-haven-muted/40 p-2 rounded truncate">
                        {slot.customHtml}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Google AdSense & Header Scripts */}
        {activeTab === "networks" && (
          <form onSubmit={handleSaveAll} className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 shadow-haven-sm space-y-6 max-w-4xl">
            <div>
              <h3 className="text-sm font-bold text-haven-primary flex items-center gap-2">
                <Code size={16} className="text-haven-accent" />
                <span>Google AdSense & Global Header Script Integration</span>
              </h3>
              <p className="text-xs text-haven-text-muted mt-0.5">
                Automatically serves programmatic advertisements across all published stories, reader chapters, and blog feeds.
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-haven-border/60">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-haven-primary">
                  Google AdSense Publisher Client ID
                </label>
                <Input
                  placeholder="e.g. ca-pub-9281726481029384"
                  value={adSettings.adsenseClientId}
                  onChange={(e) =>
                    setAdSettings({ ...adSettings, adsenseClientId: e.target.value })
                  }
                />
                <p className="text-[11px] text-haven-text-muted">
                  Found in your Google AdSense dashboard under Account &gt; Settings &gt; Publisher ID.
                </p>
              </div>

              {/* Auto Ads Toggle */}
              <div className="flex items-center justify-between p-4 bg-haven-muted/40 rounded-haven-md border border-haven-border/80">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-haven-primary">Google Auto Ads</h4>
                  <p className="text-[11px] text-haven-text-muted">
                    Let Google machine learning automatically place ads where they perform best on the reader page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAdSettings({
                      ...adSettings,
                      enableAutoAds: !adSettings.enableAutoAds,
                    })
                  }
                  className={clsx(
                    "px-4 py-1.5 rounded-haven-md text-xs font-bold cursor-pointer transition-haven",
                    adSettings.enableAutoAds
                      ? "bg-emerald-600 text-white"
                      : "bg-neutral-200 text-neutral-700"
                  )}
                >
                  {adSettings.enableAutoAds ? "Auto Ads ON" : "Auto Ads OFF"}
                </button>
              </div>

              {/* Global Header Script Injection */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-haven-primary">
                  Header Script Injection (Google Tag / Ezoic / Mediavine / Custom Script)
                </label>
                <textarea
                  rows={6}
                  value={adSettings.globalHeaderScript}
                  onChange={(e) =>
                    setAdSettings({
                      ...adSettings,
                      globalHeaderScript: e.target.value,
                    })
                  }
                  placeholder="<script async src='https://pagead2.googlesyndication.com/...'></script>"
                  className="w-full font-mono text-xs p-3 bg-haven-muted/30 border border-haven-border rounded-haven-md text-haven-text focus:outline-none focus:border-haven-primary focus:bg-white"
                />
                <p className="text-[11px] text-haven-text-muted">
                  Injected into the &lt;head&gt; tag of public reading and catalog pages.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-haven-border flex items-center justify-end">
              <Button type="submit" size="sm" className="flex items-center gap-1.5 cursor-pointer">
                <Save size={14} />
                <span>Save Network Settings</span>
              </Button>
            </div>
          </form>
        )}

        {/* TAB 3: ads.txt File Manager */}
        {activeTab === "adstxt" && (
          <form onSubmit={handleSaveAll} className="bg-haven-surface border border-haven-border rounded-haven-lg p-6 shadow-haven-sm space-y-6 max-w-4xl">
            <div>
              <h3 className="text-sm font-bold text-haven-primary flex items-center gap-2">
                <FileCode size={16} className="text-haven-accent" />
                <span>IAB Authorised Digital Sellers (ads.txt)</span>
              </h3>
              <p className="text-xs text-haven-text-muted mt-0.5">
                Required by Google AdSense and programmatic networks to prevent counterfeit ad inventory. Accessible publicly at <code className="bg-haven-muted px-1.5 py-0.5 rounded text-haven-primary font-mono text-[11px]">/ads.txt</code>.
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-haven-border/60">
              <label className="block text-xs font-bold text-haven-primary">
                ads.txt Content
              </label>
              <textarea
                rows={8}
                value={adSettings.adsTxtContent}
                onChange={(e) =>
                  setAdSettings({ ...adSettings, adsTxtContent: e.target.value })
                }
                placeholder="google.com, pub-9281726481029384, DIRECT, f08c47fec0942fa0"
                className="w-full font-mono text-xs p-3.5 bg-haven-muted/30 border border-haven-border rounded-haven-md text-haven-text focus:outline-none focus:border-haven-primary focus:bg-white leading-relaxed"
              />
              <p className="text-[11px] text-haven-text-muted">
                Each line should contain: &lt;Field #1: Exchange domain&gt;, &lt;Field #2: Publisher Account ID&gt;, &lt;Field #3: Relationship (DIRECT/RESELLER)&gt;, &lt;Field #4: Certification Authority ID&gt;.
              </p>
            </div>

            <div className="pt-4 border-t border-haven-border flex items-center justify-between">
              <a
                href="/ads.txt"
                target="_blank"
                className="text-xs text-haven-primary hover:text-haven-accent font-semibold flex items-center gap-1.5"
              >
                <span>Preview live /ads.txt</span>
                <ExternalLink size={13} />
              </a>
              <Button type="submit" size="sm" className="flex items-center gap-1.5 cursor-pointer">
                <Save size={14} />
                <span>Save ads.txt Records</span>
              </Button>
            </div>
          </form>
        )}

        {/* Configure Modal for a Specific Ad Slot */}
        {editingSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-haven-primary-dark/60 backdrop-blur-xs animate-fadeIn">
            <div className="bg-haven-surface border border-haven-border rounded-haven-xl shadow-haven-lg max-w-lg w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-haven-border pb-3">
                <h3 className="text-sm font-bold text-haven-primary">
                  Configure Slot: {editingSlot.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="text-haven-text-muted hover:text-haven-primary text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-haven-primary block mb-1">Slot Name</label>
                  <Input
                    value={editingSlot.name}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, name: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="font-bold text-haven-primary block mb-1">Ad Unit Type</label>
                  <select
                    value={editingSlot.type}
                    onChange={(e) =>
                      setEditingSlot({
                        ...editingSlot,
                        type: e.target.value as AdSlotConfig["type"],
                      })
                    }
                    className="w-full p-2 bg-haven-muted border border-haven-border rounded-haven-md text-xs text-haven-text"
                  >
                    <option value="custom_html">Custom HTML / Script Banner</option>
                    <option value="adsense">Google AdSense Responsive Unit</option>
                    <option value="shopping_feed">Interactive Shopping / Book Recommendations</option>
                    <option value="native_sponsor">Native Sponsored Fiction Story</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-haven-primary block mb-1">Custom Ad HTML / Script Code</label>
                  <textarea
                    rows={4}
                    value={editingSlot.customHtml || ""}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, customHtml: e.target.value })
                    }
                    placeholder="<ins class='adsbygoogle' ...></ins>"
                    className="w-full font-mono text-xs p-2.5 bg-haven-muted/40 border border-haven-border rounded-haven-md text-haven-text"
                  />
                </div>

                {editingSlot.placement === "in_article" && (
                  <div>
                    <label className="font-bold text-haven-primary block mb-1">
                      Injection Frequency (Parts interval)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={editingSlot.frequencyParagraphs || 2}
                      onChange={(e) =>
                        setEditingSlot({
                          ...editingSlot,
                          frequencyParagraphs: parseInt(e.target.value) || 2,
                        })
                      }
                      className="w-24 p-2 bg-haven-muted border border-haven-border rounded-haven-md text-xs"
                    />
                    <span className="ml-2 text-haven-text-muted">Insert after every N parts</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-haven-border flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-3 py-1.5 text-xs text-haven-text-muted hover:text-haven-primary"
                >
                  Cancel
                </button>
                <Button
                  size="sm"
                  onClick={() => handleSaveSlotEdit(editingSlot)}
                  className="cursor-pointer"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
