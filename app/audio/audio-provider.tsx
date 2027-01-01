"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SlidersHorizontal, Volume2, VolumeX } from "lucide-react";
import { NeonghostAudioEngine, type AmbientProfileName, type SoundEffectName } from "./audio-engine";

const PREFERENCE_KEY = "neonghost.audio.preference.v1";
type AudioContextValue = { playEffect: (name: SoundEffectName) => void };
const AudioEffectsContext = createContext<AudioContextValue>({ playEffect: () => undefined });

function getProfile(pathname: string): AmbientProfileName {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/encounter")) return "encounter";
  if (pathname.startsWith("/haunted-computer")) return "computer";
  if (pathname.startsWith("/survive")) return "survive";
  if (pathname.startsWith("/last-visitor")) return "visitor";
  if (pathname.startsWith("/unknown-calls")) return "calls";
  if (pathname.startsWith("/haunted-gallery")) return "gallery";
  if (pathname.startsWith("/3am")) return "three-am";
  return "classified";
}

function savePreference(enabled: boolean, volume: number) {
  try {
    window.localStorage.setItem(PREFERENCE_KEY, JSON.stringify({ enabled, volume }));
  } catch {
    // Sound still works for this visit when browser storage is unavailable.
  }
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const profile = getProfile(pathname ?? "/");
  const engineRef = useRef<NeonghostAudioEngine | null>(null);
  const muteTimer = useRef<number | null>(null);
  const enabledRef = useRef(false);
  const [requested, setRequested] = useState(false);
  const [active, setActive] = useState(false);
  const [volume, setVolume] = useState(0.38);
  const [available, setAvailable] = useState(true);
  const [status, setStatus] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    try {
      const value = window.localStorage.getItem(PREFERENCE_KEY);
      if (!value) return;
      const parsed: unknown = JSON.parse(value);
      if (!parsed || typeof parsed !== "object") return;
      const preference = parsed as { enabled?: unknown; volume?: unknown };
      const savedEnabled = preference.enabled === true;
      const savedVolume = typeof preference.volume === "number" && Number.isFinite(preference.volume)
        ? Math.max(0, Math.min(1, preference.volume))
        : 0.38;
      enabledRef.current = savedEnabled;
      window.requestAnimationFrame(() => {
        setRequested(savedEnabled);
        setVolume(savedVolume);
        if (savedEnabled) setStatus("SOUND SAVED / TAP TO RESUME");
      });
    } catch {
      enabledRef.current = false;
    }
  }, []);

  useEffect(() => {
    engineRef.current?.setProfile(profile);
  }, [profile]);

  useEffect(() => () => {
    if (muteTimer.current !== null) window.clearTimeout(muteTimer.current);
    engineRef.current?.dispose();
    engineRef.current = null;
  }, []);

  useEffect(() => {
    if (!requested || !active) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (enabledRef.current) engineRef.current?.play("metal");
        schedule();
      }, 26000 + Math.random() * 19000);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [pathname, requested, active]);

  const activate = useCallback(async () => {
    try {
      let engine = engineRef.current;
      if (!engine) {
        engine = new NeonghostAudioEngine(volume, profile);
        engineRef.current = engine;
        engine.context.onstatechange = () => setActive(engine?.context.state === "running" && enabledRef.current);
      }
      engine.setProfile(profile);
      engine.setVolume(volume);
      await engine.resume();
      setActive(engine.context.state === "running");
      setAvailable(true);
      setStatus(engine.context.state === "running" ? "AMBIENCE CONNECTED" : "SOUND PAUSED / TAP TO RESUME");
      return engine.context.state === "running";
    } catch {
      setAvailable(false);
      setActive(false);
      setRequested(false);
      enabledRef.current = false;
      savePreference(false, volume);
      setStatus("AUDIO UNAVAILABLE / THE EXPERIENCE IS UNCHANGED");
      return false;
    }
  }, [profile, volume]);

  const toggleSound = useCallback(async () => {
    if (muteTimer.current !== null) {
      window.clearTimeout(muteTimer.current);
      muteTimer.current = null;
    }
    if (requested && active) {
      enabledRef.current = false;
      setRequested(false);
      setActive(false);
      engineRef.current?.setMuted(true);
      savePreference(false, volume);
      setStatus("SOUND OFF");
      muteTimer.current = window.setTimeout(() => {
        void engineRef.current?.suspend();
        muteTimer.current = null;
      }, 240);
      return;
    }
    enabledRef.current = true;
    setRequested(true);
    savePreference(true, volume);
    setStatus("CONNECTING SOUND");
    const resumed = await activate();
    if (!resumed && engineRef.current?.context.state !== "running") {
      setStatus("TAP AGAIN TO RESUME SOUND");
    }
  }, [activate, active, requested, volume]);

  const changeVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value));
    setVolume(next);
    engineRef.current?.setVolume(next);
    savePreference(enabledRef.current, next);
  }, []);

  const playEffect = useCallback((name: SoundEffectName) => {
    if (requested && active) engineRef.current?.play(name);
  }, [active, requested]);

  const effects = useMemo(() => ({ playEffect }), [playEffect]);
  const pausedByBrowser = requested && !active;

  return (
    <AudioEffectsContext.Provider value={effects}>
      {children}
      <aside className={`ng-audio-widget ${panelOpen ? "ng-audio-open" : ""}`} aria-label="Sound settings">
        <div className="ng-audio-actions">
          <button
            className={`ng-audio-toggle ${requested ? "ng-audio-on" : ""}`}
            type="button"
            aria-pressed={requested}
            aria-label={pausedByBrowser ? "Resume saved sound preference" : requested ? "Turn sound off" : "Turn sound on"}
            onClick={() => { void toggleSound(); }}
          >
            {requested && active ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
            <span>{pausedByBrowser ? "RESUME" : requested && active ? "SOUND ON" : "SOUND OFF"}</span>
          </button>
          <button
            className="ng-audio-settings-button"
            type="button"
            aria-label={panelOpen ? "Close sound settings" : "Open sound settings"}
            aria-expanded={panelOpen}
            onClick={() => setPanelOpen((open) => !open)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
          </button>
        </div>
        {panelOpen && <div className="ng-audio-panel">
          <label htmlFor="ng-master-volume">MASTER VOLUME <output htmlFor="ng-master-volume">{Math.round(volume * 100)}%</output></label>
          <input id="ng-master-volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => changeVolume(Number(event.currentTarget.value))} />
          <p>{!available ? status : pausedByBrowser ? "SAVED PREFERENCE / AUDIO NEEDS A TAP" : requested && active ? "LOCAL AMBIENCE / CONNECTED" : "MUTED UNTIL YOU TURN IT ON"}</p>
        </div>}
        <span className="ng-audio-live" role="status" aria-live="polite">{status}</span>
      </aside>
    </AudioEffectsContext.Provider>
  );
}

export function useNeonghostAudio() {
  return useContext(AudioEffectsContext);
}
