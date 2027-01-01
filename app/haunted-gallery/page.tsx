import HauntedGalleryExperience from "./haunted-gallery-experience";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata(
  "Haunted Gallery",
  "Eight photographs. Nine frames. Inspect the prints and find what changed in the haunted gallery.",
  "/haunted-gallery",
);

export default function HauntedGalleryPage() {
  return <HauntedGalleryExperience />;
}
