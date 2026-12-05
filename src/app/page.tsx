import { getStoriesPaged } from "@/services/db/stories";
import StoryFeed from "@/components/StoryFeed";
import type { Story } from "@/types/story";

export const revalidate = 3600;

export default async function HomePage() {
  let initialStories: Story[] = [];
  let hasMore = false;

  try {
    const result = await getStoriesPaged({ page: 1, limit: 5 });
    initialStories = result.stories;
    hasMore = result.hasMore;
  } catch (err) {
    console.error("Failed to load stories for homepage:", err);
  }

  return (
    <div className="w-full max-w-xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Minimalist Story Feed matching Screenshot 1 */}
      <StoryFeed initialStories={initialStories} initialHasMore={hasMore} />
    </div>
  );
}
