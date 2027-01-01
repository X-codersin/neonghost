"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { recordArchiveClue } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  ChevronRight,
  FileText,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Lock,
  MousePointer2,
  RotateCcw,
  Share2,
  ShieldAlert,
  Video,
  X,
} from "lucide-react";

type FileId = "do-not-open" | "visitor-log" | "room-video" | "last-recording" | "visitor-image" | "system-warning" | "secret";

const desktopFiles: { id: FileId; name: string; Icon: typeof FileText; type: string }[] = [
  { id: "do-not-open", name: "DO_NOT_OPEN.txt", Icon: FileText, type: "TEXT DOCUMENT" },
  { id: "visitor-log", name: "UNKNOWN_VISITOR.log", Icon: FileText, type: "SYSTEM LOG" },
  { id: "room-video", name: "ROOM_404.mp4", Icon: Video, type: "VIDEO CLIP" },
  { id: "last-recording", name: "LAST_RECORDING.wav", Icon: AudioLines, type: "AUDIO FILE" },
  { id: "visitor-image", name: "WHO_IS_THERE.jpg", Icon: ImageIcon, type: "IMAGE FILE" },
  { id: "system-warning", name: "SYSTEM_WARNING.exe", Icon: ShieldAlert, type: "APPLICATION" },
];

const windowTitles: Record<FileId, string> = {
  "do-not-open": "DO_NOT_OPEN.txt — Notepad",
  "visitor-log": "UNKNOWN_VISITOR.log — Log Viewer",
  "room-video": "ROOM_404.mp4 — Frame Player",
  "last-recording": "LAST_RECORDING.wav — Waveform",
  "visitor-image": "WHO_IS_THERE.jpg — Image Viewer",
  "system-warning": "SYSTEM_WARNING.exe — Warning",
  secret: "VISITOR_01.lock — Access Required",
};

export default function HauntedComputer() {
  const { playEffect } = useNeonghostAudio();
  const [session, setSession] = useState(0);
  const [activeFile, setActiveFile] = useState<FileId | null>(null);
  const [visited, setVisited] = useState<Set<FileId>>(() => new Set());
  const [logRead, setLogRead] = useState(false);
  const [decoded, setDecoded] = useState(false);
  const [photoDeveloped, setPhotoDeveloped] = useState(false);
  const [videoFrame, setVideoFrame] = useState(0);
  const [warningAcknowledged, setWarningAcknowledged] = useState(false);
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [accessMessage, setAccessMessage] = useState("");
  const [notification, setNotification] = useState("");
  const [fileModified, setFileModified] = useState(false);
  const [cursorVisitor, setCursorVisitor] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [shareMessage, setShareMessage] = useState("");
  const startedAt = useRef(0);
  const glitchTimer = useRef<number | null>(null);
  const notificationTimer = useRef<number | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    startedAt.current = performance.now();
    const modificationDelay = 10500 + Math.random() * 8000;
    const modificationTimer = window.setTimeout(() => {
      setFileModified(true);
      setCursorVisitor(true);
      setGlitch(true);
      setNotification("UNKNOWN_VISITOR.log was modified.");
      notificationTimer.current = window.setTimeout(() => setNotification(""), 3300);
      glitchTimer.current = window.setTimeout(() => setGlitch(false), 460);
    }, modificationDelay);
    return () => {
      window.clearTimeout(modificationTimer);
      if (notificationTimer.current !== null) window.clearTimeout(notificationTimer.current);
      if (glitchTimer.current !== null) window.clearTimeout(glitchTimer.current);
    };
  }, [session]);

  useEffect(() => {
    if (activeFile) closeButtonRef.current?.focus();
    else {
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [activeFile]);

  function handleDialogKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      closeWindow();
      return;
    }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href], textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function pulseGlitch() {
    setGlitch(true);
    if (glitchTimer.current !== null) window.clearTimeout(glitchTimer.current);
    glitchTimer.current = window.setTimeout(() => setGlitch(false), 420);
  }

  function openFile(id: FileId) {
    if (id === "visitor-log" || id === "room-video" || id === "secret") playEffect("terminal");
    setActiveFile(id);
    setAccessMessage("");
    setShareMessage("");
    setVisited((current) => new Set(current).add(id));
    if (id === "visitor-log") {
      setLogRead(true);
      recordArchiveClue("computer", "cache-still", "CACHE WORD / STILL");
    }
    if (id === "room-video") setVideoFrame(0);
    if (id === "system-warning") pulseGlitch();
    if (id === "secret" && secretUnlocked) setNotification("The file was waiting for you.");
  }

  function closeWindow() {
    setActiveFile(null);
    setPassword("");
    setAccessMessage("");
  }

  function runWarning() {
    playEffect("warning");
    setWarningAcknowledged(true);
    pulseGlitch();
    setNotification("Execution blocked. There is no window behind you.");
    if (notificationTimer.current !== null) window.clearTimeout(notificationTimer.current);
    notificationTimer.current = window.setTimeout(() => setNotification(""), 3000);
  }

  function unlockSecret(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!logRead || !decoded) {
      setAccessMessage("THE TWO FRAGMENTS AREN’T HERE YET.");
      pulseGlitch();
      return;
    }
    const normalized = password.toUpperCase().replace(/[\s_-]/g, "");
    if (normalized !== "STILLHERE") {
      setAccessMessage("ACCESS DENIED.");
      pulseGlitch();
      return;
    }
    setSecretUnlocked(true);
    recordArchiveClue("computer", "cache-phrase", "CACHE PHRASE / STILL HERE", "STILLHERE");
    setElapsedSeconds(Math.max(1, Math.round((event.timeStamp - startedAt.current) / 1000)));
    setAccessMessage("");
    pulseGlitch();
    setNotification("A new file appeared.");
    if (notificationTimer.current !== null) window.clearTimeout(notificationTimer.current);
    notificationTimer.current = window.setTimeout(() => setNotification(""), 3600);
  }

  async function shareEnding() {
    const challengeUrl = new URL("/haunted-computer?ending=found", window.location.origin);
    const text = `I found the hidden visitor in NEONGHOST Haunted Computer in ${elapsedSeconds} seconds. Can you open the last file?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "NEONGHOST / Haunted Computer", text, url: challengeUrl.toString() });
        setShareMessage("THE FILE WAS SENT.");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${text} ${challengeUrl.toString()}`);
        setShareMessage("CHALLENGE LINK COPIED.");
      } else {
        setShareMessage(challengeUrl.toString());
      }
    } catch {
      setShareMessage("THE SIGNAL DIDN’T GET THROUGH.");
    }
  }

  function restart() {
    setActiveFile(null);
    setVisited(new Set());
    setLogRead(false);
    setDecoded(false);
    setPhotoDeveloped(false);
    setVideoFrame(0);
    setWarningAcknowledged(false);
    setSecretUnlocked(false);
    setPassword("");
    setAccessMessage("");
    setNotification("");
    setFileModified(false);
    setCursorVisitor(false);
    setGlitch(false);
    setElapsedSeconds(0);
    setShareMessage("");
    startedAt.current = performance.now();
    setSession((current) => current + 1);
  }

  const clueCount = Number(logRead) + Number(decoded);

  return (
    <main className={`haunted-experience ${glitch ? "haunted-glitch" : ""}`}>
      <h1 className="visually-hidden">Haunted Computer</h1>
      <div className="crt-shell">
        <div className="crt-screen">
          <header className="computer-titlebar">
            <Link className="computer-exit" href="/" aria-label="Leave the computer"><ArrowLeft size={15} /><span>EXIT</span></Link>
            <span className="computer-title"><HardDrive size={15} /> UNKNOWN COMPUTER</span>
            <span className="computer-visitor"><i /> {cursorVisitor ? "VISITOR / 02" : "VISITOR / ?"}</span>
          </header>

          <div className="computer-toolbar mono">
            <div className="toolbar-path"><Folder size={14} /> <span>MY COMPUTER</span><ChevronRight size={12} /><span>C:\USERS\UNKNOWN</span></div>
            <span className="computer-clock">03:17 AM</span>
          </div>

          <div className="computer-workspace">
            <aside className="computer-sidebar">
              <div className="sidebar-heading mono">SYSTEM</div>
              <div className="sidebar-entry sidebar-current"><Folder size={15} /> Recovered Files</div>
              <div className="sidebar-entry"><HardDrive size={15} /> Local Disk (C:)</div>
              <div className="sidebar-heading mono">FRAGMENTS</div>
              <div className={`fragment-line mono ${logRead ? "fragment-found" : ""}`}><span>{logRead ? "●" : "○"}</span> {logRead ? "STILL" : "[ UNKNOWN ]"}</div>
              <div className={`fragment-line mono ${decoded ? "fragment-found" : ""}`}><span>{decoded ? "●" : "○"}</span> {decoded ? "HERE" : "[ UNKNOWN ]"}</div>
              <div className="sidebar-bottom mono"><span className="disk-light" /> DISK ACTIVE</div>
            </aside>

            <section className="file-area" aria-label="Recovered files">
              <div className="file-area-heading mono"><span>7 OBJECTS</span><span>{fileModified ? "1 MODIFIED" : "SORT: UNKNOWN"}</span></div>
              <div className="file-grid">
                {desktopFiles.map(({ id, name, Icon, type }) => (
                  <button className={`desktop-file ${visited.has(id) ? "file-visited" : ""} ${id === "visitor-log" && fileModified ? "file-modified" : ""}`} type="button" key={id} onClick={(event) => { returnFocusRef.current = event.currentTarget; openFile(id); }}>
                    <span className={`file-icon file-icon-${id}`}><Icon size={27} strokeWidth={1.35} />{id === "system-warning" && <span className="icon-corner">!</span>}</span>
                    <span className="file-name">{name}</span>
                    <span className="file-type mono">{id === "visitor-log" && fileModified ? "MODIFIED JUST NOW" : type}</span>
                    {id === "visitor-log" && cursorVisitor && <MousePointer2 className="visitor-cursor" size={19} aria-hidden="true" />}
                  </button>
                ))}
                <button className={`desktop-file secret-file ${secretUnlocked ? "secret-unlocked" : ""}`} type="button" onClick={(event) => { returnFocusRef.current = event.currentTarget; openFile("secret"); }} aria-label={secretUnlocked ? "Open hidden file VISITOR_01.lock" : "Access locked file VISITOR_01.lock"}>
                  <span className="file-icon file-icon-secret">{secretUnlocked ? <FileText size={27} strokeWidth={1.35} /> : <Lock size={27} strokeWidth={1.35} />}</span>
                  <span className="file-name">{secretUnlocked ? "VISITOR_01.txt" : "VISITOR_01.lock"}</span>
                  <span className="file-type mono">{secretUnlocked ? "NEW FILE" : "ACCESS DENIED"}</span>
                </button>
              </div>
              <div className="workspace-footer mono"><span>{visited.size} FILES OPENED</span><span>{clueCount}/2 FRAGMENTS</span><span>MEMORY: UNKNOWN</span></div>
            </section>
          </div>

          <footer className="computer-taskbar mono">
            <span className="start-mark"><span className="start-glyph">N</span> START</span>
            <span className="taskbar-path"><Folder size={13} /> Recovered Files</span>
            <span className="taskbar-clock">03:17</span>
          </footer>

          {notification && <div className="system-notification mono" role="status" aria-live="polite"><AlertTriangle size={15} /><span>{notification}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotification("")}><X size={13} /></button></div>}

          {activeFile && <div className="file-window-backdrop">
            <section ref={dialogRef} className={`file-window ${activeFile === "room-video" ? "video-window" : ""}`} role="dialog" aria-modal="true" aria-labelledby="active-window-title" onKeyDown={handleDialogKeyDown}>
              <header className="file-window-titlebar">
                <span id="active-window-title">{windowTitles[activeFile]}</span>
                <button ref={closeButtonRef} type="button" onClick={closeWindow} aria-label="Close file window"><X size={15} /></button>
              </header>
              <div className={`file-window-content content-${activeFile}`}>
                {activeFile === "do-not-open" && <div className="notepad-content mono">
                  <div className="document-meta">RECOVERED TEXT / NO OWNER</div>
                  <p>Do not open the last file.</p>
                  <p>The log knows who.</p>
                  <p>The recording knows where.</p>
                  <span className="document-caret" aria-hidden="true">█</span>
                </div>}

                {activeFile === "visitor-log" && <div className="log-content mono">
                  <div className="document-meta">SESSION LOG / {fileModified ? "CHANGED JUST NOW" : "READ ONLY"}</div>
                  <p><span>03:16:58</span> user_01 connected</p>
                  <p><span>03:17:02</span> local user: <b>UNKNOWN</b></p>
                  <p><span>03:17:09</span> visitor left a cache word:</p>
                  <div className="cache-word">{logRead ? "STILL" : "[ LOCKED ]"}</div>
                  {fileModified && <p className="log-new-line"><span>03:17:??</span> you are still reading</p>}
                </div>}

                {activeFile === "room-video" && <div className="video-content">
                  <div className={`room-video-frame ${videoFrame > 0 ? "room-video-haunted" : ""} ${videoFrame > 1 ? "room-video-close" : ""}`}>
                    <div className="video-hall"><span /><i /><b /></div>
                    {videoFrame > 0 && <div className="video-figure" aria-label="A shadow has appeared at the end of the hall" />}
                    {videoFrame > 1 && <div className="video-eyes" aria-hidden="true" />}
                    <span className="video-timestamp mono">FRAME {videoFrame === 0 ? "113" : videoFrame === 1 ? "114" : "115"} / NO AUDIO</span>
                  </div>
                  <p className="file-caption mono">{videoFrame === 0 ? "THE ROOM IS EMPTY." : videoFrame === 1 ? "THAT DOOR WAS CLOSED." : "THE FILE IS WATCHING BACK."}</p>
                  <button className="terminal-button" type="button" onClick={() => { setVideoFrame((frame) => frame >= 2 ? 0 : frame + 1); if (videoFrame === 1) pulseGlitch(); }}>{videoFrame === 2 ? "REWIND CLIP" : "ADVANCE FRAME"} <ChevronRight size={14} /></button>
                </div>}

                {activeFile === "last-recording" && <div className="wave-content">
                  <div className={`waveform ${decoded ? "waveform-decoded" : ""}`} aria-label="Silent audio waveform"><span />{[14, 27, 18, 35, 22, 42, 17, 30, 11, 38, 19, 29, 44, 20, 33, 15, 40, 24, 31, 12, 36, 18, 28, 43, 17, 34].map((height, index) => <i key={index} style={{ height: `${height}px` }} />)}<span /></div>
                  <p className="file-caption mono">{decoded ? "TRANSCRIPT FRAGMENT: HERE" : "AUDIO OUTPUT DISABLED / BUFFER AVAILABLE"}</p>
                  <button className="terminal-button" type="button" onClick={() => { setDecoded(true); recordArchiveClue("computer", "transcript-here", "TRANSCRIPT FRAGMENT / HERE"); pulseGlitch(); }}>{decoded ? "BUFFER RECONSTRUCTED" : "RECONSTRUCT WAVEFORM"} <ChevronRight size={14} /></button>
                </div>}

                {activeFile === "visitor-image" && <div className="photo-content">
                  <div className={`recovered-photo ${photoDeveloped ? "photo-developed" : ""}`}>
                    <div className="photo-window"><i /><i /><i /><span /></div>
                    <div className="photo-chair" />
                    {photoDeveloped && <div className="photo-person"><i /><b /></div>}
                    <div className="photo-stamp mono">IMG_0001 / {photoDeveloped ? "REVERSE" : "UNDEVELOPED"}</div>
                  </div>
                  <p className="file-caption mono">{photoDeveloped ? "NO ONE WAS THERE." : "IMAGE DATA INCOMPLETE."}</p>
                  <button className="terminal-button" type="button" onClick={() => { setPhotoDeveloped(true); pulseGlitch(); }}>{photoDeveloped ? "IMAGE DEVELOPED" : "DEVELOP IMAGE"} <ChevronRight size={14} /></button>
                </div>}

                {activeFile === "system-warning" && <div className="warning-content mono">
                  <div className="warning-symbol"><ShieldAlert size={34} /></div>
                  <p>{warningAcknowledged ? "THE ERROR IS ON THIS SIDE OF THE SCREEN." : "THIS APPLICATION SHOULD NOT BE RUNNING."}</p>
                  <div className="warning-code">ERR_0x0000 / USER NOT FOUND</div>
                  <button className="terminal-button" type="button" onClick={runWarning}>{warningAcknowledged ? "CHECK AGAIN" : "INSPECT SOURCE"} <ChevronRight size={14} /></button>
                </div>}

                {activeFile === "secret" && !secretUnlocked && <form className="unlock-content mono" onSubmit={unlockSecret}>
                  <Lock size={25} strokeWidth={1.3} />
                  <p>THIS FILE KNOWS YOUR NAME.</p>
                  <label htmlFor="passkey">ENTER CACHE PHRASE</label>
                  <input id="passkey" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby="access-message" />
                  <button className="terminal-button" type="submit">UNLOCK FILE <ChevronRight size={14} /></button>
                  <p className="access-message" id="access-message" aria-live="polite">{accessMessage}</p>
                </form>}

                {activeFile === "secret" && secretUnlocked && <div className="ending-content mono">
                  <div className="ending-eyes" aria-hidden="true"><i /><i /></div>
                  <div className="document-meta">FILE OPENED / {elapsedSeconds} SEC</div>
                  <p className="ending-message">WELCOME<br /><strong>BACK.</strong></p>
                  <p className="ending-subtitle">YOU LEFT THE COMPUTER ON.</p>
                  <div className="ending-actions">
                    <button className="terminal-button" type="button" onClick={restart}><RotateCcw size={14} /> RESTART</button>
                    <button className="terminal-button terminal-button-bright" type="button" onClick={() => { void shareEnding(); }}><Share2 size={14} /> CHALLENGE A FRIEND</button>
                  </div>
                  {shareMessage && <p className="share-message" aria-live="polite">{shareMessage}</p>}
                </div>}
              </div>
              <footer className="file-window-status mono"><span>{activeFile === "secret" && secretUnlocked ? "SPECIAL ENDING" : desktopFiles.find((file) => file.id === activeFile)?.type ?? "LOCKED FILE"}</span><span>LOCAL SESSION</span></footer>
            </section>
          </div>}
        </div>
      </div>
      {secretUnlocked && !activeFile && <AdSlot slotId={AD_SLOTS.computerEnding} />}
    </main>
  );
}
