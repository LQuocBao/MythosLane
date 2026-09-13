import { NextRequest, NextResponse } from "next/server";
import {
  getCommentsFromDb,
  createCommentInDb,
  updateCommentStatusInDb,
  deleteCommentFromDb,
} from "@/services/db/comments";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const storySlug = searchParams.get("storySlug") || undefined;
    const comments = await getCommentsFromDb(storySlug);
    return NextResponse.json({ success: true, comments });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.text || !body.storySlug) {
      return NextResponse.json({ success: false, error: "Text and storySlug are required" }, { status: 400 });
    }
    const created = await createCommentInDb(body);
    return NextResponse.json({ success: true, comment: created }, { status: 201 });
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
    await updateCommentStatusInDb(body.id, body.status);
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
    await deleteCommentFromDb(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
