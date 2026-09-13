import { NextRequest, NextResponse } from "next/server";
import {
  getReportsFromDb,
  createReportInDb,
  updateReportStatusInDb,
  deleteReportFromDb,
} from "@/services/db/reports";

export async function GET() {
  try {
    const reports = await getReportsFromDb();
    return NextResponse.json({ success: true, reports });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.storySlug || !body.reason) {
      return NextResponse.json({ success: false, error: "storySlug and reason are required" }, { status: 400 });
    }
    const created = await createReportInDb(body);
    return NextResponse.json({ success: true, report: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.id || !body.status) {
      return NextResponse.json({ success: false, error: "ID and status are required" }, { status: 400 });
    }
    await updateReportStatusInDb(body.id, body.status);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "ID is required" }, { status: 400 });
    }
    await deleteReportFromDb(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
