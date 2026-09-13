import { NextRequest, NextResponse } from "next/server";
import {
  getSeriesByIdFromDb,
  getSeriesBySlugFromDb,
  updateSeriesInDb,
  deleteSeriesFromDb,
} from "@/services/db/series";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    let s = await getSeriesByIdFromDb(id);
    if (!s) s = await getSeriesBySlugFromDb(id);

    if (!s) {
      return NextResponse.json({ success: false, error: "Series not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, series: s });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = await updateSeriesInDb(id, body);
    return NextResponse.json({ success: true, series: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await deleteSeriesFromDb(id);
    return NextResponse.json({ success: true, message: "Series deleted" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
