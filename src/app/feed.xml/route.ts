import { getStoriesPaged } from "@/services/db/stories";
import { SITE_NAME, SITE_URL, SITE_DESCRIPTION } from "@/constants/seo";
import { canonicalUrl } from "@/services/seo";

export const revalidate = 3600;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(): Promise<Response> {
  let stories: Awaited<ReturnType<typeof getStoriesPaged>>["stories"] = [];
  try {
    const paged = await getStoriesPaged({ page: 1, limit: 50 });
    stories = paged.stories || [];
  } catch {
    stories = [];
  }

  const itemsXml = stories
    .map((story) => {
      const link = escapeXml(canonicalUrl(`/story/${story.slug}`));
      const pubDate = new Date(story.publishedIso);
      const validDate = Number.isNaN(pubDate.getTime())
        ? new Date().toUTCString()
        : pubDate.toUTCString();
      return `    <item>
      <title><![CDATA[${story.title}]]></title>
      <link>${link}</link>
      <description><![CDATA[${story.excerpt || ""}]]></description>
      <pubDate>${validDate}</pubDate>
      <guid>${link}</guid>
      <category><![CDATA[${story.category}]]></category>
      <author><![CDATA[${story.author?.name || "Mythos Lane Editorial"}]]></author>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[${SITE_NAME}]]></title>
    <link>${escapeXml(SITE_URL)}</link>
    <description><![CDATA[${SITE_DESCRIPTION}]]></description>
    <language>en-au</language>
    <atom:link href="${escapeXml(SITE_URL)}/feed.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}
