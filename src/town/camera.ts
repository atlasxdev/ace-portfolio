import { WIDE } from "@/data/shelves";
import { HERO, POSTERS_ACROSS, ROOM, stopAt, type Stop } from "./road";

/** Where the camera stands for a stop. */
export type Eye = {
  /** How high it is, and the height it looks at. */
  high: number;
  look: number;
  /** How far left of the stop it stands, still looking at it. */
  side?: number;
  /** Moves the stop and the camera together: along the road, or away from it. */
  pan?: number;
  ahead?: number;
  /** Slides the finished picture, as a share of the screen, to make room for words. */
  sx?: number;
  sy?: number;
  /** Where the jeepney parks, from the stop. */
  jeep?: number;
  /** Steps back from the usual distance. */
  zoom?: number;
  /** Or: how much of the town must fit across, and between the header and the road bar. */
  fit?: number;
  tall?: number;
};

/** For wide screens and tall ones, and for the short wide ones and the nearly square ones when those differ. */
type Eyes = [wide: Eye, tall: Eye, short?: Eye, square?: Eye];

const NOTE: Eyes = [
  { high: 13, look: 5, side: -7, sy: 0.15, jeep: -14 },
  { high: 19, look: 4, side: -7, sx: 0.01, sy: 0.17 },
];

const EYES = {
  hero: [
    { high: 15, look: 6.5, side: -5, sx: 0.02, sy: 0.035, jeep: -35.4 },
    { high: 46, look: 2, side: -4, sx: 0.02, sy: -0.005, jeep: 9 },
  ],
  panel: [
    { high: 11.5, look: 6.4, side: -11, sx: -0.2, jeep: -13.5 },
    { high: 19, look: 4, side: -7, sx: 0.01, sy: 0.19 },
  ],
  arch: NOTE,
  home: [
    { high: 12.5, look: 8.4, side: -3, pan: -16.4, fit: 43, tall: 20, jeep: -25 },
    { high: 19, look: 4, side: -7, sx: 0.01, sy: 0.2 },
    { high: 12.5, look: 9.6, side: -3, pan: -15, fit: 47, tall: 17, jeep: -25 },
  ],
  cinema: [
    { high: 14, look: 12.4, pan: -8, fit: POSTERS_ACROSS * 12.4 + 22, tall: 37, jeep: -ROOM.cinema[1] },
    { high: 22, look: 6, fit: 57, sy: 0.2, jeep: -14 },
    { high: 14, look: 13.4, pan: -8, fit: POSTERS_ACROSS * 12.4 + 22, tall: 33, jeep: -ROOM.cinema[1] },
  ],
  store: [
    { high: 14, look: 14.4, pan: -4.5, fit: WIDE + 25, tall: 38, jeep: 9 - ROOM.store[1] },
    { high: 22, look: 6, fit: WIDE + 9, sy: 0.2, jeep: -14 },
    { high: 14, look: 12.4, pan: -4.5, fit: WIDE + 25, tall: 28.4, jeep: 9 - ROOM.store[1] },
    { high: 14, look: 13.2, pan: -7.6, fit: WIDE + 16.8, jeep: 9 - ROOM.store[1] },
  ],
  roadmap: [
    { high: 42, look: 0, ahead: -14, pan: -10, fit: 78, tall: 36, sy: 0.085, jeep: -36 },
    { high: 34, look: 0, ahead: -8, fit: 21, sy: 0.075, jeep: -30 },
    { high: 36, look: 0, ahead: -9, pan: -9, fit: 88, sy: 0.05, jeep: -36 },
  ],
  w0: [
    { high: 13, look: 6.4, side: -8, pan: -3.4, tall: 22, fit: 52, jeep: 0 },
    { high: 19, look: 4.6, side: -5, pan: 10.4, sy: 0.238, fit: 37, jeep: -1 },
    { high: 13, look: 6.4, side: -8, pan: -5, fit: 60, jeep: 0 },
  ],
  talyer: [
    { high: 46, look: 0, ahead: -5, pan: 2, fit: 66, tall: 36, sy: 0.075, jeep: -21 },
    { high: 54, look: 0, ahead: -3.4, fit: 29.5, sy: 0.2, jeep: -26 },
    { high: 50, look: 0, ahead: -5, pan: 2, fit: 78, sy: 0.075, jeep: -21 },
  ],
  lot: [
    { high: 14, look: 10.4, pan: -2.6, fit: 64, tall: 31, jeep: -24.6 },
    { high: 17, look: 5, side: -4, pan: 10, fit: 31, sy: 0.225, jeep: 4 },
    { high: 14, look: 12, pan: -2.6, fit: 64, tall: 29, jeep: -24.6 },
  ],
  office: [
    { high: 36, look: 2.4, ahead: -5, pan: 2, fit: 83, tall: 43, sy: 0.07, jeep: -27 },
    { high: 56, look: 3, ahead: -6, fit: 37.5, sy: 0.215, jeep: -27 },
    { high: 36, look: 2.4, ahead: -5, pan: 9, fit: 96, tall: 39.5, sy: 0.029, jeep: -27 },
    { high: 36, look: 2.4, ahead: -5, pan: 2, fit: 83, sy: 0.095, jeep: -27 },
  ],
  // the newspaper and the signboard are wide, so the camera steps back and gives them room
  news: [
    { high: 13, look: 6.4, side: -11, sx: -0.365, jeep: -10.5, zoom: 1.45 },
    { high: 19, look: 4, side: -7, sx: 0.01, sy: 0.21 },
  ],
  wide: [
    { high: 12, look: 6.4, side: -11, sx: -0.325, jeep: -12, zoom: 1.4 },
    { high: 19, look: 4, side: -7, sx: 0.01, sy: 0.2 },
  ],
  // where a barangay's arch stands beside the building, it needs room too
  gate: [
    { high: 12, look: 6.4, side: -11, sx: -0.325, jeep: -13.5, zoom: 1.42 },
    { high: 19, look: 4, side: -7, pan: -5, sx: 0.01, sy: 0.2, zoom: 1.4 },
  ],
  line: [
    { high: 13, look: 6.4, side: -9, sx: 0.02, sy: -0.16, jeep: -20, zoom: 1.4 },
    { high: 19, look: 4, side: -7, pan: -5, sx: 0.01, sy: 0.2, zoom: 1.4 },
  ],
} satisfies Record<string, Eyes>;

function eyesFor(stop: Stop | undefined): Eyes {
  if (!stop) return EYES.hero;
  if (stop.id in EYES) return EYES[stop.id as keyof typeof EYES];
  if (stop.kind !== "panel") return EYES[stop.kind];
  if (["awards", "campus"].includes(stop.id)) return EYES.gate;
  return EYES.wide;
}

export const eyeFor = (id: string, screen: { tall: boolean; short: boolean; square: boolean }): Eye => {
  const [wide, tall, short, square] = eyesFor(id === HERO ? undefined : stopAt(id));
  return screen.tall ? tall : (screen.short && short) || (screen.square && square) || wide;
};

/** Where the road is closed. */
export const LOST = {
  wide: { pan: 0, ahead: 0, high: 11.5, look: 6.4, side: -11, shift: [-0.2, 0] as [number, number] },
  tall: { pan: 0, ahead: 0, high: 19, look: 4, side: -7, shift: [0.01, 0.19] as [number, number] },
};
