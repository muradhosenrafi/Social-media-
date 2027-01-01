import SavedPosts from "@/components/feed/SavedPosts";
import { fetchSavedPostsPage } from "@/lib/backend-directory";

export const metadata = { title: "Saved posts · DateNexa" };

export default async function SavedPage() {
  const page = await fetchSavedPostsPage();
  return <SavedPosts initialPosts={page.posts} initialCursor={page.nextCursor} />;
}
