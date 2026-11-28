import FeedPosts from "@/components/feed/FeedPosts";
import PostComposer from "@/components/feed/PostComposer";
import StoriesRow from "@/components/feed/StoriesRow";
import ListingPostLink from "@/components/feed/ListingPostLink";
import { currentUser, stories } from "@/lib/mock-data";
import { fetchCurrentProfile } from "@/lib/backend-directory";
import { fetchUserPosts } from "@/lib/backend-directory";

export const metadata = {
  title: "Home · DateNexa",
};

export default async function HomePage() {
  const [currentProfile, initialPosts] = await Promise.all([fetchCurrentProfile(), fetchUserPosts()]);
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <div className="space-y-6">
        <PostComposer user={currentUser} initialProfile={currentProfile} />
        <ListingPostLink />
        <StoriesRow stories={stories} />
        <FeedPosts initialPosts={initialPosts} />
      </div>
    </main>
  );
}
