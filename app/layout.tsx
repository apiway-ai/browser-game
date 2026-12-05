import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { APP_THEME, ThemeFonts, ToastProvider } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { APP_NAME } from "@/lib/app";

import "./globals.css";

const martian = localFont({
  src: "../apiway-kit/design-system/fonts/martian-grotesk.woff2",
  variable: "--font-martian",
  display: "swap",
});

export const metadata: Metadata = { title: APP_NAME, appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" } };

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f3f3f3" };

// Every page reads the database or the viewer — nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-app-theme: the look named in app.config.ts (`theme`) — the whole app is drawn in it; none = the Apiway look.
    // suppressHydrationWarning: browser extensions write attributes on <html> / <body> before the page comes alive.
    <html lang={appConfig.locale || "en"} className={martian.variable} data-app-theme={APP_THEME} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeFonts />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
