import { notFound, redirect } from "next/navigation";
import ProfilePosts from "@/components/profile/ProfilePosts";
import ProfileComposer from "@/components/profile/ProfileComposer";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileTabs from "@/components/profile/ProfileTabs";
import { fetchProfileByUsername, fetchUserPostsPage } from "@/lib/backend-directory";
import { requireAuth } from "@/lib/auth-session";

export async function generateMetadata({ params }) {
  const { username } = await params;
  const profile = await fetchProfileByUsername(username);
  return { title: profile ? `${profile.name} · DateNexa` : "Profile · DateNexa" };
}

export default async function ProfilePage({ params }) {
  const { username } = await params;
  const userId = await requireAuth();
  const profile = await fetchProfileByUsername(username);
  if (!profile) notFound();
  if (username.trim().toLowerCase() !== profile.username.toLowerCase()) {
    redirect(`/profile/${encodeURIComponent(profile.username)}`);
  }
  const page = await fetchUserPostsPage(profile.username);

  const isOwner = String(profile.id) === String(userId);
  const profileUser = {
    name: profile.name,
    username: profile.username,
    avatar: profile.avatar,
    verified: profile.verified,
  };

  return (
    <div className="space-y-6">
      <ProfileHeader key={`header-${profile.username}`} profile={profile} isOwner={isOwner} />
      <ProfileTabs key={`tabs-${profile.username}`} profile={profile} isOwner={isOwner} currentUserId={userId} />
      {isOwner && <ProfileComposer user={profileUser} />}

      <ProfilePosts key={profile.username} username={profile.username} initialPosts={page.posts} initialCursor={page.nextCursor} />
    </div>
  );
}
