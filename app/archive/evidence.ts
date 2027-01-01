export const ARCHIVE_STORAGE_KEY = "neonghost.classified.archive.v1";
export const ARCHIVE_EVENT = "neonghost:archive-evidence";

export type ArchiveClue = { id: string; source: string; label: string };
export type ArchiveState = { clues: ArchiveClue[]; codes: string[]; entered: boolean };

const emptyState = (): ArchiveState => ({ clues: [], codes: [], entered: false });
let memoryState = emptyState();
const validSources = new Set(["encounter", "computer", "survive", "last-visitor", "unknown-calls", "haunted-gallery", "three-am"]);
const validCodes = new Set(["STILLHERE", "ARCHIVE00", "0317", "THREEKNOCKSANSWERED", "0300"]);
const clueIds: Record<string, Set<string>> = {
  encounter: new Set(["anomaly-mirror-figure", "anomaly-visitor-shadow", "anomaly-doorway-shadow", "anomaly-moved-object", "anomaly-distorted-reflection"]),
  computer: new Set(["cache-still", "cache-phrase", "transcript-here"]),
  "last-visitor": new Set(["peephole", "door", "knocks"]),
  "unknown-calls": new Set(["message-stranger", "message-yourself", "message-missing"]),
  "haunted-gallery": new Set(["mark-landing", "mark-shadow", "mark-gathering", "mark-mirror", "mark-stairs", "mark-nursery", "mark-kitchen", "mark-pier", "mark-negative"]),
  "three-am": new Set(["footprint", "photograph", "notification", "moved-object", "visitor", "ending-survived", "ending-followed", "ending-secret"]),
};
const validSurviveId = (id: string) => /^(the-knock|wrong-reflection|last-elevator)-[a-z0-9-]+$/.test(id);
const isValidClue = (source: string, id: string) => source === "survive"
  ? validSurviveId(id)
  : clueIds[source]?.has(id) ?? false;
const codeSource: Record<string, (source: string, id: string) => boolean> = {
  STILLHERE: (source, id) => source === "computer" && id === "cache-phrase",
  ARCHIVE00: (source, id) => source === "unknown-calls" && id === "message-missing",
  "0317": (source, id) => source === "haunted-gallery" && id === "mark-stairs",
  THREEKNOCKSANSWERED: (source, id) => source === "last-visitor" && id === "knocks",
  "0300": (source, id) => source === "three-am" && id.startsWith("ending-"),
};

export function readArchiveState(): ArchiveState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return memoryState;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return memoryState;
    const record = value as Partial<ArchiveState>;
    const clues: ArchiveClue[] = [];
    if (Array.isArray(record.clues)) {
      for (const item of record.clues) {
        if (!item || typeof item.id !== "string" || item.id.length > 80 || typeof item.source !== "string" || !validSources.has(item.source) || !isValidClue(item.source, item.id) || typeof item.label !== "string" || item.label.length > 180) continue;
        if (!clues.some((clue) => clue.id === item.id && clue.source === item.source)) clues.push({ id: item.id, source: item.source, label: item.label });
        if (clues.length >= 80) break;
      }
    }
    const codes = Array.isArray(record.codes) ? [...new Set(record.codes.filter((code): code is string => typeof code === "string" && validCodes.has(code) && clues.some((clue) => codeSource[code](clue.source, clue.id))) )] : [];
    memoryState = { clues, codes, entered: record.entered === true };
    return memoryState;
  } catch {
    return memoryState;
  }
}

function writeState(state: ArchiveState) {
  memoryState = state;
  try {
    window.localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The archive still works for the current visit when storage is unavailable.
  }
  window.dispatchEvent(new Event(ARCHIVE_EVENT));
}

export function recordArchiveClue(source: string, id: string, label: string, code?: string) {
  if (typeof window === "undefined" || !validSources.has(source) || !isValidClue(source, id)) return;
  const state = readArchiveState();
  if (!state.clues.some((clue) => clue.id === id && clue.source === source)) state.clues.push({ id, source, label: label.slice(0, 180) });
  if (code) {
    const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (validCodes.has(normalized) && codeSource[normalized](source, id) && !state.codes.includes(normalized)) state.codes.push(normalized);
  }
  writeState(state);
}

export function markArchiveEntered() {
  if (typeof window === "undefined") return;
  const state = readArchiveState();
  state.entered = true;
  writeState(state);
}
