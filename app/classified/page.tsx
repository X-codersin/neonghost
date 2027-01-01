import ClassifiedArchive from "./classified-archive";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata(
  "Classified Archive",
  "Seven experiences. One incident file. Recover the fragments and inspect the NEONGHOST classified archive.",
  "/classified",
);

export default function ClassifiedPage() {
  return <ClassifiedArchive />;
}
