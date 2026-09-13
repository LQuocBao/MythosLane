'use client';

import { useEffect } from 'react';
import { getStoredAdSettings } from '@/lib/store';

export function AdScriptInjector() {
  useEffect(() => {
    try {
      const settings = getStoredAdSettings();
      if (!settings) return;

      // 1. Google AdSense script injection
      if (settings.adsenseClientId && settings.enableAutoAds) {
        const scriptId = 'google-adsense-script';
        if (!document.getElementById(scriptId)) {
          const script = document.createElement('script');
          script.id = scriptId;
          script.async = true;
          script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${settings.adsenseClientId}`;
          script.crossOrigin = 'anonymous';
          document.head.appendChild(script);
        }
      }

      // 2. Custom header script injection if provided
      if (settings.globalHeaderScript && settings.globalHeaderScript.trim()) {
        const customScriptId = 'custom-head-ads-script';
        if (!document.getElementById(customScriptId)) {
          const container = document.createElement('div');
          container.id = customScriptId;
          container.innerHTML = settings.globalHeaderScript;
          document.head.appendChild(container);
        }
      }
    } catch (e) {
      console.warn('AdScriptInjector error:', e);
    }
  }, []);

  return null;
}
