'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { getStoredSettings } from '@/lib/store';
import { fetchLiveAdSettings, mountAdHtml } from '@/lib/adClient';

export function AdScriptInjector() {
  const pathname = usePathname();

  useEffect(() => {
    // Never load any ad scripts (Popunder, SocialBar, Monetag, AdSense) on /admin portal pages
    if (pathname?.startsWith('/admin')) {
      const existingCustom = document.getElementById('custom-head-ads-script');
      if (existingCustom) existingCustom.remove();
      return;
    }

    let active = true;

    async function initScripts() {
      try {
        const adSettings = await fetchLiveAdSettings();
        const siteSettings = getStoredSettings();
        if (!active) return;

        // 1. Google AdSense script injection (if not already SSR rendered)
        if (adSettings?.adsenseClientId && adSettings.enableAutoAds) {
          const scriptId = 'google-adsense-script';
          if (
            !document.getElementById(scriptId) &&
            !document.querySelector('script[src*="adsbygoogle.js"]')
          ) {
            const script = document.createElement('script');
            script.id = scriptId;
            script.async = true;
            script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adSettings.adsenseClientId}`;
            script.crossOrigin = 'anonymous';
            document.head.appendChild(script);
          }
        }

        // 2. Custom global header script (Monetag / Adsterra / Adsconex / MGID / etc.)
        const customHtml = adSettings?.globalHeaderScript?.trim();
        if (customHtml) {
          // Skip injecting a duplicate AdSense or Monetag tag if already SSR rendered in <head>
          const isOnlyDefaultAdsense =
            customHtml.includes('ca-pub-3708236911757638') &&
            !customHtml.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[^>]*pagead2\.googlesyndication\.com[^>]*><\/script>/gi, '').trim();
          const hasMonetagInHead =
            customHtml.includes('quge5.com/88/tag.min.js') &&
            Boolean(document.querySelector('script[src*="quge5.com/88/tag.min.js"]'));

          if (!isOnlyDefaultAdsense && !hasMonetagInHead) {
            const customScriptId = 'custom-head-ads-script';
            if (!document.getElementById(customScriptId)) {
              const container = document.createElement('div');
              container.id = customScriptId;
              document.head.appendChild(container);
              mountAdHtml(container, customHtml);
            }
          }
        }

        // 3. Google Analytics GA4 tag injection
        if (siteSettings?.gaMeasurementId && siteSettings.gaMeasurementId.trim()) {
          const gaScriptId = 'google-analytics-gtag';
          if (!document.getElementById(gaScriptId)) {
            const gaId = siteSettings.gaMeasurementId.trim();
            const script = document.createElement('script');
            script.id = gaScriptId;
            script.async = true;
            script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
            document.head.appendChild(script);

            const inlineScript = document.createElement('script');
            inlineScript.id = 'google-analytics-gtag-inline';
            inlineScript.innerHTML = `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `;
            document.head.appendChild(inlineScript);
          }
        }
      } catch (e) {
        console.warn('AdScriptInjector error:', e);
      }
    }

    initScripts();
    return () => {
      active = false;
    };
  }, [pathname]);

  return null;
}
