import FriendsManager from "@/components/friends/FriendsManager";
import { fetchFriendData } from "@/lib/backend-directory";

export const metadata = {
  title: "Friend Requests · DateNexa",
};

export default async function FriendRequestsPage() {
  const friendData = await fetchFriendData();
  return <FriendsManager mode="requests" initialFriendData={friendData} loadFailed={!friendData} />;
}
