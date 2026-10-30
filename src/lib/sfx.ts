/**
 * Tiny UI sound effects synthesized with the Web Audio API (no audio files).
 * The mute preference lives in a small module store so the header toggle and
 * the game share it; it is loaded from localStorage inside an effect.
 */

export const MUTE_KEY = "anime-hot-takes:muted";

let muted = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

export function parseMuted(raw: string | null): boolean {
  return raw === "1";
}

export function loadSoundPreference(storage: Pick<Storage, "getItem">) {
  muted = parseMuted(storage.getItem(MUTE_KEY));
  emit();
}

export function setSoundMuted(value: boolean, storage: Pick<Storage, "setItem">) {
  muted = value;
  storage.setItem(MUTE_KEY, value ? "1" : "0");
  emit();
}

export const getMuted = () => muted;

export function subscribeSound(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// ---------- Synth ----------

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = {
  freq: number;
  endFreq?: number;
  start?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
};

function tone(
  ac: AudioContext,
  { freq, endFreq, start = 0, duration, type = "sine", volume = 0.12 }: Tone,
) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Soft "pop" when an anime lands in a slot. Pitch climbs a little as the round fills. */
export function playPop(step = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const base = 440 + step * 28;
  tone(ac, { freq: base, endFreq: base * 1.9, duration: 0.09, volume: 0.14 });
  tone(ac, { freq: base * 2, duration: 0.05, type: "triangle", volume: 0.04, start: 0.01 });
}

/** Very short tick for secondary actions (saving a take, copying text). */
export function playClick() {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  tone(ac, { freq: 1200, endFreq: 900, duration: 0.05, type: "triangle", volume: 0.06 });
}

/** Rising arcade arpeggio + shimmer chord when the Top 10 is complete. */
export function playLevelUp() {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    tone(ac, { freq, start: i * 0.09, duration: 0.16, type: "square", volume: 0.045 });
    tone(ac, { freq: freq * 2, start: i * 0.09, duration: 0.12, type: "sine", volume: 0.03 });
  });
  [1046.5, 1318.5, 1568].forEach((freq) =>
    tone(ac, { freq, start: 0.38, duration: 0.7, type: "triangle", volume: 0.05 }),
  );
}
