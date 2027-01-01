import Link from "next/link";
import InfoPage from "../info-page";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("About", "Discover NEONGHOST: interactive psychological horror experiences made to be explored, not just watched.", "/about");

export default function AboutPage() {
  return <InfoPage eyebrow="ABOUT / NEONGHOST" title={<>DON&apos;T JUST WATCH<br/>THE HORROR.</>} intro="Experience it.">
    <p>NEONGHOST is a collection of interactive psychological horror experiences. Enter strange rooms, follow clues, and decide what happens next.</p>
    <p>Each experience invites you to look closer. The story changes when you take part.</p>
    <div className="info-callout"><span>THE PHILOSOPHY</span><p>“Don&apos;t just watch the horror. Experience it.”</p></div>
    <h2>ENTER AN EXPERIENCE</h2>
    <ul className="info-experience-links"><li><Link href="/encounter">Random Encounter <span>01</span></Link></li><li><Link href="/haunted-computer">Haunted Computer <span>02</span></Link></li><li><Link href="/survive">Can You Survive? <span>03</span></Link></li><li><Link href="/3am">3 AM Experience <span>M10</span></Link></li></ul>
    <p className="info-social">Follow <a href="https://www.instagram.com/neonghostt/" target="_blank" rel="noreferrer">@neonghostt on Instagram</a>.</p>
  </InfoPage>;
}
