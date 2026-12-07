import { Suspense } from "react";
import { DatingDashboardContainer } from "@/features/dating";
import { fetchCurrentProfile } from "@/lib/backend-directory";

export const metadata = { title: "ডেটিং · DateNexa" };

export default async function DatingPage() {
  const currentProfile = await fetchCurrentProfile();
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl bg-surface p-6 text-sm text-ink/60 shadow-sm">
          ডেটিং ড্যাশবোর্ড লোড হচ্ছে…
        </div>
      }
    >
      <DatingDashboardContainer initialProfile={currentProfile} />
    </Suspense>
  );
}
