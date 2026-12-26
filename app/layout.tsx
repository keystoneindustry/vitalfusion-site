import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter, Instrument_Serif, Manrope } from "next/font/google";
import { SiteFooter, SiteHeader } from "./components/SiteChrome";
import AttributionCapture from "./components/Attribution";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://vitalfusioncoaching.com"),
  title: "Vital Fusion Coaching | 1:1 Physique Coaching",
  description:
    "Get lean while working full time. 1:1 online coaching from Coach Tyler, built around your job.",
  openGraph: {
    title: "Vital Fusion Coaching",
    description: "One-on-one online fitness and nutrition coaching.",
    url: "https://vitalfusioncoaching.com",
    siteName: "Vital Fusion Coaching",
    type: "website",
  },
};

// Fonts are downloaded at build time and served from this site (no Google requests from visitors).
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
// Headings on the homepage and the application (Dec 2026 refresh).
const display = Manrope({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display", display: "swap" });
// Tall condensed capitals for the booking funnel pages (/book and /call-booked).
const cond = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-cond", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-serif", display: "swap" });

export const viewport: Viewport = { themeColor: "#0b0d12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${display.variable} ${cond.variable}`}>
      <body>
        <AttributionCapture />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
