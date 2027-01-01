import ThreeAmExperience from "./three-am-experience";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("3 AM Experience", "You should not be awake at 3:00 AM. Explore the dark room and find what moved.", "/3am");

export default function ThreeAmPage() {
  return <ThreeAmExperience />;
}
