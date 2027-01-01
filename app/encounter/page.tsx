import RandomEncounter from "./random-encounter";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Random Encounter", "Look carefully. Something in the room has changed. Find the anomaly before it finds you.", "/encounter");

export default function EncounterPage() {
  return <RandomEncounter />;
}
