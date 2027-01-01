import type { Metadata } from "next";
import "./globals.css";
import SiteFooter from "./site-footer";
import { AudioProvider } from "./audio/audio-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.neonghost.life"),
  title: { default: "NEONGHOST | Interactive Psychological Horror", template: "%s | NEONGHOST" },
  description: "Interactive psychological horror. Don't just watch the horror. Experience it.",
  alternates: { canonical: "/" },
  other: { "google-adsense-account": "ca-pub-9180444071280848" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "NEONGHOST | Interactive Psychological Horror",
    description: "Don't just watch the horror. Experience it.",
    url: "https://www.neonghost.life/",
    siteName: "NEONGHOST",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "NEONGHOST - Interactive Psychological Horror" }],
  },
  twitter: { card: "summary_large_image", title: "NEONGHOST | Interactive Psychological Horror", description: "Don't just watch the horror. Experience it.", images: ["/opengraph-image"] },
};

export const viewport = {
  themeColor: "#08090C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body><AudioProvider>{children}<SiteFooter /></AudioProvider></body></html>;
}
