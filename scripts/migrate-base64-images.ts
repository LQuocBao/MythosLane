/**
 * Migration script: Extracts all Base64 coverImage strings from PostgreSQL (Story & Series)
 * into real image files inside ./uploads/ (or UPLOAD_DIR) and updates DB records to "/uploads/<filename>".
 *
 * Usage on VPS:
 *   npx tsx scripts/migrate-base64-images.ts
 *
 * Safe to re-run (idempotent): skips records that already store URL paths.
 */
import { existsSync, readFileSync } from "fs";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

// Load .env manually without requiring external dotenv package
const envPath = path.join(process.cwd(), ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

import { prisma } from "../src/lib/prisma";

const UPLOAD_DIR =
  process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

const MIME_TO_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
};

async function saveBase64ToDisk(
  dataUrl: string,
  prefix: string,
  slug: string
): Promise<{ url: string; bytes: number } | null> {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;

  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime] || "jpg";
  const buffer = Buffer.from(match[2], "base64");

  const safeSlug = slug
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 40) || "item";
  const hash = crypto.createHash("md5").update(buffer).digest("hex").slice(0, 8);
  const filename = `${prefix}-${safeSlug}-${hash}.${ext}`;

  await writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return { url: `/uploads/${filename}`, bytes: buffer.byteLength };
}

async function main() {
  await mkdir(UPLOAD_DIR, { recursive: true });
  console.log(`Upload directory ready: ${UPLOAD_DIR}`);

  let totalMigrated = 0;
  let totalBytesFreed = 0;

  // 1. Migrate Stories in small batches to keep memory usage low on VPS
  const storyIds = await prisma.story.findMany({
    where: { coverImage: { startsWith: "data:image" } },
    select: { id: true },
  });

  console.log(`Found ${storyIds.length} stories with Base64 coverImage.`);

  for (let i = 0; i < storyIds.length; i++) {
    const story = await prisma.story.findUnique({
      where: { id: storyIds[i].id },
      select: { id: true, slug: true, coverImage: true },
    });
    if (!story || !story.coverImage.startsWith("data:image")) continue;

    const saved = await saveBase64ToDisk(story.coverImage, "story", story.slug);
    if (!saved) continue;

    await prisma.story.update({
      where: { id: story.id },
      data: { coverImage: saved.url },
    });

    totalMigrated++;
    totalBytesFreed += story.coverImage.length;
    console.log(
      `[${i + 1}/${storyIds.length}] Migrated story "${story.slug.slice(0, 45)}" -> ${saved.url} (${Math.round(saved.bytes / 1024)} KB)`
    );
  }

  // 2. Migrate Series
  const seriesIds = await prisma.series.findMany({
    where: { coverImage: { startsWith: "data:image" } },
    select: { id: true },
  });

  console.log(`Found ${seriesIds.length} series with Base64 coverImage.`);

  for (let i = 0; i < seriesIds.length; i++) {
    const item = await prisma.series.findUnique({
      where: { id: seriesIds[i].id },
      select: { id: true, slug: true, coverImage: true },
    });
    if (!item || !item.coverImage.startsWith("data:image")) continue;

    const saved = await saveBase64ToDisk(item.coverImage, "series", item.slug);
    if (!saved) continue;

    await prisma.series.update({
      where: { id: item.id },
      data: { coverImage: saved.url },
    });

    totalMigrated++;
    totalBytesFreed += item.coverImage.length;
    console.log(
      `[${i + 1}/${seriesIds.length}] Migrated series "${item.slug}" -> ${saved.url} (${Math.round(saved.bytes / 1024)} KB)`
    );
  }

  console.log("\n=== Migration Complete ===");
  console.log(`Total images extracted: ${totalMigrated}`);
  console.log(
    `Database Base64 payload freed: ${(totalBytesFreed / (1024 * 1024)).toFixed(2)} MB`
  );
}

main()
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
