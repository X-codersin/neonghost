"use client";

import Image from "next/image";
import Link from "next/link";
import { recordArchiveClue } from "../archive/evidence";
import { useNeonghostAudio } from "../audio/audio-provider";
import AdSlot from "../ads/ad-slot";
import { AD_SLOTS } from "../ads/config";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, Eye, Focus, Image as ImageIcon, LockKeyhole, RotateCcw, Share2, X } from "lucide-react";

type PhotoId = "landing" | "shadow" | "gathering" | "mirror" | "stairs" | "nursery" | "kitchen" | "pier" | "negative";
type EndingId = "contact-sheet" | "negative-00";

type Photo = {
  id: PhotoId;
  title: string;
  collection: string;
  exposure: string;
  alt: string;
  anomaly: string;
  clue: string;
  hotspot: string;
  hotspotClass: string;
  archiveMark?: string;
};

const ordinaryPhotos: Photo[] = [
  {
    id: "landing", title: "THE LANDING", collection: "STAIRWELL / NORTH", exposure: "00:14:02", alt: "A narrow apartment landing with a single lit window at the far end.",
    anomaly: "A figure is standing behind the far window. The room number is missing from the print.", clue: "The glass is lit from the inside, but the room has no door on the landing.", hotspot: "Inspect the lit window at the end of the landing", hotspotClass: "hg-hotspot-window",
  },
  {
    id: "shadow", title: "NOON STUDY", collection: "ROOM / NATURAL LIGHT", exposure: "12:00:00", alt: "An empty sitting room with a chair beside a bright window.",
    anomaly: "The chair's shadow points toward the window. The sun is behind it.", clue: "There is no light source in the photograph's exposure record.", hotspot: "Inspect the chair shadow on the floor", hotspotClass: "hg-hotspot-shadow", archiveMark: "LIGHT / SOURCE 00",
  },
  {
    id: "gathering", title: "SUNDAY, UNDATED", collection: "GROUP / UNKNOWN", exposure: "NO DATE", alt: "A family group portrait in front of a dark wooden wall.",
    anomaly: "A person appears in the back row only after the print is enlarged.", clue: "The back row contains one more shadow than the photograph contains people.", hotspot: "Inspect the empty space in the back row", hotspotClass: "hg-hotspot-group",
  },
  {
    id: "mirror", title: "GLASS AT 03:17", collection: "BATHROOM / MIRROR", exposure: "03:17:00", alt: "A small bathroom photographed in a mirror, with no one visible in front of it.",
    anomaly: "The reflection is facing away from the camera. The room is empty.", clue: "The reflected room is photographed from the other side of the wall.", hotspot: "Inspect the dark reflection in the mirror", hotspotClass: "hg-hotspot-mirror", archiveMark: "RETURN / REVERSED",
  },
  {
    id: "stairs", title: "FLOOR THIRTEEN", collection: "STAIRWELL / LOWER FLIGHT", exposure: "03:17:00", alt: "A concrete stairwell with a landing door marked 13.",
    anomaly: "On the second look, the door number is 14. Someone stands one flight above it.", clue: "Every print in this envelope was developed at 03:17.", hotspot: "Inspect the number plate on the landing door", hotspotClass: "hg-hotspot-number", archiveMark: "TIME / 03:17",
  },
  {
    id: "nursery", title: "THE CHAIR", collection: "NURSERY / UNUSED", exposure: "01:06:44", alt: "An empty nursery with a wooden rocking chair and a folded blanket.",
    anomaly: "A face appears between the chair slats after the paper warms under the lamp.", clue: "The chair has been photographed from both sides. It faces the wall in both prints.", hotspot: "Inspect the gap between the rocking chair slats", hotspotClass: "hg-hotspot-chair",
  },
  {
    id: "kitchen", title: "TWO CUPS", collection: "KITCHEN / MORNING", exposure: "07:23:11", alt: "A quiet kitchen table with one cup and a chair pulled slightly away.",
    anomaly: "The cup moves between exposures. The ring beneath it stays in the same place.", clue: "The second cup is reflected in the dark kettle, though it is absent from the table.", hotspot: "Inspect the cup's reflection in the kettle", hotspotClass: "hg-hotspot-kettle",
  },
  {
    id: "pier", title: "LAST LIGHT", collection: "SHORE / AFTER DUSK", exposure: "18:42:09", alt: "A wooden pier disappearing into fog with a dark figure at the water's edge.",
    anomaly: "The figure has no reflection in the water. A second set of footprints leads back to the camera.", clue: "The footprints begin beside the photographer, not beside the figure.", hotspot: "Inspect the footprints near the bottom of the print", hotspotClass: "hg-hotspot-footprints",
  },
];

const secretPhoto: Photo = {
  id: "negative", title: "NEGATIVE 00", collection: "UNFILED / ARCHIVE", exposure: "BEFORE LIGHT", alt: "An almost blank negative with a faint figure standing where the camera would be.",
  anomaly: "The figure is on the camera side of every photograph. It has been looking back from the first print.", clue: "ARCHIVE / 00 — SUBJECT AND PHOTOGRAPHER SHARE THE SAME EXPOSURE.", hotspot: "Inspect the faint figure at the camera position", hotspotClass: "hg-hotspot-negative",
};

const endings: Record<EndingId, { title: string; label: string; message: string; color: string }> = {
  "contact-sheet": {
    title: "THE CAMERA WAS INSIDE",
    label: "CONTACT SHEET COMPLETE",
    message: "Six prints line up. The figure does not move toward the rooms. In each frame, it is closer to the camera.",
    color: "green",
  },
  "negative-00": {
    title: "THE PHOTOGRAPHER IS IN THE FRAME",
    label: "NEGATIVE 00 / SECRET ENDING",
    message: "The negative has no emulsion on its back. Only a pencilled note: FILE THE ROOM THAT HAS NO NUMBER.",
    color: "red",
  },
};

export default function HauntedGalleryExperience() {
  const { playEffect } = useNeonghostAudio();
  const [found, setFound] = useState<PhotoId[]>([]);
  const [archiveMarks, setArchiveMarks] = useState<string[]>([]);
  const [opens, setOpens] = useState<Partial<Record<PhotoId, number>>>({});
  const [activePhotoId, setActivePhotoId] = useState<PhotoId | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [revelation, setRevelation] = useState<EndingId | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [shareNote, setShareNote] = useState("");
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyImage, setStoryImage] = useState("");
  const [variant, setVariant] = useState(0);
  const [lastNote, setLastNote] = useState("");
  const openedAt = useRef(performance.now());
  const actionLock = useRef(false);
  const actionTimer = useRef<number | null>(null);
  const sharing = useRef(false);
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const requiredMarks = ["shadow", "mirror", "stairs"] as const;
  const hasSecret = requiredMarks.every((id) => archiveMarks.includes(id));
  const discoveredOrdinary = found.filter((id) => id !== "negative").length;
  const activePhoto = activePhotoId ? [...ordinaryPhotos, ...(hasSecret ? [secretPhoto] : [])].find((photo) => photo.id === activePhotoId) : undefined;
  const activeFound = activePhotoId ? found.includes(activePhotoId) : false;
  const activeOpenCount = activePhotoId ? opens[activePhotoId] ?? 1 : 1;
  const currentEnding = revelation ? endings[revelation] : null;

  useEffect(() => () => {
    if (actionTimer.current !== null) window.clearTimeout(actionTimer.current);
  }, []);

  useEffect(() => {
    if (!activePhotoId && !storyOpen) {
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
      return;
    }
    const closeRef = storyOpen ? closeButtonRef : null;
    if (closeRef) closeRef.current?.focus();
    else document.querySelector<HTMLButtonElement>(".hg-detail-close")?.focus();
    const container = storyOpen ? document.querySelector<HTMLElement>(".hg-story-dialog") : dialogRef.current;
    function handleDialogKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        if (storyOpen) setStoryOpen(false);
        else closePhoto();
        return;
      }
      if (event.key !== "Tab" || !container) return;
      const focusable = [...container.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')];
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
  }, [activePhotoId, storyOpen]);

  function guarded(action: () => void) {
    if (actionLock.current) return;
    actionLock.current = true;
    action();
    actionTimer.current = window.setTimeout(() => {
      actionLock.current = false;
      actionTimer.current = null;
    }, 180);
  }

  function openPhoto(photo: Photo, event: MouseEvent<HTMLButtonElement>) {
    returnFocusRef.current = event.currentTarget;
    setOpens((current) => ({ ...current, [photo.id]: (current[photo.id] ?? 0) + 1 }));
    setActivePhotoId(photo.id);
    setZoomed(false);
    setLastNote(found.includes(photo.id) ? "The print looks different when you return." : "Inspect the print. Something is out of place.");
  }

  function closePhoto() {
    setActivePhotoId(null);
    setZoomed(false);
  }

  function inspectPhoto() {
    if (!activePhoto) return;
    guarded(() => {
      playEffect("shutter");
      const isFirstDiscovery = !found.includes(activePhoto.id);
      setFound((current) => current.includes(activePhoto.id) ? current : [...current, activePhoto.id]);
      if (activePhoto.archiveMark) setArchiveMarks((current) => current.includes(activePhoto.id) ? current : [...current, activePhoto.id]);
      if (activePhoto.archiveMark) recordArchiveClue("haunted-gallery", `mark-${activePhoto.id}`, activePhoto.archiveMark, activePhoto.id === "stairs" ? "03:17" : undefined);
      setLastNote(isFirstDiscovery ? activePhoto.anomaly : activePhoto.clue);
    });
  }

  function zoomPrint() {
    guarded(() => setZoomed((current) => !current));
  }

  function finishInvestigation(id: EndingId) {
    if (id === "contact-sheet" && discoveredOrdinary < 6) return;
    if (id === "negative-00" && !hasSecret) return;
    guarded(() => {
      setElapsedSeconds(Math.max(1, Math.floor((performance.now() - openedAt.current) / 1000)));
      setRevelation(id);
      setActivePhotoId(null);
    });
  }

  function replay() {
    guarded(() => {
      setFound([]);
      setArchiveMarks([]);
      setOpens({});
      setActivePhotoId(null);
      setZoomed(false);
      setRevelation(null);
      setElapsedSeconds(0);
      setShareNote("");
      setStoryImage("");
      setStoryOpen(false);
      setVariant((current) => (current + 1 + Math.floor(Math.random() * 2)) % 3);
      setLastNote("Eight prints. One roll of film.");
      openedAt.current = performance.now();
    });
  }

  async function shareResult() {
    if (!revelation || !currentEnding || sharing.current) return;
    sharing.current = true;
    const url = `${window.location.origin}/haunted-gallery`;
    const text = `I investigated the NEONGHOST gallery: ${currentEnding.label}. Find what changed.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "HAUNTED GALLERY / NEONGHOST", text, url });
        setShareNote("INVITATION SHARED.");
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("GALLERY LINK COPIED.");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("GALLERY LINK COPIED.");
      } catch {
        setShareNote("SHARE THIS LINK: www.neonghost.life/haunted-gallery");
      }
    } finally {
      sharing.current = false;
    }
  }

  function createStoryCard(event: MouseEvent<HTMLButtonElement>) {
    if (!revelation || !currentEnding) return;
    returnFocusRef.current = event.currentTarget;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const context = canvas.getContext("2d");
    if (!context) {
      setShareNote("STORY CARD IS NOT AVAILABLE IN THIS BROWSER.");
      return;
    }
    const glow = context.createRadialGradient(540, 680, 40, 540, 720, 930);
    glow.addColorStop(0, revelation === "negative-00" ? "#281117" : "#18210f");
    glow.addColorStop(1, "#08090c");
    context.fillStyle = glow;
    context.fillRect(0, 0, 1080, 1920);
    context.strokeStyle = "#b8ff3677";
    context.lineWidth = 3;
    context.strokeRect(55, 55, 970, 1810);
    context.fillStyle = "#b8ff36";
    context.font = "31px monospace";
    context.letterSpacing = "7px";
    context.fillText("NEONGHOST  /  CASE 016", 100, 160);
    context.fillStyle = "#ededed";
    context.font = "bold 96px Arial Narrow, Arial, sans-serif";
    context.fillText("THE PICTURE", 100, 590);
    context.fillText("CHANGED.", 100, 700);
    context.fillStyle = revelation === "negative-00" ? "#d72638" : "#b8ff36";
    context.font = "bold 48px Arial, sans-serif";
    const titleLines = currentEnding.title.match(/.{1,20}(?:\s|$)/g) ?? [currentEnding.title];
    titleLines.slice(0, 3).forEach((line, index) => context.fillText(line.trim(), 100, 1000 + index * 66, 860));
    context.fillStyle = "#b8ff36";
    context.font = "30px monospace";
    context.fillText(`${found.length} PRINTS / ${archiveMarks.length} MARKS`, 100, 1320);
    context.fillStyle = "#ededed";
    context.font = "28px monospace";
    context.fillText("www.neonghost.life/haunted-gallery", 100, 1730);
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
    anchor.download = "neonghost-haunted-gallery-story.png";
    anchor.click();
    setShareNote("STORY CARD SAVED.");
  }

  async function shareStoryCard() {
    if (!storyImage || !currentEnding || sharing.current) return;
    sharing.current = true;
    try {
      const response = await fetch(storyImage);
      const file = new File([await response.blob()], "neonghost-haunted-gallery-story.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: "HAUNTED GALLERY / NEONGHOST", text: currentEnding.label });
        setShareNote("STORY CARD SHARED.");
      } else downloadStoryCard();
    } catch {
      downloadStoryCard();
    } finally {
      sharing.current = false;
    }
  }

  const visiblePhotos = hasSecret ? [...ordinaryPhotos, secretPhoto] : ordinaryPhotos;

  return <main className={`haunted-gallery hg-variant-${variant} ${revelation ? "hg-complete" : ""}`}>
    <div className="hg-grain" aria-hidden="true" />
    <header className="hg-header"><Link href="/" aria-label="Return to NEONGHOST homepage"><ArrowLeft size={17} /><span>NEONGHOST</span></Link><span>ARCHIVE / CASE 016</span><span>LOCAL GALLERY</span></header>

    <section className="hg-content" aria-labelledby="hg-title">
      <div className="hg-heading"><span className="hg-eyebrow">UNCLAIMED FILM / 08 PRINTS</span><h1 id="hg-title">HAUNTED<br /><em>GALLERY</em></h1><p>These were developed together.<br />The dates do not match.</p></div>
      <div className="hg-progress" aria-label={`${discoveredOrdinary} of 8 photographs investigated; ${archiveMarks.length} of 3 archive marks found`}><span><ImageIcon size={13} />{discoveredOrdinary} / 08 PRINTS</span><div>{ordinaryPhotos.map((photo) => <i key={photo.id} className={found.includes(photo.id) ? "hg-progress-found" : ""} />)}</div><span>{archiveMarks.length} / 03 MARKS</span></div>
      <div className="hg-grid" aria-label="Photograph collection">
        {visiblePhotos.map((photo, index) => {
          const isSecret = photo.id === "negative";
          const isFound = found.includes(photo.id);
          return <button type="button" key={photo.id} className={`hg-card ${isFound ? "hg-card-found" : ""} ${isSecret ? "hg-card-secret" : ""}`} onClick={(event) => openPhoto(photo, event)} aria-label={`Open photograph ${photo.title}${isFound ? ", anomaly discovered" : ""}`}>
            <div className={`hg-art hg-art-${photo.id} ${isFound ? "is-discovered" : ""} ${(opens[photo.id] ?? 0) > 1 ? "is-returned" : ""}`} aria-hidden="true"><ArtDetails id={photo.id} found={isFound} returned={(opens[photo.id] ?? 0) > 1} /></div>
            <span className="hg-card-index">{isSecret ? "00" : String(index + 1).padStart(2, "0")}{isFound && <Check size={11} />}</span>
            <span className="hg-card-title">{photo.title}</span><span className="hg-card-meta">{photo.collection}</span>
          </button>;
        })}
      </div>
      <div className="hg-notice" aria-live="polite"><span>{lastNote || "Do not touch the emulsion."}</span><span>NO CAMERA / NO UPLOADS</span></div>
      {discoveredOrdinary >= 6 && !revelation && <button className="hg-contact-sheet" onClick={() => finishInvestigation("contact-sheet")}><Focus size={16} />ASSEMBLE THE CONTACT SHEET <span>06+ PRINTS</span><ArrowRight size={16} /></button>}
      {hasSecret && found.includes("negative") && !revelation && <button className="hg-secret-ending" onClick={() => finishInvestigation("negative-00")}><LockKeyhole size={15} />DEVELOP NEGATIVE 00 <span>FINAL EXPOSURE</span><ArrowRight size={15} /></button>}
      {hasSecret && !revelation && <p className="hg-secret-hint"><LockKeyhole size={13} />A new negative is waiting in the tray.</p>}
    </section>

    <footer className="hg-footer"><span>NO EXTERNAL IMAGES / NO UPLOADS</span><Link href="/" aria-label="Exit Haunted Gallery and return home">EXIT <ChevronLeft size={13} /></Link></footer>

    {activePhoto && !revelation && <div className="hg-detail-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closePhoto(); }}>
      <section ref={dialogRef} className="hg-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="hg-detail-title">
        <header className="hg-detail-header"><span>{activePhoto.collection} / {activePhoto.exposure}</span><button type="button" className="hg-detail-close" onClick={closePhoto} aria-label="Close photograph"><X size={18} /></button></header>
        <h2 id="hg-detail-title">{activePhoto.title}</h2>
        <p className="hg-photo-description">{activePhoto.alt}</p>
        <div className={`hg-print ${zoomed ? "hg-print-zoom" : ""}`}>
          <div className={`hg-art hg-art-${activePhoto.id} ${(activeFound || (activePhoto.id === "landing" && activeOpenCount > 1)) ? "is-discovered" : ""} ${activeOpenCount > 1 ? "is-returned" : ""}`} aria-hidden="true"><ArtDetails id={activePhoto.id} found={activeFound || (activePhoto.id === "landing" && activeOpenCount > 1)} returned={activeOpenCount > 1} /></div>
          <button className={`hg-hotspot ${activePhoto.hotspotClass} ${activeFound ? "hg-hotspot-found" : ""}`} type="button" onClick={inspectPhoto} aria-label={activePhoto.hotspot} aria-pressed={activeFound}><Eye size={15} /><span className="visually-hidden">{activePhoto.hotspot}</span></button>
          <span className="hg-print-stamp">PRINT / {activePhoto.exposure}</span>
        </div>
        <div className="hg-detail-controls"><button type="button" onClick={zoomPrint} aria-pressed={zoomed}><Focus size={15} />{zoomed ? "RESTORE VIEW" : "ENLARGE DETAIL"}</button><button type="button" onClick={inspectPhoto}><Eye size={15} />{activeFound ? "INSPECT AGAIN" : "INSPECT MARK"}</button></div>
        <p className={`hg-reveal-note ${activeFound ? "hg-reveal-found" : ""}`} aria-live="polite">{activeFound ? lastNote || activePhoto.clue : lastNote}</p>
        {activePhoto.archiveMark && <span className="hg-mark-status">{archiveMarks.includes(activePhoto.id) ? `${activePhoto.archiveMark} / RECOVERED` : "ARCHIVE MARK / UNREAD"}</span>}
        <button className="hg-return-gallery" onClick={closePhoto}>RETURN TO GALLERY <ArrowRight size={15} /></button>
      </section>
    </div>}

    {revelation && currentEnding && <div className="hg-ending-backdrop"><section className="hg-ending-card" role="status" aria-labelledby="hg-ending-title">
      <div className={`hg-ending-mark hg-ending-${currentEnding.color}`}><Check size={22} /></div><span className={`hg-ending-label hg-ending-${currentEnding.color}`}>{currentEnding.label}</span>
      <h2 id="hg-ending-title">{currentEnding.title}</h2><p>{currentEnding.message}</p>
      <div className="hg-stats"><span>PRINTS <b>{found.length} / 09</b></span><span>MARKS <b>{archiveMarks.length} / 03</b></span><span>TIME <b>{elapsedSeconds}s</b></span></div>
      <div className="hg-ending-actions"><button className="hg-ending-share" onClick={() => { void shareResult(); }}><Share2 size={16} />CHALLENGE A FRIEND</button><button onClick={createStoryCard}><ImageIcon size={16} />STORY CARD</button><button onClick={replay}><RotateCcw size={16} />REPLAY GALLERY</button></div>
      {shareNote && <span className="hg-share-note" role="status">{shareNote}</span>}
    </section></div>}

    {revelation && !storyOpen && <AdSlot slotId={AD_SLOTS.galleryEnding} />}
    {storyOpen && currentEnding && <div className="hg-story-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setStoryOpen(false); }}>
      <section className="hg-story-dialog" role="dialog" aria-modal="true" aria-labelledby="hg-story-title">
        <button ref={closeButtonRef} className="hg-story-close" type="button" onClick={() => setStoryOpen(false)} aria-label="Close Story card"><X size={19} /></button>
        <h2 id="hg-story-title">KEEP THE PRINT.</h2><p>Your investigation result.</p>
        {storyImage && <Image src={storyImage} alt={`NEONGHOST Haunted Gallery Story card: ${currentEnding.label} — ${currentEnding.title}`} width={360} height={640} unoptimized className="hg-story-image" />}
        <div className="hg-story-buttons"><button onClick={downloadStoryCard}>DOWNLOAD</button><button onClick={() => { void shareStoryCard(); }}>SHARE IMAGE</button></div><span className="hg-story-handle">@neonghostt</span>
      </section>
    </div>}
  </main>;
}

function ArtDetails({ id, found, returned }: { id: PhotoId; found: boolean; returned: boolean }) {
  return <>
    {id === "landing" && <><div className="hg-wall-panel" /><div className="hg-window"><i />{found && !returned && <b />}{returned && <span />}</div><div className="hg-door-frame"><i>12</i></div><div className="hg-corridor-floor" /></>}
    {id === "shadow" && <><div className="hg-window-light" /><div className="hg-chair"><i /><b /><span /></div><div className={`hg-wrong-shadow ${found ? "shadow-revealed" : ""}`} /><div className="hg-room-lamp" /></>}
    {id === "gathering" && <><div className="hg-backdrop-wall" /><div className="hg-people">{[0,1,2,3,4].map((person) => <i key={person} className={`hg-person hg-person-${person}`} />)}{found && !returned && <b />}</div><div className="hg-portrait-caption" /></>}
    {id === "mirror" && <><div className="hg-tile-wall" /><div className="hg-mirror-frame"><div className={`hg-mirror-reflection ${found ? "hg-reflection-wrong" : ""}`}><i /><b /></div></div><div className="hg-sink" /><div className="hg-faucet" /></>}
    {id === "stairs" && <><div className="hg-stair-wall" /><div className="hg-stair-lines"><i /><i /><i /><i /></div><div className="hg-stair-door"><span>{found && returned ? "14" : found ? "14" : "13"}</span><b /></div><div className="hg-stair-rail" /></>}
    {id === "nursery" && <><div className="hg-nursery-wall" /><div className="hg-crib"><i /><i /><i /><i /><b /></div><div className="hg-rocker"><span />{found && <b />}</div><div className="hg-moon-mobile" /></>}
    {id === "kitchen" && <><div className="hg-kitchen-wall" /><div className="hg-kettle"><i />{found && <b />}</div><div className={`hg-cup ${found && !returned ? "hg-cup-shifted" : ""}`}><i /></div><div className="hg-table" /><div className="hg-kitchen-window" /></>}
    {id === "pier" && <><div className="hg-fog" /><div className="hg-pier-lines"><i /><i /><i /><i /><i /></div><div className="hg-pier-person" /><div className="hg-water" />{found && <div className="hg-second-shadow" />}</>}
    {id === "negative" && <><div className="hg-negative-border" /><div className="hg-negative-figure"><i /><b /></div><div className="hg-negative-text">ARCHIVE / 00</div><div className="hg-negative-redmark" /></>}
    <div className="hg-film-grain" />
  </>;
}
