import { NextRequest, NextResponse } from "next/server";
import { getAdSettingsFromDb, saveAdSettingsInDb } from "@/services/db/ads";

export async function GET() {
  try {
    const settings = await getAdSettingsFromDb();
    // Strip private API token before returning public ad settings
    const { adsterraApiToken: _token, ...publicSettings } = settings;
    return NextResponse.json(
      { success: true, settings: publicSettings },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load ad settings",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body || !Array.isArray(body.slots)) {
      return NextResponse.json(
        { success: false, error: "Invalid ad settings payload" },
        { status: 400 }
      );
    }
    const existing = await getAdSettingsFromDb();
    const updated = await saveAdSettingsInDb({
      ...body,
      adsterraApiToken: body.adsterraApiToken ?? existing.adsterraApiToken,
      monetagStats: body.monetagStats ?? existing.monetagStats,
    });
    const { adsterraApiToken: _token, ...publicSettings } = updated;
    return NextResponse.json({ success: true, settings: publicSettings });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to save ad settings",
      },
      { status: 500 }
    );
  }
}
