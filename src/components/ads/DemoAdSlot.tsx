'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ExternalLink, Info, X, Star, ShoppingBag } from 'lucide-react';
import clsx from 'clsx';
import { getStoredAdSettings } from '@/lib/store';

export type DemoAdFormat = 'shopping-feed' | 'in-article-banner' | 'native-recommendations';

interface DemoAdSlotProps {
  format?: DemoAdFormat;
  slotId?: string;
  className?: string;
}

const DEMO_PRODUCTS = [
  {
    id: 'prod-1',
    title: 'Kindle Paperwhite (16 GB) – 6.8" glare-free display with warm light',
    price: '$199.00',
    oldPrice: '$239.00',
    rating: '4.9',
    reviews: '12.4k',
    badge: 'Popular',
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&h=300&fit=crop',
    merchant: 'Amazon AU',
  },
  {
    id: 'prod-2',
    title: 'Sony WH-1000XM5 Wireless Noise-Cancelling Headphones',
    price: '$388.00',
    oldPrice: '$499.00',
    rating: '4.8',
    reviews: '8.1k',
    badge: 'Save 22%',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop',
    merchant: 'TechStore AU',
  },
  {
    id: 'prod-3',
    title: 'Ergonomic Memory Foam Reading Neck Pillow for Long Fiction',
    price: '$34.50',
    oldPrice: '$45.00',
    rating: '4.7',
    reviews: '3.2k',
    badge: 'Editor Pick',
    image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=300&h=300&fit=crop',
    merchant: 'ComfortLiving',
  },
  {
    id: 'prod-4',
    title: 'Dimmable Amber Eye-Care Clip-on Book Light (USB-C Rechargeable)',
    price: '$21.99',
    oldPrice: '$29.99',
    rating: '4.9',
    reviews: '5.6k',
    badge: 'Best Seller',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=300&h=300&fit=crop',
    merchant: 'Bookworm AU',
  },
];

const DEMO_NATIVE_STORIES = [
  {
    id: 'nat-1',
    title: 'The 7 Untouched Mountain Hideaways in NSW You Can Visit This Spring',
    sponsor: 'Destination NSW • Sponsored Demo',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=500&h=300&fit=crop',
  },
  {
    id: 'nat-2',
    title: 'Why Australian Landholders Are Installing Off-Grid Solar Batteries in 2026',
    sponsor: 'Clean Energy Council • Sponsored Demo',
    image: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=500&h=300&fit=crop',
  },
  {
    id: 'nat-3',
    title: 'The True Story of the Australian Gold Miner Who Stashed a Fortune in 1894',
    sponsor: 'Heritage Australia • Sponsored Demo',
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=500&h=300&fit=crop',
  },
];

export const DemoAdSlot: React.FC<DemoAdSlotProps> = ({
  format = 'shopping-feed',
  slotId,
  className,
}) => {
  const [dismissed, setDismissed] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      const settings = getStoredAdSettings();
      if (slotId) {
        const slot = settings.slots.find(
          (s) => s.id === slotId || s.placement === slotId
        );
        if (slot && slot.enabled === false) {
          setEnabled(false);
        }
      }
    } catch {}
  }, [slotId]);

  if (!enabled) return null;

  // Render real custom HTML if provided in Admin settings and not a demo string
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
  } catch {}

  // Remove demo ads completely as requested by user
  return null;
};

