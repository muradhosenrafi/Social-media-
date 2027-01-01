import "./globals.css";
import Script from "next/script";
import ReduxProvider from "@/components/providers/ReduxProvider";
import RouteAnnouncerNoTranslate from "@/components/providers/RouteAnnouncerNoTranslate";
import { getSiteSettings } from "@/lib/site-settings";

export async function generateMetadata() {
  const { siteName } = await getSiteSettings();
  return { title: siteName, description: siteName };
}

const themeScript = `try{var t=localStorage.getItem("theme");var d=t==="dark"||(!t||t==="system")&&matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <Script id="date-nexa-theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      <body className="font-sans"><RouteAnnouncerNoTranslate /><ReduxProvider>{children}</ReduxProvider></body>
    </html>
  );
}
