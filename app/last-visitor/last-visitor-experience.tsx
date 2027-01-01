"use client";

import Image from "next/image";
import Link from "next/link";
import { recordArchiveClue } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, DoorOpen, Eye, Headphones, KeyRound, MessageSquareText, RotateCcw, Share2, X } from "lucide-react";

type Stage = "arrival" | "peephole" | "messages" | "investigation" | "decision" | "ending";
type EndingId = "opened" | "silent" | "escape" | "secret";
type ClueId = "peephole" | "door" | "knocks";

const messages = [
  "I know you heard the bell.",
  "You always count to three.",
  "Please. I am on the inside.",
];

const endings: Record<EndingId, { title: string; label: string; message: string; survived: boolean }> = {
  opened: {
    title: "THE DOOR OPENED BOTH WAYS",
    label: "YOU LET IT IN",
    message: "The lock turns. The hallway is empty. Behind you, your apartment door closes by itself.",
    survived: false,
  },
  silent: {
    title: "IT LEFT",
    label: "YOU STAYED SILENT",
    message: "The footsteps fade down the stairs. Then the doorbell rings once from inside your apartment.",
    survived: true,
  },
  escape: {
    title: "THE HALLWAY LOOPS",
    label: "YOU RAN",
    message: "Every floor has the same open door. At the bottom, someone is waiting in your shoes.",
    survived: false,
  },
  secret: {
    title: "YOU WERE THE VISITOR",
    label: "SECRET ENDING",
    message: "Three knocks from inside. Three from the hall. On the fourth, the apartment is gone. Something is still holding the other side of the door.",
    survived: true,
  },
};

const clueLabels: Record<ClueId, string> = {
  peephole: "THE EMPTY HALL",
  door: "SCRATCHES FROM WITHIN",
  knocks: "THREE KNOCKS ANSWERED",
};

export default function LastVisitorExperience() {
  const { playEffect } = useNeonghostAudio();
  const [stage, setStage] = useState<Stage>("arrival");
  const [status, setStatus] = useState("Someone is outside.");
  const [bellRung, setBellRung] = useState(false);
  const [watched, setWatched] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const [clues, setClues] = useState<ClueId[]>([]);
  const [inspected, setInspected] = useState<ClueId[]>([]);
  const [endingId, setEndingId] = useState<EndingId | null>(null);
  const [variant, setVariant] = useState(0);
  const [shareNote, setShareNote] = useState("");
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyImage, setStoryImage] = useState("");
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const actionLock = useRef(false);
  const actionTimer = useRef<number | null>(null);

  const hasAllClues = clues.length === 3;
  const result = endingId ? endings[endingId] : null;

  const guardedAction = useCallback((action: () => void) => {
    if (actionLock.current) return;
    actionLock.current = true;
    action();
    actionTimer.current = window.setTimeout(() => {
      actionLock.current = false;
      actionTimer.current = null;
    }, 320);
  }, []);

  useEffect(() => () => {
    if (actionTimer.current !== null) window.clearTimeout(actionTimer.current);
  }, []);

  useEffect(() => {
    if (!storyOpen) {
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
      return;
    }
    closeButtonRef.current?.focus();
    function handleDialogKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setStoryOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    window.addEventListener("keydown", handleDialogKeyDown);
    return () => window.removeEventListener("keydown", handleDialogKeyDown);
  }, [storyOpen]);

  function ringDoorbell() {
    guardedAction(() => {
      playEffect("knock");
      setBellRung(true);
      setStatus("The bell rings. A voice from the hall whispers: stay outside.");
    });
  }

  function goTo(next: Stage, message: string) {
    guardedAction(() => {
      setStage(next);
      setStatus(message);
    });
  }

  function addClue(clue: ClueId, message: string) {
    setClues((current) => current.includes(clue) ? current : [...current, clue]);
    setInspected((current) => current.includes(clue) ? current : [...current, clue]);
    recordArchiveClue("last-visitor", clue, clueLabels[clue], clue === "knocks" ? "THREE KNOCKS ANSWERED" : undefined);
    setStatus(message);
  }

  function chooseEnding(choice: EndingId) {
    if (choice === "secret" && !hasAllClues) return;
    guardedAction(() => {
      setEndingId(choice);
      setStage("ending");
      setStatus(endings[choice].message);
    });
  }

  function replay() {
    guardedAction(() => {
      setStage("arrival");
      setStatus("Someone is outside.");
      setBellRung(false);
      setWatched(false);
      setMessageIndex(0);
      setClues([]);
      setInspected([]);
      setEndingId(null);
      setShareNote("");
      setStoryImage("");
      setStoryOpen(false);
      setVariant((current) => (current + 1 + Math.floor(Math.random() * 2)) % 3);
    });
  }

  async function shareResult() {
    if (!endingId || !result) return;
    const url = `${window.location.origin}/last-visitor`;
    const text = `I met the last visitor: ${result.label}. Would you open the door?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "THE LAST VISITOR / NEONGHOST", text, url });
        setShareNote("THE CHALLENGE WAS SHARED.");
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("CHALLENGE LINK COPIED.");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("CHALLENGE LINK COPIED.");
      } catch {
        setShareNote(`SHARE THIS LINK: www.neonghost.life/last-visitor`);
      }
    }
  }

  function createStoryCard(event: MouseEvent<HTMLButtonElement>) {
    if (!endingId || !result) return;
    returnFocusRef.current = event.currentTarget;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const context = canvas.getContext("2d");
    if (!context) {
      setShareNote("STORY CARD IS NOT AVAILABLE IN THIS BROWSER.");
      return;
    }
    const glow = context.createRadialGradient(540, 710, 60, 540, 710, 900);
    glow.addColorStop(0, endingId === "silent" ? "#1c2511" : "#271014");
    glow.addColorStop(1, "#08090c");
    context.fillStyle = glow;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#b8ff3677";
    context.lineWidth = 3;
    context.strokeRect(54, 54, 972, 1812);
    context.fillStyle = "#b8ff36";
    context.font = "32px monospace";
    context.letterSpacing = "8px";
    context.fillText("NEONGHOST  /  CASE 014", 102, 160);
    context.fillStyle = "#ededed";
    context.font = "bold 92px Arial Narrow, Arial, sans-serif";
    context.fillText("SOMEONE", 100, 610);
    context.fillText("WAS OUTSIDE.", 100, 720);
    context.fillStyle = endingId === "silent" || endingId === "secret" ? "#b8ff36" : "#d72638";
    context.font = "bold 64px Arial, sans-serif";
    context.fillText(result.label, 100, 1010, 880);
    context.fillStyle = "#ededed";
    context.font = "bold 54px Arial Narrow, Arial, sans-serif";
    const titleLines = result.title.match(/.{1,19}(?:\s|$)/g) ?? [result.title];
    titleLines.slice(0, 3).forEach((line, index) => context.fillText(line.trim(), 100, 1110 + index * 70, 860));
    context.fillStyle = "#b4b7ad";
    context.font = "30px monospace";
    context.fillText("WOULD YOU LET THEM IN?", 100, 1425);
    context.fillStyle = "#ededed";
    context.font = "28px monospace";
    context.fillText("www.neonghost.life/last-visitor", 100, 1730);
    context.fillStyle = "#a4a79d";
    context.font = "28px monospace";
    context.fillText("@neonghostt", 820, 1790);
    setStoryImage(canvas.toDataURL("image/png"));
    setStoryOpen(true);
  }

  function downloadStoryCard() {
    if (!storyImage) return;
    const anchor = document.createElement("a");
    anchor.href = storyImage;
    anchor.download = "neonghost-last-visitor-story.png";
    anchor.click();
    setShareNote("STORY CARD SAVED.");
  }

  async function shareStoryCard() {
    if (!storyImage || !result) return;
    try {
      const response = await fetch(storyImage);
      const file = new File([await response.blob()], "neonghost-last-visitor-story.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: "THE LAST VISITOR / NEONGHOST", text: result.label });
        setShareNote("STORY CARD SHARED.");
      } else downloadStoryCard();
    } catch {
      downloadStoryCard();
    }
  }

  const stageTitle = stage === "arrival" ? "THE ARRIVAL" : stage === "peephole" ? "THE PEEPHOLE" : stage === "messages" ? "THE MESSAGES" : stage === "investigation" ? "INVESTIGATION" : stage === "decision" ? "THE DECISION" : "THE LAST VISITOR";

  return <main className={`last-visitor lv-stage-${stage} lv-variant-${variant}`}>
    <div className="lv-atmosphere" aria-hidden="true" />
    <header className="lv-header">
      <Link href="/" aria-label="Return to NEONGHOST homepage"><ArrowLeft size={17} /><span>NEONGHOST</span></Link>
      <span>FIELD RECORD / 014</span>
      <span className="lv-header-light"><i /> 03:17</span>
    </header>

    <section className="lv-experience" aria-labelledby="lv-title">
      <div className="lv-stage-line"><span>LAST VISITOR</span><span aria-hidden="true">/</span><h1 id="lv-title">{stageTitle}</h1></div>
      <div className={`lv-room ${stage === "peephole" || (stage === "investigation" && inspected.includes("peephole")) ? "lv-room-peephole" : ""} ${watched ? "lv-watched" : ""}`}>
        <div className="lv-room-ceiling" />
        <div className="lv-room-wall" />
        <div className="lv-room-floor" />
        <div className={`lv-apartment-door ${stage === "investigation" && inspected.includes("door") ? "lv-door-marked" : ""}`}>
          <span className="lv-door-number">14</span><span className="lv-door-chain" /><span className="lv-door-handle" /><span className="lv-door-lock" />
        </div>
        <div className="lv-door-shadow" />
        <div className="lv-hallway">
          <div className="lv-hall-light" />
          <div className="lv-hall-door" />
          <div className={`lv-figure ${watched ? "lv-figure-moved" : ""}`} aria-hidden="true"><i /><b /><span /></div>
          {stage === "peephole" && <div className="lv-peephole-ring" aria-hidden="true"><span>HALL / LIVE</span></div>}
        </div>
        <div className="lv-bell-unit"><span className={bellRung ? "lv-bell-lit" : ""} /><b>CALL</b></div>
        <div className="lv-floor-shadow" />
        <div className="lv-scanlines" aria-hidden="true" />
      </div>

      <div className="lv-console" aria-live="polite" aria-atomic="true">
        <div className="lv-console-copy">
          <span className="lv-eyebrow">{stage === "ending" && result ? result.label : stage === "messages" ? `MESSAGE ${messageIndex + 1} / 03` : stage === "decision" ? (hasAllClues ? "THREE CLUES FOUND" : "CHOOSE CAREFULLY") : "NO CAMERA / NO MICROPHONE"}</span>
          {stage === "messages" ? <p className="lv-main-message">{messages[messageIndex]}</p> : stage === "ending" && result ? <><h2 className="lv-ending-title">{result.title}</h2><p className="lv-main-message">{result.message}</p></> : <p className="lv-main-message">{status}</p>}
        </div>

        {stage === "arrival" && <div className="lv-actions">
          {!bellRung ? <button className="lv-action lv-action-green" onClick={ringDoorbell}><span className="lv-button-icon"><i className="lv-bell-glyph" /></span>ANSWER THE DOORBELL<ArrowRight size={16} /></button>
            : <button className="lv-action lv-action-green" onClick={() => goTo("peephole", "A figure waits at the far end of the hall.")}><Eye size={17} />CHECK THE PEEPHOLE<ArrowRight size={16} /></button>}
        </div>}

        {stage === "peephole" && <div className="lv-actions">
          <button className="lv-action" onClick={() => guardedAction(() => { setWatched(true); addClue("peephole", "The figure moved. The reflection in the glass did not."); })}><Eye size={17} />WATCH THE HALL AGAIN<ArrowRight size={16} /></button>
          <button className="lv-action lv-action-green" onClick={() => { setMessageIndex(0); goTo("messages", messages[0]); }}><MessageSquareText size={17} />READ THE MESSAGE<ArrowRight size={16} /></button>
        </div>}

        {stage === "messages" && <div className="lv-actions">
          {messageIndex < messages.length - 1
            ? <button className="lv-action lv-action-green" onClick={() => guardedAction(() => setMessageIndex((current) => Math.min(messages.length - 1, current + 1)))}><MessageSquareText size={17} />OPEN NEXT MESSAGE<ArrowRight size={16} /></button>
            : <button className="lv-action lv-action-green" onClick={() => goTo("investigation", "Check the apartment. Listen before you choose.")}><Eye size={17} />INVESTIGATE THE APARTMENT<ArrowRight size={16} /></button>}
        </div>}

        {stage === "investigation" && <>
          <div className="lv-clue-actions">
            <button onClick={() => guardedAction(() => addClue("door", "The scratches are on your side of the lock."))} aria-pressed={inspected.includes("door")}><DoorOpen size={17} /><span>INSPECT THE DOOR</span><i>{inspected.includes("door") ? "FOUND" : ""}</i></button>
            <button onClick={() => guardedAction(() => { setWatched(true); addClue("peephole", "The figure has moved closer. Its shadow points toward your side of the door."); })} aria-pressed={inspected.includes("peephole")}><Eye size={17} /><span>CHECK THE PEEPHOLE</span><i>{inspected.includes("peephole") ? "FOUND" : ""}</i></button>
            <button onClick={() => guardedAction(() => addClue("knocks", "Three knocks from inside the wall. Three answer from the hall."))} aria-pressed={inspected.includes("knocks")}><Headphones size={17} /><span>LISTEN AT THE WALL</span><i>{inspected.includes("knocks") ? "FOUND" : ""}</i></button>
          </div>
          <div className="lv-clue-count" aria-label={`${clues.length} of 3 hidden clues found`}><span>{clues.length} / 3 CLUES</span><span>{clueLabelsList(clues)}</span></div>
          <button className="lv-action lv-action-green lv-continue" onClick={() => goTo("decision", "Someone is still waiting. What do you do?")}><KeyRound size={17} />MAKE YOUR DECISION<ArrowRight size={16} /></button>
        </>}

        {stage === "decision" && <div className="lv-actions lv-decisions">
          <button className="lv-action lv-action-danger" onClick={() => chooseEnding("opened")}><DoorOpen size={17} />OPEN THE DOOR<ArrowRight size={16} /></button>
          <button className="lv-action" onClick={() => chooseEnding("silent")}><span className="lv-silence-icon">...</span>STAY SILENT<ArrowRight size={16} /></button>
          <button className="lv-action" onClick={() => chooseEnding("escape")}><ArrowLeft size={17} />ESCAPE<ArrowRight size={16} /></button>
          {hasAllClues && <button className="lv-action lv-action-secret" onClick={() => chooseEnding("secret")}><span className="lv-secret-mark">03</span>ANSWER FROM INSIDE<ArrowRight size={16} /></button>}
        </div>}

        {stage === "ending" && <div className="lv-ending-actions">
          <p className={`lv-outcome ${result?.survived ? "lv-outcome-survived" : "lv-outcome-lost"}`}>{result?.survived ? "YOU MADE IT OUT" : "THE DOOR IS STILL OPEN"}</p>
          <button className="lv-action lv-action-green" onClick={() => { void shareResult(); }}><Share2 size={17} />CHALLENGE A FRIEND<ArrowRight size={16} /></button>
          <button className="lv-action" onClick={createStoryCard}><Eye size={17} />MAKE A STORY CARD<ArrowRight size={16} /></button>
          <button className="lv-action" onClick={replay}><RotateCcw size={17} />REPLAY THE NIGHT<ArrowRight size={16} /></button>
          {shareNote && <p className="lv-share-note" role="status">{shareNote}</p>}
        </div>}
      </div>

      <div className="lv-discovered" aria-label="Discovered clues">
        {clues.map((clue) => <span key={clue}>{clueLabels[clue]}</span>)}
      </div>
    </section>
    {endingId && !storyOpen && <AdSlot slotId={AD_SLOTS.visitorEnding} />}

    <footer className="lv-footer"><span>KEEP THE CHAIN ON.</span><span>FICTIONAL EXPERIENCE / NO DEVICE ACCESS</span><Link href="/" aria-label="Leave the experience and return home">LEAVE <ArrowLeft size={13} /></Link></footer>

    {storyOpen && result && <div className="lv-story-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setStoryOpen(false); }}>
      <section ref={dialogRef} className="lv-story-dialog" role="dialog" aria-modal="true" aria-labelledby="lv-story-title">
        <button ref={closeButtonRef} type="button" className="lv-story-close" onClick={() => setStoryOpen(false)} aria-label="Close story card"><X size={19} /></button>
        <h2 id="lv-story-title">TAKE IT WITH YOU.</h2>
        <p>Your last visitor result.</p>
        {storyImage && <Image src={storyImage} alt={`NEONGHOST story card: ${result.label} - ${result.title}`} width={360} height={640} unoptimized className="lv-story-image" />}
        <div className="lv-story-buttons"><button onClick={downloadStoryCard}>DOWNLOAD</button><button onClick={() => { void shareStoryCard(); }}>SHARE IMAGE</button></div>
        <span className="lv-story-handle">@neonghostt</span>
      </section>
    </div>}
  </main>;
}

function clueLabelsList(clues: ClueId[]) {
  return clues.map((clue) => clueLabels[clue]).join(" / ") || "LOOK CLOSELY";
}
