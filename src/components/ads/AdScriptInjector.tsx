'use client';

import { useEffect } from 'react';
import { getStoredAdSettings, getStoredSettings } from '@/lib/store';

export function AdScriptInjector() {
  useEffect(() => {
    try {
      const adSettings = getStoredAdSettings();
      const siteSettings = getStoredSettings();

      // 1. Google AdSense script injection
      if (adSettings && adSettings.adsenseClientId && adSettings.enableAutoAds) {
        const scriptId = 'google-adsense-script';
        if (!document.getElementById(scriptId) && !document.querySelector('script[src*="adsbygoogle.js"]')) {
          const script = document.createElement('script');
          script.id = scriptId;
          script.async = true;
          script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adSettings.adsenseClientId}`;
          script.crossOrigin = 'anonymous';
          document.head.appendChild(script);
        }
      }

      // 2. Custom header script injection if provided
      if (adSettings && adSettings.globalHeaderScript && adSettings.globalHeaderScript.trim()) {
        const customScriptId = 'custom-head-ads-script';
        if (!document.getElementById(customScriptId)) {
          const container = document.createElement('div');
          container.id = customScriptId;
          container.innerHTML = adSettings.globalHeaderScript;
          document.head.appendChild(container);
        }
      }

      // 3. Google Analytics GA4 tag injection
      if (siteSettings && siteSettings.gaMeasurementId && siteSettings.gaMeasurementId.trim()) {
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
  }, []);

  return null;
}
