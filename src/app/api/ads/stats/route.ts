import { NextRequest, NextResponse } from "next/server";
import { getAdSettingsFromDb, saveAdSettingsInDb } from "@/services/db/ads";
import type { MonetagStatsSnapshot } from "@/types/admin";

const DEFAULT_ADSTERRA_TOKEN =
  process.env.ADSTERRA_API_KEY || "3cbca180f6e5d24877c8836c3ad8df80";

// Maps Adsterra Placement IDs to internal Admin slot IDs
const PLACEMENT_TO_SLOT: Record<number, { slotId: string; label: string }> = {
  32777921: { slotId: "slot-header", label: "728x90 Top Header" },
  32777920: { slotId: "slot-in-article", label: "300x250 In-Article" },
  32778561: { slotId: "slot-floating-sticky", label: "320x50 Sticky Bottom" },
  32777918: { slotId: "slot-between-chapters", label: "Native Banner" },
  32778562: { slotId: "slot-p1-banner", label: "468x60 After P1" },
  32778559: { slotId: "slot-sidebar-left", label: "160x600 Left Rail" },
  32778560: { slotId: "slot-sidebar-right", label: "160x300 Right Rail" },
  32777917: { slotId: "global-popunder", label: "Popunder" },
  32777923: { slotId: "global-socialbar", label: "Social Bar" },
};

interface AdsterraStatItem {
  placement?: number;
  date?: string;
  impression?: number;
  clicks?: number;
  ctr?: number;
  cpm?: number;
  revenue?: number;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const daysParam = Number(searchParams.get("days") || "30");
    const days = Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 365 ? daysParam : 30;

    const settings = await getAdSettingsFromDb();
    const apiToken = settings.adsterraApiToken?.trim() || DEFAULT_ADSTERRA_TOKEN;

    const finishDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - (days - 1) * 86400000)
      .toISOString()
      .slice(0, 10);

    let adsterraPlacements: Array<{
      placementId: number;
      slotId: string;
      label: string;
      impressions: number;
      clicks: number;
      ctr: number;
      cpm: number;
      revenue: number;
    }> = [];
    let adsterraDaily: Array<{
      date: string;
      impressions: number;
      clicks: number;
      revenue: number;
    }> = [];
    let adsterraError: string | null = null;
    let lastUpdated: string | null = null;

    if (apiToken) {
      try {
        const [placementRes, dailyRes] = await Promise.all([
          fetch(
            `https://api3.adsterratools.com/publisher/stats.json?start_date=${startDate}&finish_date=${finishDate}&group_by=placement`,
            {
              headers: { "X-API-Key": apiToken },
              next: { revalidate: 60 },
            }
          ),
          fetch(
            `https://api3.adsterratools.com/publisher/stats.json?start_date=${startDate}&finish_date=${finishDate}&group_by=date`,
            {
              headers: { "X-API-Key": apiToken },
              next: { revalidate: 60 },
            }
          ),
        ]);

        if (placementRes.ok) {
          const placementJson = await placementRes.json();
          lastUpdated = placementJson.dbLastUpdateTime || null;
          const items: AdsterraStatItem[] = placementJson.items || [];
          adsterraPlacements = items.map((item) => {
            const pid = Number(item.placement || 0);
            const mapped = PLACEMENT_TO_SLOT[pid];
            return {
              placementId: pid,
              slotId: mapped?.slotId || `placement-${pid}`,
              label: mapped?.label || `Placement ${pid}`,
              impressions: Number(item.impression || 0),
              clicks: Number(item.clicks || 0),
              ctr: Number(item.ctr || 0),
              cpm: Number(item.cpm || 0),
              revenue: Number(item.revenue || 0),
            };
          });
        } else {
          adsterraError = `Adsterra API returned HTTP ${placementRes.status}`;
        }

        if (dailyRes.ok) {
          const dailyJson = await dailyRes.json();
          const items: AdsterraStatItem[] = dailyJson.items || [];
          adsterraDaily = items.map((item) => ({
            date: String(item.date || ""),
            impressions: Number(item.impression || 0),
            clicks: Number(item.clicks || 0),
            revenue: Number(item.revenue || 0),
          }));
        }
      } catch (err) {
        adsterraError =
          err instanceof Error ? err.message : "Failed to connect to Adsterra API";
      }
    }

    const adsterraTotals = adsterraPlacements.reduce(
      (acc, p) => {
        acc.impressions += p.impressions;
        acc.clicks += p.clicks;
        acc.revenue += p.revenue;
        return acc;
      },
      { impressions: 0, clicks: 0, revenue: 0 }
    );

    const monetag: MonetagStatsSnapshot = settings.monetagStats || {
      impressions: 0,
      clicks: 0,
      revenue: 0,
      updatedAt: "",
      source: "manual",
    };

    const totalImpressions = adsterraTotals.impressions + (monetag.impressions || 0);
    const totalClicks = adsterraTotals.clicks + (monetag.clicks || 0);
    const totalRevenue =
      Math.round((adsterraTotals.revenue + (monetag.revenue || 0)) * 1000) / 1000;
    const avgCtr =
      totalImpressions > 0
        ? Math.round((totalClicks / totalImpressions) * 10000) / 100
        : 0;

    return NextResponse.json({
      success: true,
      range: { startDate, finishDate, days },
      adsterra: {
        connected: Boolean(apiToken && !adsterraError),
        error: adsterraError,
        lastUpdated,
        ...adsterraTotals,
        revenue: Math.round(adsterraTotals.revenue * 1000) / 1000,
        placements: adsterraPlacements,
        daily: adsterraDaily,
      },
      monetag,
      combined: {
        impressions: totalImpressions,
        clicks: totalClicks,
        ctr: avgCtr,
        revenue: totalRevenue,
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load ad stats",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const settings = await getAdSettingsFromDb();

    const updated = { ...settings };

    if (typeof body.adsterraApiToken === "string") {
      updated.adsterraApiToken = body.adsterraApiToken.trim();
    }

    if (body.monetagStats) {
      updated.monetagStats = {
        impressions: Math.max(0, Number(body.monetagStats.impressions || 0)),
        clicks: Math.max(0, Number(body.monetagStats.clicks || 0)),
        revenue: Math.max(0, Number(body.monetagStats.revenue || 0)),
        updatedAt: new Date().toISOString(),
        source: body.monetagStats.source === "csv" ? "csv" : "manual",
      };
    }

    await saveAdSettingsInDb(updated);
    return NextResponse.json({
      success: true,
      monetag: updated.monetagStats,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update ad stats",
      },
      { status: 500 }
    );
  }
}
