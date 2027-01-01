"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function HomeExperience() {
  const router = useRouter();
  const [entering, setEntering] = useState(false);
  const activated = useRef(false);

  function openDoor() {
    if (activated.current) return;
    activated.current = true;
    setEntering(true);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => router.push("/encounter"), reducedMotion ? 60 : 700);
  }

  return (
    <main className={`threshold ${entering ? "threshold-entering" : ""}`}>
      <h1 className="visually-hidden">NEONGHOST: interactive psychological horror</h1>
      <div className="threshold-grain" aria-hidden="true" />
      <div className="room-ceiling" aria-hidden="true" />
      <div className="room-wall" aria-hidden="true" />
      <div className="room-floor" aria-hidden="true" />
      <div className="room-shadow room-shadow-left" aria-hidden="true" />
      <div className="room-shadow room-shadow-right" aria-hidden="true" />
      <div className="room-number mono" aria-hidden="true">0 1</div>

      <div className="doorway-shell">
        <span className="door-glow" aria-hidden="true" />
        <span className="door-leaf" aria-hidden="true">
          <span className="door-panel door-panel-top" />
          <span className="door-panel door-panel-bottom" />
          <span className="door-seam" />
          <button className="door-indicator-hit" type="button" onClick={openDoor} disabled={entering} aria-label="Follow the small green light through the door">
            <span className="door-handle" aria-hidden="true"><span /></span>
          </button>
          <span className="door-shadow-figure" />
        </span>
        <span className="door-frame" aria-hidden="true" />
      </div>

      <div className="threshold-mark" aria-hidden="true"><span>NG</span><i /></div>
      <nav className="threshold-experiences" aria-label="NEONGHOST experiences"><Link className="threshold-catalog-link" href="/last-visitor" aria-label="Open The Last Visitor experience">M14 <i>/</i> THE LAST VISITOR</Link><Link className="threshold-catalog-link" href="/3am" aria-label="Open the 3 AM Experience">M10 <i>/</i> 03:00</Link></nav>
      <p className="threshold-whisper mono" aria-hidden="true">{entering ? "COMING THROUGH" : ""}</p>
      <div className="threshold-vignette" aria-hidden="true" />
      <div className="threshold-flash" aria-hidden="true" />
    </main>
  );
}
