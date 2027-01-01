export type SoundEffectName = "click" | "door" | "knock" | "reveal" | "terminal" | "warning" | "choice" | "phone" | "static" | "shutter" | "footstep" | "unlock" | "metal";
export type AmbientProfileName = "home" | "encounter" | "computer" | "survive" | "visitor" | "calls" | "gallery" | "three-am" | "classified";

type AmbientProfile = { base: number; overtone: number; filter: number; level: number };

const profiles: Record<AmbientProfileName, AmbientProfile> = {
  home: { base: 82, overtone: 123, filter: 620, level: 0.034 },
  encounter: { base: 96, overtone: 143, filter: 520, level: 0.027 },
  computer: { base: 78, overtone: 117, filter: 780, level: 0.03 },
  survive: { base: 91, overtone: 136, filter: 590, level: 0.029 },
  visitor: { base: 84, overtone: 126, filter: 460, level: 0.027 },
  calls: { base: 76, overtone: 114, filter: 920, level: 0.026 },
  gallery: { base: 105, overtone: 157, filter: 690, level: 0.025 },
  "three-am": { base: 72, overtone: 108, filter: 480, level: 0.03 },
  classified: { base: 88, overtone: 132, filter: 840, level: 0.029 },
};

type EffectSpec = { frequency: number; endFrequency: number; duration: number; level: number; type?: OscillatorType; noise?: boolean; pulses?: number[] };

const effects: Record<SoundEffectName, EffectSpec> = {
  click: { frequency: 760, endFrequency: 540, duration: 0.055, level: 0.045 },
  door: { frequency: 112, endFrequency: 68, duration: 0.48, level: 0.16, type: "triangle", noise: true },
  knock: { frequency: 142, endFrequency: 94, duration: 0.7, level: 0.16, type: "triangle", pulses: [0, 0.34] },
  reveal: { frequency: 128, endFrequency: 74, duration: 0.65, level: 0.105, noise: true },
  terminal: { frequency: 650, endFrequency: 420, duration: 0.12, level: 0.06 },
  warning: { frequency: 190, endFrequency: 102, duration: 0.36, level: 0.09, type: "sawtooth", noise: true },
  choice: { frequency: 176, endFrequency: 112, duration: 0.19, level: 0.055, type: "triangle" },
  phone: { frequency: 392, endFrequency: 330, duration: 0.27, level: 0.075, type: "sine" },
  static: { frequency: 1180, endFrequency: 340, duration: 0.32, level: 0.065, noise: true },
  shutter: { frequency: 1240, endFrequency: 540, duration: 0.1, level: 0.08, noise: true },
  footstep: { frequency: 96, endFrequency: 58, duration: 0.22, level: 0.07, type: "triangle", noise: true },
  unlock: { frequency: 540, endFrequency: 820, duration: 0.24, level: 0.06 },
  metal: { frequency: 410, endFrequency: 365, duration: 0.55, level: 0.035, type: "sine" },
};

function setSmooth(param: AudioParam, value: number, context: AudioContext, time = 1.2) {
  param.cancelScheduledValues(context.currentTime);
  param.setTargetAtTime(value, context.currentTime, time);
}

export class NeonghostAudioEngine {
  readonly context: AudioContext;
  private master: GainNode;
  private ambient: GainNode;
  private drone: OscillatorNode;
  private overtone: OscillatorNode;
  private noise: AudioBufferSourceNode;
  private noiseGain: GainNode;
  private noiseFilter: BiquadFilterNode;
  private volume: number;
  private lastEffect = new Map<SoundEffectName, number>();
  private activeVoices = 0;

  constructor(volume: number, profileName: AmbientProfileName) {
    const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("Web Audio is not supported in this browser.");
    this.context = new AudioContextConstructor();
    this.volume = volume;
    this.currentProfile = profileName;

    this.master = this.context.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.context.destination);

    this.ambient = this.context.createGain();
    this.ambient.gain.value = 0;
    this.ambient.connect(this.master);

    this.drone = this.context.createOscillator();
    this.drone.type = "sine";
    const droneGain = this.context.createGain();
    droneGain.gain.value = 0.72;
    this.drone.connect(droneGain).connect(this.ambient);
    this.drone.start();

    this.overtone = this.context.createOscillator();
    this.overtone.type = "sine";
    const overtoneGain = this.context.createGain();
    overtoneGain.gain.value = 0.22;
    this.overtone.connect(overtoneGain).connect(this.ambient);
    this.overtone.start();

    const profile = profiles[profileName];
    this.drone.frequency.value = profile.base;
    this.overtone.frequency.value = profile.overtone;

    this.noiseFilter = this.context.createBiquadFilter();
    this.noiseFilter.type = "lowpass";
    this.noiseFilter.frequency.value = profile.filter;
    this.noiseGain = this.context.createGain();
    this.noiseGain.gain.value = 0.0018;
    const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * 0.35;
    this.noise = this.context.createBufferSource();
    this.noise.buffer = buffer;
    this.noise.loop = true;
    this.noise.connect(this.noiseFilter).connect(this.noiseGain).connect(this.ambient);
    this.noise.start();
    setSmooth(this.ambient.gain, profile.level, this.context, 2.4);
  }

  async resume() {
    if (this.context.state !== "running") await this.context.resume();
    setSmooth(this.master.gain, this.volume, this.context, 0.18);
    setSmooth(this.ambient.gain, profiles[this.currentProfile].level, this.context, 2.4);
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.context.state === "running") setSmooth(this.master.gain, this.volume, this.context, 0.12);
  }

  setMuted(muted: boolean) {
    setSmooth(this.master.gain, muted ? 0 : this.volume, this.context, muted ? 0.16 : 0.2);
    if (!muted) setSmooth(this.ambient.gain, profiles[this.currentProfile].level, this.context, 2.4);
    else setSmooth(this.ambient.gain, 0, this.context, 0.5);
  }

  async suspend() {
    if (this.context.state === "running") await this.context.suspend();
  }

  private currentProfile: AmbientProfileName = "home";

  setProfile(name: AmbientProfileName) {
    this.currentProfile = name;
    const profile = profiles[name];
    setSmooth(this.drone.frequency, profile.base, this.context, 2.2);
    setSmooth(this.overtone.frequency, profile.overtone, this.context, 2.2);
    setSmooth(this.noiseFilter.frequency, profile.filter, this.context, 2.2);
    if (this.context.state === "running" && this.master.gain.value > 0) setSmooth(this.ambient.gain, profile.level, this.context, 2.4);
  }

  play(name: SoundEffectName) {
    if (this.context.state !== "running" || this.activeVoices >= 4) return;
    const now = this.context.currentTime;
    const last = this.lastEffect.get(name) ?? -1;
    if (now - last < 0.22) return;
    this.lastEffect.set(name, now);
    const spec = effects[name];
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = name === "static" || name === "shutter" ? 2600 : 900;
    oscillator.type = spec.type ?? "sine";
    oscillator.frequency.setValueAtTime(spec.frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, spec.endFrequency), now + spec.duration);
    gain.gain.setValueAtTime(0.0001, now);
    if (spec.pulses) {
      for (const pulse of spec.pulses) {
        gain.gain.setValueAtTime(0.0001, now + pulse);
        gain.gain.linearRampToValueAtTime(spec.level, now + pulse + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + pulse + 0.18);
      }
    } else {
      gain.gain.linearRampToValueAtTime(spec.level, now + Math.min(0.035, spec.duration / 4));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.duration);
    }
    oscillator.connect(filter).connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + spec.duration + 0.02);
    this.activeVoices += 1;
    oscillator.onended = () => {
      oscillator.disconnect();
      filter.disconnect();
      gain.disconnect();
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };

    if (spec.noise) this.playNoise(name, spec.duration, now);
  }

  private playNoise(name: SoundEffectName, duration: number, now: number) {
    if (this.activeVoices >= 4) return;
    const buffer = this.context.createBuffer(1, Math.ceil(this.context.sampleRate * duration), this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    filter.type = "bandpass";
    filter.frequency.value = name === "shutter" ? 1500 : name === "static" || name === "warning" ? 700 : 190;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(name === "shutter" ? 0.05 : 0.024, now + Math.min(0.025, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(now);
    source.stop(now + duration + 0.01);
    this.activeVoices += 1;
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
  }

  dispose() {
    try {
      this.noise.stop();
      this.drone.stop();
      this.overtone.stop();
    } catch {
      // A browser can already have stopped nodes while closing the context.
    }
    void this.context.close();
  }
}
