import type { MetadataRoute } from "next";

const routes = [
  "/",
  "/encounter",
  "/haunted-computer",
  "/survive",
  "/last-visitor",
  "/unknown-calls",
  "/haunted-gallery",
  "/3am",
  "/classified",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/disclaimer",
  "/copyright",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({ url: `https://www.neonghost.life${route}` }));
}
