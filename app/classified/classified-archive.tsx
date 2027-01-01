"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, FileText, KeyRound, LockKeyhole, RotateCcw, Share2, ShieldAlert, Terminal, X } from "lucide-react";
import { ARCHIVE_EVENT, markArchiveEntered, readArchiveState, type ArchiveClue, type ArchiveState } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";

type DocumentId = "incident-01" | "subject-02" | "location-14" | "transcript-00" | "clock-0317" | "master-00" | "operator-00";
type ArchiveDocument = { id: DocumentId; name: string; kind: string; seal: string; title: string; body: string[]; source?: string; hidden?: boolean };

const experienceLinks = [
  ["RANDOM ENCOUNTER", "/encounter", "Look for what changed."],
  ["HAUNTED COMPUTER", "/haunted-computer", "The cache word is in the log."],
  ["CAN YOU SURVIVE?", "/survive", "Choose. Reach an ending."],
  ["THE LAST VISITOR", "/last-visitor", "Inspect the door and listen."],
  ["UNKNOWN CALLS", "/unknown-calls", "Open the messages after each call."],
  ["HAUNTED GALLERY", "/haunted-gallery", "Recover the three marks."],
  ["3 AM EXPERIENCE", "/3am", "Inspect the room before it changes."],
] as const;

const documents: ArchiveDocument[] = [
  { id: "incident-01", name: "INCIDENT_01.redacted", kind: "INCIDENT REPORT", seal: "OPEN ON ENTRY", title: "THE OCCURRENCES", body: ["Seven reports were filed under different locations.", "No street address appears in any original copy.", "Each witness described a room they believed they had entered alone.", "[REDACTED] was added to all seven reports after filing." ] },
  { id: "subject-02", name: "SUBJECT_02.dat", kind: "SUBJECT RECORD", seal: "CACHE FRAGMENT", title: "THE RETURNING USER", source: "computer", body: ["SESSION OWNER: UNKNOWN", "CACHE WORD: STILL / HERE", "The computer was powered down before the room was entered.", "A second user was recorded. No second login exists."] },
  { id: "location-14", name: "LOCATION_14.map", kind: "LOCATION RECORD", seal: "FLOOR / ADDRESS", title: "THE MISSING FLOOR", body: ["The directory jumps from 13 to 15.", "A caller requests the floor by number.", "A survivor reaches a landing where the door changes from 13 to 14.", "The floor plan ends at the blank margin. The knocking is filed on the other side."] },
  { id: "transcript-00", name: "TRANSCRIPT_00.corrupt", kind: "CORRUPTED TRANSCRIPT", seal: "MULTIPLE WITNESSES", title: "VOICE / SOURCE UNRESOLVED", body: ["[03:16] The line opens before the call is placed.", "[03:17] A witness says: I can see the bed.", "[03:17] Another witness reports a figure in the mirror.", "[03:17] The recording continues after every witness leaves.", "[VOICE REMOVED] That is not where I was standing."] },
  { id: "clock-0317", name: "TIMECODE_0317.frm", kind: "FRAME COMPARISON", seal: "THREE MATCHING MARKS", title: "THE SAME SECOND", body: ["Gallery exposure: 03:17.", "Computer session: 03:17.", "The room clock reaches 03:00, then records 03:17 in the image metadata.", "The call log is reversed by one minute.", "[REDACTED] The clocks do not agree. The frames do."] },
  { id: "master-00", name: "FILE_00.master", kind: "MASTER ARCHIVE", seal: "FIVE SOURCES REQUIRED", title: "THERE WAS ONLY ONE ROOM", body: ["The reports are not seven incidents in seven places.", "They are seven views of the same room, recorded at different times by people who each believed they were alone.", "The visitor, the caller, the figure in the glass, and the shape in the photograph occupy the same position in every record.", "The witness stands where the camera should be.", "The archive has no operator field. It has an opening field.", "FILE STATUS: OPEN ON THIS TERMINAL ONLY."] },
  { id: "operator-00", name: "OPERATOR_00.unfiled", kind: "UNFILED / HIDDEN", seal: "SEVEN VIEWS / THREE CODES", title: "THE ARCHIVE IS THE CAMERA", source: "all", hidden: true, body: ["The final frame was never taken in the room.", "The dark shape in the glass is not a person looking out.", "It is the room, reflected around the witness.", "The reports did not locate the visitor.", "They built a place for it to stand.", "[END OF FILE] The next view is not in this archive."] },
];

function sourcesOf(clues: ArchiveClue[]) { return new Set(clues.map((clue) => clue.source)); }
function normalize(value: string) { return value.toUpperCase().replace(/[^A-Z0-9]/g, ""); }

export default function ClassifiedArchive() {
  const { playEffect } = useNeonghostAudio();
  const [archive, setArchive] = useState<ArchiveState>({ clues: [], codes: [], entered: false });
  const [code, setCode] = useState("");
  const [entryMessage, setEntryMessage] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [selected, setSelected] = useState<DocumentId | null>(null);
  const [command, setCommand] = useState("");
  const [commandMessage, setCommandMessage] = useState("");
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyImage, setStoryImage] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const storyCloseRef = useRef<HTMLButtonElement | null>(null);
  const storyReturnRef = useRef<HTMLButtonElement | null>(null);
  const sharing = useRef(false);

  useEffect(() => {
    const refresh = () => setArchive(readArchiveState());
    refresh();
    window.addEventListener(ARCHIVE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener(ARCHIVE_EVENT, refresh); window.removeEventListener("storage", refresh); };
  }, []);

  useEffect(() => {
    if (!storyOpen) { storyReturnRef.current?.focus(); storyReturnRef.current = null; return; }
    storyCloseRef.current?.focus();
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") { setStoryOpen(false); return; }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(".ca-story-dialog");
      if (!dialog) return;
      const buttons = [...dialog.querySelectorAll<HTMLElement>("button:not([disabled])")];
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [storyOpen]);

  const sources = useMemo(() => sourcesOf(archive.clues), [archive.clues]);
  const clueCount = archive.clues.length;
  const codeCount = archive.codes.length;
  const masterUnlocked = sources.size >= 5;
  const secretUnlocked = sources.size === 7 && codeCount >= 3;
  const selectedDocument = documents.find((doc) => doc.id === selected);
  const isUnlocked = (doc: ArchiveDocument) => {
    if (doc.id === "incident-01") return true;
    if (doc.id === "subject-02") return sources.has("computer");
    if (doc.id === "location-14") return sources.has("survive") || sources.has("unknown-calls") || sources.has("last-visitor");
    if (doc.id === "transcript-00") return ["unknown-calls", "last-visitor", "three-am", "haunted-gallery"].filter((source) => sources.has(source)).length >= 2;
    if (doc.id === "clock-0317") return sources.has("haunted-gallery") || sources.has("three-am") || (sources.has("computer") && sources.has("unknown-calls"));
    if (doc.id === "master-00") return masterUnlocked;
    if (doc.id === "operator-00") return secretUnlocked;
    return false;
  };

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = normalize(code);
    if (!candidate) { setEntryMessage("A CODE IS REQUIRED."); return; }
    if (archive.codes.includes(candidate)) {
      playEffect("unlock");
      markArchiveEntered();
      setArchive(readArchiveState());
      setEntryMessage("ACCESS ACCEPTED. THE INDEX IS INCOMPLETE.");
      setUnlocking(true);
      window.setTimeout(() => setUnlocking(false), 520);
      setCode("");
      setSelected("incident-01");
      return;
    }
    const next = failedAttempts + 1;
    setFailedAttempts(next);
    setEntryMessage(next % 3 === 0 ? "DENIED. THE TERMINAL REMEMBERS THIS ATTEMPT." : next === 1 ? "DENIED. THAT PHRASE IS NOT IN THIS SESSION." : "DENIED. CHECK THE LOGS, NOT THE DIRECTORY.");
    setCode("");
  }

  function submitCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = command.trim().toUpperCase();
    const key = normalize(input);
    if (key === "HELP" || key === "DIR") setCommandMessage("AVAILABLE: DIR / READ [FILE] / WHO / SYNC");
    else if (key === "WHO" || key === "WHOISINSIDE") setCommandMessage(masterUnlocked ? "SUBJECT FIELD: THE WITNESS. OPERATOR FIELD: [EMPTY]." : "SUBJECT FIELD SEALED. COLLECT MORE VIEWS.");
    else if (key === "SYNC") setCommandMessage("NO EXTERNAL CONNECTION. LOCAL RECORDS ONLY.");
    else if (key === "WHOISTHECAMERA" || key === "WHOISBEHINDTHECAMERA") {
      if (secretUnlocked) setCommandMessage("OPERATOR_00 IS OPEN. THE ROOM IS LOOKING BACK.");
      else setCommandMessage("UNKNOWN COMMAND. [THE INPUT BUFFER RETAINS ONE WORD: CAMERA]");
    } else if (key.startsWith("READ")) {
      const requested = documents.find((doc) => key.includes(normalize(doc.name)) || key.includes(normalize(doc.id)));
      if (requested && isUnlocked(requested)) { playEffect("terminal"); setSelected(requested.id); setCommandMessage(`${requested.name} / OPEN`); }
      else setCommandMessage("FILE NOT FOUND OR SEALED.");
    } else setCommandMessage("COMMAND NOT RECOGNIZED. TYPE HELP.");
    setCommand("");
  }

  async function shareArchive(documentTitle?: string) {
    if (sharing.current) return;
    sharing.current = true;
    const url = `${window.location.origin}/classified`;
    const text = documentTitle ? `NEONGHOST CLASSIFIED FILE: ${documentTitle}. Recover the rest of the archive.` : `NEONGHOST CLASSIFIED: ${clueCount} evidence fragments across ${sources.size} experiences. The archive is incomplete.`;
    try {
      if (navigator.share) { await navigator.share({ title: "NEONGHOST / CLASSIFIED ARCHIVE", text, url }); setShareMessage("ARCHIVE LINK SHARED."); }
      else { await navigator.clipboard.writeText(`${text} ${url}`); setShareMessage("ARCHIVE LINK COPIED."); }
    } catch {
      try { await navigator.clipboard.writeText(`${text} ${url}`); setShareMessage("ARCHIVE LINK COPIED."); }
      catch { setShareMessage("SHARE THIS LINK: www.neonghost.life/classified"); }
    } finally { sharing.current = false; }
  }

  function createStory(event: MouseEvent<HTMLButtonElement>) {
    storyReturnRef.current = event.currentTarget;
    const canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = 1920;
    const context = canvas.getContext("2d");
    if (!context) { setShareMessage("STORY CARD IS NOT AVAILABLE HERE."); return; }
    const glow = context.createRadialGradient(540, 520, 30, 540, 850, 1100);
    glow.addColorStop(0, masterUnlocked ? "#20240f" : "#151a19"); glow.addColorStop(1, "#08090c");
    context.fillStyle = glow; context.fillRect(0, 0, 1080, 1920);
    context.strokeStyle = "#b8ff3677"; context.lineWidth = 3; context.strokeRect(52, 52, 976, 1816);
    context.fillStyle = "#b8ff36"; context.font = "30px monospace"; context.letterSpacing = "6px"; context.fillText("NEONGHOST / RESTRICTED", 100, 160);
    context.fillStyle = "#ededed"; context.font = "bold 95px Arial Narrow, Arial, sans-serif"; context.fillText(masterUnlocked ? "ONE ROOM." : "EVIDENCE", 100, 610); context.fillText(masterUnlocked ? "SEVEN VIEWS." : "RECOVERED.", 100, 720);
    context.fillStyle = secretUnlocked ? "#d72638" : "#b8ff36"; context.font = "bold 48px Arial, sans-serif"; context.fillText(secretUnlocked ? "OPERATOR_00 / OPEN" : `${sources.size} / 7 SOURCES`, 100, 1020);
    context.fillStyle = "#ededed"; context.font = "30px monospace"; context.fillText(`${clueCount} FRAGMENTS / ${codeCount} CODES`, 100, 1300); context.fillText("www.neonghost.life/classified", 100, 1730);
    context.fillStyle = "#a4a79d"; context.fillText("@neonghostt", 810, 1800);
    setStoryImage(canvas.toDataURL("image/png")); setStoryOpen(true);
  }

  function downloadStory() {
    if (!storyImage) return;
    const anchor = document.createElement("a"); anchor.href = storyImage; anchor.download = "neonghost-classified-archive.png"; anchor.click(); setShareMessage("STORY CARD SAVED.");
  }

  async function shareStory() {
    if (!storyImage || sharing.current) return;
    sharing.current = true;
    try {
      const blob = await (await fetch(storyImage)).blob();
      const file = new File([blob], "neonghost-classified-archive.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) { await navigator.share({ files: [file], title: "NEONGHOST / CLASSIFIED", text: "The archive is incomplete." }); setShareMessage("STORY CARD SHARED."); }
      else downloadStory();
    } catch { downloadStory(); }
    finally { sharing.current = false; }
  }

  const unlockedDocuments = documents.filter((doc) => isUnlocked(doc));

  return <main className="classified-archive">
    <div className="ca-scanlines" aria-hidden="true" />
    <header className="ca-header"><Link href="/" aria-label="Return to NEONGHOST homepage"><ArrowLeft size={17} /><span>NEONGHOST</span></Link><span>ARCHIVE / 00</span><span className={`ca-security ${archive.entered ? "ca-security-open" : ""}`}><i />{archive.entered ? "SESSION OPEN" : "RESTRICTED ACCESS"}</span></header>
    <section className="ca-shell" aria-labelledby="ca-title">
      <div className="ca-intro"><span className="ca-kicker">DEPARTMENT OF UNRESOLVED LOCATIONS / EST. UNKNOWN</span><h1 id="ca-title">CLASSIFIED<br /><em>ARCHIVE</em></h1><p>Seven incidents. No street address.<br />One room appears in every account.</p></div>
      <div className={`ca-terminal ${unlocking ? "ca-terminal-unlocking" : ""}`}>
        <div className="ca-terminal-bar"><span><i />LOCAL TERMINAL / 00</span><span>SECURITY: {archive.entered ? "BREACHED" : "LEVEL IV"}</span></div>
        {!archive.entered ? <div className="ca-entry">
          <div className="ca-lock"><LockKeyhole size={25} /><span>RESTRICTED ACCESS</span></div>
          <form onSubmit={submitCode} className="ca-code-form">
            <label htmlFor="ca-code">ENTER RECOVERED ACCESS CODE</label>
            <div><KeyRound size={16} /><input id="ca-code" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby="ca-entry-feedback" /><button type="submit">UNLOCK <ArrowRight size={15} /></button></div>
            <p id="ca-entry-feedback" aria-live="polite" className={entryMessage.startsWith("DENIED") ? "ca-error" : ""}>{entryMessage || "Fragments appear inside recovered experiences. Inspect what changes."}</p>
          </form>
          <button className="ca-public-index" type="button" onClick={() => { markArchiveEntered(); setArchive(readArchiveState()); setEntryMessage("LIMITED INDEX OPEN. RECORDS REMAIN SEALED."); setSelected("incident-01"); }}>OPEN LIMITED INDEX <ArrowRight size={14} /></button>
          <div className="ca-entry-hint"><ShieldAlert size={14} /><span>NO NETWORK / NO IDENTITY CHECK / LOCAL SESSION ONLY</span></div>
        </div> : <div className="ca-unlocked">
          <aside className="ca-index">
            <div className="ca-progress"><div><span>RECOVERED FRAGMENTS</span><b>{clueCount.toString().padStart(2, "0")}</b></div><div className="ca-progress-bar"><i style={{ width: `${Math.min(100, sources.size / 7 * 100)}%` }} /></div><small>{sources.size} / 7 EXPERIENCES</small><small>{codeCount} ACCESS PHRASES FOUND</small></div>
            <div className="ca-file-list" aria-label="Archive files">{documents.filter((doc) => !doc.hidden || isUnlocked(doc)).map((doc) => <button type="button" key={doc.id} onClick={() => isUnlocked(doc) ? setSelected(doc.id) : setCommandMessage(`${doc.name} / ${doc.seal}`)} className={`${selected === doc.id ? "ca-file-selected" : ""} ${isUnlocked(doc) ? "" : "ca-file-locked"}`} aria-label={`${isUnlocked(doc) ? "Open" : "Locked"} ${doc.name}`}><FileText size={15} /><span>{doc.name}</span>{isUnlocked(doc) ? <Check size={13} /> : <LockKeyhole size={12} />}</button>)}</div>
            <div className="ca-sources"><span>CONNECTED VIEWS</span>{experienceLinks.map(([label, href]) => <Link key={href} href={href} className={sources.has(sourceLabelsToId(label)) ? "ca-source-found" : ""}><i />{label}</Link>)}</div>
          </aside>
          <div className="ca-reader">
            {selectedDocument && isUnlocked(selectedDocument) ? <article className="ca-document">
              <div className="ca-doc-meta"><span>{selectedDocument.kind}</span><span>SEAL / {selectedDocument.seal}</span></div><h2>{selectedDocument.title}</h2><div className="ca-stamp">NEONGHOST<br />RESTRICTED</div>
              {selectedDocument.body.map((line, index) => <p key={index} className={line.startsWith("[") ? "ca-redacted" : ""}>{line}</p>)}
              {selectedDocument.id === "master-00" && <div className="ca-master-notice">MASTER FILE OPEN / {sources.size} SOURCE RECORDS MATCH</div>}
              {selectedDocument.id === "operator-00" && <div className="ca-master-notice ca-secret-notice">UNFILED RECORD DISCOVERED / SUBJECT 00</div>}
              <div className="ca-document-actions"><button onClick={() => { void shareArchive(selectedDocument.name); }}><Share2 size={14} /> SHARE FILE</button><button onClick={() => setSelected(null)}>CLOSE FILE <X size={14} /></button></div>
            </article> : <div className="ca-empty"><Terminal size={22} /><h2>INDEX INCOMPLETE</h2><p>Open a recovered file, or return to an experience and inspect the detail that does not belong.</p><span>{unlockedDocuments.length} / 7 RECORDS ACCESSIBLE</span></div>}
            <form className="ca-command" onSubmit={submitCommand}><label htmlFor="ca-command"><ChevronRight size={15} /> TERMINAL</label><input id="ca-command" value={command} onChange={(event) => setCommand(event.target.value)} autoComplete="off" spellCheck={false} aria-label="Enter archive terminal command" /><button type="submit" aria-label="Submit terminal command"><ArrowRight size={15} /></button></form>
            <p className="ca-command-output" role="status" aria-live="polite">{commandMessage || "TYPE HELP FOR INDEX COMMANDS."}</p>
          </div>
        </div>}
      </div>
      {archive.entered && <div className="ca-bottom-actions"><span>{secretUnlocked ? "OPERATOR_00 / AVAILABLE" : masterUnlocked ? "MASTER FILE / UNSEALED" : "MORE RECORDS REMAIN SEALED"}</span><button onClick={createStory}><Share2 size={14} /> STORY CARD</button><button onClick={() => { setSelected(null); setCommandMessage("LOCAL INDEX RESET. RECOVERED CLUES ARE PRESERVED."); }}><RotateCcw size={14} /> REINDEX</button></div>}
      {!archive.entered && <nav className="ca-route-guide" aria-label="Experiences where archive fragments can be found">{experienceLinks.map(([label, href], index) => <Link key={href} href={href}><span>0{index + 1}</span>{label}<ArrowRight size={13} /></Link>)}</nav>}
      {shareMessage && <p className="ca-share-feedback" role="status" aria-live="polite">{shareMessage}</p>}
    </section>
    <footer className="ca-footer"><span>CLASSIFIED / LOCAL RECORDS ONLY</span><Link href="/">EXIT ARCHIVE <ArrowLeft size={13} /></Link></footer>
    {archive.entered && !storyOpen && <AdSlot slotId={AD_SLOTS.classifiedAfterArchive} />}
    {storyOpen && <div className="ca-story-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setStoryOpen(false); }}><section className="ca-story-dialog" role="dialog" aria-modal="true" aria-labelledby="ca-story-title"><button ref={storyCloseRef} className="ca-story-close" onClick={() => setStoryOpen(false)} aria-label="Close Story card"><X size={18} /></button><h2 id="ca-story-title">RECOVERED RECORD.</h2><p>Your archive progress. No personal information is included.</p>{storyImage && <Image src={storyImage} alt="NEONGHOST Classified archive progress Story card, 1080 by 1920" width={360} height={640} unoptimized className="ca-story-image" />}<div><button onClick={downloadStory}>DOWNLOAD</button><button onClick={() => { void shareStory(); }}>SHARE IMAGE</button></div><span>@neonghostt</span></section></div>}
  </main>;
}

function sourceLabelsToId(label: string) {
  return experienceLinks.find(([name]) => name === label)?.[1].split("/").filter(Boolean).pop()?.replace("haunted-computer", "computer").replace("survive", "survive").replace("last-visitor", "last-visitor").replace("unknown-calls", "unknown-calls").replace("haunted-gallery", "haunted-gallery").replace("3am", "three-am") ?? "";
}
