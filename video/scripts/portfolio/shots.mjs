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
  [18.4, ["office", 0], "drive"],
  [23.5, ["office", 0]],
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
  [32, 13, "linear"],
  [40, 14, "linear"],
  [48, 14.9, "linear"],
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
  [18.6, [292, 128, 560]],
  [23.6, [292, 128, 560]],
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
  // the years, which are in the panel the film leaves out: the city goes back to 2024, and grows
  [15.5, { click: ".years button:nth-child(1)" }],
  [19.25, { click: ".years button:nth-child(2)" }],
  [21, { click: ".years button:nth-child(3)" }],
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
/** Up from the workshop, over the town, and off to the landing. */
const over = {
  ...TALL,
  start: 34,
  view: track([[40, [50, 0, 440]], [41.4, [95, 92, 350]], [44.6, [95, 92, 350]], [46, [0, 0, 540]]]),
  road: track([[38.2, ["talyer", 0]], [46.2, ["hero", 0.12]]]),
  hour: track([[40, 14.9], [48, 15.2, "linear"]]),
  acts: [
    [38, { click: ".road-above" }],
    // the boat's own sign, out by the landing
    [47, { press: '[data-over="bangka"] button', beside: [0, 1, 0, 26] }],
  ],
  leaves: 46.4,
};

// ── The lake ────────────────────────────────────────────────────────────────────────────────────
// Each of these is a take of its own, already out on the water when it starts.
const onLake = { ...TALL, start: 0, view: track([[0, [0, 0, 540]]]) };
const AFLOAT = [
  { wait: 2000 },
  { click: ".road-above", until: 'document.querySelector(".above-signs [data-sight]")', loads: true },
  { wait: 1200 },
  { click: "button >> Take the bangka", until: 'document.querySelector(".chart")', loads: true },
];
const still = (hour) => track([[0, hour], [8, hour + 0.25, "linear"]]);
/** Pulling up at a town, filmed from `ms` after setting out. */
const pullUp = (name, hour, ms) => ({
  ...onLake,
  hour: still(hour),
  loads: AFLOAT,
  before: [{ click: `.chart li button >> ${name}`, wait: ms }],
  // been there before, or what there is to read about it would open
  kept: { "ag-catch": { visited: ["talim", "losbanos", "muntinlupa", "pililla", "paete"] } },
  acts: [],
});
const sail = {
  ...onLake,
  hour: still(15.3),
  loads: AFLOAT,
  acts: [
    [0.5, { press: '[aria-label="Open the map"]' }],
    [2, { press: ".chart li button >> Pililla", beside: [0, -1, 0, 0] }],
    // and it's nearly out of the bay
    [4, { skip: 2500 }],
  ],
};
/** The second thing up is always a bottle, so the first is caught before the film gets there. */
const fish = {
  ...onLake,
  hour: still(17.1),
  loads: AFLOAT,
  before: [
    // along to where the mountain is
    { key: "ArrowLeft", wait: 7400 },
    { wait: 900 },
    { click: "button >> Go to the fish", until: 'document.querySelector(".bangka-does").textContent === "Cast"' },
    { click: ".bangka-does", until: 'document.querySelector(".bangka-does").textContent === "Pull!"' },
    { click: ".bangka-does", wait: 4200 },
    { luck: 0.04 },
    { click: ".bangka-does", wait: 1000 },
    { luck: null, wait: 25 },
  ],
  acts: [[3.4, { press: ".bangka-does" }]],
};
const dawn = {
  ...TALL,
  start: 62,
  // off again at sunrise, which is where the first shot comes in
  road: track([[75.2, ["hero", 0]], [79.6, ["home", 0], "drive"]]),
  hour: track([[72.5, 4.2], [78, 6.05, "linear"]]),
  acts: [],
};
export const TAKES = {
  wide,
  over,
  sail,
  windmills: pullUp("Pililla", 15.9, 11_000),
  carvers: pullUp("Paete", 16.4, 13_600),
  manila: pullUp("Muntinlupa", 16.8, 8800),
  fish,
  dawn,
};

/** Which take each is from, and where in it. `css` leaves out what's in the way, and `dpr` is for close-ups. */
export const SHOTS = {
  ride: { take: wide, from: 0, css: hide() },
  cinema: { take: wide, from: 8, css: hide(".ag-bubble") },
  city: { take: wide, from: 16, css: hide('[data-stop="office"] .panel', '[data-stop="w0"] .panel', ".ag-bubble") },
  store: { take: wide, from: 24, css: hide('[data-stop="office"] .panel', '[data-stop="w0"] .panel', ".ag-bubble") },
  workshop: { take: wide, from: 32, css: hide(".ag-bubble", ".job"), dpr: 2.5 },
  ag: { take: wide, from: 40, css: hide(".job"), dpr: 2.5 },
  aerial: { take: over, from: 40, dpr: 3, css: hide(".above-card"), high: 5.5 },
  sail: { take: TAKES.sail, from: 0, css: hide(".bangka-card") },
  windmills: { take: TAKES.windmills, from: 0, css: hide(".bangka-card", ".chart", ".info", ".above-signs") },
  carvers: { take: TAKES.carvers, from: 0, css: hide(".bangka-card", ".chart", ".info", ".above-signs") },
  manila: { take: TAKES.manila, from: 0, css: hide(".bangka-card", ".chart", ".info", ".above-signs") },
  fish: { take: TAKES.fish, from: 0, css: `${hide(".chart", ".above-signs")} /* out from behind TikTok's own words */ .bangka-card{translate:0 -80px} .note{translate:0 16px}` },
  night: { take: wide, from: 56, css: hide('[data-stop="news"] .panel', ".ag-bubble", ".sign-email") },
  // the signs would be behind TikTok's own words, so they move up to where the tools were
  end: { take: dawn, from: 68, css: `${hide(".tarp")} .intro ul:not(.intro-go ul){display:none} .intro{translate:0 -84px}` },
};
for (const { shot, beats } of EDIT) SHOTS[shot].beats = beats;
