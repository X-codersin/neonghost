import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdSlot from "./ads/ad-slot";
import { AD_SLOTS } from "./ads/config";

export default function InfoPage({ eyebrow, title, intro, children }: { eyebrow: string; title: ReactNode; intro: string; children: ReactNode }) {
  return (
    <main className="info-page">
      <div className="info-grain" aria-hidden="true" />
      <header className="info-header"><Link href="/" aria-label="Return to NEONGHOST home"><ArrowLeft size={16}/><span>NEONGHOST</span></Link><span>INFORMATION / ARCHIVE</span></header>
      <section className="info-hero"><p>{eyebrow}</p><h1>{title}</h1><div>{intro}</div></section>
      <article className="info-content">{children}</article>
      <AdSlot slotId={AD_SLOTS.infoAfterContent} />
    </main>
  );
}
