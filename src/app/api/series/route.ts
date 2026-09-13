import { NextRequest, NextResponse } from "next/server";
import { getSeriesListFromDb, createSeriesInDb } from "@/services/db/series";

export async function GET() {
  try {
    const list = await getSeriesListFromDb();
    return NextResponse.json({ success: true, series: list });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await createSeriesInDb(body);
    return NextResponse.json({ success: true, series: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
