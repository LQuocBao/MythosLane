'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, Volume2, VolumeX, Maximize2, Play, ExternalLink } from 'lucide-react';
import clsx from 'clsx';
import { getStoredAdSettings } from '@/lib/store';

export const FloatingStickyAd: React.FC = () => {
  const [closed, setClosed] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [muted, setMuted] = useState(true);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      const settings = getStoredAdSettings();
      const slot = settings.slots.find(
        (s) => s.id === 'slot-floating-sticky' || s.placement === 'floating_sticky'
      );
      if (slot && slot.enabled === false) {
        setEnabled(false);
      }
    } catch {}
  }, []);

  // Render real custom HTML if provided in Admin settings and not a demo string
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
  } catch {}

  // Remove demo floating ad completely as requested by user
  return null;
};

