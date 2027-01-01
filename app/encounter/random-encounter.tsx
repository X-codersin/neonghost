"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import Link from "next/link";
import { recordArchiveClue } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import { ArrowLeft, ArrowRight, Eye, RotateCcw, Share2 } from "lucide-react";

type AnomalyKind = "mirror-figure" | "visitor-shadow" | "doorway-shadow" | "moved-object" | "distorted-reflection";
type EnvironmentKind = "rain" | "lamp" | "wall-shadow";
type Phase = "waiting" | "disturbed" | "revealed" | "complete";

interface Encounter {
  kind: AnomalyKind;
  environment: EnvironmentKind;
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  observeMs: number;
  revealMs: number;
  camera: number;
  second: number;
}

const between = (minimum: number, maximum: number) => Math.round(minimum + Math.random() * (maximum - minimum));

function createEncounter(): Encounter {
  const kind = (["mirror-figure", "visitor-shadow", "doorway-shadow", "moved-object", "distorted-reflection"] as const)[between(0, 4)];
  const position = {
    "mirror-figure": { x: between(249, 309), y: between(180, 232), radiusX: 43, radiusY: 53 },
    "visitor-shadow": { x: between(158, 231), y: between(535, 588), radiusX: 62, radiusY: 84 },
    "doorway-shadow": { x: between(22, 45), y: between(267, 349), radiusX: 39, radiusY: 73 },
    "moved-object": { x: between(294, 344), y: between(465, 514), radiusX: 50, radiusY: 57 },
    "distorted-reflection": { x: between(259, 306), y: between(163, 220), radiusX: 55, radiusY: 87 },
  }[kind];

  return {
    kind,
    environment: (["rain", "lamp", "wall-shadow"] as const)[between(0, 2)],
    ...position,
    observeMs: between(4400, 7200),
    revealMs: between(1400, 2900),
    camera: between(2, 8),
    second: between(2, 9),
  };
}

function Figure({ x, y, large = false }: { x: number; y: number; large?: boolean }) {
  return (
      <g className={`scene-anomaly scene-anomaly-figure ${large ? "figure-large" : ""}`} transform={`translate(${x} ${y})${large ? " scale(1.42)" : ""}`}>
      <ellipse cx="0" cy="8" rx="34" ry="48" fill="#090a0b" opacity=".7" filter="url(#blur)" />
      <path d="M-24 45Q-23 12-15-1Q-8-12 0-8Q13-12 18 3Q25 18 23 45L35 58H-35Z" fill="#050607" />
      <ellipse cx="0" cy="-13" rx="12" ry="16" fill="#050607" />
      <path d="M-8-13L-4-12M4-12L8-13" stroke="#d72638" strokeWidth="1.8" opacity=".78" />
    </g>
  );
}

function RoomScene({ encounter, phase }: { encounter: Encounter | null; phase: Phase }) {
  const anomalyVisible = phase === "revealed" || phase === "complete";
  const environmentVisible = phase === "disturbed" || anomalyVisible;

  return (
    <svg className="room-scene-art" viewBox="0 0 390 700" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="wall" x2="0" y2="1"><stop stopColor="#292c28" /><stop offset=".55" stopColor="#171a18" /><stop offset="1" stopColor="#111211" /></linearGradient>
        <linearGradient id="floor" x2="0" y2="1"><stop stopColor="#252622" /><stop offset="1" stopColor="#090a0b" /></linearGradient>
        <linearGradient id="window" x2="0" y2="1"><stop stopColor="#212d2d" /><stop offset="1" stopColor="#080c10" /></linearGradient>
        <linearGradient id="mirror" x2="1" y2="1"><stop stopColor="#42483d" /><stop offset=".5" stopColor="#171d19" /><stop offset="1" stopColor="#090c0e" /></linearGradient>
        <radialGradient id="moon"><stop stopColor="#dedfc3" /><stop offset=".32" stopColor="#9fa88b" /><stop offset="1" stopColor="#aab496" stopOpacity="0" /></radialGradient>
        <radialGradient id="lamp"><stop stopColor="#b8ff36" stopOpacity=".21" /><stop offset="1" stopColor="#b8ff36" stopOpacity="0" /></radialGradient>
        <filter id="noise"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch" /><feColorMatrix values=".32 0 0 0 0  0 .32 0 0 0  0 0 .32 0 0  0 0 0 .2 0" /></filter>
        <filter id="blur"><feGaussianBlur stdDeviation="13" /></filter>
      </defs>
      <rect width="390" height="700" fill="#08090c" />
      <path d="M0 0H390V508L0 557Z" fill="url(#wall)" />
      <path d="M0 557L390 508V700H0Z" fill="url(#floor)" />
      <path d="M0 561L390 512" stroke="#373a34" strokeWidth="3" opacity=".55" />
      <path d="M0 0L38 30V560L0 573ZM390 0L352 30V515L390 508Z" fill="#0b0d0d" />
      <path d="M38 30L196 15L352 30" fill="none" stroke="#41423b" strokeWidth="3" opacity=".55" />

      {/* A narrow doorway sits just inside the room's left edge. */}
      <path d="M4 395V245Q4 194 31 185Q59 194 59 245V398Z" fill="#080a0a" stroke="#44463c" strokeWidth="4" />
      <path d="M11 390V249Q11 211 31 204Q52 211 52 249V393Z" fill="#0b0e0e" />
      <path d="M17 373V253Q17 223 31 218Q46 223 46 253V375Z" fill="#060808" opacity=".88" />
      {anomalyVisible && encounter?.kind === "doorway-shadow" && <g className="scene-anomaly scene-anomaly-doorway" transform={`translate(${encounter.x} ${encounter.y})`}>
        <ellipse cy="12" rx="21" ry="45" fill="#000" opacity=".85" filter="url(#blur)" />
        <path d="M-13 43Q-14 11-8-2Q0-14 8-1Q15 13 13 43L19 54H-19Z" fill="#030405" />
        <ellipse cy="-10" rx="8" ry="12" fill="#030405" />
      </g>}

      {/* Rain-dark window */}
      <rect x="57" y="100" width="117" height="199" fill="#0a0c0d" stroke="#393c38" strokeWidth="8" />
      <rect x="65" y="108" width="101" height="183" fill="url(#window)" />
      <circle cx="138" cy="158" r="29" fill="url(#moon)" opacity=".75" />
      <path d="M70 253L93 222L112 243L132 213L164 257V291H65Z" fill="#101616" />
      <path d="M116 110V292M65 204H166" stroke="#343a37" strokeWidth="4" />
      <path d="M77 125L86 147M151 177L157 192M95 167L100 185" stroke="#d8e0d0" strokeWidth="1" opacity=".23" />
      {environmentVisible && encounter?.environment === "rain" && <g className="environment-rain">
        <path d="M83 130L77 151M104 173L99 194M146 133L140 154M126 218L121 239M92 235L87 256" stroke="#c7d4cd" strokeWidth="1.4" opacity=".28" />
      </g>}

      {/* The mirror remains ordinary until a reflection distorts or someone appears. */}
      <rect x="223" y="88" width="112" height="195" fill="#0b0c0d" stroke="#383a34" strokeWidth="6" />
      <rect x="231" y="96" width="96" height="179" fill="url(#mirror)" />
      <path d="M241 248Q276 194 318 248V269H241Z" fill="#0b0d0e" opacity=".75" />
      <path d="M254 114V257M312 111V233" stroke="#b8c09b" strokeWidth="1" opacity=".12" />
      {!anomalyVisible && <circle cx="312" cy="181" r="3" fill="#d72638" opacity=".35" />}
      {anomalyVisible && encounter?.kind === "mirror-figure" && <Figure x={encounter.x} y={encounter.y} />}
      {anomalyVisible && encounter?.kind === "distorted-reflection" && <g className="scene-anomaly scene-anomaly-reflection">
        <path d="M235 130Q260 120 252 155T263 181T248 210T259 251M322 118Q300 139 316 165T304 196T319 230T305 262" fill="none" stroke="#bac2a1" strokeWidth="2" opacity=".45" />
        <path d="M247 151Q276 130 312 151M244 218Q280 245 316 213" fill="none" stroke="#080a0b" strokeWidth="5" />
        <ellipse cx={encounter.x - 13} cy={encounter.y} rx="5" ry="3" fill="#d72638" opacity=".88" />
        <ellipse cx={encounter.x + 13} cy={encounter.y + 2} rx="5" ry="3" fill="#d72638" opacity=".88" />
      </g>}

      {/* Framed furniture and a lamp that can later be found on the floor. */}
      <path d="M51 429L62 350Q65 330 79 331L144 342Q157 345 154 365L143 438Z" fill="#151817" stroke="#353831" strokeWidth="5" />
      <path d="M64 430L51 517M139 437L150 505" stroke="#080909" strokeWidth="10" />
      <path d="M57 427L148 439L177 477L39 470Z" fill="#20221e" stroke="#3a3b34" strokeWidth="4" />
      <path d="M41 470L34 548M169 477L178 538" stroke="#090a0b" strokeWidth="8" />
      <path d="M39 548L27 554M178 538L187 542" stroke="#55564b" strokeWidth="3" />
      <path d="M231 350L360 337L358 371L228 385Z" fill="#1d201d" stroke="#363932" strokeWidth="3" />
      <path d="M240 383L237 471M346 373L350 455" stroke="#0a0b0c" strokeWidth="8" />
      {!(anomalyVisible && encounter?.kind === "moved-object") && <g>
        <path d="M278 339L288 308L309 310L319 345Z" fill="#252820" stroke="#515244" strokeWidth="2" />
        <path d="M270 306Q299 289 326 308L320 316L278 318Z" fill="#36392b" />
        <path d="M299 313L307 351" stroke="#b8ff36" strokeWidth="2" opacity=".7" />
        <circle cx="307" cy="352" r="4" fill="#b8ff36" opacity=".85" />
      </g>}
      {anomalyVisible && encounter?.kind === "moved-object" && <g className="scene-anomaly scene-anomaly-object" transform={`translate(${encounter.x} ${encounter.y}) rotate(72)`}>
        <path d="M-12 3L-8-26L8-26L13 3Z" fill="#252820" stroke="#77745b" strokeWidth="2" />
        <path d="M-18-27Q0-42 18-27L13-20L-14-20Z" fill="#37392c" />
        <path d="M0-19V-1" stroke="#b8ff36" strokeWidth="2" />
        <circle cy="-1" r="4" fill="#b8ff36" />
      </g>}
      {environmentVisible && encounter?.environment === "lamp" && <g className="environment-lamp">
        <ellipse cx="194" cy="65" rx="33" ry="48" fill="url(#lamp)" />
        <circle cx="194" cy="76" r="3" fill="#b8ff36" opacity=".7" />
      </g>}
      {environmentVisible && encounter?.environment === "wall-shadow" && <path className="environment-shadow" d="M159 94Q189 138 171 190T188 299L211 286Q194 226 211 185T195 89Z" fill="#030405" opacity=".2" />}

      {/* A second silhouette takes shape in the foreground, behind the viewer. */}
      {anomalyVisible && encounter?.kind === "visitor-shadow" && <Figure x={encounter.x} y={encounter.y} large />}

      <path d="M2 601L388 571M0 648L390 626M86 548L55 700M205 533L214 700M314 519L358 700" stroke="#33332d" strokeWidth="2" opacity=".45" />
      <path d="M0 694H390" stroke="#55564b" strokeWidth="2" opacity=".25" />
      <rect width="390" height="700" filter="url(#noise)" opacity=".2" />
      <rect width="390" height="700" fill="url(#lamp)" opacity=".1" />
    </svg>
  );
}

export default function RandomEncounter() {
  const { playEffect } = useNeonghostAudio();
  const [round, setRound] = useState(0);
  const [encounter, setEncounter] = useState<Encounter | null>(null);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [message, setMessage] = useState("THE ROOM IS STILL.");
  const [seconds, setSeconds] = useState(0);
  const [friendSeconds, setFriendSeconds] = useState<number | null>(null);
  const [shareMessage, setShareMessage] = useState("");
  const [keyboardMode, setKeyboardMode] = useState(false);
  const [cursor, setCursor] = useState({ x: .5, y: .5 });
  const [miss, setMiss] = useState<{ x: number; y: number; serial: number } | null>(null);
  const appearedAt = useRef(0);
  const missTimer = useRef<number | null>(null);
  const sceneButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let prepareTimer = 0;
    let disturbanceTimer = 0;
    let anomalyTimer = 0;

    prepareTimer = window.setTimeout(() => {
      const next = createEncounter();
      setEncounter(next);
      setPhase("waiting");
      setMessage("THE ROOM IS STILL.");
      disturbanceTimer = window.setTimeout(() => {
        setPhase("disturbed");
        setMessage("DID YOU SEE THAT?");
      }, next.observeMs);
      anomalyTimer = window.setTimeout(() => {
        appearedAt.current = Date.now();
        setPhase("revealed");
        setMessage("SOMETHING CHANGED.");
      }, next.observeMs + next.revealMs);
    }, 0);

    return () => {
      window.clearTimeout(prepareTimer);
      window.clearTimeout(disturbanceTimer);
      window.clearTimeout(anomalyTimer);
    };
  }, [round]);

  useEffect(() => {
    const beat = new URLSearchParams(window.location.search).get("beat");
    if (beat) {
      const parsed = Number(beat);
      if (Number.isFinite(parsed) && parsed > 0) {
        const timer = window.setTimeout(() => setFriendSeconds(parsed), 0);
        return () => window.clearTimeout(timer);
      }
    }
  }, []);

  useEffect(() => () => {
    if (missTimer.current !== null) window.clearTimeout(missTimer.current);
  }, []);

  const inspectSpot = useCallback((x: number, y: number) => {
    if (phase === "complete") return;
    if (phase !== "revealed" || !encounter) {
      setMessage(phase === "disturbed" ? "TOO SOON." : "NOTHING THERE.");
      return;
    }

    const sceneX = x * 390;
    const sceneY = y * 700;
    const distance = ((sceneX - encounter.x) / encounter.radiusX) ** 2 + ((sceneY - encounter.y) / encounter.radiusY) ** 2;
    if (distance <= 1) {
      playEffect("reveal");
      setSeconds(Math.max(1, Math.round((Date.now() - appearedAt.current) / 1000)));
      setPhase("complete");
      setMessage("YOU FOUND IT.");
      recordArchiveClue("encounter", `anomaly-${encounter.kind}`, `ANOMALY / ${encounter.kind.replaceAll("-", " ").toUpperCase()} / FOUND`);
      return;
    }

    setMessage("KEEP LOOKING.");
    setMiss({ x, y, serial: Date.now() });
    if (missTimer.current !== null) window.clearTimeout(missTimer.current);
    missTimer.current = window.setTimeout(() => setMiss(null), 720);
  }, [encounter, phase, playEffect]);

  function inspectScene(event: MouseEvent<HTMLButtonElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    setKeyboardMode(false);
    inspectSpot((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
  }

  function controlWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const steps: Record<string, { x: number; y: number }> = {
      ArrowUp: { x: 0, y: -.04 },
      ArrowDown: { x: 0, y: .04 },
      ArrowLeft: { x: -.04, y: 0 },
      ArrowRight: { x: .04, y: 0 },
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      setKeyboardMode(true);
      setCursor((current) => ({ x: Math.min(1, Math.max(0, current.x + step.x)), y: Math.min(1, Math.max(0, current.y + step.y)) }));
    } else if (event.key === "Enter") {
      event.preventDefault();
      setKeyboardMode(true);
      inspectSpot(cursor.x, cursor.y);
    }
  }

  function replay() {
    if (missTimer.current !== null) window.clearTimeout(missTimer.current);
    setEncounter(null);
    setPhase("waiting");
    setMessage("THE ROOM IS STILL.");
    setSeconds(0);
    setShareMessage("");
    setKeyboardMode(false);
    setCursor({ x: .5, y: .5 });
    setMiss(null);
    appearedAt.current = 0;
    setRound((current) => current + 1);
    window.setTimeout(() => sceneButton.current?.focus(), 0);
  }

  async function shareResult() {
    const challengeUrl = new URL("/encounter", window.location.origin);
    challengeUrl.searchParams.set("beat", String(seconds));
    const shareText = `I found what changed in ${seconds} second${seconds === 1 ? "" : "s"}. Can you beat me?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "NEONGHOST / Random Encounter", text: shareText, url: challengeUrl.toString() });
        setShareMessage("SENT. THEY KNOW WHERE TO LOOK.");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${challengeUrl.toString()}`);
        setShareMessage("CHALLENGE LINK COPIED.");
      } else {
        setShareMessage(challengeUrl.toString());
      }
    } catch {
      setShareMessage("THE SIGNAL DIDN’T GET THROUGH.");
    }
  }

  const resultLine = friendSeconds === null
    ? "IT WAS THERE BEFORE YOU LOOKED."
    : seconds < friendSeconds ? "YOU SAW IT BEFORE THEY DID."
      : "IT FOUND YOU BOTH.";
  const anomalyName = encounter?.kind.replaceAll("-", " ").toUpperCase() ?? "ANOMALY";

  return (
    <main className="encounter-screen">
      <header className="encounter-topline mono">
        <Link href="/" aria-label="Back to the dark room"><ArrowLeft size={16} /></Link>
        <span>NEONGHOST <i>/</i> 001</span>
        <span className="recording-mark"><span /> REC</span>
      </header>

      <section className="challenge" aria-labelledby="challenge-title">
        {friendSeconds !== null && phase !== "complete" && <p className="friend-challenge mono">A VISITOR SAW IT IN {friendSeconds} SECONDS.</p>}
        <h1 id="challenge-title">LOOK <span>CAREFULLY.</span></h1>
        <p className="challenge-instruction mono">SOMETHING WILL CHANGE. FIND IT.</p>

        <div className={`scene-frame ${phase === "disturbed" ? `environment-${encounter?.environment}` : ""} ${phase === "revealed" ? "scene-is-changed" : ""} ${phase === "complete" ? "scene-is-solved" : ""}`}>
          <RoomScene encounter={encounter} phase={phase} />
          <div className="scene-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <button ref={sceneButton} className="scene-hit-area" type="button" disabled={phase === "complete"} aria-label="Inspect the room. Use arrow keys and Enter to move the search point, or tap a suspicious area." aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Enter" aria-describedby="scene-status" onClick={inspectScene} onKeyDown={controlWithKeyboard} />
          {keyboardMode && phase !== "complete" && <span className="keyboard-reticle" style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }} aria-hidden="true" />}
          {miss && <span key={miss.serial} className="tap-feedback" style={{ left: `${miss.x * 100}%`, top: `${miss.y * 100}%` }} aria-hidden="true" />}
          <span className="scene-camera mono">CAM 0{encounter?.camera ?? 4} <i>·</i> NIGHT FEED</span>
          <span className="scene-time mono">03:17:{String(encounter?.second ?? 0).padStart(2, "0")}</span>
          <span className="scene-glitch" aria-hidden="true" />
          {phase === "complete" && encounter && <div className="scene-mark" style={{ left: `${encounter.x / 390 * 100}%`, top: `${encounter.y / 700 * 100}%` }} aria-hidden="true"><Eye size={22} /></div>}

          {phase === "complete" && <div className="result-card" role="status" aria-live="polite">
            <span className="result-kicker mono">{anomalyName} / {String(seconds).padStart(2, "0")} SEC</span>
            <p className="result-title">YOU<br /><span>SAW IT.</span></p>
            <p className="result-whisper">{resultLine}</p>
            <div className="result-actions">
              <button className="result-button result-button-primary" type="button" onClick={replay}><RotateCcw size={17} /> AGAIN</button>
              <button className="result-button" type="button" onClick={() => { void shareResult(); }}><Share2 size={17} /> CHALLENGE A FRIEND</button>
            </div>
            {shareMessage && <p className="share-feedback mono" aria-live="polite">{shareMessage}</p>}
          </div>}
        </div>

        <div className="scene-caption mono" id="scene-status" aria-live="polite"><span className={`caption-signal ${phase === "revealed" ? "caption-signal-red" : ""}`} />{message}</div>
        {phase !== "complete" && <div className="challenge-foot mono"><span>DON’T BLINK.</span><span>TOUCH / ARROWS + ENTER <ArrowRight size={13} /></span></div>}
        {phase === "complete" && <p className="solved-foot mono"><span>FILE 001</span><span>THE ROOM REMEMBERS.</span></p>}
      </section>

      <div className="encounter-vignette" aria-hidden="true" />
      {phase === "complete" && <AdSlot slotId={AD_SLOTS.encounterResult} />}
    </main>
  );
}
