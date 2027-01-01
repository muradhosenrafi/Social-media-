import { notFound } from "next/navigation";
import PostCard from "@/components/feed/PostCard";
import { fetchUserPost } from "@/lib/backend-directory";

export default async function SharedPostPage({ params }) {
  const { id } = await params;
  const post = await fetchUserPost(id);
  if (!post) notFound();
  return <div className="mx-auto w-full max-w-2xl px-4 py-6"><PostCard post={post} /></div>;
}
