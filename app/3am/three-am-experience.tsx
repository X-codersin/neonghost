"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import Image from "next/image";
import { recordArchiveClue } from "../archive/evidence";
import { ArrowLeft, ArrowRight, Eye, Moon, RotateCcw, Share2, X } from "lucide-react";

type Stage = 0 | 1 | 2 | 3 | 4 | 5;
type Ending = "survived" | "followed" | "secret";
type RoomObject = "clock" | "window" | "book" | "photo" | "underbed" | "door" | "lamp" | "mirror" | "notification";

const roomObjects: { id: RoomObject; label: string; clue?: string }[] = [
  { id: "clock", label: "DIGITAL CLOCK" },
  { id: "window", label: "MOONLIT WINDOW" },
  { id: "book", label: "CLOSED BOOK" },
  { id: "photo", label: "FAMILY PHOTO", clue: "In the photo, the bedroom door is open." },
  { id: "underbed", label: "UNDER THE BED", clue: "A wet footprint points toward the bed." },
  { id: "door", label: "BEDROOM DOOR" },
  { id: "lamp", label: "BEDSIDE LAMP" },
  { id: "mirror", label: "DARK MIRROR" },
];

const anomalyPool: RoomObject[] = ["book", "lamp", "photo"];
const visitorPool: RoomObject[] = ["window", "door", "mirror"];
const stageNames = ["AWAKE", "THE ROOM", "THE FIRST SOUND", "SOMETHING MOVED", "THE VISITOR", "3:00 AM"];

export default function ThreeAmExperience() {
  const { playEffect } = useNeonghostAudio();
  const [stage, setStage] = useState<Stage>(0);
  const [sequence, setSequence] = useState(0);
  const [anomaly, setAnomaly] = useState<RoomObject>("book");
  const [visitor, setVisitor] = useState<RoomObject>("window");
  const [examined, setExamined] = useState<Set<RoomObject>>(() => new Set());
  const [clues, setClues] = useState<Set<string>>(() => new Set());
  const [anomalyFound, setAnomalyFound] = useState(false);
  const [visitorFound, setVisitorFound] = useState(false);
  const [roomMessage, setRoomMessage] = useState("Something in this room is waiting for you to look away.");
  const [ending, setEnding] = useState<Ending | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyImage, setStoryImage] = useState("");
  const [toast, setToast] = useState("");
  const [night, setNight] = useState(0);
  const storyDialogRef = useRef<HTMLElement | null>(null);
  const storyCloseRef = useRef<HTMLButtonElement | null>(null);
  const storyReturnFocusRef = useRef<HTMLElement | null>(null);

  const clueCount = clues.size;
  const canReachSecret = clueCount >= 3;
  const phaseClass = useMemo(() => `threeam stage-${stage} night-${night % 3}`, [stage, night]);

  useEffect(() => {
    if (!storyOpen) {
      storyReturnFocusRef.current?.focus();
      storyReturnFocusRef.current = null;
      return;
    }
    storyCloseRef.current?.focus();
    function handleDialogKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setStoryOpen(false);
        return;
      }
      if (event.key !== "Tab" || !storyDialogRef.current) return;
      const focusable = [...storyDialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled])')];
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

  function beginNight() {
    const nextAnomaly = anomalyPool[Math.floor(Math.random() * anomalyPool.length)];
    const nextVisitor = visitorPool[Math.floor(Math.random() * visitorPool.length)];
    setSequence((value) => value + 1);
    setAnomaly(nextAnomaly);
    setVisitor(nextVisitor);
    setStage(1);
    setExamined(new Set());
    setClues(new Set());
    setAnomalyFound(false);
    setVisitorFound(false);
    setEnding(null);
    setStoryImage("");
    setStoryOpen(false);
    setRoomMessage("02:58. The house has gone quiet.");
  }

  function addClue(clue: string) {
    setClues((current) => new Set(current).add(clue));
    const labels: Record<string, string> = {
      footprint: "WET FOOTPRINT / POINTS TOWARD THE BED",
      photograph: "FAMILY PHOTO / BEDROOM DOOR OPEN",
      notification: "UNKNOWN MESSAGE / I CAN SEE THE BED",
      "moved-object": "ANOMALY / SOMETHING MOVED",
      visitor: "VISITOR / PRESENT BEFORE YOU WOKE",
    };
    recordArchiveClue("three-am", clue, labels[clue] ?? clue.toUpperCase());
  }

  function inspectObject(id: RoomObject) {
    if (id === "clock") playEffect("terminal");
    else if (id === "underbed" || id === "door") playEffect("footstep");
    if (stage === 1) {
      setExamined((current) => new Set(current).add(id));
      const object = roomObjects.find((item) => item.id === id);
      if (id === "underbed") { addClue("footprint"); setRoomMessage(object?.clue ?? "A footprint points toward the bed."); }
      else if (id === "photo") { addClue("photograph"); setRoomMessage(object?.clue ?? "The door in the photo is open."); }
      else if (id === "clock") setRoomMessage("02:58. The seconds are counting backward.");
      else if (id === "window") setRoomMessage("The moonlight stops at the glass. Something is blocking it outside.");
      else if (id === "door") setRoomMessage("The handle is cold. You hear breathing on the other side.");
      else if (id === "lamp") setRoomMessage("The bulb is warm. You have not turned it on.");
      else if (id === "mirror") setRoomMessage("Your reflection is looking toward the bedroom door.");
      else setRoomMessage("The book is open to a page you do not remember reading.");
      return;
    }
    if (stage === 2 && id === "clock") setRoomMessage("02:59:60. That is not a real time.");
    if (stage === 2 && id === "notification") { addClue("notification"); setRoomMessage("UNKNOWN: I can see the bed. Why are you looking at the phone?"); }
    if (stage === 3) {
      if (id === anomaly) { setAnomalyFound(true); addClue("moved-object"); setRoomMessage("You remember where it was. Something moved it while you were looking away."); }
      else setRoomMessage("That was already there. Look at the room, not the shadows.");
    }
    if (stage === 4) {
      if (id === visitor) { setVisitorFound(true); addClue("visitor"); setRoomMessage("You found it. It has been standing there since before you woke."); }
      else setRoomMessage("Nothing. Only your own shape, where you left it.");
    }
  }

  function enterNextStage() {
    setRoomMessage("");
    setStage((current) => Math.min(current + 1, 5) as Stage);
  }

  function chooseEnding(choice: Ending) {
    if (choice === "secret" && !canReachSecret) return;
    recordArchiveClue("three-am", `ending-${choice}`, `03:00 / ${choice.toUpperCase()}`, "03:00");
    setEnding(choice);
    setStage(5);
    setRoomMessage("");
  }

  const resultTitle = ending === "survived" ? "YOU SURVIVED" : ending === "secret" ? "IT KNOWS YOUR NAME" : "IT FOLLOWED YOU";
  const resultLine = ending === "survived"
    ? "You made it outside. The clock in your car still says 03:00."
    : ending === "secret"
      ? "You say the name from the photograph. The room exhales. The clock starts again."
      : "The room is empty now. Something is standing just beyond the next doorway.";

  const shareResult = useCallback(async () => {
    const url = `${window.location.origin}/3am`;
    const shareText = `I made it through 3 AM: ${resultTitle}. Think you can stay awake?`;
    try {
      if (navigator.share) await navigator.share({ title: "NEONGHOST — 3 AM", text: shareText, url });
      else { await navigator.clipboard.writeText(`${shareText} ${url}`); setToast("CHALLENGE COPIED"); }
    } catch {
      try { await navigator.clipboard.writeText(`${shareText} ${url}`); setToast("CHALLENGE COPIED"); }
      catch { setToast("SHARE LINK: www.neonghost.life/3am"); }
    }
  }, [resultTitle]);

  function createStoryCard(event: MouseEvent<HTMLButtonElement>) {
    storyReturnFocusRef.current = event.currentTarget;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#08090c";
    context.fillRect(0, 0, 1080, 1920);
    const glow = context.createRadialGradient(540, 780, 40, 540, 780, 720);
    glow.addColorStop(0, ending === "followed" ? "#351016" : "#16200d");
    glow.addColorStop(1, "#08090c");
    context.fillStyle = glow;
    context.fillRect(0, 0, 1080, 1920);
    context.strokeStyle = "#b8ff3688";
    context.lineWidth = 2;
    context.strokeRect(58, 58, 964, 1804);
    context.fillStyle = "#b8ff36";
    context.font = "28px monospace";
    context.letterSpacing = "8px";
    context.fillText("NEONGHOST  /  03:00", 104, 172);
    context.fillStyle = "#ededed";
    context.font = "bold 96px Arial Narrow, Arial, sans-serif";
    context.fillText("I WAS AWAKE.", 100, 650);
    context.fillText("I SAW IT MOVE.", 100, 770);
    context.fillStyle = ending === "followed" ? "#d72638" : "#b8ff36";
    context.font = "bold 74px Arial, sans-serif";
    context.fillText(resultTitle, 100, 1050, 880);
    context.fillStyle = "#b7b9ae";
    context.font = "32px monospace";
    context.fillText("Would you make it to 3 AM?", 100, 1160);
    context.fillStyle = "#ededed";
    context.font = "30px monospace";
    context.fillText("www.neonghost.life/3am", 100, 1730);
    context.fillStyle = "#87897e";
    context.font = "26px monospace";
    context.fillText("@neonghostt", 820, 1790);
    setStoryImage(canvas.toDataURL("image/png"));
    setStoryOpen(true);
  }

  async function downloadStoryCard() {
    if (!storyImage) return;
    const anchor = document.createElement("a");
    anchor.href = storyImage;
    anchor.download = "neonghost-3am-story.png";
    anchor.click();
    setToast("STORY CARD SAVED");
  }

  async function shareStoryCard() {
    if (!storyImage) return;
    try {
      const response = await fetch(storyImage);
      const file = new File([await response.blob()], "neonghost-3am-story.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: "NEONGHOST — 3 AM", text: resultTitle });
      } else await downloadStoryCard();
    } catch { await downloadStoryCard(); }
  }

  return <main className={phaseClass}>
    <div className="threeam-scanlines" aria-hidden="true" />
    <header className="threeam-header"><Link href="/" aria-label="Return to NEONGHOST"><ArrowLeft size={17}/><span>NEONGHOST</span></Link><span>EXPERIENCE / M10</span><span className="threeam-clock-readout" aria-live="polite">{ending ? "03:00" : stage < 2 ? "02:58" : stage < 5 ? "02:59" : "03:00"}</span></header>
    {stage === 0 ? <section className="threeam-intro"><div className="intro-moon"><Moon size={30}/></div><div className="threeam-micro">A ROOM THAT IS NOT EMPTY</div><h1>YOU SHOULD<br/>NOT BE AWAKE<br/><em>AT 3:00 AM.</em></h1><p>LIGHTS OUT. PHONE DOWN.<br/>DON&apos;T LOOK UNDER THE BED.</p><button className="threeam-enter" onClick={beginNight}>STAY AWAKE <ArrowRight size={17}/></button><span className="threeam-at">@neonghostt</span></section> : <>
      <div className="threeam-stagebar" aria-label={`Stage ${stage} of 5: ${stageNames[stage]}`}><span>0{stage} / 05</span><h1 className="threeam-stage-title">{ending ? "THE END" : stageNames[stage]}</h1><span>{clueCount} CLUES</span></div>
      <section className={`bedroom bedroom-seq-${sequence % 3}`} aria-label="Interactive dark bedroom scene">
        <div className="bedroom-ceiling"/><div className="bedroom-backwall"/><div className="bedroom-sidewall"/><div className="bedroom-floor"/>
        <div className="moon-window"><span className="moon-disc"/><i/><b/><span className="window-shadow"/></div>
        <div className="curtain curtain-left"/><div className="curtain curtain-right"/>
        <div className="bed-frame"><div className="bed-headboard"/><div className="pillow pillow-one"/><div className="pillow pillow-two"/><div className="bed-blanket"/><div className="bed-darkness"/></div>
        <div className={`nightstand ${stage >= 3 && anomaly === "lamp" ? "moved" : ""}`}><div className="drawer"/><div className="drawer-handle"/><div className="nightstand-top"/></div>
        <div className={`lamp ${stage >= 3 && anomaly === "lamp" ? "lamp-moved" : ""}`}><i/><b/><span/></div>
        <div className={`book-art ${stage >= 3 && anomaly === "book" ? "book-moved" : ""}`}><i/><b/></div>
        <div className={`photo-frame ${stage >= 3 && anomaly === "photo" ? "photo-moved" : ""}`}><span/><i/></div>
        <div className="mirror-art"><span/></div>
        <div className="room-clock"><span>{stage >= 5 || ending ? "03:00" : stage >= 2 ? "02:59" : "02:58"}</span><i/></div>
        <div className="door-art"><i/><b/></div>
        <div className={`figure figure-${visitor} ${stage >= 4 ? "figure-visible" : ""}`} aria-hidden="true"><i/><b/><span/></div>
        <div className="underbed-eye" aria-hidden="true"/>
        <div className="room-hotspots">
          {stage === 1 && <>
            <Hotspot id="clock" label="Inspect the digital clock" className="hotspot-clock" onClick={inspectObject}/>
            <Hotspot id="window" label="Inspect the moonlit window" className="hotspot-window" onClick={inspectObject}/>
            <Hotspot id="book" label="Inspect the closed book" className="hotspot-book" onClick={inspectObject}/>
            <Hotspot id="photo" label="Inspect the family photo" className="hotspot-photo" onClick={inspectObject}/>
            <Hotspot id="underbed" label="Look under the bed for a clue" className="hotspot-underbed" onClick={inspectObject}/>
            <Hotspot id="door" label="Inspect the bedroom door" className="hotspot-door" onClick={inspectObject}/>
            <Hotspot id="lamp" label="Inspect the bedside lamp" className="hotspot-lamp" onClick={inspectObject}/>
            <Hotspot id="mirror" label="Inspect the dark mirror" className="hotspot-mirror" onClick={inspectObject}/>
          </>}
          {stage === 2 && <><Hotspot id="clock" label="Check the broken clock" className="hotspot-clock" onClick={inspectObject}/><button className="hotspot hotspot-notification" onClick={() => inspectObject("notification" as RoomObject)} aria-label="Open mysterious phone notification"><span>NEW MESSAGE</span><b>UNKNOWN: still awake?</b><i>OPEN MESSAGE</i></button></>}
          {stage === 3 && <>
            <Hotspot id="book" label="Check the book position" className="hotspot-book" onClick={inspectObject}/>
            <Hotspot id="lamp" label="Check the lamp position" className="hotspot-lamp" onClick={inspectObject}/>
            <Hotspot id="photo" label="Check the photograph position" className="hotspot-photo" onClick={inspectObject}/>
          </>}
          {stage === 4 && <>
            <Hotspot id="window" label="Investigate the window" className="hotspot-window" onClick={inspectObject}/>
            <Hotspot id="door" label="Investigate the bedroom door" className="hotspot-door" onClick={inspectObject}/>
            <Hotspot id="mirror" label="Investigate the mirror" className="hotspot-mirror" onClick={inspectObject}/>
          </>}
          {stage === 5 && !ending && <div className="final-glow"/>}
        </div>
      </section>
      <section className="threeam-console" aria-live="polite">
        {ending ? <div className="ending-panel">
          <span className={`ending-label ending-${ending}`}>{ending === "survived" ? "YOU SURVIVED" : ending === "secret" ? "SECRET ENDING" : "IT FOLLOWED YOU"}</span>
          <h1>{resultTitle}</h1><p>{resultLine}</p>
          <div className="ending-actions"><button onClick={shareResult}><Share2 size={15}/> CHALLENGE A FRIEND</button><button onClick={createStoryCard}><Eye size={15}/> STORY CARD</button><button onClick={beginNight}><RotateCcw size={15}/> REPLAY</button></div>
        </div> : <>
          <div className="console-copy"><span className="console-stage">{stageNames[stage]}</span><p>{roomMessage || (stage === 5 ? "03:00. The room is not where you left it." : stage === 2 ? "The clock loses a minute. Your phone lights up." : stage === 3 ? "The room is different from a moment ago." : stage === 4 ? "Something is standing in the room with you." : "")}</p>
            {stage === 1 && <p className="console-hint">Inspect the room. Find what does not belong.</p>}
            {stage === 3 && !anomalyFound && <p className="console-hint">Something changed while you weren&apos;t looking.</p>}
            {stage === 4 && !visitorFound && <p className="console-hint">It is here. Find where it is standing.</p>}
            {stage === 5 && <p className="console-hint">It knows you are awake. Choose.</p>}
          </div>
          {stage === 1 && <button className="stage-advance" disabled={examined.size < 2} onClick={enterNextStage}>I HEARD SOMETHING <ArrowRight size={16}/></button>}
          {stage === 2 && <button className="stage-advance" onClick={enterNextStage}>LOOK AROUND <ArrowRight size={16}/></button>}
          {stage === 3 && <button className="stage-advance" disabled={!anomalyFound} onClick={enterNextStage}>{anomalyFound ? "IT MOVED" : "FIND WHAT MOVED"} <ArrowRight size={16}/></button>}
          {stage === 4 && <button className="stage-advance" disabled={!visitorFound} onClick={enterNextStage}>{visitorFound ? "I SEE YOU" : "FIND THE VISITOR"} <ArrowRight size={16}/></button>}
          {stage === 5 && <div className="final-choices"><button onClick={() => chooseEnding("survived")}>LEAVE THE ROOM</button><button onClick={() => chooseEnding("followed")}>FOLLOW THE WHISPER</button>{canReachSecret && <button className="secret-choice" onClick={() => chooseEnding("secret")}>SAY ITS NAME <span>SECRET</span></button>}</div>}
        </>}
      </section>
      <footer className="threeam-footer"><span>TOUCH THE ROOM TO INSPECT IT</span><span>NO SOUND / NO CAMERA</span><button onClick={() => { setStage(0); setEnding(null); setNight((value) => value + 1); }} aria-label="Return to the beginning">EXIT EXPERIENCE</button></footer>
    </>}
    {toast && <div className="threeam-toast" role="status" onAnimationEnd={() => setToast("")}>{toast}</div>}
    {ending && !storyOpen && <AdSlot slotId={AD_SLOTS.threeAmEnding} />}
    {storyOpen && <div className="story-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setStoryOpen(false); }}><section ref={storyDialogRef} className="story-dialog" role="dialog" aria-modal="true" aria-label="Instagram Story result card"><button ref={storyCloseRef} className="story-close" onClick={() => setStoryOpen(false)} aria-label="Close story card"><X size={18}/></button><h2>TAKE IT WITH YOU.</h2><p>Share your 3 AM result.</p>{storyImage && <Image src={storyImage} alt={`NEONGHOST 3 AM Instagram Story card: ${resultTitle}`} width={360} height={640} unoptimized className="story-preview"/>}<div className="story-actions"><button onClick={downloadStoryCard}>DOWNLOAD STORY</button><button onClick={shareStoryCard}>SHARE IMAGE</button></div><span className="story-handle">@neonghostt</span></section></div>}
  </main>;
}

function Hotspot({ id, label, className, onClick }: { id: RoomObject; label: string; className: string; onClick: (id: RoomObject) => void }) {
  return <button className={`hotspot ${className}`} onClick={() => onClick(id)} aria-label={label}><span className="hotspot-pulse" aria-hidden="true"/></button>;
}
