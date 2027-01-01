import UnknownCallsExperience from "./unknown-calls-experience";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata(
  "Unknown Calls",
  "Three calls. Three voices. Answer the unknown calls and find the message that arrived before it was sent.",
  "/unknown-calls",
);

export default function UnknownCallsPage() {
  return <UnknownCallsExperience />;
}
