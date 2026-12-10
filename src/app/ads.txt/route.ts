import { getAdSettingsFromDb } from "@/services/db/ads";

export const dynamic = "force-dynamic";

export async function GET() {
  let content = "google.com, pub-3708236911757638, DIRECT, f08c47fec0942fa0";

  try {
    const settings = await getAdSettingsFromDb();
    if (settings?.adsTxtContent && settings.adsTxtContent.trim() !== "") {
      content = settings.adsTxtContent.trim();
    }
  } catch (e) {
    console.warn("ads.txt route error:", e);
  }

  return new Response(content + "\n", {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
