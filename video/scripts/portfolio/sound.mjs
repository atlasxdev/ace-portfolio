// The music and sounds for PortfolioTikTok, all made here: a small-town fiesta band (rondalla strings, tuba, marching
// drums, lyre bells, brass) at 144 beats a minute, and the noises the town makes when it's touched. It follows
// src/portfolio/edit.json, so a shot put in or taken out has its own two bars put in or taken out here.
//
//   node scripts/portfolio/sound.mjs      writes public/portfolio/sound.wav and says how loud it is
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { ACTS, BEAT, DRIVES, EDIT, FPS, SHOTS } from "./shots.mjs";

const OUT = fileURLToPath(new URL("../../public/portfolio/sound.wav", import.meta.url));
const SR = 48000;
const B = BEAT / FPS; // seconds in a beat
const LOUD = -14; // LUFS
const CEILING = 10 ** (-2.3 / 20);

let clock = 0;
const starts = EDIT.map(({ shot }) => {
  const at = clock;
  clock += SHOTS[shot].beats;
  return [shot, at];
});
const N = Math.round(clock * B * SR);
const bus = () => [new Float32Array(N), new Float32Array(N)];
/** The band, each on its own track, and how loud each should be in the mix (LUFS, before the whole is brought up). */
const LEVELS = { tune: -17, guitars: -24, low: -23, brass: -22.5, bells: -25, soft: -20, drums: -18.5 };
const band = Object.fromEntries(Object.keys(LEVELS).map((k) => [k, bus()]));
const effects = bus();
const wet = bus();

let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = () => rand() * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const TAU = Math.PI * 2;

/** Adds a sound at a time in beats. `room` is how much of it also goes to the reverb. */
function add(to, beat, seconds, fn, { gain = 1, pan = 0, room = 0.15, late = 0 } = {}) {
  const from = Math.round((beat * B + late) * SR);
  const n = Math.floor(seconds * SR);
  const l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * 1.414;
  const r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * 1.414;
  const tail = Math.min(n, 0.004 * SR);
  for (let i = 0; i < n; i++) {
    const at = from + i;
    const v = fn(i / SR, i) * (n - i < tail ? (n - i) / tail : 1);
    if (at < 0 || at >= N) continue;
    to[0][at] += v * l;
    to[1][at] += v * r;
    wet[0][at] += v * l * room;
    wet[1][at] += v * r * room;
  }
}

// ── The band ────────────────────────────────────────────────────────────────────────────────────

/** A plucked string (Karplus-Strong): a burst of noise going round a loop as long as the note's wave. */
function pluck(beat, m, beats, { gain = 0.3, bright = 0.6, ring = 1, pan = 0, pick = 0.18, room = 0.2, late = 0, to = band.soft } = {}) {
  const f = hz(m);
  const period = SR / f - 0.5;
  const len = Math.floor(period - 0.2);
  const frac = period - len;
  const ap = (1 - frac) / (1 + frac);
  const line = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i++) line[i] = lp += bright * (noise() - lp);
  const comb = Math.max(1, Math.round(len * pick));
  const burst = line.map((v, i) => v - 0.8 * line[(i - comb + len) % len]);
  let peak = 0;
  for (const v of burst) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < len; i++) line[i] = burst[i] / peak;
  const keep = 10 ** (-3 / (f * ring * 2.4));
  let p = 0;
  let last = 0;
  let x1 = 0;
  let y1 = 0;
  const held = beats * B;
  add(to, beat, held + 0.12, (t) => {
    const out = line[p];
    const soft = keep * (0.5 * out + 0.5 * last);
    last = out;
    const y = ap * soft + x1 - ap * y1;
    x1 = soft;
    y1 = y;
    line[p] = y;
    p = (p + 1) % len;
    return out * (t > held ? Math.exp(-(t - held) * 40) : 1);
  }, { gain, pan, room, late: late + noise() * 0.003 });
}

const SCALE = [2, 4, 6, 7, 9, 11, 13]; // D major
/** The note a third under this one, in the key. */
const under = (m) => {
  let k = m;
  for (let steps = 0; steps < 2; ) if (SCALE.some((s) => (--k - s) % 12 === 0)) steps++;
  return k;
};
/** The bandurrias carry the tune, two strings to a note, and hold long notes by picking them over and over. */
function bandurria(at, notes, { gain = 0.34, thirds = true } = {}) {
  let b = at;
  for (const [m, beats] of notes) {
    if (m) {
      const one = (when, len, g) => {
        pluck(when, m, len, { gain: gain * g, bright: 0.85, pan: -0.22, pick: 0.12, room: 0.22, to: band.tune });
        pluck(when, m + 0.07, len, { gain: gain * g * 0.6, bright: 0.8, pan: -0.1, pick: 0.2, late: 0.006, to: band.tune });
        if (thirds) pluck(when, under(m), len, { gain: gain * g * 0.55, bright: 0.75, pan: 0.3, pick: 0.15, to: band.tune });
      };
      if (beats < 1) one(b, beats * 1.3, 1);
      else for (let k = 0; k < Math.round(beats * 6); k++) one(b + k / 6, 0.3, k ? 0.5 + 0.12 * Math.sin((k / (beats * 6)) * Math.PI) : 0.95);
    }
    b += beats;
  }
}

const CHORDS = {
  D: [38, [57, 62, 66, 69]],
  A: [45, [57, 61, 64, 69]],
  A7: [45, [55, 61, 64, 69]],
  G: [43, [55, 59, 62, 67]],
  Bm: [47, [54, 59, 62, 66]],
  Em: [40, [55, 59, 64, 67]],
  Fm: [42, [54, 57, 61, 66]],
  Bb: [46, [58, 62, 65, 70]],
  C: [48, [55, 60, 64, 67]],
};
/** Guitars on the offbeat, damped short. */
const strum = (beat, name, { gain = 0.13, beats = 0.28, slow = 0.007 } = {}) =>
  CHORDS[name][1].forEach((m, i) => {
    pluck(beat, m, beats, { gain, bright: 0.5, pan: 0.38, late: i * slow, ring: 0.6, to: band.guitars });
    pluck(beat, m, beats, { gain: gain * 0.6, bright: 0.45, pan: -0.45, late: i * slow + 0.009, ring: 0.6, to: band.guitars });
  });
function tuba(beat, m, beats, gain = 0.34) {
  const f = hz(m);
  let ph = 0;
  add(band.low, beat, beats * B, (t) => {
    ph += (TAU * f * (1 - 0.04 * Math.exp(-t * 60))) / SR;
    let v = 0;
    for (let k = 1; k <= 9; k++) v += (Math.sin(k * ph) / k) * Math.exp(-k * (0.16 + t * 0.35));
    return Math.tanh(v * 1.3) * Math.min(1, t / 0.014) * Math.exp(-t * 2.2) * Math.min(1, (beats * B - t) / 0.03);
  }, { gain, room: 0.07 });
}
function brass(beat, notes, beats, gain = 0.12) {
  for (const [i, m] of notes.entries()) {
    const f = hz(m);
    const long = beats * B;
    let a = rand();
    let b = rand();
    add(band.brass, beat, long + 0.09, (t) => {
      const bend = 1 - 0.025 * Math.exp(-t * 45) + 0.0035 * Math.sin(t * 34) * Math.min(1, t * 3);
      a += (f * bend) / SR;
      b += (f * bend * 1.0045) / SR;
      const open = 1.4 + 9 * Math.exp(-t * 7) * Math.min(1, t / 0.02) + 1.6;
      let v = 0;
      for (let k = 1; k <= 13; k++) {
        const g = Math.exp(-k / open) / Math.sqrt(k);
        v += g * (Math.sin(TAU * k * a) + 0.7 * Math.sin(TAU * k * b));
      }
      return v * Math.min(1, t / 0.018) * (0.55 + 0.45 * Math.exp(-t * 6)) * (t > long ? Math.exp(-(t - long) * 55) : 1);
    }, { gain, pan: -0.35 + i * 0.25, room: 0.24, late: i * 0.002 });
  }
}
/** The lyre: the bells carried at the front of a marching band. */
const lyre = (beat, m, gain = 0.16, to = band.bells) => {
  const f = hz(m);
  add(to, beat, 1.3, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 4) + 0.45 * Math.sin(TAU * f * 2.756 * t) * Math.exp(-t * 11) + 0.2 * Math.sin(TAU * f * 5.404 * t) * Math.exp(-t * 28), { gain, pan: 0.18, room: 0.35 });
};
/** Ag's own voice in the band: a clay whistle. */
function whistle(beat, m, beats, gain = 0.15) {
  let ph = 0;
  let air = 0;
  add(band.soft, beat, beats * B, (t) => {
    ph += (TAU * hz(m) * (1 - 0.05 * Math.exp(-t * 40) + 0.006 * Math.sin(t * 36) * Math.min(1, t * 5))) / SR;
    air += 0.25 * (noise() - air);
    return (Math.sin(ph) + 0.12 * Math.sin(2 * ph) + 0.1 * air) * Math.min(1, t / 0.018) * Math.min(1, (beats * B - t) / 0.04);
  }, { gain, pan: -0.05, room: 0.35 });
}
/** Something soft and held, under the night. */
function warm(beat, notes, beats, gain = 0.05) {
  for (const [i, m] of notes.entries()) {
    const long = beats * B;
    add(band.soft, beat, long + 0.5, (t) => {
      let v = 0;
      for (const d of [0.997, 1.004]) for (let k = 1; k <= 5; k += 1) v += Math.sin(TAU * hz(m) * d * k * t + i * k) / k ** 1.8;
      return v * Math.min(1, t / 0.35) * (t > long ? Math.exp(-(t - long) * 9) : 1);
    }, { gain, pan: i % 2 ? 0.5 : -0.5, room: 0.4 });
  }
}

const bombo = (beat, gain = 0.8) => {
  let ph = 0;
  add(band.drums, beat, 0.34, (t) => {
    ph += (TAU * (54 + 105 * Math.exp(-t * 36))) / SR;
    return Math.tanh(Math.sin(ph) * 1.5) * Math.exp(-t * 11) * 0.66 + (t < 0.005 ? noise() * 0.25 : 0);
  }, { gain, room: 0.08 });
};
const snare = (beat, gain = 0.3, late = 0) => {
  let a = 0;
  let c = 0;
  add(band.drums, beat, 0.17, (t) => {
    const n = noise();
    a += 0.75 * (n - a);
    c += 0.12 * (a - c);
    return (a - c) * Math.exp(-t * 27) * 0.95 + Math.sin(TAU * 205 * t) * Math.exp(-t * 42) * 0.55;
  }, { gain, pan: 0.06, room: 0.18, late });
};
const clap = (beat, gain = 0.26) => {
  let a = 0;
  let c = 0;
  add(band.drums, beat, 0.24, (t) => {
    a += 0.5 * (noise() - a);
    c += 0.1 * (a - c);
    const hits = [0, 0.011, 0.021, 0.03].reduce((s, d, i) => s + (t >= d ? Math.exp(-(t - d) * (i === 3 ? 24 : 170)) : 0), 0);
    return (a - c) * hits;
  }, { gain, pan: -0.12, room: 0.3 });
};
const shaker = (beat, gain = 0.07) => {
  let a = 0;
  add(band.drums, beat, 0.07, (t) => {
    const n = noise();
    a += 0.6 * (n - a);
    return (n - a) * Math.min(1, t / 0.008) * Math.exp(-t * 60);
  }, { gain, pan: 0.45, room: 0.05 });
};
const crash = (beat, gain = 0.22, long = 1.6) => {
  let a = 0;
  add(band.drums, beat, long, (t) => {
    const n = noise();
    a += 0.45 * (n - a);
    const metal = Math.sign(Math.sin(TAU * 3170 * t)) * Math.sign(Math.sin(TAU * 4730 * t)) * 0.18;
    return (n - a + metal) * Math.exp(-t * 3.2) * Math.min(1, t / 0.002);
  }, { gain, pan: 0.2, room: 0.25 });
};
/** A drum roll that grows. */
const roll = (beat, beats, gain = 0.3) => {
  const n = Math.round(beats * 8);
  for (let k = 0; k < n; k++) snare(beat + k / 8, gain * (0.18 + 0.82 * (k / n) ** 1.6) * (k % 2 ? 0.8 : 1));
};

/** Two beats to a chord: tuba on the beat, guitars between, and the drums marching. */
function march(at, chords, { drums = 1, each = 2 } = {}) {
  chords.forEach((name, i) => {
    const b = at + i * each;
    const [root] = CHORDS[name];
    for (let k = 0; k < each; k++) {
      tuba(b + k, k % 2 ? root + (root > 43 ? -5 : 7) : root, 0.62);
      strum(b + k + 0.5, name);
      if (!drums) continue;
      const odd = (i * each + k) % 2;
      bombo(b + k, (odd ? 0.5 : 0.85) * drums);
      snare(b + k + 0.5, 0.24 * drums);
      if (odd) {
        clap(b + k, 0.26 * drums);
        snare(b + k + 0.75, 0.13 * drums);
      }
      snare(b + k + 0.25, 0.06 * drums);
      for (const q of [0, 0.25, 0.5, 0.75]) shaker(b + k + q, q === 0.5 ? 0.1 : 0.05);
    }
  });
}

// ── The tune, shot by shot ──────────────────────────────────────────────────────────────────────
const h = 0.5;
const TUNE = {
  ride(at) {
    crash(at, 0.26);
    bombo(at, 0.95);
    brass(at, [62, 66, 69, 74], 0.45, 0.13);
    march(at, ["D", "D", "G", "A"]);
    bandurria(at, [[74, h], [78, h], [81, 1], [78, h], [81, h], [86, 1], [83, h], [81, h], [79, h], [78, h], [76, h], [78, h], [73, h], [76, h]]);
  },
  cinema(at) {
    march(at, ["Bm", "Fm", "G", "A"]);
    bandurria(at, [[78, h], [83, h], [81, h], [78, h], [81, 1.5], [78, h], [79, h], [78, h], [79, h], [83, h], [81, 1], [76, h], [73, h]]);
    [4, 4.5, 6, 6.5].forEach((b, i) => lyre(at + b, [86, 83, 88, 85][i], 0.09));
  },
  city(at) {
    crash(at, 0.14);
    march(at, ["G", "A", "Bm", "G"]);
    bandurria(at, [[79, h], [79, h], [83, h], [79, h], [81, h], [81, h], [85, h], [81, h], [86, 1], [83, h], [78, h], [79, h], [83, h], [81, 1]]);
    [2.5, 5.5].forEach((b) => brass(at + b, [57, 61, 64], 0.3, 0.09));
  },
  store(at) {
    march(at, ["D", "G", "Em", "A7"]);
    bandurria(at, [[78, h], [74, h], [78, h], [81, h], [83, 1], [79, h], [74, h], [76, h], [79, h], [83, h], [79, h], [81, h], [76, h], [73, h], [69, h]]);
  },
  // everyone stops, and the machines play it: see below
  workshop(at) {
    march(at, ["D"]);
    bandurria(at, [[74, h], [78, h], [81, 1]]);
    [2, 3, 4, 5].forEach((b, i) => {
      tuba(at + b, [38, 42, 43, 45][i], 0.8);
      strum(at + b, ["D", "Fm", "G", "A"][i], { beats: 0.6, gain: 0.12 });
      bombo(at + b, 0.75);
      clap(at + b + 0.5, 0.2);
      for (const q of [0, 0.25, 0.5, 0.75]) shaker(at + b + q, 0.07);
    });
    brass(at + 6.5, [62, 66, 69, 74], 0.35, 0.12);
    brass(at + 7, [61, 64, 69, 73], 0.8, 0.12);
    tuba(at + 6.5, 38, 0.4);
    tuba(at + 7, 45, 0.8);
    bombo(at + 6.5, 0.9);
    bombo(at + 7, 0.9);
    crash(at + 6.5, 0.16);
    roll(at + 7, 1, 0.24);
  },
  // just the guitars and Ag's whistle
  ag(at) {
    ["G", "D", "Em", "A7"].forEach((name, i) => {
      const [root, up] = CHORDS[name];
      const b = at + i * 2;
      pluck(b, root + 12, 1.6, { gain: 0.3, bright: 0.35, ring: 1.6 });
      [0.5, 1, 1.5].forEach((q, k) => pluck(b + q, up[[1, 3, 2][k]], 0.7, { gain: 0.22, bright: 0.45, pan: 0.25 }));
      for (const q of [0.5, 1.5]) shaker(b + q, 0.08);
      if (i) bombo(b, 0.35);
    });
    [[0.5, 79, h], [1, 83, h], [1.5, 81, h], [3, 78, 0.4], [3.5, 81, 0.4], [5.25, 79, h], [5.75, 76, 0.4], [6.75, 81, 0.35], [7.25, 85, 0.6]].forEach(([b, m, d]) => whistle(at + b, m, d));
    roll(at + 7, 1, 0.16);
  },
  // the camera's lifted: everything opens out
  aerial(at, beats) {
    crash(at, 0.24, 2.4);
    ["Bb", "C", "D", "D"].slice(0, beats / 2).forEach((name, i) => {
      const [root, up] = CHORDS[name];
      const b = at + i * 2;
      bombo(b, 0.95);
      bombo(b + 1.5, 0.5);
      tuba(b, root, 1.9, 0.36);
      warm(b, up, 2, 0.07);
      brass(b, up.map((m) => m + 7 - 7), 1.8, 0.085);
      [0, 0.5, 1, 1.5].forEach((q, k) => lyre(b + q, up[k] + 24, 0.09));
    });
    bandurria(at, [[82, 2], [84, 2], [86, 2], [90, 2]].slice(0, beats / 2), { gain: 0.26 });
    roll(at + beats - 1, 1, 0.26);
  },
  // out over the water: long notes, and the guitars rocking underneath
  sail(at) {
    ["G", "D", "Em", "A"].forEach((name, i) => {
      const [root, up] = CHORDS[name];
      const b = at + i * 2;
      tuba(b, root, 1.6, 0.4);
      warm(b, up, 2, 0.06);
      [0, 0.5, 1, 1.5].forEach((q, k) => pluck(b + q, up[[0, 2, 3, 1][k]], 0.9, { gain: 0.26, bright: 0.5, ring: 1.4, pan: k % 2 ? 0.35 : -0.3 }));
      bombo(b, 0.7);
      clap(b + 1, 0.16);
      for (const q of [0, 0.5, 1, 1.5]) shaker(b + q, 0.09);
    });
    bandurria(at, [[83, 1.5], [81, h], [78, 1], [74, 1], [79, 1.5], [83, h], [85, 1], [81, 1]], { gain: 0.32 });
    [[4, [59, 64, 67]], [6, [61, 64, 69]]].forEach(([b, notes]) => brass(at + b, notes, 1.7, 0.08));
    roll(at + 7, 1, 0.24);
  },
  // three towns, a line of the tune each, and each line higher than the last
  windmills(at) {
    crash(at, 0.2);
    march(at, ["D", "A"]);
    bandurria(at, [[81, h], [78, h], [81, h], [86, h], [85, h], [81, h], [76, 1]]);
    brass(at, [62, 66, 69], 0.4, 0.1);
  },
  carvers(at) {
    march(at, ["Bm", "G"]);
    bandurria(at, [[83, h], [78, h], [83, h], [86, h], [83, h], [79, h], [83, 1]]);
    brass(at, [59, 62, 66], 0.4, 0.1);
  },
  manila(at) {
    march(at, ["Em", "A"], { drums: 1.1 });
    bandurria(at, [[83, h], [79, h], [83, h], [88, h], [85, h], [81, h], [85, 1]]);
    [[0, [64, 67, 71]], [2, [61, 64, 69]], [3, [64, 67, 73]]].forEach(([b, notes]) => brass(at + b, notes, b === 3 ? 0.8 : 0.4, 0.11));
    roll(at + 3, 1, 0.2);
  },
  // everybody holds still till something bites
  fish(at, beats) {
    ["D", "D", "G", "A7"].slice(0, beats / 2).forEach((name, i) => {
      const [root, up] = CHORDS[name];
      const b = at + i * 2;
      pluck(b, root + 12, 1.4, { gain: 0.32, bright: 0.35, ring: 1.4 });
      if (i < 2) [0.5, 1, 1.5].forEach((q, k) => pluck(b + q, up[[1, 2, 1][k]], 0.3, { gain: 0.2, bright: 0.4, ring: 0.5, pan: 0.25 }));
      else {
        warm(b, up, 2, 0.05);
        [0, 0.5, 1, 1.5].forEach((q, k) => lyre(b + q, up[k] + 24, 0.08));
        bombo(b, 0.6);
      }
      for (const q of [0.5, 1.5]) shaker(b + q, 0.07);
    });
    [[0.5, 78, 0.4], [1.5, 81, 0.4], [4, 83, 0.45], [4.5, 86, 0.45], [5, 83, h], [6, 81, 0.45], [6.5, 85, 0.45], [7, 88, 0.8]].forEach(([b, m, d]) => whistle(at + b, m, d));
  },
  // half as fast, as the sun goes
  night(at) {
    ["Bm", "G", "Em", "A", "G", "A7"].forEach((name, i) => {
      const [root, up] = CHORDS[name];
      const b = at + i * 2;
      pluck(b, root, 1.9, { gain: 0.42, bright: 0.3, ring: 2 });
      warm(b, up, 2, 0.042);
      [0, 0.5, 1, 1.5].forEach((q, k) => pluck(b + q, up[[0, 1, 3, 2][k]], 1.1, { gain: 0.24, bright: 0.4, ring: 1.6, pan: k % 2 ? 0.35 : -0.3 }));
      bombo(b, 0.4);
      if (i > 2) snare(b + 1, 0.1);
    });
    bandurria(at, [[78, 1.5], [76, h], [74, 1], [71, 1], [79, 1.5], [78, h], [76, 1.5], [null, h]], { gain: 0.25 });
    [[8, 74], [8.5, 79], [9, 83], [9.5, 86]].forEach(([b, m]) => lyre(at + b, m, 0.07));
    roll(at + 10, 2, 0.32);
    brass(at + 11, [57, 61, 64, 67], 0.95, 0.075);
  },
  end(at) {
    crash(at, 0.28, 2.2);
    march(at, ["D", "G"]);
    march(at + 4, ["Em", "A"], { each: 1 });
    bandurria(at, [[74, h], [78, h], [81, 1], [83, h], [86, h], [83, 1], [79, h], [83, h], [81, h], [85, h], [86, 2.4]], { gain: 0.36 });
    [[0, [62, 66, 69, 74], 0.9], [2, [62, 67, 71, 74], 0.9], [4, [64, 67, 71], 0.8], [5, [61, 64, 69], 0.8]].forEach(([b, n, d]) => brass(at + b, n, d, 0.1));
    // three knocks to finish, and it rings
    [6, 6.5, 7].forEach((b, i) => {
      brass(at + b, [62, 66, 69, 74], i === 2 ? 1.5 : 0.35, 0.14);
      tuba(at + b, 38, i === 2 ? 1.6 : 0.4, 0.4);
      strum(at + b, "D", { beats: i === 2 ? 2.4 : 0.35, gain: 0.17 });
      bombo(at + b, 0.95);
      clap(at + b, 0.24);
      lyre(at + b, [86, 90, 93][i], 0.13);
    });
    crash(at + 7, 0.26, 1.7);
    roll(at + 9.25, 0.75, 0.2);
  },
};

// ── What the town sounds like ───────────────────────────────────────────────────────────────────
const sweep = (beat, late, from, to, long, gain, shape = Math.sin, room = 0.2) => {
  let ph = 0;
  add(effects, beat, long, (t) => {
    ph += (TAU * from * (to / from) ** (t / long)) / SR;
    return shape(ph) * Math.min(1, t / 0.006) * Math.min(1, (long - t) / 0.02);
  }, { gain, late, room });
};
const triangle = (p) => (2 / Math.PI) * Math.asin(Math.sin(p));
const horn = (beat, long = 0.13, gain = 0.15) => {
  const notes = [349, 440, 523];
  add(effects, beat, long, (t) => {
    let v = 0;
    for (const f of notes) for (let k = 1; k <= 9; k++) v += Math.sin(TAU * f * k * t) * Math.exp(-(((k * f - 1300) / 1500) ** 2)) * 0.5;
    return Math.tanh(v) * Math.min(1, t / 0.008) * Math.min(1, (long - t) / 0.02);
  }, { gain, pan: -0.15, room: 0.3 });
};
/** A knock on wood; low ones are letters landing. */
const knock = (beat, f, gain = 0.3, late = 0) =>
  add(effects, beat, 0.12, (t) => (Math.sin(TAU * f * (1 + 0.5 * Math.exp(-t * 130)) * t) + 0.4 * Math.sin(TAU * f * 2.6 * t) * Math.exp(-t * 40)) * Math.exp(-t * 45), { gain, late, room: 0.15 });
const swish = (beat, long, gain, low, high) => {
  let a = 0;
  let c = 0;
  add(effects, beat, long, (t) => {
    const u = t / long;
    const f = low + (high - low) * Math.sin(u * Math.PI);
    const g = 1 - Math.exp((-TAU * f) / SR);
    a += g * (noise() - a);
    c += g * 0.35 * (a - c);
    return (a - c) * Math.sin(u * Math.PI) ** 1.5;
  }, { gain, room: 0.2 });
};
const engine = (from, to, gain = 0.085) => {
  const long = (to - from) * B;
  let ph = 0;
  let lp = 0;
  add(effects, from, long, (t) => {
    const u = t / long;
    const go = Math.sin(u * Math.PI) ** 0.7;
    ph += (46 + 44 * go) / SR;
    const p = ph % 1;
    const putt = (1 - 2 * p) * Math.exp(-p * 4) + 0.25 * noise() * Math.exp(-p * 9);
    lp += 0.16 * (putt - lp);
    return lp * go * 2.2;
  }, { gain, room: 0.03 });
};

/** What each thing says when it's pressed, by the beat it's pressed on. */
const RISE = [74, 76, 78, 79, 81, 83, 85, 86, 90];
const SAYS = {
  ride: () => {},
  cinema: (b, i) => {
    knock(b, 620, 0.16);
    lyre(b, [83, 86, 90][i], 0.1, effects);
  },
  aerial: (b) => {
    knock(b, 520, 0.2);
    lyre(b, 86, 0.14, effects);
  },
  sail: (b, i) => {
    knock(b, 620, 0.18);
    lyre(b, [81, 88][i], 0.13, effects);
  },
  // up it comes
  fish: (b) => {
    swish(b, 0.45, 0.4, 600, 3400);
    [0, 0.09, 0.2].forEach((late, k) => sweep(b, late, 520 + k * 160, 1250 + k * 260, 0.08, 0.2));
    [86, 90, 93].forEach((m, k) => lyre(b + 0.5 + k / 4, m, 0.12, effects));
  },
  store: (b, i) => {
    sweep(b, 0, 420 + i * 70, 1150 + i * 160, 0.07, 0.24);
    lyre(b, [86, 85, 88, 93][i], 0.11, effects);
  },
  workshop: (b, i) => {
    lyre(b, RISE[i] + 12, 0.15, effects);
    pluck(b, RISE[i], 0.7, { gain: 0.5, bright: 0.85, pick: 0.12, to: band.tune });
    pluck(b, RISE[i] - 12, 0.7, { gain: 0.36, bright: 0.7, to: band.tune });
    knock(b, 240 + i * 28, 0.24);
  },
  // the site's own recipes for Ag, louder
  ag: (b, i) => {
    if (i === 1) {
      swish(b, 0.4, 0.2, 2500, 6500);
      for (const late of [0.42, 0.6, 0.78]) sweep(b, late, 260, 170, 0.09, 0.42, triangle);
    } else {
      sweep(b, 0, 700, 1050, 0.09, 0.26);
      sweep(b, 0.11, 800, 1200, 0.11, 0.26);
    }
  },
  night: (b) => {
    // the mailbox: a creak, then its door
    sweep(b, 0, 240, 520, 0.2, 0.05, (p) => Math.tanh(Math.sin(p) * 3 + Math.sin(p * 7.1)));
    knock(b, 150, 0.6, 0.2);
    knock(b, 1180, 0.16, 0.21);
  },
};
const crickets = (at, beats, gain = 0.03) => {
  for (const [f, every, pan, off] of [[4150, 0.47, -0.6, 0], [4720, 0.61, 0.65, 0.2]])
    for (let t = off; t < beats * B - 0.3; t += every)
      add(effects, at, 0.17, (s) => Math.sin(TAU * f * s) * Math.max(0, Math.sin(TAU * 26 * s)) * Math.sin((s / 0.17) * Math.PI), { gain: gain * Math.min(1, t / 2), late: t, pan, room: 0.2 });
};
const birds = (at) =>
  [[0, 2900, 3900], [0.12, 3500, 2700], [0.75, 3100, 4200], [0.86, 3900, 3000], [0.97, 3100, 4100]].forEach(([late, from, to]) => sweep(at, late, from, to, 0.08, 0.05, Math.sin, 0.5));

for (const [i, [shot, at]] of starts.entries()) {
  const { from, beats, take } = SHOTS[shot];
  TUNE[shot](at, beats);
  const pressed = take.acts.filter(([b, a]) => !a.click && !a.skip && b >= from && b < from + beats);
  let n = 0;
  for (const [b, a] of pressed) {
    if (a.type) [...a.type].forEach((c, k) => c !== " " && knock(at + b - from + (k / a.type.length) * a.beats, 1500 + rand() * 500, 0.13));
    else (SAYS[shot] ?? ((b) => knock(b, 620, 0.16)))(at + b - from, n++);
  }
  // letters coming down
  for (const { at: b, lines } of EDIT[i].says ?? [])
    lines.forEach((line, k) => {
      knock(at + b + k / 2, 118, 0.62);
      for (let c = 1; c < line.length; c += 2) knock(at + b + k / 2 + (c * 1.2) / BEAT, 420 + c * 22, 0.07);
    });
  if (take.acts === ACTS) for (const [a, b] of DRIVES) if (b > from && a < from + beats) engine(at + a - from, at + b - from);
}
const when = Object.fromEntries(starts);
horn(when.ride + 2, 0.11);
horn(when.ride + 2.4, 0.2);
swish(when.ride + 4.2, 0.35, 0.3, 500, 2600);
swish(when.ride + 5.4, 0.35, 0.3, 500, 2600);
swish(when.city - 0.4, 1, 0.16, 300, 1500);
// each job's building goes up, floor by floor
for (const [b, floors] of [[3.25, 3], [5, 5]]) for (let k = 0; k < floors; k++) knock(when.city + b + k / 4, 300 + k * 55, 0.32);
// up through the flags, across, and down again
swish(when.aerial - 0.35, 0.3, 0.3, 700, 4200);
swish(when.aerial + 0.1, 0.75, 0.3, 350, 2400);
birds(when.aerial + 2.2);
// down to the landing, and water going by
swish(when.aerial + 7.2, 0.6, 0.26, 350, 2400);
swish(when.sail + 2.2, 0.8, 0.18, 250, 900);
swish(when.sail + 3.9, 1.7, 0.24, 300, 1300);
for (const town of ["windmills", "carvers", "manila"]) swish(when[town] - 0.15, 1.6, 0.22, 300, 1500);
// the float goes under
sweep(when.fish + 2.6, 0, 420, 150, 0.16, 0.4);
knock(when.fish + 2.6, 190, 0.4);
crickets(when.night + 3, 9);
crickets(when.end, 5, 0.024);
swish(when.night + 11, 0.5, 0.42, 500, 4800);
birds(when.end + 6.9);
engine(when.end + 7.2, when.end + 11.6, 0.1);
horn(when.end + 8.5, 0.11);
horn(when.end + 8.9, 0.22);

// ── The desk ────────────────────────────────────────────────────────────────────────────────────

/** The plaza the band is playing in (Freeverb's combs and allpasses). */
function reverb([l, r]) {
  const k = SR / 44100;
  return [l, r].map((input, side) => {
    const out = new Float32Array(N);
    for (const d of [1116, 1188, 1277, 1356, 1422, 1491]) {
      const line = new Float32Array(Math.round((d + side * 23) * k));
      let p = 0;
      let lp = 0;
      for (let i = 0; i < N; i++) {
        const v = line[p];
        lp = v * 0.68 + lp * 0.32;
        line[p] = input[i] + lp * 0.8;
        out[i] += v;
        p = (p + 1) % line.length;
      }
    }
    for (const d of [556, 441, 341]) {
      const line = new Float32Array(Math.round((d + side * 23) * k));
      let p = 0;
      for (let i = 0; i < N; i++) {
        const v = line[p];
        line[p] = out[i] + v * 0.5;
        out[i] = v - out[i];
        p = (p + 1) % line.length;
      }
    }
    return out;
  });
}
const biquad = (x, [b0, b1, b2, a1, a2]) => {
  const y = new Float32Array(x.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    y[i] = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x[i], y1, y[i]];
  }
  return y;
};
/** How loud it is, the way broadcasters measure it (BS.1770, 48 kHz). */
function loudness(chans) {
  const k = chans.map((c) => biquad(biquad(c, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]));
  const size = 0.4 * SR;
  const powers = [];
  for (let s = 0; s + size <= chans[0].length; s += size / 4) {
    let p = 0;
    for (const c of k) for (let i = s; i < s + size; i++) p += c[i] ** 2;
    powers.push(p / size);
  }
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const db = (p) => -0.691 + 10 * Math.log10(p);
  const heard = powers.filter((p) => db(p) > -70);
  const gate = db(mean(heard)) - 10;
  return db(mean(heard.filter((p) => db(p) > gate)));
}
/** Turns down just ahead of anything that would go over. */
function limit(chans, gain) {
  const ahead = Math.round(0.004 * SR);
  const need = new Float32Array(N).fill(1);
  for (let i = 0; i < N; i++) {
    const p = Math.max(Math.abs(chans[0][i]), Math.abs(chans[1][i])) * gain;
    if (p > CEILING) need[i] = CEILING / p;
  }
  // the lowest need in the window ahead, eased back up slowly
  const g = new Float32Array(N);
  let now = 1;
  const queue = [];
  let head = 0;
  for (let i = 0; i < N + ahead; i++) {
    if (i < N) {
      while (queue.length > head && need[queue.at(-1)] >= need[i]) queue.pop();
      queue.push(i);
    }
    const at = i - ahead;
    if (at < 0) continue;
    while (queue[head] < at) head++;
    const want = need[queue[head]];
    now = want < now ? Math.max(want, now - 1 / ahead) : now + (want - now) * (1 / (0.09 * SR));
    g[at] = now;
  }
  return chans.map((c) => c.map((v, i) => Math.max(-CEILING, Math.min(CEILING, v * gain * g[i]))));
}

const music = bus();
for (const [name, track] of Object.entries(band)) {
  const g = 10 ** ((LEVELS[name] - loudness(track)) / 20);
  console.log(`  ${name.padEnd(8)} turned ${(20 * Math.log10(g)).toFixed(1)} dB`);
  for (const c of [0, 1]) for (let i = 0; i < N; i++) music[c][i] += track[c][i] * g;
}
const room = reverb(wet);
const low = 0.0042; // takes out what's under 32 Hz
const mix = [0, 1].map((c) => {
  let dc = 0;
  return music[c].map((v, i) => {
    const x = v + effects[c][i] + room[c][i] * 0.035;
    dc += low * (x - dc);
    return x - dc;
  });
});
let gain = 10 ** ((LOUD - loudness(mix)) / 20);
let done = limit(mix, gain);
for (let i = 0; i < 4; i++) {
  gain *= 10 ** ((LOUD - loudness(done)) / 20);
  done = limit(mix, gain);
}

const pcm = Buffer.alloc(44 + N * 4);
pcm.write("RIFF", 0);
pcm.writeUInt32LE(36 + N * 4, 4);
pcm.write("WAVEfmt ", 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32);
pcm.writeUInt16LE(16, 34);
pcm.write("data", 36);
pcm.writeUInt32LE(N * 4, 40);
let peak = 0;
for (let i = 0; i < N; i++)
  for (const c of [0, 1]) {
    peak = Math.max(peak, Math.abs(done[c][i]));
    pcm.writeInt16LE(Math.round(done[c][i] * 32767), 44 + i * 4 + c * 2);
  }
mkdirSync(fileURLToPath(new URL("../../public/portfolio/", import.meta.url)), { recursive: true });
writeFileSync(OUT, pcm);

const db = (v) => (20 * Math.log10(v)).toFixed(1);
const rms = ([l], from, to) => {
  let s = 0;
  const [a, b] = [Math.round(from * B * SR), Math.min(N, Math.round(to * B * SR))];
  for (let i = a; i < b; i++) s += l[i] ** 2;
  return db(Math.sqrt(s / (b - a)));
};
console.log(`${OUT}\n${(N / SR).toFixed(2)}s, ${loudness(done).toFixed(1)} LUFS, peak ${db(peak)} dB, turned up ${db(gain)} dB`);
for (const [shot, at] of starts) console.log(`  ${shot.padEnd(9)} ${(at * B).toFixed(2)}s  band ${rms(music, at, at + SHOTS[shot].beats)}  effects ${rms(effects, at, at + SHOTS[shot].beats)}  mixed ${rms(done, at, at + SHOTS[shot].beats)}`);
