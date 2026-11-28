import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { restoreTheme, themeColors } from "@/lib/theme";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

const description = "Build a PC or look for one part, and compare today's prices for new hardware from Sri Lankan online shops.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: build a PC at today's prices`, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { type: "website", locale: "en_LK", siteName: SITE_NAME, title: SITE_NAME, description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeColors.light },
    { media: "(prefers-color-scheme: dark)", color: themeColors.dark },
  ],
};

// Lets search engines offer the search of this site
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script in the head may add the theme before React looks at this element
    <html lang="en" className={`${archivo.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <a href="#content" className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-sheet focus:not-sr-only focus:absolute focus:top-3 focus:left-3">Skip to the content</a>
        <Header />
        <main id="content" className="mx-auto max-w-[1480px] px-4 pt-8 sm:px-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
