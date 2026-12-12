// cute little sound effects, made on the fly with the web audio api: no sound files
// to download, so they cost nothing on slow phones (ark, 2026-12-13)

export type Sfx = "tap" | "toggle" | "add" | "remove" | "start" | "success" | "error" | "key";

const SOUND_KEY = "evelyns-card:sound";

let ctx: AudioContext | null = null;
let muted: boolean | null = null;

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = localStorage.getItem(SOUND_KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(SOUND_KEY, value ? "off" : "on");
  } catch {
    // can't remember it, but it still applies for this visit
  }
}

function audio(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = { freq: number; to?: number; at?: number; dur: number; type?: OscillatorType; vol?: number };

function tone(c: AudioContext, { freq, to, at = 0, dur, type = "sine", vol = 0.07 }: Tone) {
  const start = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + dur + 0.03);
}

const SOUNDS: Record<Sfx, (c: AudioContext) => void> = {
  // a soft bubble pop
  tap: (c) => tone(c, { freq: 620, to: 980, dur: 0.07, vol: 0.06 }),
  // two-note boop
  toggle: (c) => {
    tone(c, { freq: 700, dur: 0.08, type: "triangle", vol: 0.06 });
    tone(c, { freq: 1050, at: 0.07, dur: 0.1, type: "triangle", vol: 0.06 });
  },
  // a little sparkle
  add: (c) => {
    [1047, 1319, 1568].forEach((freq, i) => tone(c, { freq, at: i * 0.055, dur: 0.12, vol: 0.05 }));
  },
  // a falling blip
  remove: (c) => tone(c, { freq: 820, to: 420, dur: 0.12, type: "triangle", vol: 0.06 }),
  // a rising swoosh to start the work
  start: (c) => {
    tone(c, { freq: 523, to: 1046, dur: 0.22, vol: 0.06 });
    tone(c, { freq: 784, to: 1568, at: 0.05, dur: 0.22, vol: 0.035 });
  },
  // a bright chime when the reviewer is ready
  success: (c) => {
    [1047, 1319, 1568, 2093].forEach((freq, i) => {
      tone(c, { freq, at: i * 0.09, dur: 0.32, vol: 0.055 });
      tone(c, { freq: freq * 2, at: i * 0.09, dur: 0.18, vol: 0.012 });
    });
  },
  // a gentle "uh-oh", never harsh
  error: (c) => {
    tone(c, { freq: 523, dur: 0.14, type: "triangle", vol: 0.06 });
    tone(c, { freq: 392, at: 0.13, dur: 0.22, type: "triangle", vol: 0.06 });
  },
  // a tiny ding when an api key works
  key: (c) => {
    tone(c, { freq: 1319, dur: 0.1, vol: 0.05 });
    tone(c, { freq: 1760, at: 0.08, dur: 0.16, vol: 0.05 });
  },
};

export function play(name: Sfx) {
  if (typeof window === "undefined" || isMuted()) return;
  const c = audio();
  if (c) SOUNDS[name](c);
}
