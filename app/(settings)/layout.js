import FloatingChat from "@/components/layout/FloatingChat";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import NoticeBanner from "@/components/layout/NoticeBanner";
import TopContactBar from "@/components/layout/TopContactBar";
import SettingsSidebar from "@/components/settings/SettingsSidebar";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { requireAuth } from "@/lib/auth-session";
import { cookies } from "next/headers";
import { fetchCurrentProfile } from "@/lib/backend-directory";

export default async function SettingsLayout({ children }) {
  await requireAuth();
  const cookieStore = await cookies();
  const currentProfile = await fetchCurrentProfile();
  return (
    <LanguageProvider initialLang={cookieStore.get("dateNexa_lang")?.value || null}>
      <div className="min-h-screen overflow-x-hidden bg-surface text-ink">
        <TopContactBar />
        <NoticeBanner />
        <Header initialProfile={currentProfile} />

        <div className="lg:flex lg:min-h-[calc(100vh-10rem)]">
          <SettingsSidebar />
          <main className="min-w-0 flex-1 px-4 pb-28 pt-6 lg:px-12 lg:pb-12 lg:pt-10">
            <div className="mx-auto w-full max-w-xl space-y-6">{children}</div>
          </main>
        </div>

        <MobileNav initialProfile={currentProfile} />
        <FloatingChat />
      </div>
    </LanguageProvider>
  );
}
