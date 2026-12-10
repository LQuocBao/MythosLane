'use client';

import React, { useState, useEffect, useRef } from 'react';
import { fetchLiveAdSettings, mountAdHtml } from '@/lib/adClient';

export const FloatingStickyAd: React.FC = () => {
  const [customHtml, setCustomHtml] = useState<string | null>(null);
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

  useEffect(() => {
    if (customHtml && containerRef.current) {
      mountAdHtml(containerRef.current, customHtml);
    }
  }, [customHtml]);

  if (!customHtml) return null;

  return <div ref={containerRef} className="fixed bottom-4 right-4 z-40" />;
};
