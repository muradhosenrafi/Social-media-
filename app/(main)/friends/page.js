import FriendsManager from "@/components/friends/FriendsManager";
import { fetchDirectoryUsers, fetchFriendData } from "@/lib/backend-directory";

export const metadata = { title: "All Friends · DateNexa" };

export default async function FriendsPage() {
  const [directory, friendData] = await Promise.all([fetchDirectoryUsers(), fetchFriendData()]);
  return (
    <FriendsManager
      initialUsers={directory?.users || []}
      initialCursor={directory?.nextCursor || null}
      initialFriendData={friendData}
      loadFailed={!directory || !friendData}
    />
  );
}
