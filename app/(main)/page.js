import FeedPosts from "@/components/feed/FeedPosts";
import PostComposer from "@/components/feed/PostComposer";
import StoriesRow from "@/components/feed/StoriesRow";
import ListingPostLink from "@/components/feed/ListingPostLink";
import { currentUser } from "@/lib/mock-data";
import { fetchCurrentProfile, fetchUserPostsPage } from "@/lib/backend-directory";

export const metadata = {
  title: "Home · DateNexa",
};

export default async function HomePage() {
  const [currentProfile, page] = await Promise.all([fetchCurrentProfile(), fetchUserPostsPage()]);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <div className="space-y-6">
        <PostComposer user={currentUser} initialProfile={currentProfile} />
        <ListingPostLink />
        <StoriesRow />
        <FeedPosts initialPosts={page.posts} initialCursor={page.nextCursor} />
      </div>
    </div>
  );
}
