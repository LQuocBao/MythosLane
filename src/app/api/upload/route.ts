import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR =
  process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

const MIME_TO_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
};

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let buffer: Buffer;
    let mimeType = "image/webp";
    let prefix = "img";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawPrefix = formData.get("prefix");
      if (typeof rawPrefix === "string" && rawPrefix.trim()) {
        prefix = rawPrefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "img";
      }

      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { success: false, error: "No image file provided" },
          { status: 400 }
        );
      }

      mimeType = file.type || "image/webp";
      const arrayBuf = await file.arrayBuffer();
      buffer = Buffer.from(arrayBuf);
    } else {
      const body = await request.json();
      const dataUrl: string = body?.dataUrl || "";
      if (typeof body?.prefix === "string" && body.prefix.trim()) {
        prefix = body.prefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "img";
      }

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json(
          { success: false, error: "Invalid image data URL" },
          { status: 400 }
        );
      }

      mimeType = match[1].toLowerCase();
      buffer = Buffer.from(match[2], "base64");
    }

    const ext = MIME_TO_EXT[mimeType];
    if (!ext) {
      return NextResponse.json(
        { success: false, error: `Unsupported image type: ${mimeType}` },
        { status: 400 }
      );
    }

    if (buffer.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: "Image exceeds 10 MB limit" },
        { status: 413 }
      );
    }

    const uniqueId = crypto.randomBytes(6).toString("hex");
    const filename = `${prefix}-${Date.now()}-${uniqueId}.${ext}`;

    try {
      await mkdir(UPLOAD_DIR, { recursive: true });
      await writeFile(path.join(UPLOAD_DIR, filename), buffer);
    } catch (fsErr: unknown) {
      const code = (fsErr as NodeJS.ErrnoException)?.code;
      // On read-only serverless platforms (e.g., Vercel), signal client to fall back cleanly
      if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
        return NextResponse.json({
          success: false,
          fallbackBase64: true,
          error: "Read-only filesystem",
        });
      }
      throw fsErr;
    }

    return NextResponse.json({
      success: true,
      url: `/uploads/${filename}`,
      sizeBytes: buffer.byteLength,
    });
  } catch (error: unknown) {
    console.error("Image upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Upload failed",
      },
      { status: 500 }
    );
  }
}
