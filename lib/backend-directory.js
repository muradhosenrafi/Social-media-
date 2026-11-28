import { cookies } from "next/headers";

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

async function sessionCookieHeader() {
  const token = (await cookies()).get("dateNexa_session")?.value;
  return token ? { Cookie: `dateNexa_session=${token}` } : {};
}

export async function fetchCurrentProfile() {
  try {
    const response = await fetch(`${API_URL}/api/auth/me`, {
      headers: await sessionCookieHeader(),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.success ? data.user : null;
  } catch {
    return null;
  }
}

export async function fetchProfileByUsername(username) {
  try {
    const response = await fetch(`${API_URL}/api/profile/by-username/${encodeURIComponent(username)}`, {
      headers: await sessionCookieHeader(),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.success ? data.profile : null;
  } catch {
    return null;
  }
}

export async function searchProfiles(query) {
  try {
    const response = await fetch(`${API_URL}/api/users/search?q=${encodeURIComponent(query)}`, {
      headers: await sessionCookieHeader(),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.success ? data.users : null;
  } catch {
    return null;
  }
}

export async function fetchDirectoryUsers(cursor = "") {
  try {
    const params = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
    const response = await fetch(`${API_URL}/api/users/directory${params}`, {
      headers: await sessionCookieHeader(),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.success ? { users: data.users || [], nextCursor: data.nextCursor || null } : null;
  } catch {
    return null;
  }
}

export async function fetchFriendData() {
  try {
    const response = await fetch(`${API_URL}/api/friends`, {
      headers: await sessionCookieHeader(),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.success ? data : null;
  } catch {
    return null;
  }
}

export async function fetchUserPosts(username = "") {
  try {
    const query = username ? `?username=${encodeURIComponent(username)}` : "";
    const response = await fetch(`${API_URL}/api/posts${query}`, {
      headers: await sessionCookieHeader(),
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.success && Array.isArray(data.posts) ? data.posts : [];
  } catch {
    return [];
  }
}
