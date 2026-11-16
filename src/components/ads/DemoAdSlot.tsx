'use client';

import React, { useState, useEffect } from 'react';
import { getStoredAdSettings } from '@/lib/store';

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
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      const settings = getStoredAdSettings();
      if (slotId && settings?.slots) {
        const slot = settings.slots.find(
          (s) => s.id === slotId || s.placement === slotId
        );
        if (slot && slot.enabled === false) {
          setEnabled(false);
        }
      }
    } catch { }
  }, [slotId]);

  if (!enabled) return null;

  // Render real custom HTML if configured in Admin settings
  try {
    const settings = getStoredAdSettings();
    if (slotId && settings?.slots) {
      const slot = settings.slots.find(
        (s) => s.id === slotId || s.placement === slotId
      );
      if (slot?.enabled && slot.customHtml && !slot.customHtml.includes('[Advertisement Demo')) {
        return (
          <div
            className={className}
            dangerouslySetInnerHTML={{ __html: slot.customHtml }}
          />
        );
      }
    }
  } catch { }

  // No demo placeholder ads displayed
  return null;
};
