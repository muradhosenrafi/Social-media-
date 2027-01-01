import FloatingChat from "@/components/layout/FloatingChat";
import Header from "@/components/layout/Header";
import LeftSidebar from "@/components/layout/LeftSidebar";
import MobileNav from "@/components/layout/MobileNav";
import NoticeBanner from "@/components/layout/NoticeBanner";
import SiteFooter from "@/components/layout/SiteFooter";
import TopContactBar from "@/components/layout/TopContactBar";
import HomeOnlyAdSlot from "@/components/ads/HomeOnlyAdSlot";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { requireAuth } from "@/lib/auth-session";
import { fetchCurrentProfile } from "@/lib/backend-directory";
import { cookies } from "next/headers";
import { getSiteSettings } from "@/lib/site-settings";

export default async function MainLayout({ children }) {
  await requireAuth();
  const cookieStore = await cookies();
  const initialLang = cookieStore.get("dateNexa_lang")?.value || null;
  const [currentProfile, settings] = await Promise.all([fetchCurrentProfile(), getSiteSettings()]);
  if (settings.maintenanceMode) {
    return <main className="flex min-h-screen items-center justify-center bg-surface p-6 text-ink">
      <div className="max-w-md rounded-3xl border border-ink/10 bg-muted p-8 text-center">
        <p className="text-sm font-semibold text-maroon-700">{settings.siteName}</p>
        <h1 className="mt-3 text-2xl font-bold">Under maintenance</h1>
        <p className="mt-3 text-sm text-ink/70">{settings.maintenanceMessage}</p>
      </div>
    </main>;
  }
  return (
    <LanguageProvider initialLang={initialLang}>
      <div className="min-h-screen overflow-x-hidden bg-surface text-ink">
        <TopContactBar />
        {settings.announcement && <div role="status" className="bg-maroon-700 px-4 py-2 text-center text-sm font-semibold text-white">{settings.announcement}</div>}
        <NoticeBanner />
        <Header initialProfile={currentProfile} siteName={settings.siteName} />

        <div className="site-content-grid mx-auto grid max-w-[1440px] grid-cols-1 gap-x-8 gap-y-5 px-4 pb-24 pt-5 lg:grid-cols-[240px_minmax(0,1fr)_180px] lg:px-6 lg:pb-5 xl:grid-cols-[260px_minmax(0,660px)_minmax(180px,1fr)]">
          {/* মাঝের কলাম: Feed */}
          <main className="site-main-content order-2 min-w-0 lg:col-start-2 lg:row-start-1">{children}</main>

          {/* বাঁ কলাম: Sidebar (ছোট স্ক্রিনে লুকানো) */}
          <div className="order-3 hidden lg:col-start-1 lg:row-start-1 lg:block lg:sticky lg:top-20 lg:self-start">
            <LeftSidebar initialProfile={currentProfile} />
          </div>
          <aside className="order-4 hidden lg:col-start-3 lg:row-start-1 lg:block lg:sticky lg:top-20 lg:self-start" aria-label="Sponsored content">
            <HomeOnlyAdSlot placement="sidebar" />
          </aside>
        </div>

        <SiteFooter />
        <MobileNav initialProfile={currentProfile} />
        <FloatingChat />
      </div>
    </LanguageProvider>
  );
}
