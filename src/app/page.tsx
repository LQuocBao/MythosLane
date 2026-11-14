import { getStoriesPaged } from "@/services/db/stories";
import { STORIES } from "@/data/stories";
import StoryFeed from "@/components/StoryFeed";

export const revalidate = 3600; // Revalidate feed hourly to save Vercel ISR writes

export default async function HomePage() {
  let initialStories = [];
  let hasMore = true;

  try {
    const result = await getStoriesPaged({ page: 1, limit: 5 });
    initialStories = result.stories;
    hasMore = result.hasMore;
  } catch (err) {
    console.warn("Falling back to static stories:", err);
    initialStories = STORIES.slice(0, 5);
    hasMore = STORIES.length > 5;
  }

  return (
    <div className="w-full max-w-xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Minimalist Story Feed matching Screenshot 1 */}
      <StoryFeed initialStories={initialStories} initialHasMore={hasMore} />
    </div>
  );
}
