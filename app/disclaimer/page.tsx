import InfoPage from "../info-page";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Disclaimer", "Important information about NEONGHOST fictional horror entertainment and simulated device interfaces.", "/disclaimer");

export default function DisclaimerPage() {
  return <InfoPage eyebrow="LEGAL / 03" title="A FICTIONAL SIGNAL." intro="Please read before entering an experience.">
    <div className="info-callout"><span>FICTIONAL ENTERTAINMENT</span><p>NEONGHOST is made for interactive horror entertainment. Scenarios, characters, events, and outcomes are fictional.</p></div>
    <section><h2>SIMULATED DEVICES</h2><p>Computer, clock, phone, call, message, file, and warning screens shown in an experience are simulated props. NEONGHOST does not access your real phone calls, messages, contacts, camera, microphone, or personal files. The Haunted Computer does not access your device&apos;s filesystem.</p></section>
    <section><h2>CONTENT & YOUR WELLBEING</h2><p>Some scenes may be frightening, tense, or psychologically intense. Do not continue if an experience makes you uncomfortable; you can leave or close it at any time. Do not use an experience as a substitute for real-world safety or emergency assistance.</p></section>
    <section><h2>EXTERNAL SERVICES</h2><p>Links to external websites are provided for convenience. Those services are outside NEONGHOST&apos;s control and may have their own content, availability, and privacy practices.</p></section>
  </InfoPage>;
}
