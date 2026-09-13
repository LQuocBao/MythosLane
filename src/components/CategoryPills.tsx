"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface CategoryPillsProps {
  selectedSlug?: string;
  onSelectCategory?: (slug: string) => void;
  categories?: { name: string; slug: string }[];
}

const DEFAULT_CATEGORIES = [
  { name: "All Stories", slug: "all" },
  { name: "Drama", slug: "drama" },
];

export default function CategoryPills({
  selectedSlug = "all",
  onSelectCategory,
  categories: propCategories,
}: CategoryPillsProps) {
  const pathname = usePathname();
  const [categories, setCategories] = useState<{ name: string; slug: string }[]>(
    propCategories && propCategories.length > 0 ? propCategories : DEFAULT_CATEGORIES
  );

  useEffect(() => {
    if (propCategories && propCategories.length > 0) {
      setCategories(propCategories);
      return;
    }

    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch(() => {});
  }, [propCategories]);

  return (
    <div className="w-full overflow-x-auto no-scrollbar py-2 mb-4">
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-max pb-1">
        {categories.map((cat) => {
          const isActive =
            selectedSlug === cat.slug ||
            (pathname === `/category/${cat.slug}` && cat.slug !== "all");

          if (onSelectCategory) {
            return (
              <button
                key={cat.slug}
                onClick={() => onSelectCategory(cat.slug)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all ${
                  isActive
                    ? "bg-[#221f1d] text-white shadow-xs scale-[1.02]"
                    : "bg-[#eee7dc] text-gray-700 hover:bg-[#e4ddd0]"
                }`}
              >
                {cat.name}
              </button>
            );
          }

          return (
            <Link
              key={cat.slug}
              href={cat.slug === "all" ? "/" : `/category/${cat.slug}`}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all ${
                isActive
                  ? "bg-[#221f1d] text-white shadow-xs"
                  : "bg-[#eee7dc] text-gray-700 hover:bg-[#e4ddd0]"
              }`}
            >
              {cat.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
