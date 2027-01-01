import { Suspense } from "react";
import SurviveExperience from "./survive-experience";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Can You Survive?", "Three doors. Three decisions. Choose how to survive three psychological horror scenarios.", "/survive");

export default function SurvivePage() {
  return <Suspense fallback={<main className="survive"><div className="survive-kicker">THREE SITUATIONS. ONE WAY OUT.</div></main>}><SurviveExperience /></Suspense>;
}
