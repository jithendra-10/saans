import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Mono } from "next/font/google";
import "./globals.css";

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
});

/** Scoreboard-style display face, used sparingly: the app name and the recommended ground. */
const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  weight: ["700", "800"],
  // next/font has no metric overrides for this family; the stack falls back to Noto Sans.
  adjustFontFallback: false,
});

/** Hours and AQI numbers in the ground strip. */
const notoMono = Noto_Sans_Mono({
  variable: "--font-noto-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Saans: which ground, and when, through the winter smog",
  description:
    "Pick a ground and a time for practice during winter smog. Saans compares nearby air-quality stations, shows when each last reported, and says how far to trust each answer.",
  applicationName: "Saans",
  // Home-screen app on iPhone (the manifest covers Android and desktop).
  appleWebApp: { capable: true, title: "Saans", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#17352b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${notoSans.variable} ${notoDevanagari.variable} ${bigShoulders.variable} ${notoMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
