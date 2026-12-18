import type { MetadataRoute } from "next";

/**
 * Web app manifest: lets people add Saans to their home screen and open it like an app.
 * No service worker on purpose: air-quality answers must be live, so an offline copy would mislead.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saans: clean-air slots for winter practice",
    short_name: "Saans",
    description: "Which ground, and when: compare nearby air-quality readings and how far to trust them.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#eceeea",
    theme_color: "#17352b",
    lang: "en-IN",
    categories: ["health", "sports", "weather"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
