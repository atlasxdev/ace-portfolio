import { Color } from "three";
import { clamp, mix, type Vec3 } from "./kit";

/** What an hour does to everything in the town. Colours are hex. */
type Look = {
  /** The sky overhead and at the horizon, and what the distance fades to. */
  top: string;
  low: string;
  fog: string;
  sun: string;
  sunI: number;
  /** Light from the sky, and bounced up off the ground. */
  sky: string;
  ground: string;
  hemi: number;
  water: string;
  /** Windows, and how brightly they're lit from inside. */
  glass: string;
  glow: number;
  cloud: string;
  cloudE: number;
  /** The jeepney's headlight, and the street lamps. */
  beam: number;
  lamp: number;
  /** A little light of Ag's own, so Ag never gets lost in the dark. */
  ag: string;
  star: number;
  /** The sun or moon you see, and how big it is. */
  disc: string;
  size: number;
};

/** The look at an hour, and which way the sun or moon is. */
export type Light = Look & { hour: number; dir: Vec3 };

const LOOKS = {
  dawn: {
    top: "#6f95d6",
    low: "#ffdcc2",
    fog: "#f7d2c0",
    sun: "#ffd0a0",
    sunI: 2.9,
    sky: "#dcd3f7",
    ground: "#8f8a6a",
    hemi: 1.45,
    water: "#33608a",
    glow: 0.35,
    glass: "#d9a878",
    cloud: "#ffe0d2",
    cloudE: 0.25,
    beam: 0.1,
    lamp: 0.2,
    ag: "#2c1d16",
    star: 0,
    disc: "#fff3cf",
    size: 1.7,
  },
  day: {
    top: "#4fb0e0",
    low: "#d8f0ee",
    fog: "#bfe3ee",
    sun: "#fff3d6",
    sunI: 3.35,
    sky: "#cfeaff",
    ground: "#7fa35a",
    hemi: 1.75,
    water: "#115e78",
    glow: 0,
    glass: "#3d7f9a",
    cloud: "#ffffff",
    cloudE: 0.25,
    beam: 0,
    lamp: 0,
    ag: "#1c1712",
    star: 0,
    disc: "#fffbe6",
    size: 1.1,
  },
  dusk: {
    top: "#5a5fae",
    low: "#ffb27a",
    fog: "#f0a184",
    sun: "#ffb066",
    sunI: 3.1,
    sky: "#b9a7e6",
    ground: "#8a6a6a",
    hemi: 1.15,
    water: "#4d5a94",
    glow: 0.75,
    glass: "#c98a4a",
    cloud: "#ffc9a8",
    cloudE: 0.25,
    beam: 0.16,
    lamp: 0.42,
    ag: "#38241a",
    star: 0,
    disc: "#fff0c2",
    size: 1.9,
  },
  twilight: {
    top: "#2f3580",
    low: "#74508c",
    fog: "#54467f",
    sun: "#cba2d2",
    sunI: 1.7,
    sky: "#8a86d8",
    ground: "#4a4668",
    hemi: 1.05,
    water: "#2c3672",
    glow: 0.95,
    glass: "#ffb95a",
    cloud: "#86689a",
    cloudE: 0.12,
    beam: 0.3,
    lamp: 0.75,
    ag: "#4a2c1a",
    star: 0.3,
    disc: "#ffe3c0",
    size: 1.4,
  },
  night: {
    top: "#0b1440",
    low: "#2f4b8f",
    fog: "#22386f",
    sun: "#9db8ff",
    sunI: 1.15,
    sky: "#5b74c8",
    ground: "#22335a",
    hemi: 0.95,
    water: "#12265c",
    glow: 1,
    glass: "#ffc65a",
    cloud: "#5268a8",
    cloudE: 0.1,
    beam: 0.42,
    lamp: 1,
    ag: "#5a3218",
    star: 1,
    disc: "#f4f1dc",
    size: 1.15,
  },
} satisfies Record<string, Look>;

/** Which look the town has at each hour; in between, it's a blend of the two. */
const HOURS: [hour: number, look: keyof typeof LOOKS][] = [
  [0, "night"],
  [4.7, "night"],
  [5.3, "twilight"],
  [5.75, "dawn"],
  [6.4, "dawn"],
  [7.8, "day"],
  [16.2, "day"],
  [17.4, "dusk"],
  [17.9, "dusk"],
  [18.15, "twilight"],
  [18.8, "night"],
  [24, "night"],
];

/** Where the light comes from at each hour. */
const DIRS: [hour: number, ...dir: Vec3][] = [
  [0, 0.5, 0.8, 0.5],
  [5, 0.5, 0.8, 0.5],
  [6.2, -0.86, 0.42, 0.5],
  [7.8, -0.7, 0.66, 0.58],
  [12, 0, 0.95, 0.55],
  [16.2, 0.62, 0.74, 0.6],
  [17.6, 0.9, 0.38, 0.5],
  [18.7, 0.5, 0.8, 0.5],
  [24, 0.5, 0.8, 0.5],
];

/** The two keys an hour falls between, and how far along it is from one to the other. */
function between<K extends [number, ...unknown[]]>(keys: K[], h: number): [K, K, number] {
  let i = 0;
  while (i < keys.length - 2 && h >= keys[i + 1][0]) i++;
  const [from, to] = [keys[i], keys[i + 1]];
  return [from, to, clamp((h - from[0]) / (to[0] - from[0]))];
}

const colorA = new Color();
const colorB = new Color();

function blend(from: Look, to: Look, t: number): Look {
  const a: Record<string, string | number> = from;
  const b: Record<string, string | number> = to;
  const out: Record<string, string | number> = {};
  for (const k in a) {
    const [p, q] = [a[k], b[k]];
    out[k] = typeof p === "number" ? mix(p, Number(q), t) : `#${colorA.set(p).lerp(colorB.set(q), t).getHexString()}`;
  }
  return out as Look;
}

/** The light at any hour from 0 to 24, blended between the looks around it. */
export function lightAt(hour: number): Light {
  const [from, to, t] = between(HOURS, hour);
  const [[, ...a], [, ...b], u] = between(DIRS, hour);
  return {
    hour,
    ...blend(LOOKS[from[1]], LOOKS[to[1]], t),
    dir: [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)],
  };
}
