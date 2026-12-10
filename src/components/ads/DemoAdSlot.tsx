'use client';

import React, { useState, useEffect, useRef } from 'react';
import { fetchLiveAdSettings, mountAdHtml } from '@/lib/adClient';

export type DemoAdFormat = 'shopping-feed' | 'in-article-banner' | 'native-recommendations';

interface DemoAdSlotProps {
  format?: DemoAdFormat;
  slotId?: string;
  className?: string;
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
      const slot = settings.slots.find(
        (s) => s.id === slotId || s.placement === slotId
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
  }, [slotId]);

  useEffect(() => {
    if (customHtml && containerRef.current) {
      mountAdHtml(containerRef.current, customHtml);
    }
  }, [customHtml]);

  if (!customHtml) return null;

  return <div ref={containerRef} className={className} />;
};
