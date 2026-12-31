import type { Metadata, Viewport } from "next";
import { Geist_Mono, Noto_Sans_Devanagari, Urbanist } from "next/font/google";
import { type ReactNode, Suspense } from "react";
import { OfflineNotice } from "@/components/layout/offline-notice";
import { OfflineWorker } from "@/components/layout/offline-worker";
import { getText } from "@/lib/i18n/server";
import { TextProvider } from "@/lib/i18n/text-provider";
import { INSTALL_SCRIPT } from "@/lib/install";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
});

export const metadata: Metadata = {
  title: { default: "Samadhan", template: "%s | Samadhan" },
  description: "Grievance helpline for Nanded district",
  // For an iPhone, which reads these instead of the manifest.
  appleWebApp: { capable: true, title: "Samadhan" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  // The keyboard of a phone pushes the message field up instead of covering it.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The script below adds the `dark` class before React starts.
      suppressHydrationWarning
      className={`${urbanist.variable} ${geistMono.variable} ${devanagari.variable} antialiased`}
    >
      <head>
        {/* We have our own dark theme. Without this, the Dark Reader extension darkens the light one. */}
        <meta name="darkreader-lock" content="true" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INSTALL_SCRIPT }} />
      </head>
      <body>
        <OfflineWorker />
        <Suspense>
          <Translated>{children}</Translated>
        </Suspense>
      </body>
    </html>
  );
}

async function Translated({ children }: { children: ReactNode }) {
  const { language } = await getText();
  return (
    <TextProvider language={language}>
      <OfflineNotice />
      {children}
    </TextProvider>
  );
}
