"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { recordArchiveClue } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import { ArrowLeft, ArrowRight, RotateCcw, Share2 } from "lucide-react";

type Choice = { label: string; next: string };
type Node = { text?: string; choices?: Choice[]; survived?: boolean; ending?: string };
type Scenario = { id: string; title: string; hook: string; art: string; nodes: Record<string, Node> };

const scenarios: Scenario[] = [
  {
    id: "the-knock", title: "THE KNOCK", hook: "Alone. 2:17 AM. Three knocks.", art: "house",
    nodes: {
      start: { text: "The locked front door shudders.\nA voice whispers your name.", choices: [{ label: "OPEN THE DOOR", next: "open" }, { label: "HIDE. STAY SILENT.", next: "hide" }, { label: "LOOK THROUGH THE KEYHOLE", next: "keyhole" }] },
      open: { text: "The porch is empty.\nSomething cold closes around your wrist.", choices: [{ label: "PULL FREE", next: "open-pull" }, { label: "LET IT TAKE YOU", next: "open-stay" }] },
      hide: { text: "You fold into the closet.\nThe front door opens by itself.", choices: [{ label: "HOLD YOUR BREATH", next: "hide-breath" }, { label: "RUN FOR THE BACK DOOR", next: "hide-run" }] },
      keyhole: { text: "One pale eye fills the keyhole.\nIt blinks from the wrong side.", choices: [{ label: "STEP AWAY", next: "eye-away" }, { label: "WHISPER: WHO IS IT?", next: "eye-whisper" }] },
      "open-pull": { survived: true, ending: "You slam the door. At dawn, your handprint is on the outside." },
      "open-stay": { survived: false, ending: "The door clicks shut. The house forgets you were ever inside." },
      "hide-breath": { survived: true, ending: "The footsteps pass. A second set stays beside you until sunrise." },
      "hide-run": { survived: false, ending: "The back door opens onto the same closet. Something is already there." },
      "eye-away": { survived: true, ending: "The knocking stops. Your name is scratched into the door from within." },
      "eye-whisper": { survived: false, ending: "A voice behind you answers: “You did.”" },
    },
  },
  {
    id: "wrong-reflection", title: "THE WRONG REFLECTION", hook: "Your reflection is one movement behind.", art: "mirror",
    nodes: {
      start: { text: "You lift a hand.\nThe reflection keeps both hands down.", choices: [{ label: "MOVE CLOSER", next: "closer" }, { label: "TURN AROUND", next: "turn" }, { label: "CLOSE YOUR EYES", next: "eyes" }] },
      closer: { text: "The glass fogs from the other side.\nA fingertip traces a small circle.", choices: [{ label: "WIPE THE GLASS", next: "closer-wipe" }, { label: "BACK AWAY", next: "closer-back" }] },
      turn: { text: "The room is empty.\nBehind you, the mirror has no reflection.", choices: [{ label: "FACE THE MIRROR", next: "turn-face" }, { label: "FIND THE EXIT", next: "turn-exit" }] },
      eyes: { text: "In the dark, you hear a soft knock.\nFrom inside your own chest.", choices: [{ label: "OPEN YOUR EYES", next: "eyes-open" }, { label: "KEEP THEM SHUT", next: "eyes-shut" }] },
      "closer-wipe": { survived: false, ending: "The glass gives way like water. Your reflection steps out wearing your face." },
      "closer-back": { survived: true, ending: "You reach the hall. In every dark window, your reflection stays close." },
      "turn-face": { survived: false, ending: "It is standing outside the mirror now. You are the reflection." },
      "turn-exit": { survived: true, ending: "You escape into daylight. Your shadow arrives a moment late." },
      "eyes-open": { survived: true, ending: "The mirror is still. Your eyes in it are already closed." },
      "eyes-shut": { survived: false, ending: "A cold palm covers your eyes. It knows exactly where they are." },
    },
  },
  {
    id: "last-elevator", title: "THE LAST ELEVATOR", hook: "The display reads −1. There is no basement.", art: "elevator",
    nodes: {
      start: { text: "The elevator descends without moving.\nA floor button lights up: −1.", choices: [{ label: "PRESS EMERGENCY", next: "emergency" }, { label: "EXIT IMMEDIATELY", next: "exit" }, { label: "STAY INSIDE", next: "stay" }] },
      emergency: { text: "The alarm rings once.\nThe display changes to your apartment number.", choices: [{ label: "PRESS IT AGAIN", next: "alarm-again" }, { label: "PULL THE DOORS APART", next: "alarm-doors" }] },
      exit: { text: "The doors open on a familiar hallway.\nYour apartment door is already open.", choices: [{ label: "STEP OUT", next: "exit-out" }, { label: "CLOSE THE DOORS", next: "exit-close" }] },
      stay: { text: "The lights dim. A voice from the speaker: “One passenger left.”", choices: [{ label: "ANSWER THE VOICE", next: "stay-answer" }, { label: "LOOK AT THE FLOOR", next: "stay-floor" }] },
      "alarm-again": { survived: false, ending: "The display goes dark. The voice says your name from inside the button." },
      "alarm-doors": { survived: true, ending: "You force the doors apart onto the lobby. The alarm keeps ringing below." },
      "exit-out": { survived: false, ending: "The open apartment is an elevator, waiting with its doors open." },
      "exit-close": { survived: true, ending: "You ride back to the lobby. The display still shows −1." },
      "stay-answer": { survived: false, ending: "The speaker clicks off. A second voice answers from behind you." },
      "stay-floor": { survived: true, ending: "The floor numbers count upward. At the lobby, your reflection stays behind." },
    },
  },
];

export default function SurviveExperience() {
  const { playEffect } = useNeonghostAudio();
  const searchParams = useSearchParams();
  const [scenarioSelection, setScenarioSelection] = useState<string | null | undefined>(undefined);
  const requestedScenario = searchParams.get("scenario");
  const scenarioId = scenarioSelection === undefined ? (scenarios.some((item) => item.id === requestedScenario) ? requestedScenario : null) : scenarioSelection;
  const [nodeId, setNodeId] = useState("start");
  const [shareNote, setShareNote] = useState("");
  const scenario = scenarios.find((item) => item.id === scenarioId);
  const node = scenario?.nodes[nodeId];
  const chooseScenario = (id: string) => { setScenarioSelection(id); setNodeId("start"); setShareNote(""); };
  const choosePath = (choice: Choice) => {
    playEffect("choice");
    const next = scenario?.nodes[choice.next];
    if (scenario && next?.survived !== undefined) {
      recordArchiveClue("survive", `${scenario.id}-${choice.next}`, `${scenario.title} / ${next.survived ? "ESCAPE" : "LOST"}`);
    }
    setNodeId(choice.next);
  };
  const restart = () => { setNodeId("start"); setShareNote(""); };
  const share = useCallback(async () => {
    if (!scenario) return;
    const url = `${window.location.origin}/survive?scenario=${scenario.id}`;
    const text = `Can you survive ${scenario.title.toLowerCase()}? I made it ${node?.survived ? "out" : "to the end"}.`;
    try {
      if (navigator.share) await navigator.share({ title: "CAN YOU SURVIVE?", text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setShareNote("CHALLENGE COPIED"); }
    } catch { setShareNote("CHALLENGE READY"); }
  }, [node?.survived, scenario]);

  return <main className={`survive ${scenario ? `survive-${scenario.art}` : "survive-select"}`}>
    <div className="survive-grain" aria-hidden="true" />
    <header className="survive-top"><Link href="/" aria-label="Return to NEONGHOST home"><ArrowLeft size={16} /> <span>NEONGHOST</span></Link><span>FIELD TEST <i>03</i></span></header>
    {!scenario ? <section className="survive-picker">
      <div className="survive-kicker">THREE SITUATIONS. ONE WAY OUT.</div><h1>CAN YOU<br /><em>SURVIVE?</em></h1>
      <div className="survive-scenarios">{scenarios.map((item, index) => <button className="scenario-card" key={item.id} onClick={() => chooseScenario(item.id)}><span className="scenario-number">0{index + 1}</span><span className="scenario-title">{item.title}</span><span className="scenario-hook">{item.hook}</span><ArrowRight className="scenario-arrow" size={18} /></button>)}</div>
      <p className="survive-footnote">THREE CHOICES. NO RESET UNTIL IT ENDS.</p>
    </section> : <section className="survive-play">
      {node?.survived === undefined && <h1 className="visually-hidden">{scenario.title}</h1>}
      <div className="play-meta"><span>SCENARIO / {scenario.title}</span><button className="change-scenario" onClick={() => setScenarioSelection(null)}>CHANGE</button></div>
      <div className={`scene-art scene-${scenario.art}`} aria-hidden="true">
        {scenario.art === "house" && <><div className="house-wall"/><div className="house-door"><i/><b/></div><div className="house-shadow"/><div className="house-light"/></>}
        {scenario.art === "mirror" && <><div className="mirror-frame"><div className="mirror-person"><i/><b/></div><div className="mirror-glint"/></div><div className="mirror-person outside"><i/><b/></div></>}
        {scenario.art === "elevator" && <><div className="lift-back"/><div className="lift-door left"/><div className="lift-door right"/><div className="lift-panel"><i>-1</i><b/><b/><b/></div><div className="lift-shadow"/></>}
      </div>
      <div className="play-copy" aria-live="polite">
        {node?.survived !== undefined ? <><div className={`outcome-tag ${node.survived ? "safe" : "lost"}`}>{node.survived ? "YOU SURVIVED" : "YOU DID NOT SURVIVE"}</div><h1 className="outcome-title">{node.survived ? "OUT." : "IT FOLLOWED."}</h1><p className="outcome-message">{node.ending}</p><div className="outcome-actions"><button className="survive-primary" onClick={restart}><RotateCcw size={16}/> PLAY AGAIN</button><button className="survive-secondary" onClick={() => setScenarioSelection(null)}>OTHER SITUATIONS</button><button className="share-challenge" onClick={share}><Share2 size={16}/> CHALLENGE A FRIEND</button></div>{shareNote && <span className="share-note" role="status">{shareNote}</span>}</> : <><div className="scene-index">{nodeId === "start" ? "01 / 02" : "02 / 02"} <span>/</span> MAKE A CHOICE</div><p className="scene-message">{node?.text}</p><div className="scene-choices">{node?.choices?.map((choice, index) => <button key={choice.next} onClick={() => choosePath(choice)}><span>0{index + 1}</span>{choice.label}<ArrowRight size={15}/></button>)}</div></>}
      </div>
    </section>}
    {node?.survived !== undefined && <AdSlot slotId={AD_SLOTS.surviveEnding} />}
    <footer className="survive-bottom"><span>NEONGHOST.LIFE</span><span>IF YOU HEAR IT AGAIN, LEAVE.</span></footer>
  </main>;
}
