"use client";

import { useState, useEffect } from "react";
import StoryCard from "./StoryCard";
import type { Story } from "@/types/story";
import { ChevronDown } from "lucide-react";

interface StoryFeedProps {
  initialStories: Story[];
  initialHasMore?: boolean;
  categorySlug?: string;
  searchQuery?: string;
}

export default function StoryFeed({
  initialStories,
  initialHasMore = true,
  categorySlug,
  searchQuery,
}: StoryFeedProps) {
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Sync state if initialStories change from parent
  useEffect(() => {
    setStories(initialStories);
    setPage(1);
    setHasMore(initialStories.length >= 5);
  }, [initialStories]);

  // Handle Load More with DB pagination
  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);

    try {
      const nextPage = page + 1;
      const params = new URLSearchParams({
        page: nextPage.toString(),
        limit: "5",
      });
      if (categorySlug && categorySlug !== "all") {
        params.set("category", categorySlug);
      }
      if (searchQuery) {
        params.set("search", searchQuery);
      }

      const res = await fetch(`/api/stories?${params.toString()}`);
      const data = await res.json();

      if (data.success && Array.isArray(data.stories)) {
        if (data.stories.length === 0) {
          setHasMore(false);
        } else {
          // Merge and avoid duplicate IDs
          setStories((prev) => {
            const existingIds = new Set(prev.map((s) => s.id));
            const newStories = data.stories.filter((s: Story) => !existingIds.has(s.id));
            return [...prev, ...newStories];
          });
          setPage(nextPage);
          setHasMore(data.hasMore);
        }
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error("Failed to load more stories from database:", err);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div className="w-full">
      {/* Stories list matching Screenshot 1 */}
      <div className="space-y-3 sm:space-y-3.5">
        {stories.map((story, index) => (
          <StoryCard
            key={story.id}
            story={story}
            priority={index < 2}
          />
        ))}
      </div>

      {/* Load More Button matching Screenshot 1 */}
      {hasMore && (
        <div className="flex justify-center mt-6 mb-8">
          <button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="px-6 py-2 rounded-full border border-blue-600 text-blue-600 text-xs font-semibold hover:bg-blue-50 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {isLoadingMore ? (
              <span className="inline-block animate-spin w-3 h-3 border-2 border-current border-t-transparent rounded-full" />
            ) : (
              <>
                <span>Load more</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
