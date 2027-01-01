"use client";

import Image from "next/image";
import Link from "next/link";
import { recordArchiveClue } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowDownLeft, ArrowLeft, ArrowRight, BatteryFull, Check, ChevronLeft, CircleHelp, ContactRound, Eye, MessageSquareText, Phone, PhoneOff, RotateCcw, Share2, Signal, X } from "lucide-react";

type CallerId = "stranger" | "yourself" | "missing";
type Stage = "incoming" | "conversation" | "message" | "final" | "ending";
type EndingId = "quiet" | "room" | "black" | "source";
type Speaker = "caller" | "you";

type FollowUp = { label: string; reply: string };
type Caller = {
  id: CallerId;
  incoming: string;
  identity: string;
  opening: string;
  questions: [string, string];
  firstReplies: [string, string];
  followUps: [[FollowUp, FollowUp], [FollowUp, FollowUp]];
  messageTitle: string;
  message: string;
  clueName: string;
  clueText: string;
};

const callers: Caller[] = [
  {
    id: "stranger",
    incoming: "UNKNOWN NUMBER",
    identity: "THE STRANGER",
    opening: "Hi. Sorry. Is there still a fourteenth floor?",
    questions: ["WHO IS THIS?", "WHAT DO YOU NEED?"],
    firstReplies: ["Someone who used to live here. I think.", "I left a key somewhere near your door."],
    followUps: [
      [
        { label: "THERE IS NO FOURTEENTH FLOOR.", reply: "That's what the directory says. It said twelve yesterday, too." },
        { label: "HOW DO YOU KNOW THIS BUILDING?", reply: "I used to leave my shoes outside apartment fourteen." },
      ],
      [
        { label: "YOU HAVE THE WRONG NUMBER.", reply: "Then why is your number written on the landing?" },
        { label: "WHAT DOES THE KEY OPEN?", reply: "A door that stopped appearing. It had no number." },
      ],
    ],
    messageTitle: "NEW MESSAGE / UNKNOWN NUMBER",
    message: "I found the old directory. Your floor is listed twice.",
    clueName: "STAIRWELL / 14",
    clueText: "Directory revision: floor 14 removed. Stairwell line left open.",
  },
  {
    id: "yourself",
    incoming: "YOUR NUMBER",
    identity: "YOURSELF",
    opening: "Don't answer the next call.",
    questions: ["WHO IS THIS?", "HOW DO YOU KNOW ABOUT THE CALLS?"],
    firstReplies: ["You. One minute from now.", "I'm in the recording. Listen to the part before you picked up."],
    followUps: [
      [
        { label: "PROVE IT.", reply: "The screen says 03:17. It said 03:17 when I called, too." },
        { label: "I'M HANGING UP.", reply: "You did. That's why I called again." },
      ],
      [
        { label: "THERE IS NO RECORDING.", reply: "There will be. It starts with this exact sentence." },
        { label: "WHAT HAPPENS NEXT?", reply: "A call from a number that isn't there." },
      ],
    ],
    messageTitle: "VOICE MESSAGE / YOUR NUMBER",
    message: "You called me from here before you arrived.",
    clueName: "CALL LOG / REVERSED",
    clueText: "Outgoing call timestamp precedes the incoming call by one minute.",
  },
  {
    id: "missing",
    incoming: "NO CALLER ID",
    identity: "THE MISSING CALLER",
    opening: "You have one message left to hear. Then the calls stop.",
    questions: ["WHO IS THIS?", "WHAT MESSAGE?"],
    firstReplies: ["I was saved under a name that isn't there now.", "The one that arrived before it was sent."],
    followUps: [
      [
        { label: "WHAT WAS THE NAME?", reply: "It was crossed out. Three times. In three different places." },
        { label: "I DON'T KNOW YOU.", reply: "You answered last time." },
      ],
      [
        { label: "THAT ISN'T POSSIBLE.", reply: "The phone knows. It put it in the archive." },
        { label: "HOW DO I STOP THIS?", reply: "Don't answer after the third ring." },
      ],
    ],
    messageTitle: "DELIVERY REPORT / NO CALLER ID",
    message: "Keep the line open. Don't say the name out loud.",
    clueName: "ARCHIVE / 00",
    clueText: "Delivery status: sent before received. Source: ARCHIVE / 00.",
  },
];

const endings: Record<EndingId, { title: string; label: string; message: string; tone: "green" | "red" }> = {
  quiet: {
    title: "THE CALLS STOPPED",
    label: "NORMAL ENDING",
    message: "The screen returns to its lock display. One last notification appears: 3 missed calls from UNKNOWN NUMBER.",
    tone: "green",
  },
  room: {
    title: "THE ROOM ANSWERED",
    label: "DISTURBING ENDING",
    message: "You pick up. No one speaks through the phone. A voice from somewhere in the room says, “Good. You heard me.”",
    tone: "red",
  },
  black: {
    title: "NO SERVICE",
    label: "FAILURE ENDING",
    message: "The display goes black. In the dark glass, an incoming call keeps ringing without a screen.",
    tone: "red",
  },
  source: {
    title: "CALLER: YOU / STATUS: OUTSIDE",
    label: "SECRET ENDING",
    message: "ARCHIVE / 00 answers before the first ring. The line clicks. Your number appears on the screen, calling from the hall.",
    tone: "green",
  },
};

export default function UnknownCallsExperience() {
  const { playEffect } = useNeonghostAudio();
  const [callerIndex, setCallerIndex] = useState(0);
  const [stage, setStage] = useState<Stage>("incoming");
  const [answered, setAnswered] = useState(false);
  const [transcript, setTranscript] = useState<{ speaker: Speaker; text: string }[]>([]);
  const [turn, setTurn] = useState(0);
  const [branchIndex, setBranchIndex] = useState(0);
  const [messageOpened, setMessageOpened] = useState(false);
  const [clueFound, setClueFound] = useState(false);
  const [clues, setClues] = useState<string[]>([]);
  const [endingId, setEndingId] = useState<EndingId | null>(null);
  const [shareNote, setShareNote] = useState("");
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyImage, setStoryImage] = useState("");
  const [variant, setVariant] = useState(0);
  const actionLock = useRef(false);
  const actionTimer = useRef<number | null>(null);
  const sharing = useRef(false);
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const caller = callers[callerIndex];
  const result = endingId ? endings[endingId] : null;
  const hasSecretClues = clues.length === callers.length;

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

  function guarded(action: () => void) {
    if (actionLock.current) return;
    actionLock.current = true;
    action();
    actionTimer.current = window.setTimeout(() => {
      actionLock.current = false;
      actionTimer.current = null;
    }, 320);
  }

  function answerCall() {
    guarded(() => {
      playEffect("phone");
      setAnswered(true);
      setTranscript([{ speaker: "caller", text: caller.opening }]);
      setTurn(0);
      setBranchIndex(0);
      setStage("conversation");
    });
  }

  function declineCall() {
    guarded(() => {
      setAnswered(false);
      setMessageOpened(false);
      setClueFound(false);
      setStage("message");
    });
  }

  function chooseReply(optionIndex: number) {
    guarded(() => {
      if (turn === 0) {
        setBranchIndex(optionIndex);
        setTranscript((current) => [
          ...current,
          { speaker: "you", text: caller.questions[optionIndex] },
          { speaker: "caller", text: caller.firstReplies[optionIndex] },
        ]);
        setTurn(1);
        return;
      }
      const followUp = caller.followUps[branchIndex][optionIndex];
      setTranscript((current) => [
        ...current,
        { speaker: "you", text: followUp.label },
        { speaker: "caller", text: followUp.reply },
      ]);
      setTurn(2);
    });
  }

  function hangUp() {
    guarded(() => {
      setAnswered(true);
      setMessageOpened(false);
      setClueFound(false);
      setStage("message");
    });
  }

  function inspectMessage() {
    guarded(() => {
      playEffect("static");
      setClues((current) => current.includes(caller.id) ? current : [...current, caller.id]);
      setClueFound(true);
      recordArchiveClue("unknown-calls", `message-${caller.id}`, `${caller.clueName} / ${caller.clueText}`, caller.id === "missing" ? "ARCHIVE / 00" : undefined);
    });
  }

  function continueCalls() {
    guarded(() => {
      setMessageOpened(false);
      setClueFound(false);
      setTranscript([]);
      if (callerIndex < callers.length - 1) {
        setCallerIndex((current) => current + 1);
        setAnswered(false);
        setStage("incoming");
      } else setStage("final");
    });
  }

  function chooseEnding(id: EndingId) {
    if (id === "source" && !hasSecretClues) return;
    guarded(() => setEndingId(id));
    setStage("ending");
  }

  function replay() {
    guarded(() => {
      setCallerIndex(0);
      setStage("incoming");
      setAnswered(false);
      setTranscript([]);
      setTurn(0);
      setBranchIndex(0);
      setMessageOpened(false);
      setClueFound(false);
      setClues([]);
      setEndingId(null);
      setShareNote("");
      setStoryImage("");
      setStoryOpen(false);
      setVariant((current) => (current + 1 + Math.floor(Math.random() * 2)) % 3);
    });
  }

  async function shareResult() {
    if (!endingId || !result || sharing.current) return;
    sharing.current = true;
    const url = `${window.location.origin}/unknown-calls`;
    const text = `I answered the unknown calls: ${result.label}. Would you pick up?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "UNKNOWN CALLS / NEONGHOST", text, url });
        setShareNote("CHALLENGE SHARED.");
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("CHALLENGE LINK COPIED.");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("CHALLENGE LINK COPIED.");
      } catch {
        setShareNote("SHARE THIS LINK: www.neonghost.life/unknown-calls");
      }
    } finally {
      sharing.current = false;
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
    const glow = context.createRadialGradient(550, 650, 80, 540, 720, 920);
    glow.addColorStop(0, endingId === "quiet" || endingId === "source" ? "#18200f" : "#2b1015");
    glow.addColorStop(1, "#08090c");
    context.fillStyle = glow;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#b8ff3677";
    context.lineWidth = 3;
    context.strokeRect(55, 55, 970, 1810);
    context.fillStyle = "#b8ff36";
    context.font = "32px monospace";
    context.letterSpacing = "8px";
    context.fillText("NEONGHOST  /  LINE 015", 100, 160);
    context.fillStyle = "#ededed";
    context.font = "bold 102px Arial Narrow, Arial, sans-serif";
    context.fillText("UNKNOWN", 100, 590);
    context.fillText("IS CALLING.", 100, 710);
    context.fillStyle = result.tone === "green" ? "#b8ff36" : "#d72638";
    context.font = "bold 62px Arial, sans-serif";
    context.fillText(result.label, 100, 1010, 880);
    context.fillStyle = "#ededed";
    context.font = "bold 54px Arial Narrow, Arial, sans-serif";
    const titleLines = result.title.match(/.{1,19}(?:\s|$)/g) ?? [result.title];
    titleLines.slice(0, 3).forEach((line, index) => context.fillText(line.trim(), 100, 1110 + index * 70, 870));
    context.fillStyle = "#b4b7ad";
    context.font = "30px monospace";
    context.fillText("WOULD YOU PICK UP?", 100, 1430);
    context.fillStyle = "#ededed";
    context.font = "28px monospace";
    context.fillText("www.neonghost.life/unknown-calls", 100, 1730);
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
    anchor.download = "neonghost-unknown-calls-story.png";
    anchor.click();
    setShareNote("STORY CARD SAVED.");
  }

  async function shareStoryCard() {
    if (!storyImage || !result || sharing.current) return;
    sharing.current = true;
    try {
      const response = await fetch(storyImage);
      const file = new File([await response.blob()], "neonghost-unknown-calls-story.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: "UNKNOWN CALLS / NEONGHOST", text: result.label });
        setShareNote("STORY CARD SHARED.");
      } else downloadStoryCard();
    } catch {
      downloadStoryCard();
    } finally {
      sharing.current = false;
    }
  }

  const stageLabel = stage === "incoming" ? `INCOMING CALL / 0${callerIndex + 1}` : stage === "conversation" ? "CONNECTED / SIMULATED CALL" : stage === "message" ? "MESSAGES / 01 NEW" : stage === "final" ? "LAST CALL / DECISION" : "CALL SUMMARY";
  const incomingIdentity = stage === "incoming" ? caller.incoming : caller.identity;
  const prompts = turn === 0 ? caller.questions : caller.followUps[branchIndex].map((choice) => choice.label);

  return <main className={`unknown-calls uc-variant-${variant} uc-stage-${stage}`}>
    <div className="uc-grain" aria-hidden="true" />
    <header className="uc-header">
      <Link href="/" aria-label="Return to NEONGHOST homepage"><ArrowLeft size={17} /><span>NEONGHOST</span></Link>
      <span>FIELD LINE / 015</span>
      <span>FICTIONAL / NO DEVICE ACCESS</span>
    </header>

    <section className="uc-experience" aria-labelledby="uc-title">
      <div className="uc-kicker"><span>UNKNOWN CALLS</span><span>/</span><h1 id="uc-title">{stageLabel}</h1></div>
      <div className="uc-device">
        <div className="uc-phone-top">
          <span>03:17</span><span className="uc-phone-safe">SIMULATED PHONE</span><span className="uc-system-icons"><Signal size={13} /><BatteryFull size={16} /></span>
        </div>
        <div className={`uc-phone-screen uc-screen-${stage}`}>
          {stage === "incoming" && <IncomingScreen caller={caller} identity={incomingIdentity} index={callerIndex} answer={answerCall} decline={declineCall} />}

          {stage === "conversation" && <>
            <div className="uc-call-heading">
              <div className="uc-avatar uc-avatar-live"><ContactRound size={26} strokeWidth={1.2} /></div>
              <span className="uc-call-status">{caller.identity} <i>·</i> PRIVATE LINE</span>
              <h2>{caller.identity}</h2>
              <span className="uc-call-counter">00:{turn === 0 ? "08" : turn === 1 ? "19" : "31"}</span>
            </div>
            <div className="uc-transcript" aria-live="polite" aria-relevant="additions text">
              {transcript.map((line, index) => <p className={`uc-bubble uc-bubble-${line.speaker}`} key={`${line.speaker}-${index}`}><span>{line.speaker === "you" ? "YOU" : caller.identity}</span>{line.text}</p>)}
              {turn < 2 && <span className="uc-typing" aria-label="Caller is responding"><i /><i /><i /></span>}
            </div>
            {turn < 2 ? <div className="uc-reply-list"><span>YOUR REPLY</span>{prompts.map((prompt, index) => <button key={prompt} onClick={() => chooseReply(index)}>{prompt}<ArrowRight size={15} /></button>)}</div>
              : <div className="uc-call-actions"><p>The line falls quiet.</p><button className="uc-hangup" onClick={hangUp}><PhoneOff size={17} />END CALL</button></div>}
            {turn < 2 && <button className="uc-hangup uc-hangup-small" onClick={hangUp}><PhoneOff size={15} />HANG UP</button>}
          </>}

          {stage === "message" && <MessageScreen caller={caller} answered={answered} opened={messageOpened} clueFound={clueFound} onOpen={() => guarded(() => setMessageOpened(true))} onInspect={inspectMessage} onContinue={continueCalls} onSkip={continueCalls} />}

          {stage === "final" && <div className="uc-final-screen">
            <div className="uc-final-glyph"><Phone size={27} strokeWidth={1.2} /></div>
            <span className="uc-call-status">THREE CALLS / {clues.length} MESSAGE CLUES</span>
            <h2>THE PHONE IS STILL RINGING.</h2>
            <p>The line is open. What do you do?</p>
            <div className="uc-ending-options">
              <button onClick={() => chooseEnding("quiet")}><span>01</span>LET IT END<ArrowRight size={15} /></button>
              <button onClick={() => chooseEnding("room")}><span>02</span>ANSWER AGAIN<ArrowRight size={15} /></button>
              <button onClick={() => chooseEnding("black")}><span>03</span>POWER OFF<ArrowRight size={15} /></button>
              {hasSecretClues && <button className="uc-secret-option" onClick={() => chooseEnding("source")}><span>00</span>CALL THE SOURCE<ArrowRight size={15} /></button>}
            </div>
          </div>}

          {stage === "ending" && result && <div className="uc-result-screen">
            <div className={`uc-result-mark uc-result-${result.tone}`}><Check size={22} /></div>
            <span className={`uc-result-label uc-result-${result.tone}`}>{result.label}</span>
            <h2>{result.title}</h2>
            <p>{result.message}</p>
            <div className="uc-result-actions">
              <button className="uc-share-button" onClick={() => { void shareResult(); }}><Share2 size={16} />CHALLENGE A FRIEND</button>
              <button onClick={createStoryCard}><MessageSquareText size={16} />MAKE A STORY CARD</button>
              <button onClick={replay}><RotateCcw size={16} />REPLAY CALLS</button>
            </div>
            {shareNote && <span className="uc-share-note" role="status">{shareNote}</span>}
          </div>}
        </div>
        <div className="uc-phone-bottom"><span /><span>LOCAL SIMULATION / NO CALLS OR MESSAGES SENT</span></div>
      </div>
      <div className="uc-progress" aria-label={`Caller ${Math.min(callerIndex + 1, 3)} of 3; ${clues.length} message clues found`}>
        <span>LINE {String(Math.min(callerIndex + 1, 3)).padStart(2, "0")} / 03</span>
        <div>{callers.map((entry, index) => <i key={entry.id} className={`${index <= callerIndex ? "uc-progress-active" : ""} ${clues.includes(entry.id) ? "uc-progress-clue" : ""}`} />)}</div>
        <span>{clues.length} / 03 CLUES</span>
      </div>
    </section>

    <footer className="uc-footer"><span>NO AUDIO / NO NETWORK</span><Link href="/" aria-label="Exit Unknown Calls and return home">EXIT <ChevronLeft size={13} /></Link></footer>

    {endingId && !storyOpen && <AdSlot slotId={AD_SLOTS.callsEnding} />}
    {storyOpen && result && <div className="uc-story-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setStoryOpen(false); }}>
      <section ref={dialogRef} className="uc-story-dialog" role="dialog" aria-modal="true" aria-labelledby="uc-story-title">
        <button ref={closeButtonRef} className="uc-story-close" type="button" onClick={() => setStoryOpen(false)} aria-label="Close Story card"><X size={19} /></button>
        <h2 id="uc-story-title">TAKE IT WITH YOU.</h2>
        <p>Your Unknown Calls result.</p>
        {storyImage && <Image src={storyImage} alt={`NEONGHOST Story card: ${result.label} — ${result.title}`} width={360} height={640} unoptimized className="uc-story-image" />}
        <div className="uc-story-buttons"><button onClick={downloadStoryCard}>DOWNLOAD</button><button onClick={() => { void shareStoryCard(); }}>SHARE IMAGE</button></div>
        <span className="uc-story-handle">@neonghostt</span>
      </section>
    </div>}
  </main>;
}

function IncomingScreen({ caller, identity, index, answer, decline }: { caller: Caller; identity: string; index: number; answer: () => void; decline: () => void }) {
  return <div className={`uc-incoming-screen uc-incoming-${caller.id}`}>
    <div className="uc-incoming-orbit" aria-hidden="true"><span /><i /><b /></div>
    <span className="uc-incoming-label">{index === 0 ? "INCOMING CALL" : "CALL WAITING"}</span>
    <h2>{identity}</h2>
    <span className="uc-incoming-detail">{index === 1 ? "MOBILE · YOUR LINE" : index === 2 ? "NUMBER WITHHELD" : "MOBILE · UNKNOWN"}</span>
    <span className="uc-incoming-caption">No audio will play.</span>
    <div className="uc-call-buttons">
      <button className="uc-decline" onClick={decline} aria-label={`Decline call from ${identity}`}><PhoneOff size={21} /></button>
      <button className="uc-answer" onClick={answer} aria-label={`Answer call from ${identity}`}><ArrowDownLeft size={22} /></button>
      <span>DECLINE</span><span>ANSWER</span>
    </div>
  </div>;
}

function MessageScreen({ caller, answered, opened, clueFound, onOpen, onInspect, onContinue, onSkip }: { caller: Caller; answered: boolean; opened: boolean; clueFound: boolean; onOpen: () => void; onInspect: () => void; onContinue: () => void; onSkip: () => void }) {
  return <div className="uc-message-screen">
    <div className="uc-message-top"><span><ChevronLeft size={14} />{caller.identity}</span><MessageSquareText size={17} /></div>
    <div className="uc-message-intro"><span className="uc-message-icon"><MessageSquareText size={18} /></span><div><b>{caller.messageTitle}</b><small>{answered ? "AFTER THE CALL" : "MISSED CALL / AUTO MESSAGE"}</small></div></div>
    {!opened ? <button className="uc-open-message" onClick={onOpen}>OPEN MESSAGE<ArrowRight size={15} /></button> : <>
      <p className="uc-sms-bubble">{caller.message}<span>03:17</span></p>
      {!clueFound ? <><button className="uc-inspect-message" onClick={onInspect}><Eye size={15} />INSPECT MESSAGE DETAILS<ArrowRight size={15} /></button><button className="uc-skip-message" onClick={onSkip}>CONTINUE WITHOUT INSPECTING<ArrowRight size={14} /></button></> : <div className="uc-message-clue" role="status"><span>HEADER / RECOVERED</span><b>{caller.clueName}</b><p>{caller.clueText}</p></div>}
      {clueFound && <button className="uc-continue" onClick={onContinue}>CONTINUE<ArrowRight size={16} /></button>}
    </>}
    {!opened && <span className="uc-message-lock"><CircleHelp size={14} />Open it. The header may have changed.</span>}
  </div>;
}
