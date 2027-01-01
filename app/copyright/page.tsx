import InfoPage from "../info-page";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Copyright", "Copyright information, permitted use, third-party asset ownership, and how to raise a concern about NEONGHOST material.", "/copyright");

export default function CopyrightPage() {
  return <InfoPage eyebrow="LEGAL / 04" title="COPYRIGHT & CREDITS" intro="Creative work has a source. Rights remain with the people and projects that hold them.">
    <section><h2>ORIGINAL MATERIAL</h2><p>Unless a separate credit or license says otherwise, original text, story concepts, interface design, and artwork created specifically for NEONGHOST are presented for NEONGHOST use. All rights in that original material remain with their respective rightsholders. This page does not transfer ownership to visitors.</p><p>Do not reproduce, republish, distribute, or commercially use original NEONGHOST material without permission, except where applicable law allows it.</p></section>
    <section><h2>THIRD-PARTY MATERIAL</h2><p>Third-party names, services, and assets remain the property of their respective owners. The site uses icons from the Lucide React icon package; Lucide is distributed under its own ISC license. View the <a href="https://github.com/lucide-icons/lucide/blob/main/LICENSE" target="_blank" rel="noreferrer">Lucide license</a> and <a href="https://github.com/lucide-icons/lucide" target="_blank" rel="noreferrer">project credits</a>. Their inclusion does not mean NEONGHOST owns Lucide or any other third-party work.</p><p>External services such as Instagram retain their own marks and content rights.</p></section>
    <section><h2>REPORT A CONCERN</h2><p>If you believe material on this site infringes your copyright, identify the material and the original work, explain your concern, and include a way to reach you. Contact us via <a href="https://www.instagram.com/neonghostt/" target="_blank" rel="noreferrer">@neonghostt on Instagram</a>. The website&apos;s contact form currently does not send messages, so it cannot receive reports.</p><p>Reports are reviewed as inquiries; this page is not a formal legal notice process and does not promise a particular outcome.</p></section>
  </InfoPage>;
}
