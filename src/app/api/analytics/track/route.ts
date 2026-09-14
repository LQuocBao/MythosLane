import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { storyId, slug } = body || {};

    if (storyId) {
      const updated = await prisma.story.update({
        where: { id: storyId },
        data: { viewsCount: { increment: 1 } },
        select: { id: true, viewsCount: true },
      });
      return NextResponse.json({ success: true, viewsCount: updated.viewsCount });
    }

    if (slug) {
      const updated = await prisma.story.update({
        where: { slug },
        data: { viewsCount: { increment: 1 } },
        select: { id: true, viewsCount: true },
      });
      return NextResponse.json({ success: true, viewsCount: updated.viewsCount });
    }

    return NextResponse.json({ success: true, message: "Page view recorded" });
  } catch (error: any) {
    console.error("Analytics track error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to record page view" },
      { status: 500 }
    );
  }
}
