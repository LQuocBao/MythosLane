'use client';

import React, { useState, useEffect } from 'react';
import { getStoredAdSettings } from '@/lib/store';

export const FloatingStickyAd: React.FC = () => {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      const settings = getStoredAdSettings();
      const slot = settings?.slots?.find(
        (s) => s.id === 'slot-floating-sticky' || s.placement === 'floating_sticky'
      );
      if (slot && slot.enabled === false) {
        setEnabled(false);
      }
    } catch { }
  }, []);

  if (!enabled) return null;

  // Render real custom HTML if configured in Admin settings
  try {
    const settings = getStoredAdSettings();
    const slot = settings?.slots?.find(
      (s) => s.id === 'slot-floating-sticky' || s.placement === 'floating_sticky'
    );
    if (slot?.enabled && slot.customHtml && !slot.customHtml.includes('[Advertisement Demo')) {
      return (
        <div
          className="fixed bottom-4 right-4 z-40"
          dangerouslySetInnerHTML={{ __html: slot.customHtml }}
        />
      );
    }
  } catch { }

  return null;
};
