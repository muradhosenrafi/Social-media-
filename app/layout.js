import "./globals.css";
import ReduxProvider from "@/components/providers/ReduxProvider";

export const metadata = {
  title: "DateNexa",
  description: "DateNexa",
};

const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans"><ReduxProvider>{children}</ReduxProvider></body>
    </html>
  );
}
