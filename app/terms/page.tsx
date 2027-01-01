import InfoPage from "../info-page";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Terms & Conditions", "Terms for visiting and using NEONGHOST interactive horror experiences.", "/terms");

export default function TermsPage() {
  return <InfoPage eyebrow="LEGAL / 02" title={<>TERMS &<br/>CONDITIONS</>} intro="By accessing NEONGHOST, you agree to use the site responsibly and understand that its experiences are fictional entertainment.">
    <section><h2>1. ACCEPTANCE</h2><p>These terms apply to your use of the NEONGHOST website and its interactive experiences. If you do not agree, stop using the site.</p></section>
    <section><h2>2. USING THE WEBSITE</h2><p>Use the site lawfully and do not interfere with its operation, attempt unauthorized access, disrupt other visitors, or misuse its forms, links, or content. Do not introduce malicious code or use automated requests that impair the site.</p></section>
    <section><h2>3. INTERACTIVE HORROR EXPERIENCES</h2><p>NEONGHOST presents fictional horror scenarios, simulated interfaces, choices, clues, and outcomes for entertainment. The experiences are not real emergency, security, medical, or device-monitoring services. You can stop an experience whenever you wish. See the <a href="/disclaimer">Disclaimer</a> for more detail.</p></section>
    <section><h2>4. INTELLECTUAL PROPERTY</h2><p>Original NEONGHOST material and third-party material remain subject to their respective rights and licenses. You may view and use the experiences for personal, non-commercial entertainment. You may not copy, republish, sell, or redistribute site material except where the rightsholder or applicable license permits it. See <a href="/copyright">Copyright</a>.</p></section>
    <section><h2>5. THIRD-PARTY LINKS</h2><p>The site may link to third-party services, including Instagram. Those services are not operated by NEONGHOST; their content, availability, privacy practices, and terms are controlled by their respective providers.</p></section>
    <section><h2>6. AVAILABILITY & CHANGES</h2><p>We may update, suspend, or remove any part of the site to maintain or improve it. We do not promise that every experience will always be available or error-free. These terms may be updated; the version published on this page applies to current use.</p></section>
    <section><h2>7. LIMITATION</h2><p>To the extent allowed by applicable law, the site and its experiences are provided for entertainment on an “as available” basis. NEONGHOST is not responsible for indirect loss resulting from use or inability to use the site. Nothing in these terms excludes rights or liabilities that cannot legally be excluded.</p></section>
    <section><h2>8. CONTACT</h2><p>For questions, visit <a href="/contact">Contact</a> or message <a href="https://www.instagram.com/neonghostt/" target="_blank" rel="noreferrer">@neonghostt on Instagram</a>. The on-page contact form currently does not deliver messages.</p></section>
  </InfoPage>;
}
