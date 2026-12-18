import { NextRequest, NextResponse } from "next/server";
import {
  getStoryByIdFromDb,
  getStoryBySlugFromDb,
  updateStoryInDb,
  deleteStoryFromDb,
} from "@/services/db/stories";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    let story = await getStoryByIdFromDb(id);
    if (!story) {
      story = await getStoryBySlugFromDb(id);
    }

    if (!story) {
      return NextResponse.json(
        { success: false, error: "Story not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, story });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    if (
      body.coverImage !== undefined &&
      (typeof body.coverImage !== "string" || !body.coverImage.trim())
    ) {
      return NextResponse.json(
        { success: false, error: "Cover image is required" },
        { status: 400 }
      );
    }
    const updated = await updateStoryInDb(id, body);
    return NextResponse.json({ success: true, story: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await deleteStoryFromDb(id);
    return NextResponse.json({ success: true, message: "Story deleted" });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
