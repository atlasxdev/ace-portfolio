import { type Catch, type Fish, FISH, KINDS, LANDMARKS, NOTES } from "@/data/calamba";
import { play } from "@/lib/ag-sounds";
import { clamp, smooth } from "./kit";
import { BOATS, PENS, roadZ } from "./land";
import { STOPS } from "./road";

/**
 * The bangka, and fishing from it: where the boat is, where the fish are, and
 * what's on the line. It only does the sums. beyond.ts draws it, drive.ts moves
 * it on every frame, and the card at the bottom (bangka.tsx) reads its state.
 */

// ── The lake ───────────────────────────────────────────────────────────────
/** How far the land comes out into the lake, at the west end of it. */
export const headland = (x: number) => 104 * smooth(-346, -418, x);
/** As near the shore as the bangka goes. */
export const coast = (x: number) => roadZ(x) + 17.5 + headland(x);
const WATER = { from: -346, to: STOPS[STOPS.length - 1].x + 14, out: 80 };
/** Where the bangka is tied up. */
export const DOCK = { x: -10, z: 26 };
/** What it can't go through: how far round each one. */
const ROUND: [x: number, z: number, r: number][] = [
  ...PENS.map(([x, z]): [number, number, number] => [x, z, 11.5]),
  ...BOATS.map(([x, z]): [number, number, number] => [x, z, 7.5]),
];

/** As fast as it goes, and how fast it gets there. */
const TOP = 27;
const PULL = 2.4;
/** Near enough to where the fish are to cast, and how far from the bangka the float lands, so you can see it. */
const NEAR = 16;
const THROW = 9;
/** How many places there are fish at once, and how many you'll catch at one before they move on. */
const SPOTS = 4;
const EACH = 2;
/** How long the line takes to land, in seconds, and how long a fish stays on it. */
export const FLY = 0.42;
const HOLD = 1.7;
const HOLD_CALM = 3;
/** How long what you caught is held up for. */
export const SHOW = 1.7;
/** Ag has one of them after this many. */
const HUNGRY = 4;

const KEY = "ag-catch";
const chance = (a: number, b: number) => a + (b - a) * Math.random();

export type Stage =
  /** On the water, on the way to the fish by itself, or stopped over them. */
  | "sail"
  | "going"
  | "here"
  /** The line's out, something's on it, or it's just come up. */
  | "wait"
  | "bite"
  | "caught";

/** What the card shows. */
export type Angling = {
  stage: Stage;
  /** What Ag says. */
  line: string;
  /** What's in the boat, and what came up last. */
  fish: Record<Fish, number>;
  last: Catch | null;
  /** Which notes have been found, and the one that's open. */
  notes: number[];
  note: number | null;
};

export type Spot = { x: number; z: number; left: number; born: number };
type Place = { x: number; z: number };

export class Fishing {
  /** Where the bangka is, which way it points, and how it's leaning. */
  readonly boat = { ...DOCK, face: 0, lean: 0, speed: 0 };
  readonly spots: Spot[] = [];
  /** Where the float is, when it was thrown, and when it went under. */
  float: (Place & { at: number; under: number }) | null = null;
  /** What's coming up, and since when. */
  up: { kind: Catch; at: number; from: Place } | null = null;
  /** Seconds on the water. */
  t = 0;
  /** Until when Ag is eating, cross or pleased. */
  mood: { is: "fed" | "annoyed" | "happy"; until: number } | null = null;

  private v = { x: 0, z: 0 };
  /** Where it's headed. */
  private to: Place | null = null;
  private bite = 0;
  private dips: number[] = [];
  private spot: Spot | null = null;
  private lineUntil = 0;
  private seen = new Set<string>();
  /** How many have come up, so the first bottle is never far off. */
  private hauls = 0;
  private dry = 0;
  private eats = 0;
  private hands = "Drag on the water to steer.";

  private readonly heard = new Set<() => void>();
  private state: Angling = {
    stage: "sail",
    line: "",
    fish: { tilapia: 0, bangus: 0, kanduli: 0 },
    last: null,
    notes: [],
    note: null,
  };

  constructor() {
    try {
      const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Pick<Angling, "fish" | "notes">> | null;
      const fish = { ...this.state.fish };
      for (const k of KINDS) fish[k] = Math.max(0, Math.floor(Number(kept?.fish?.[k]) || 0));
      const notes = (kept?.notes ?? []).filter((n) => Number.isInteger(n) && n >= 0 && n < NOTES.length);
      this.state = { ...this.state, fish, notes: [...new Set(notes)] };
    } catch {
      // blocked storage, or something else wrote there: it starts from nothing
    }
    this.spots.push(this.found({ x: DOCK.x + 30, z: 46 }), this.found({ x: -74, z: 50 }));
    while (this.spots.length < SPOTS) this.spots.push(this.found());
    // these have been there all along
    for (const s of this.spots) s.born = -1;
  }

  getState = () => this.state;
  subscribe = (fn: () => void) => {
    this.heard.add(fn);
    return () => void this.heard.delete(fn);
  };
  private set(change: Partial<Angling>) {
    this.state = { ...this.state, ...change };
    for (const fn of this.heard) fn();
  }

  // ── Where the fish are ───────────────────────────────────────────────────
  private clear({ x, z }: Place, r: number) {
    return (
      ROUND.every(([a, b, by]) => Math.hypot(a - x, b - z) > by + r) &&
      this.spots.every((s) => Math.hypot(s.x - x, s.z - z) > 34)
    );
  }

  /** Somewhere for them to be, in reach of the bangka but not under it. */
  private found(at?: Place): Spot {
    for (let i = 0; !at && i < 40; i++) {
      const x = clamp(this.boat.x + chance(38, 96) * (Math.random() < 0.5 ? -1 : 1), WATER.from + 14, WATER.to - 14);
      const place = { x, z: chance(coast(x) + 5, 66) };
      if (Math.abs(x - this.boat.x) > 24 && this.clear(place, 5)) at = place;
    }
    return { ...(at ?? { x: this.boat.x + 40, z: 56 }), left: EACH, born: this.t };
  }

  private nearest() {
    const { x, z } = this.boat;
    return this.spots.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
  }

  // ── Steering ─────────────────────────────────────────────────────────────
  /** You're on it. `keys` is for people who have some. */
  start(keys: boolean) {
    this.hands = keys ? "Drag on the water or use the arrow keys." : "Drag on the water to steer.";
    this.seen.clear();
    this.stop();
    this.set({ stage: "sail", note: null });
    this.say(`${this.hands} Fish are where the rings are.`, 9);
  }

  /** Off it again. */
  stop() {
    this.to = null;
    this.reel();
  }

  /** Heads for a place on the water. */
  head(to: Place) {
    this.to = { ...to };
    if (this.state.stage === "going") this.set({ stage: "sail" });
  }

  private reel() {
    this.float = null;
    if (this.state.stage === "wait" || this.state.stage === "bite") this.set({ stage: "sail" });
  }

  private say(line: string, seconds = 3.2) {
    this.lineUntil = this.t + seconds;
    if (line !== this.state.line) this.set({ line });
  }

  /** What Ag says when nothing has just happened. */
  private guide() {
    const { x } = this.boat;
    const passing = LANDMARKS.find((l) => l.spotted && !this.seen.has(l.id) && Math.abs(l.at[0] - x) < 30);
    if (passing) {
      this.seen.add(passing.id);
      return this.say(passing.spotted, 4.5);
    }
    const by = this.nearest().x - x;
    const line =
      Math.abs(by) < 36
        ? "See the rings? That’s where they bite."
        : `Fish are jumping to the ${by < 0 ? "left" : "right"}.`;
    if (line !== this.state.line) this.set({ line });
  }

  // ── Fishing ──────────────────────────────────────────────────────────────
  /** The one button, and the space bar: goes to the fish, casts, and pulls. */
  act() {
    const { stage } = this.state;
    if (stage === "sail") {
      const { x, z } = this.nearest();
      this.set({ stage: "going" });
      this.to = { x: x + (this.boat.x < x ? -11 : 11), z: z + 1 };
      return this.say("On it. Hold on to your hat.", 2.4);
    }
    if (stage === "here") return this.cast();
    if (stage === "wait") {
      play("huff");
      this.reel();
      this.mood = { is: "annoyed", until: this.t + 1.4 };
      return this.say("Too soon! Wait till the float goes under.");
    }
    if (stage === "bite") this.land();
  }

  private cast() {
    const spot = this.nearest();
    this.spot = spot;
    this.to = null;
    const under = this.t + FLY + chance(1.5, 3.6);
    const { x, z } = this.boat;
    const far = Math.hypot(spot.x - x, spot.z - z);
    // right on top of them, it goes out to the side
    const on = far < 1 ? { x: 1, z: 0 } : { x: (spot.x - x) / far, z: (spot.z - z) / far };
    const by = Math.max(far, THROW);
    this.float = { x: x + on.x * by, z: Math.max(coast(x) - 4, z + on.z * by), at: this.t, under: 0 };
    this.bite = under;
    // a nibble or two first, so you have something to watch
    this.dips = [under - 0.9, under - 1.7].filter((t) => t > this.t + FLY + 0.3 && Math.random() < 0.7);
    play("cast");
    this.set({ stage: "wait", last: null, note: null });
    this.say("Wait till the float goes under…", 9);
  }

  /** How far under a nibble has the float, 0 to 1. */
  dip() {
    return Math.max(0, ...this.dips.map((t) => 1 - Math.abs(this.t - t) / 0.14));
  }

  /** What it was. The second thing up is a bottle, so nobody has to fish for long to find one. */
  private haul(): Catch {
    this.hauls++;
    this.dry++;
    const more = this.state.notes.length < NOTES.length;
    if (more && (this.hauls === 2 || (this.hauls > 2 && (this.dry > 3 || Math.random() < 0.28)))) {
      this.dry = 0;
      return "bottle";
    }
    let k = Math.random();
    return KINDS.find((f) => (k -= FISH[f].often) < 0) ?? KINDS[0];
  }

  private land() {
    const { x, z } = this.float!;
    const kind = this.haul();
    this.float = null;
    this.up = { kind, at: this.t, from: { x, z } };
    this.mood = { is: "happy", until: this.t + SHOW + 0.6 };
    play("catch");
    const { fish, notes } = this.state;
    if (kind === "bottle") {
      const note = NOTES.findIndex((_, i) => !notes.includes(i));
      this.set({ stage: "caught", last: kind, notes: [...notes, note], note });
      this.say(
        notes.length + 1 === NOTES.length ? "The last one! You’ve read them all." : "A bottle! There’s a note in it.",
        5,
      );
    } else {
      const { says } = FISH[kind];
      this.set({ stage: "caught", last: kind, fish: { ...fish, [kind]: fish[kind] + 1 } });
      this.say(says[fish[kind] ? 1 : 0], 3.4);
      this.eats++;
    }
    this.keep();
    if (this.spot && --this.spot.left <= 0) {
      const gone = this.spots.indexOf(this.spot);
      this.spots.splice(gone, 1);
      this.spots.push(this.found());
    }
  }

  /** Ag helps itself, now and then, to whatever there's most of. */
  private eat() {
    this.eats = 0;
    const { fish } = this.state;
    const kind = KINDS.reduce((a, b) => (fish[b] > fish[a] ? b : a));
    if (!fish[kind]) return;
    this.mood = { is: "fed", until: this.t + 2.6 };
    play("feed");
    this.set({ fish: { ...fish, [kind]: fish[kind] - 1 } });
    this.keep();
    this.say(`Nom. I ate a ${FISH[kind].name.toLowerCase()}. Captain’s share.`, 3.6);
  }

  private keep() {
    const { fish, notes } = this.state;
    try {
      localStorage.setItem(KEY, JSON.stringify({ fish, notes }));
    } catch {}
  }

  /** Opens a note again, or puts it away. */
  read(note: number | null) {
    this.set({ note });
  }

  // ── Every frame ──────────────────────────────────────────────────────────
  /** Moves everything on by `dt` seconds. `keys` is which way the arrow keys point. Says whether anything's going on. */
  step(dt: number, keys: [number, number], calm: boolean) {
    this.t += dt;
    const { boat, v } = this;
    const { stage } = this.state;

    let want = { x: 0, z: 0 };
    if (keys[0] || keys[1]) {
      const long = Math.hypot(...keys);
      want = { x: (keys[0] / long) * TOP, z: (keys[1] / long) * TOP };
      this.to = null;
      if (stage === "going") this.set({ stage: "sail" });
    } else if (this.to) {
      const far = { x: this.to.x - boat.x, z: this.to.z - boat.z };
      const long = Math.hypot(far.x, far.z);
      const fast = Math.min(TOP, long * 1.9);
      if (long < 1.2) this.to = null;
      else want = { x: (far.x / long) * fast, z: (far.z / long) * fast };
    }
    const rowing = Boolean(want.x || want.z);
    if (rowing && this.float) this.reel();

    const k = 1 - Math.exp(-dt * PULL);
    v.x += (want.x - v.x) * k;
    v.z += (want.z - v.z) * k;
    boat.x += v.x * dt;
    boat.z += v.z * dt;
    for (const [x, z, r] of ROUND) {
      const d = Math.hypot(boat.x - x, boat.z - z);
      if (d >= r || !d) continue;
      boat.x = x + ((boat.x - x) / d) * r;
      boat.z = z + ((boat.z - z) / d) * r;
    }
    // it comes to a stop where the lake does
    if (boat.x <= WATER.from || boat.x >= WATER.to) v.x = 0;
    boat.x = clamp(boat.x, WATER.from, WATER.to);
    const near = coast(boat.x);
    // at the shore there's nowhere further to go that way
    if (this.to && this.to.z < near) this.to.z = near;
    if (this.to) this.to.x = clamp(this.to.x, WATER.from, WATER.to);
    if (boat.z <= near || boat.z >= WATER.out) v.z = 0;
    boat.z = clamp(boat.z, near, WATER.out);
    boat.speed = Math.hypot(v.x, v.z);
    if (boat.speed < 0.15 && !rowing) boat.speed = v.x = v.z = 0;
    if (boat.speed > 1) {
      const turn = Math.atan2(Math.sin(Math.atan2(-v.z, v.x) - boat.face), Math.cos(Math.atan2(-v.z, v.x) - boat.face));
      const by = turn * (1 - Math.exp(-dt * 4.2));
      boat.face += by;
      boat.lean += (clamp((by / dt) * 0.09, -0.2, 0.2) - boat.lean) * (1 - Math.exp(-dt * 6));
    } else boat.lean *= Math.exp(-dt * 5);

    this.fish(calm, rowing);
    return (
      rowing ||
      boat.speed > 0 ||
      Boolean(this.float ?? this.up ?? this.mood) ||
      Math.abs(boat.lean) > 0.004 ||
      this.t < 1
    );
  }

  private fish(calm: boolean, rowing: boolean) {
    const { boat, t } = this;
    // wherever you go, there are some about
    this.spots.forEach((s, i) => {
      if (Math.abs(s.x - boat.x) < 210 || s === this.spot) return;
      this.spots.splice(i, 1, this.found());
    });

    const { stage } = this.state;
    if (stage === "sail" || stage === "going" || stage === "here") {
      const near = this.nearest();
      const over = Math.hypot(near.x - boat.x, near.z - boat.z) < NEAR && boat.speed < 7;
      if (over !== (stage === "here")) this.set({ stage: over ? "here" : "sail" });
      if (t > this.lineUntil) {
        if (over) this.say("They’re right under us. Cast!", 1);
        else this.guide();
      }
    } else if (stage === "wait" && this.float && t >= this.bite) {
      this.float.under = t;
      play("bite");
      navigator.vibrate?.(40);
      this.set({ stage: "bite" });
      this.say("Now! Pull!", 9);
    } else if (stage === "bite" && this.float && t > this.float.under + (calm ? HOLD_CALM : HOLD)) {
      this.float = null;
      this.mood = { is: "annoyed", until: t + 1.6 };
      play("huff");
      this.set({ stage: "sail" });
      this.say("It got away. Cast again!", 3);
    }

    if (this.up && t > this.up.at + SHOW) {
      this.up = null;
      this.set({ stage: "sail" });
    }
    if (this.mood && t > this.mood.until) {
      this.mood = null;
      if (this.eats >= HUNGRY && !rowing && !this.float) this.eat();
    }
  }
}
