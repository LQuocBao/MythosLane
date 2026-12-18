import { NextRequest, NextResponse } from "next/server";
import { getStoriesPaged, createStoryInDb } from "@/services/db/stories";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const category = searchParams.get("category") || undefined;
    const search = searchParams.get("search") || undefined;

    const result = await getStoriesPaged({
      page,
      limit,
      categorySlug: category,
      search,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("Failed to fetch stories from DB:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch stories" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.title || !body.categorySlug) {
      return NextResponse.json(
        { success: false, error: "Title and Category are required" },
        { status: 400 }
      );
    }

    if (typeof body.coverImage !== "string" || !body.coverImage.trim()) {
      return NextResponse.json(
        { success: false, error: "Cover image is required" },
        { status: 400 }
      );
    }

    const story = await createStoryInDb(body);
    return NextResponse.json({ success: true, story }, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create story in DB:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create story" },
      { status: 500 }
    );
  }
}
