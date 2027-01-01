"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useNeonghostAudio } from "./audio/audio-provider";
import AdSlot from "./ads/ad-slot";
import { AD_SLOTS } from "./ads/config";

const openingLines = [
  "YOU WERE NOT SUPPOSED TO FIND THIS PLACE.",
  "WE THOUGHT IT WAS EMPTY.",
  "IT IS NOT.",
] as const;

const experiences = [
  ["01", "RANDOM ENCOUNTER", "Something in the room changed.", "/encounter"],
  ["02", "HAUNTED COMPUTER", "The machine remembers its last user.", "/haunted-computer"],
  ["03", "CAN YOU SURVIVE?", "Every choice leaves a mark.", "/survive"],
  ["04", "THE LAST VISITOR", "Someone is waiting outside.", "/last-visitor"],
  ["05", "UNKNOWN CALLS", "The line should be disconnected.", "/unknown-calls"],
  ["06", "HAUNTED GALLERY", "Look at the photographs twice.", "/haunted-gallery"],
  ["07", "3 AM EXPERIENCE", "The room changes at 03:00.", "/3am"],
  ["08", "CLASSIFIED ARCHIVE", "Seven reports. One room.", "/classified"],
] as const;

type EnvironmentEvent = "figure" | "light" | "shadow" | "distortion";

const eventMessages: Record<EnvironmentEvent, string> = {
  figure: "THE CORRIDOR WAS EMPTY A MOMENT AGO.",
  light: "LIGHT SOURCE: UNRECORDED.",
  shadow: "THE SHADOW IS FACING THE WRONG WAY.",
  distortion: "FRAME 001 / POSITION CHANGED.",
};

export default function HomeExperience() {
  const { playEffect } = useNeonghostAudio();
  const router = useRouter();
  const [opening, setOpening] = useState(true);
  const [openingLine, setOpeningLine] = useState(-1);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [entering, setEntering] = useState(false);
  const [environmentEvent, setEnvironmentEvent] = useState<EnvironmentEvent | null>(null);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [waitMessage, setWaitMessage] = useState(false);
  const openingTimer = useRef<number | null>(null);
  const activated = useRef(false);
  const focusEntryAfterOpening = useRef(false);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const entryRef = useRef<HTMLButtonElement | null>(null);

  function clearOpeningTimer() {
    if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
    openingTimer.current = null;
  }

  function skipOpening() {
    clearOpeningTimer();
    focusEntryAfterOpening.current = true;
    setOpening(false);
  }

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMotionPreference = () => {
      setReducedMotion(motionQuery.matches);
      if (motionQuery.matches) {
        clearOpeningTimer();
        setOpening(false);
      }
    };
    applyMotionPreference();
    motionQuery.addEventListener("change", applyMotionPreference);
    return () => {
      motionQuery.removeEventListener("change", applyMotionPreference);
      clearOpeningTimer();
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || !opening) return;
    let nextLine = 0;
    const pauses = [2100, 1750, 1900];
    const advance = () => {
      if (nextLine >= openingLines.length) {
        setOpening(false);
        return;
      }
      const line = nextLine;
      nextLine += 1;
      setOpeningLine(line);
      openingTimer.current = window.setTimeout(advance, pauses[line]);
    };
    openingTimer.current = window.setTimeout(advance, 450);
    skipRef.current?.focus();
    return clearOpeningTimer;
  }, [opening, reducedMotion]);

  useEffect(() => {
    if (!opening && focusEntryAfterOpening.current) {
      focusEntryAfterOpening.current = false;
      entryRef.current?.focus();
    }
  }, [opening]);

  useEffect(() => {
    if (opening || reducedMotion) return;
    let remaining = 3;
    let eventTimer = 0;
    let clearTimer = 0;
    const kinds: EnvironmentEvent[] = ["figure", "light", "shadow", "distortion"];
    for (let index = kinds.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [kinds[index], kinds[swap]] = [kinds[swap], kinds[index]];
    }
    const scheduleEvent = () => {
      if (remaining <= 0) return;
      eventTimer = window.setTimeout(() => {
        const event = kinds[kinds.length - remaining - 1];
        remaining -= 1;
        setEnvironmentEvent(event);
        clearTimer = window.setTimeout(() => {
          setEnvironmentEvent(null);
          scheduleEvent();
        }, 1900);
      }, 9500 + Math.random() * 10000);
    };
    scheduleEvent();
    return () => {
      window.clearTimeout(eventTimer);
      window.clearTimeout(clearTimer);
    };
  }, [opening, reducedMotion]);

  useEffect(() => {
    if (opening || reducedMotion || waitMessage) return;
    const timer = window.setTimeout(() => setWaitMessage(true), 18000);
    return () => window.clearTimeout(timer);
  }, [opening, reducedMotion, waitMessage]);

  function enterExperience() {
    if (activated.current || entering) return;
    activated.current = true;
    playEffect("door");
    setEntering(true);
    window.setTimeout(() => router.push("/encounter"), reducedMotion ? 60 : 780);
  }

  const worldClass = [
    "ng-home-world",
    environmentEvent ? `ng-event-${environmentEvent}` : "",
    entering ? "ng-home-entering" : "",
  ].filter(Boolean).join(" ");

  return (
    <main className="ng-home">
      <section className={worldClass} aria-label="The NEONGHOST entrance">
        <div className="ng-camera" aria-hidden="true">
          <div className="ng-ceiling" />
          <div className="ng-back-wall" />
          <div className="ng-side ng-side-left" />
          <div className="ng-side ng-side-right" />
          <div className="ng-floor" />
          <div className="ng-pipe ng-pipe-left" />
          <div className="ng-pipe ng-pipe-right" />
          <div className="ng-shadow" />
          <div className="ng-emergency-light" />
          <div className="ng-door">
            <div className="ng-door-inside" />
            <div className="ng-silhouette"><i /></div>
            <div className="ng-door-mark" />
          </div>
          <div className="ng-grain" />
          <div className="ng-vignette" />
          <div className="ng-scanline" />
        </div>

        <div className="ng-home-content" inert={opening}>
          <header className="ng-home-header">
            <Link href="/" className="ng-wordmark" aria-label="NEONGHOST home">NEONGHOST<span> / 00</span></Link>
            <span className="ng-room-status"><i /> ROOM STATUS: OCCUPIED</span>
            <a className="ng-index-jump" href="#experience-index">INDEX <span>08</span></a>
          </header>

          <div className="ng-hero-copy">
            <p className="ng-kicker">ENTRY LOG / {environmentEvent ? "SIGNAL ALTERED" : "NO ADDRESS FOUND"}</p>
            <h1>DON&apos;T LOOK<br /><span>BEHIND YOU.</span></h1>
            <p className="ng-hero-whisper" aria-live="polite">
              {environmentEvent ? eventMessages[environmentEvent] : waitMessage ? "THE INDEX WAS OPEN BEFORE YOU ARRIVED." : "THE DOOR IS STILL WARM."}
            </p>
            {waitMessage && <Link className="ng-secret-link" href="/classified">FILE 00 / ACCESS THE INDEX <span aria-hidden="true">↗</span></Link>}
          </div>

          <div className="ng-room-id" aria-hidden="true">ROOM / 01<br />FLOOR / —</div>
          <button
            className="ng-room-mark"
            type="button"
            onClick={() => setSecretRevealed((shown) => !shown)}
            aria-label="Inspect the scratched room number"
          >
            0<span>1</span>
          </button>
          {secretRevealed && <p className="ng-mark-response" role="status">THE LAST DIGIT WAS SCRAPED AWAY.</p>}

          <div className="ng-entry-wrap">
            <button ref={entryRef} className="ng-entry-button" type="button" onClick={enterExperience} disabled={entering}>
              <span className="ng-entry-light" aria-hidden="true" />
              <span>{entering ? "DOOR OPENING" : "ENTER IF YOU DARE"}</span>
            </button>
            <span className="ng-entry-note">THE HANDLE IS TURNING FROM THE OTHER SIDE.</span>
          </div>

          <a className="ng-scroll-cue" href="#experience-index"><span aria-hidden="true">↓</span> THERE ARE OTHER ROOMS</a>
          <span className="ng-bottom-code" aria-hidden="true">NG / FIELD RECORD 001 / {environmentEvent ? "FRAME LOST" : "LISTENING"}</span>
        </div>

        {opening && <div className="ng-opening" role="dialog" aria-modal="true" aria-label="NEONGHOST opening sequence" onKeyDown={(event) => {
          if (event.key === "Escape") skipOpening();
          if (event.key === "Tab") { event.preventDefault(); skipRef.current?.focus(); }
        }}>
          <p className="ng-opening-label">SIGNAL RECEIVED / SOURCE UNKNOWN</p>
          <p className="ng-opening-line" aria-live="polite">{openingLine >= 0 ? openingLines[openingLine] : ""}</p>
          <button ref={skipRef} className="ng-skip-opening" type="button" onClick={skipOpening}>SKIP OPENING <span aria-hidden="true">↗</span></button>
          <span className="ng-opening-counter" aria-hidden="true">{String(Math.max(0, openingLine + 1)).padStart(2, "0")} / 03</span>
        </div>}
      </section>

      <section className="ng-experience-index" id="experience-index" aria-labelledby="ng-index-title">
        <header className="ng-index-heading">
          <div><p>FOUND MATERIAL / 08 ITEMS</p><h2 id="ng-index-title">THE OTHER ROOMS</h2></div>
          <span aria-hidden="true">DO NOT ENTER ALONE</span>
        </header>
        <ol className="ng-experience-list">
          {experiences.map(([number, title, description, href]) => (
            <li key={href}>
              <Link href={href}>
                <span className="ng-experience-number">{number}</span>
                <span className="ng-experience-name">{title}<small>{description}</small></span>
                <span className="ng-experience-arrow" aria-hidden="true">↗</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="ng-index-footnote">THE RECORDS DO NOT AGREE ON WHO LEFT FIRST.</p>
      </section>
      <AdSlot slotId={AD_SLOTS.homeAfterIndex} />
    </main>
  );
}
