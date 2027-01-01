import Link from "next/link";

const footerLinks = [
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy Policy", "/privacy"],
  ["Terms & Conditions", "/terms"],
  ["Disclaimer", "/disclaimer"],
  ["Copyright", "/copyright"],
] as const;

const experienceLinks = [
  ["Random Encounter", "/encounter"],
  ["Haunted Computer", "/haunted-computer"],
  ["Can You Survive?", "/survive"],
  ["The Last Visitor", "/last-visitor"],
  ["Unknown Calls", "/unknown-calls"],
  ["Haunted Gallery", "/haunted-gallery"],
  ["3 AM Experience", "/3am"],
  ["Classified Archive", "/classified"],
] as const;

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link href="/" className="site-footer-brand">NEONGHOST<span>®</span></Link>
      <div className="site-footer-navs">
        <nav aria-label="Experiences" className="site-footer-links site-footer-experiences">
          {experienceLinks.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <nav aria-label="Information and legal links" className="site-footer-links">
          {footerLinks.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
          <a href="https://www.instagram.com/neonghostt/" target="_blank" rel="noreferrer">Instagram <span>(@neonghostt)</span></a>
        </nav>
      </div>
      <span className="site-footer-note">DON&apos;T JUST WATCH THE HORROR. EXPERIENCE IT.</span>
    </footer>
  );
}
