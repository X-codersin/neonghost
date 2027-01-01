import InfoPage from "../info-page";
import ContactForm from "./contact-form";
import { pageMetadata } from "../seo";

export const metadata = pageMetadata("Contact", "Contact NEONGHOST or message @neonghostt on Instagram. The on-site form currently validates locally and does not send messages.", "/contact");

export default function ContactPage() {
  return <InfoPage eyebrow="CONTACT / SIGNAL OPEN" title={<>SEND A<br/>SIGNAL.</>} intro="Questions, feedback, something you noticed in the dark?">
    <ContactForm/>
  </InfoPage>;
}
