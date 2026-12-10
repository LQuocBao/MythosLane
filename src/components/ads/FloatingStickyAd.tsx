'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { fetchLiveAdSettings, mountAdHtml } from '@/lib/adClient';

export const FloatingStickyAd: React.FC = () => {
  const [customHtml, setCustomHtml] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchLiveAdSettings().then((settings) => {
      if (!active || !settings?.slots) return;
      const slot = settings.slots.find(
        (s) => s.id === 'slot-floating-sticky' || s.placement === 'floating_sticky'
      );
      if (
        slot?.enabled &&
        slot.customHtml?.trim() &&
        !slot.customHtml.includes('[Advertisement Demo')
      ) {
        setCustomHtml(slot.customHtml);
      } else {
        setCustomHtml(null);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isSyncIframeAd = Boolean(customHtml && customHtml.includes('atOptions'));

  useEffect(() => {
    if (customHtml && !isSyncIframeAd && !dismissed && containerRef.current) {
      mountAdHtml(containerRef.current, customHtml);
    }
  }, [customHtml, isSyncIframeAd, dismissed]);

  if (!customHtml || dismissed) return null;

  if (isSyncIframeAd) {
    const widthMatch = customHtml.match(/['"]width['"]\s*:\s*(\d+)/);
    const heightMatch = customHtml.match(/['"]height['"]\s*:\s*(\d+)/);
    const width = widthMatch ? Number(widthMatch[1]) : 320;
    const height = heightMatch ? Number(heightMatch[1]) : 50;
    const srcDoc = `<!DOCTYPE html><html><head><style>html,body{margin:0;padding:0;overflow:hidden;display:flex;justify-content:center;align-items:center;background:transparent;}</style></head><body>${customHtml}</body></html>`;

    return (
      <div className="fixed bottom-2 left-1/2 -translate-x-1/2 z-40 flex items-start gap-1 bg-white/95 backdrop-blur-xs border border-neutral-200 rounded-lg shadow-lg p-1 max-w-[96vw]">
        <iframe
          title="sticky-bottom-ad"
          srcDoc={srcDoc}
          width={width}
          height={height}
          style={{ border: 0, maxWidth: '100%' }}
          scrolling="no"
        />
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close ad"
          className="p-0.5 text-neutral-400 hover:text-neutral-700 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40">
      <div ref={containerRef} />
    </div>
  );
};
