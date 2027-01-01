import type { Metadata } from "next";

const siteUrl = "https://www.neonghost.life";
const socialImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "NEONGHOST - Interactive Psychological Horror",
};

export function pageMetadata(title: string, description: string, pathname: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: pathname },
    openGraph: {
      title: `${title} | NEONGHOST`,
      description,
      url: `${siteUrl}${pathname}`,
      siteName: "NEONGHOST",
      type: "website",
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | NEONGHOST`,
      description,
      images: [socialImage.url],
    },
  };
}
