'use client';

import React, { useState, useEffect, useRef } from 'react';
import { fetchLiveAdSettings, mountAdHtml } from '@/lib/adClient';

export type DemoAdFormat = 'shopping-feed' | 'in-article-banner' | 'native-recommendations';

interface DemoAdSlotProps {
  format?: DemoAdFormat;
  slotId?: string;
  className?: string;
}

const SLOT_ALIASES: Record<string, string[]> = {
  'top-in-article': ['slot-header', 'header_leaderboard'],
  'pre-comments-shopping': ['slot-between-chapters', 'between_chapters'],
  'post-comments-native': ['slot-between-chapters', 'between_chapters'],
  'sidebar-left-160x600': ['slot-sidebar-left'],
  'sidebar-right-160x300': ['slot-sidebar-right'],
};

function resolveSlot(
  slots: NonNullable<Awaited<ReturnType<typeof fetchLiveAdSettings>>>['slots'],
  slotId: string
) {
  const direct = slots.find((s) => s.id === slotId || s.placement === slotId);
  if (direct) return direct;

  const aliases =
    SLOT_ALIASES[slotId] ||
    (slotId.includes('-p1-shopping')
      ? ['slot-p1-banner']
      : slotId.includes('-p3-banner')
        ? ['slot-in-article', 'in_article']
        : []);

  for (const alias of aliases) {
    const found = slots.find((s) => s.id === alias || s.placement === alias);
    if (found) return found;
  }
  return undefined;
}

export const DemoAdSlot: React.FC<DemoAdSlotProps> = ({
  slotId,
  className,
}) => {
  const [customHtml, setCustomHtml] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchLiveAdSettings().then((settings) => {
      if (!active || !slotId || !settings?.slots) return;
      const slot = resolveSlot(settings.slots, slotId);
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
  }, [slotId]);

  const isSyncIframeAd = Boolean(customHtml && customHtml.includes('atOptions'));

  useEffect(() => {
    if (customHtml && !isSyncIframeAd && containerRef.current) {
      mountAdHtml(containerRef.current, customHtml);
    }
  }, [customHtml, isSyncIframeAd]);

  if (!customHtml) return null;

  // Sync iframe ad tags (e.g. Adsterra atOptions) rely on document.write(),
  // so render inside an isolated srcDoc iframe to ensure reliable execution without global collisions.
  if (isSyncIframeAd) {
    const widthMatch = customHtml.match(/['"]width['"]\s*:\s*(\d+)/);
    const heightMatch = customHtml.match(/['"]height['"]\s*:\s*(\d+)/);
    const width = widthMatch ? Number(widthMatch[1]) : 300;
    const height = heightMatch ? Number(heightMatch[1]) : 250;
    const srcDoc = `<!DOCTYPE html><html><head><style>html,body{margin:0;padding:0;overflow:hidden;display:flex;justify-content:center;align-items:center;background:transparent;}</style></head><body>${customHtml}</body></html>`;

    return (
      <div className={`w-full flex justify-center overflow-x-auto ${className || ''}`}>
        <iframe
          title={`ad-${slotId}`}
          srcDoc={srcDoc}
          width={width}
          height={height}
          style={{ border: 0, maxWidth: '100%' }}
          scrolling="no"
        />
      </div>
    );
  }

  return <div ref={containerRef} className={`w-full flex justify-center ${className || ''}`} />;
};
