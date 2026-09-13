import { NextRequest, NextResponse } from "next/server";
import { getSettingsFromDb, saveSettingsInDb } from "@/services/db/settings";

export async function GET() {
  try {
    const settings = await getSettingsFromDb();
    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const updated = await saveSettingsInDb(body);
    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
