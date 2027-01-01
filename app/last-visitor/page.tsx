import LastVisitorExperience from "./last-visitor-experience";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata(
  "The Last Visitor",
  "Someone is outside. Look through the peephole, read the messages, and decide whether to let them in.",
  "/last-visitor",
);

export default function LastVisitorPage() {
  return <LastVisitorExperience />;
}
