/**
 * Ag's sounds, made with Web Audio rather than shipped as files: each is a
 * couple of short pitch sweeps. They only answer somebody playing with Ag, and
 * whether they're off is remembered.
 */

const KEY = "ag-pet-muted";
const heard = new Set<() => void>();
let muted: boolean | null = null;
let ctx: AudioContext | null = null;

export function isMuted() {
  if (muted !== null) return muted;
  try {
    muted = localStorage.getItem(KEY) === "1";
  } catch {
    // blocked storage: it's remembered for this visit only
    muted = false;
  }
  return muted;
}

export function setMuted(off: boolean) {
  muted = off;
  try {
    localStorage.setItem(KEY, off ? "1" : "0");
  } catch {}
  for (const fn of heard) fn();
  if (!off) play("chirp");
}

export function onMuted(fn: () => void) {
  heard.add(fn);
  return () => void heard.delete(fn);
}

type Sweep = [from: number, to: number, start: number, length: number, type: OscillatorType, volume: number];

const SOUNDS = {
  /** Two soft chirps. */
  pet: [
    [700, 1050, 0, 0.09, "sine", 0.05],
    [800, 1200, 0.11, 0.11, "sine", 0.05],
  ],
  /** A grumpy low buzz. */
  huff: [
    [220, 160, 0, 0.18, "sawtooth", 0.025],
    [200, 150, 0.2, 0.2, "sawtooth", 0.025],
  ],
  /** Three low nibbles, once the rice has landed. */
  feed: [
    [260, 170, 0.42, 0.09, "triangle", 0.07],
    [260, 170, 0.6, 0.09, "triangle", 0.07],
    [260, 170, 0.78, 0.09, "triangle", 0.07],
  ],
  /** A quick yelp, up and back down. */
  startle: [
    [600, 1400, 0, 0.07, "square", 0.02],
    [1300, 700, 0.07, 0.1, "square", 0.015],
  ],
  /** A curt "nuh-uh". */
  refuse: [
    [300, 280, 0, 0.08, "square", 0.02],
    [260, 220, 0.11, 0.1, "square", 0.02],
  ],
  /** Drifting off. */
  snore: [
    [160, 140, 0, 0.5, "sawtooth", 0.01],
    [150, 120, 0.6, 0.6, "sawtooth", 0.008],
  ],
  chirp: [[900, 1100, 0, 0.06, "sine", 0.04]],
  /** The line going out, and the plop where it lands. */
  cast: [
    [500, 900, 0, 0.16, "sine", 0.02],
    [420, 130, 0.4, 0.12, "sine", 0.07],
  ],
  /** Pulling up at a town. */
  arrive: [
    [520, 520, 0, 0.12, "triangle", 0.05],
    [660, 660, 0.12, 0.12, "triangle", 0.05],
    [880, 880, 0.24, 0.2, "triangle", 0.05],
  ],
  /** Something pulling the float under. */
  bite: [
    [360, 150, 0, 0.1, "triangle", 0.08],
    [420, 160, 0.14, 0.12, "triangle", 0.08],
  ],
  /** Up it comes. */
  catch: [
    [300, 760, 0, 0.12, "triangle", 0.05],
    [760, 1180, 0.13, 0.16, "sine", 0.05],
  ],
} satisfies Record<string, Sweep[]>;

export type AgSound = keyof typeof SOUNDS;

export function play(name: AgSound) {
  // browsers hold sound back until somebody has pressed something
  if (isMuted() || !("AudioContext" in window) || navigator.userActivation?.hasBeenActive === false) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  for (const [from, to, start, length, type, volume] of SOUNDS[name] as Sweep[]) {
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
}
