import HauntedComputer from "./haunted-computer";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Haunted Computer", "Someone left this computer running. Explore its files and uncover the hidden visitor.", "/haunted-computer");

export default function HauntedComputerPage() {
  return <HauntedComputer />;
}
