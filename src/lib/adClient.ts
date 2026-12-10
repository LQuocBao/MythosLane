import type { AdSettings } from "@/types/admin";

let cachedPromise: Promise<AdSettings | null> | null = null;
let cachedSettings: AdSettings | null = null;

/**
 * Fetches live AdSettings from /api/ads once per page load (deduplicated across slots).
 */
export function fetchLiveAdSettings(forceRefresh = false): Promise<AdSettings | null> {
  if (!forceRefresh && cachedSettings) {
    return Promise.resolve(cachedSettings);
  }
  if (!forceRefresh && cachedPromise) {
    return cachedPromise;
  }

  cachedPromise = fetch("/api/ads")
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data?.success && data.settings) {
        cachedSettings = data.settings as AdSettings;
        return cachedSettings;
      }
      return null;
    })
    .catch(() => null);

  return cachedPromise;
}

/**
 * Injects arbitrary ad HTML (including external & inline <script> tags)
 * into a target DOM element so third-party ad networks execute properly in React.
 */
export function mountAdHtml(container: HTMLElement, html: string): void {
  container.innerHTML = "";
  if (!html || !html.trim()) return;

  const temp = document.createElement("div");
  temp.innerHTML = html;

  Array.from(temp.childNodes).forEach((node) => {
    if (node.nodeName === "SCRIPT") {
      const orig = node as HTMLScriptElement;
      const script = document.createElement("script");
      Array.from(orig.attributes).forEach((attr) => {
        script.setAttribute(attr.name, attr.value);
      });
      if (orig.textContent) {
        script.textContent = orig.textContent;
      }
      container.appendChild(script);
    } else {
      container.appendChild(node.cloneNode(true));
    }
  });
}
