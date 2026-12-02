import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Footer } from "@/components/Footer";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "600"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://theultimatekombo.com");

const SITE_TITLE = "KOMBO | Matchday Reactions, Articles, All Access & Podcast";
const SITE_DESCRIPTION =
  "Official football media hub of Obi Kevin Nduka (Ultimate Kombo): instant post-match reactions, editorial breakdowns, All Access stadium moments, podcast debates, and daily picks.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: {
    icon: "/kombo-logo-ink.png",
    apple: "/kombo-logo-ink.png",
  },
  openGraph: {
    type: "website",
    siteName: "KOMBO",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/kombo-og-card.jpg",
        width: 1200,
        height: 630,
        alt: "KOMBO — The Ultimate Kombo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@ultimate_kombo",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/kombo-og-card.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden bg-[#f6f6f8] text-[#0d0d0f] selection:bg-[#7c3aed] selection:text-white">
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 border-b border-[#e5e5ea] bg-white/95" />
          }
        >
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
      </body>
    </html>
  );
}
