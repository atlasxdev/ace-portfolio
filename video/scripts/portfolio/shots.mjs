// What happens in each shot of the film. Time is in beats: 144 a minute, so a beat is 25 frames at 60 a second.
// Framing is fixed here and lengths in src/portfolio/edit.json, so a shot can be filmed again on its own, from a
// newer build of the site, and drops into the same edit.

import { readFileSync } from "node:fs";

export const FPS = 60;
export const BEAT = 25;
/** The shots in the order they're shown, how long each is, and what's said over it. The film and its music follow it too. */
export const EDIT = JSON.parse(readFileSync(new URL("../../src/portfolio/edit.json", import.meta.url), "utf8"));

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const EASE = {
  /** Sets off and pulls up. */
  drive: (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2),
  smooth: (u) => u * u * (3 - 2 * u),
  /** Already going when it starts. */
  arrive: (u) => 1 - (1 - u) ** 2.6,
  linear: (u) => u,
};
/** A value that changes between keys: [beat, value, how it gets there]. Values are numbers, or lists of them. */
export function track(keys) {
  return (b, read = (v) => v) => {
    if (b <= keys[0][0]) return read(keys[0][1]);
    for (let i = 1; i < keys.length; i++) {
      const [to, v, how = "smooth"] = keys[i];
      if (b > to) continue;
      const [from, was] = keys[i - 1];
      const e = EASE[how](clamp((b - from) / (to - from)));
      const [p, q] = [read(was), read(v)];
      return Array.isArray(p) ? p.map((x, k) => x + (q[k] - x) * e) : p + (q - p) * e;
    }
    return read(keys.at(-1)[1]);
  };
}

/** What the page has around the town. The film has its own lettering, so these are left out. */
const BARE = ".town-head,.road-bar,.clock-card";
const hide = (...more) => `${[BARE, ...more].join(",")}{visibility:hidden!important}`;

// ── The town in one take ────────────────────────────────────────────────────────────────────────
// A wide screen, and a 9:16 window moving over it. Every shot in it has the same road, light and window at the same
// beat, so one runs into the next wherever it's cut, and any of them can be filmed alone.
const WIDE = { w: 1300, h: 1290, dpr: 1.75 };
/** Where the road is, as [stop, how far on to the next one]. */
const ROAD = track([
  [-2.4, ["hero", 0.05]],
  [1.5, ["home", 0], "arrive"],
  [4.3, ["home", 0]],
  [9.2, ["cinema", 0], "drive"],
  [14.6, ["cinema", 0]],
  [18.4, ["w0", 0], "drive"],
  [23.5, ["w0", 0]],
  [25.9, ["store", 0], "drive"],
  [31.3, ["store", 0]],
  [33.7, ["talyer", 0], "drive"],
  [46.9, ["talyer", 0]],
  [50.4, ["roadmap", 0], "drive"],
  [53, ["news", 0]],
  [62.2, ["lot", 0], "drive"],
]);
/** The hour in Calamba. */
const HOUR = track([
  [-1, 6.05],
  [4, 6.7, "linear"],
  [9, 8.6, "linear"],
  [16, 9.6, "linear"],
  [24, 11.4, "linear"],
  [32, 14, "linear"],
  [40, 15.6, "linear"],
  [48, 16.9, "linear"],
  [56, 17.45, "linear"],
  [61.5, 19.3, "linear"],
]);
/** The window: [left, top, width] in the page's own pixels. It's held still while there are words to read, since the browser only puts letters at whole pixels, and they hop on a slow drift. */
const VIEW = track([
  [0.9, [55, 24, 610]],
  [2.2, [55, 56, 612]],
  [4.4, [55, 56, 612]],
  [6.8, [40, 30, 640]],
  [9.4, [0, 0, 650]],
  [10.6, [0, 0, 650]],
  [11.9, [352, 98, 500]],
  [14.6, [520, 98, 500]],
  [17, [430, 110, 610]],
  [18.6, [584, 0, 706]],
  [23.6, [584, 0, 706]],
  [26, [494, 0, 695]],
  [27.3, [494, 0, 695]],
  [28.3, [672, 218, 588]],
  [31.2, [672, 218, 588]],
  [33.9, [268, 106, 400]],
  [34.6, [272, 106, 400]],
  [38.6, [882, 106, 400]],
  [39.3, [886, 106, 400]],
  [41.1, [0, 46, 480]],
  [46.9, [0, 46, 480]],
  [48.4, [200, 20, 620]],
  [55, [560, 120, 640]],
  [60.4, [20, 60, 650]],
  [62.6, [322, 0, 697]],
  [63.4, [322, 0, 697]],
  [64.3, [259, 0, 697]],
]);

/** Pointed at in the middle, with the finger drawn up on its picture so the name can be read. */
const poster = (name) => ({ over: `a.poster >> ${name}`, beside: [0, 0, 0, -40] });
/** Pressed in the middle, with the finger drawn off a corner or an edge of it: [-1 to 1 across, and down, then pixels]. */
const tool = (name, side = 1) => ({ press: `.shelf button >> ${name}`, beside: [0.86 * side, 1, side < 0 ? -12 : 0, side < 0 ? 12 : 0] });
/** The machines from the left, front and back in turn, but for the first, which would go up behind the caption. Each stands just above its name, and that's where the finger is. */
const machines = [5, 1, 6, 2, 7, 3, 8, 4].map((n) => ({ press: `.machines button >> ${n}`, beside: [0, -1, 0, -24] }));

/** When the jeepney is on the move, for the sound of it. */
export const DRIVES = [[-2.4, 1.5], [4.3, 9.2], [14.6, 18.4], [23.5, 25.9], [31.3, 33.7], [46.9, 49.8], [55, 62.2]];

/** Everything that's pressed on the way, or pointed at. A shot also does what came just before it, off camera. */
export const ACTS = [
  [2, { press: ".ag", by: [0, 95] }],
  [11.25, poster("Online Admission System")],
  [12.5, poster("Student Information System")],
  [13.5, poster("Marginalia")],
  ...[19, 19.75, 20.5, 21.25, 22].map((b) => [b, { press: ".lot-sign button", beside: [0, 1, 0, 70] }]),
  [28, tool("Supabase")],
  [29, tool("HitPay")],
  [30, tool("Zod")],
  [31, tool("Fathom AI", -1)],
  ...machines.map((m, i) => [35 + i * 0.5, m]),
  [42, { press: ".ag" }],
  [44, { press: '.ag-care[aria-label="Feed Ag"]' }],
  [46, { press: ".ag" }],
  [63.5, { press: ".sign-write" }],
  [65, { type: "I have a rough idea...", into: ".mailbox textarea", beats: 2.2 }],
];
/** Where each poster's film goes on from, in seconds, as if it had been watched before. */
const CUE = { "Online Admission System": 6.3, "Student Information System": 8.4, Marginalia: 10.3 };
const wide = { ...WIDE, start: -9, road: ROAD, hour: HOUR, view: VIEW, acts: ACTS, cue: CUE };

/** A tall screen, which is how the site is on a phone. */
const TALL = { w: 540, h: 960, dpr: 2, view: track([[0, [0, 0, 540]]]) };
/** Up from the workshop, over the town, and down onto the map. */
const over = {
  ...TALL,
  start: 34,
  view: track([[40, [50, 0, 440]], [41.4, [95, 92, 350]], [46.3, [95, 92, 350]], [47.9, [0, 0, 540]]]),
  road: track([[38.2, ["talyer", 0]], [45.9, ["roadmap", 0]], [55, ["roadmap", 0]], [57.6, ["news", 0], "drive"]]),
  hour: track([[40, 16.8], [48, 17, "linear"], [56, 17.45, "linear"]]),
  acts: [
    // the map in the bar at the bottom, and the button in it
    [38, { click: ".road-here" }],
    [39.7, { click: ".places > button" }],
    [46.3, { press: ".above-signs a >> Journey", beside: [0, 1, 0, 40] }],
    // one flag after another, three to every four beats
    ...[1, 2, 3, 4, 5, 6].map((n, i) => [50.5 + i * 0.75, { press: `.flags button >> ${n}`, beside: [0.7, 1, 0, 8] }]),
  ],
};
const dawn = {
  ...TALL,
  start: 62,
  // off again at sunrise, which is where the first shot comes in
  road: track([[75.2, ["hero", 0]], [79.6, ["home", 0], "drive"]]),
  hour: track([[72.5, 4.2], [78, 6.05, "linear"]]),
  acts: [],
};
export const TAKES = { wide, over, dawn };

/** Which take each is from, and where in it. `css` leaves out what's in the way, and `dpr` is for close-ups. */
export const SHOTS = {
  ride: { take: wide, from: 0, css: hide() },
  cinema: { take: wide, from: 8, css: hide(".ag-bubble") },
  // the list beside the lot stands in front of the arch
  approach: { take: wide, from: 16, css: hide('[data-stop="w0"] .panel', ".ag-bubble") },
  store: { take: wide, from: 24, css: hide('[data-stop="w0"] .panel', ".ag-bubble") },
  workshop: { take: wide, from: 32, css: hide(".ag-bubble", ".job"), dpr: 2.5 },
  ag: { take: wide, from: 40, css: hide(".job"), dpr: 2.5 },
  aerial: { take: over, from: 40, dpr: 3, css: hide(".places", ".above-card", ".legend"), high: 5.5 },
  map: { take: over, from: 48, css: hide(".legend") },
  night: { take: wide, from: 56, css: hide('[data-stop="news"] .panel', ".ag-bubble") },
  // the button and the line under it would be behind TikTok's own words, so the rest moves up over the water
  end: { take: dawn, from: 68, css: `${hide(".intro-go")} .intro{translate:0 -42px}` },
};
for (const { shot, beats } of EDIT) SHOTS[shot].beats = beats;
