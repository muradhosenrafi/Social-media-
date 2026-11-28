import FloatingChat from "@/components/layout/FloatingChat";
import Header from "@/components/layout/Header";
import LeftSidebar from "@/components/layout/LeftSidebar";
import MobileNav from "@/components/layout/MobileNav";
import NoticeBanner from "@/components/layout/NoticeBanner";
import SiteFooter from "@/components/layout/SiteFooter";
import TopContactBar from "@/components/layout/TopContactBar";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { requireAuth } from "@/lib/auth-session";
import { fetchCurrentProfile } from "@/lib/backend-directory";
import { cookies } from "next/headers";

export default async function MainLayout({ children }) {
  await requireAuth();
  const cookieStore = await cookies();
  const initialLang = cookieStore.get("dateNexa_lang")?.value || null;
  const currentProfile = await fetchCurrentProfile();
  return (
    <LanguageProvider initialLang={initialLang}>
      <div className="min-h-screen overflow-x-hidden bg-surface text-ink">
        <TopContactBar />
        <NoticeBanner />
        <Header initialProfile={currentProfile} />

        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-x-8 gap-y-5 px-4 pb-24 pt-5 lg:grid-cols-[240px_minmax(0,1fr)_180px] lg:px-6 lg:pb-5 xl:grid-cols-[260px_minmax(0,660px)_minmax(180px,1fr)]">
          {/* মাঝের কলাম: Feed */}
          <main className="order-2 min-w-0 lg:col-start-2 lg:row-start-1">{children}</main>

          {/* বাঁ কলাম: Sidebar (ছোট স্ক্রিনে লুকানো) */}
          <div className="order-3 hidden lg:col-start-1 lg:row-start-1 lg:block lg:sticky lg:top-20 lg:self-start">
          <LeftSidebar initialProfile={currentProfile} />
          </div>
        </div>

        <SiteFooter />
        <MobileNav initialProfile={currentProfile} />
        <FloatingChat />
      </div>
    </LanguageProvider>
  );
}
