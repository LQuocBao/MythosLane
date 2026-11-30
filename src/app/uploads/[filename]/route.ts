import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const UPLOAD_DIR =
  process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

const EXT_TO_MIME: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    const safeName = path.basename(filename);

    // Block path traversal or invalid characters
    if (!safeName || safeName !== filename || safeName.includes("..")) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const ext = path.extname(safeName).toLowerCase();
    const contentType = EXT_TO_MIME[ext];
    if (!contentType) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const filePath = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, safeName);
    const fileBuffer = await readFile(/*turbopackIgnore: true*/ filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
