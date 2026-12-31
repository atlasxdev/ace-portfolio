import { type Catch, type Fish, FISH, KINDS, LANDMARKS, NOTES, TOWNS, WATERS, watersOf } from "@/data/calamba";
import { play } from "@/lib/ag-sounds";
import { clamp, mix, smooth } from "./kit";
import { BOATS, PENS } from "./land";
import { STOPS } from "./road";
import {
  byCalamba,
  clear,
  coast,
  DOCK,
  FAR_BOATS,
  FAR_PENS,
  MARGIN,
  outward,
  type Place,
  type Port,
  PORTS,
  rise,
  route,
} from "./shores";

/**
 * The bangka, and fishing from it: where the boat is and which way you look
 * from it, where the fish are, and what's on the line. It only does the sums.
 * beyond.ts draws it, drive.ts moves it on every frame, and the card at the
 * bottom (bangka.tsx) and the map (chart.tsx) read its state.
 */

// ── The lake ───────────────────────────────────────────────────────────────
/** The water in front of Calamba, for as long as the rest of the lake isn't there yet (see lagoon.ts). */
const NEARBY = { from: -330, to: STOPS[STOPS.length - 1].x + 14, out: 80 };
/** What it can't go through: how far round each one. */
const ROUND: [x: number, z: number, r: number][] = [
  ...[...PENS, ...FAR_PENS].map(([x, z]): [number, number, number] => [x, z, 11.5]),
  ...[...BOATS, ...FAR_BOATS].map(([x, z]): [number, number, number] => [x, z, 7.5]),
];
const HOME_PORT = { id: "calamba", x: DOCK.x, z: DOCK.z, dock: { x: DOCK.x, z: 34 } };

/** As fast as it goes by the shore and out on open water, and how fast it gets there. */
const SLOW = 27;
const FAST = 80;
const PULL = 2.4;
/** How fast it turns when you're at the helm, in radians a second. */
const HELM = 1.55;
/** Within this much of a town's landing you're there, and beyond this much you've left. */
const THERE = 30;
const GONE = 62;
/** How far behind the bangka the camera is, so it isn't sent over land. */
const BEHIND = 64;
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
const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
/** An angle as the shortest way round. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const nameOf = (id: string) => TOWNS.find((t) => t.id === id)?.label ?? "Calamba";

export type Stage =
  /** On the water, on the way to the fish by itself, or stopped over them. */
  | "sail"
  | "going"
  | "here"
  /** The line's out, something's on it, or it's just come up. */
  | "wait"
  | "bite"
  | "caught";

/** What the card and the map show. */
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
  /** The whole lake is there to sail on. */
  open: boolean;
  /** The towns you've been to, the one you're at, and the one you're on the way to. */
  visited: string[];
  port: string | null;
  bound: string | null;
};

export type Spot = Place & { left: number; born: number };

export class Fishing {
  /** Where the bangka is, which way it points, and how it's leaning. */
  readonly landing: Place = DOCK;
  readonly boat = { ...DOCK, lean: 0, speed: 0 };
  /** Which way you look at it from: 0 has Calamba behind it, and it goes round to the left from there. */
  turn = 0;
  /** How far down the camera has come, 0 to 1, to look up at something tall. */
  stoop = 0;
  readonly spots: Spot[] = [];
  /** Where the float is, when it was thrown, and when it went under. */
  float: (Place & { at: number; under: number }) | null = null;
  /** What's coming up, and since when. */
  up: { kind: Catch; at: number; from: Place } | null = null;
  /** Seconds on the water. */
  t = 0;
  /** Until when Ag is eating, cross or pleased. */
  mood: { is: "fed" | "annoyed" | "happy"; until: number } | null = null;
  /** Called when you pull up at a town, and when you leave it again. */
  onPort: ((id: string, first: boolean) => void) | null = null;
  onLeave: ((id: string) => void) | null = null;

  private v = { x: 0, z: 0 };
  /** Where it's headed: the places to turn at, and then where it stops. */
  private way: Place[] = [];
  private stuck = 0;
  /** What's steering it: how hard over the helm is, -1 to 1, and how fast to go. */
  private helm: { turn: number; go: number } | null = null;
  private bearing = 0;
  /** The arrow keys, as they were last, and what they meant when they were pressed. */
  private held = "";
  private atHelm = false;
  private flipped = false;
  private frame = 0;
  /** By Calamba you look at the town and not where you're going. */
  private inshore = true;
  private looking = 0;
  private spin = 0;

  private bite = 0;
  private dips: number[] = [];
  private spot: Spot | null = null;
  private lineUntil = 0;
  private seen = new Set<string>();
  /** How many have come up in this part of the lake, so its first bottle is never far off. */
  private hauls = 0;
  private dry = 0;
  private waters = WATERS[0];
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
    open: false,
    visited: [],
    port: null,
    bound: null,
  };

  constructor() {
    try {
      type Kept = Partial<Pick<Angling, "fish" | "notes" | "visited">>;
      const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
      const fish = { ...this.state.fish };
      for (const k of KINDS) fish[k] = Math.max(0, Math.floor(Number(kept?.fish?.[k]) || 0));
      const notes = (kept?.notes ?? []).filter((n) => Number.isInteger(n) && n >= 0 && n < NOTES.length);
      const visited = TOWNS.map((t) => t.id).filter((id) => kept?.visited?.includes(id));
      this.state = { ...this.state, fish, notes: [...new Set(notes)], visited };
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
  private clear(p: Place, r: number) {
    return (
      ROUND.every(([x, z, by]) => Math.hypot(x - p.x, z - p.z) > by + r) && this.spots.every((s) => far(s, p) > 34)
    );
  }

  /** Somewhere for them to be, in reach of the bangka but not under it. */
  private found(at?: Place): Spot {
    const { boat } = this;
    for (let i = 0; !at && i < 60; i++) {
      let place: Place;
      if (this.inshore) {
        // along the shore, where you can see them and the town
        const x = clamp(boat.x + chance(38, 96) * (Math.random() < 0.5 ? -1 : 1), NEARBY.from + 14, NEARBY.to - 14);
        place = { x, z: chance(coast(x) + 5, 66) };
      } else {
        const a = chance(0, Math.PI * 2);
        const by = chance(46, 130);
        place = { x: boat.x + Math.cos(a) * by, z: boat.z + Math.sin(a) * by };
        if (clear(place.x, place.z) < MARGIN + 12) continue;
      }
      if (far(place, boat) > 24 && this.clear(place, 5)) at = place;
    }
    if (!at) {
      const { x, z } = outward(boat);
      at = this.inshore ? { x: boat.x + (boat.x > 0 ? -40 : 40), z: 56 } : { x: boat.x + x * 40, z: boat.z + z * 40 };
    }
    return { ...at, left: EACH, born: this.t };
  }

  private nearest() {
    return this.spots.reduce((a, b) => (far(b, this.boat) < far(a, this.boat) ? b : a));
  }

  /** Which way something is from the middle of the view: 0 is straight ahead, and more than 0 to the right. */
  private bearingOf({ x, z }: Place) {
    const [dx, dz] = [x - this.boat.x, z - this.boat.z];
    const [s, c] = [Math.sin(this.turn), Math.cos(this.turn)];
    return Math.atan2(dx * c - dz * s, -dx * s - dz * c);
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
    this.halt();
    this.reel();
  }

  /** Back at the landing, if it was left somewhere on the far side of the lake. */
  moor() {
    if (this.inshore) return;
    Object.assign(this.boat, DOCK, { lean: 0, speed: 0 });
    this.v = { x: 0, z: 0 };
    this.turn = this.looking = this.spin = this.stoop = 0;
    this.inshore = true;
    this.set({ port: null });
    this.move();
  }

  /** The rest of the lake is there. */
  unfold() {
    this.set({ open: true });
  }

  /** How high the land is there, for the camera. */
  floor(x: number, z: number) {
    return this.outside() ? rise(x, z) : 0;
  }

  /** Whether you're out where you look the way you're going. */
  outside() {
    return this.state.open && !this.inshore;
  }

  private halt() {
    this.way = [];
    this.helm = null;
    if (this.state.bound) this.set({ bound: null });
  }

  /** Heads for a place on the water, or as near it as there's water. */
  head(to: Place) {
    this.halt();
    const at = { ...to };
    for (let i = 0; this.state.open && i < 3; i++) {
      const short = MARGIN + 1 - clear(at.x, at.z);
      if (short <= 0) break;
      const out = outward(at);
      at.x += out.x * short;
      at.z += out.z * short;
    }
    this.way = [at];
    if (this.state.stage === "going") this.set({ stage: "sail" });
  }

  /** Puts the helm over, out on open water: `turn` is -1 to 1, and `go` how much of its speed to use. */
  steer(turn: number, go: number) {
    if (!this.helm) this.halt();
    this.helm = { turn, go };
    if (this.state.stage === "going") this.set({ stage: "sail" });
  }
  letGo() {
    this.helm = null;
  }

  /** Sails to a town, round whatever is in the way. */
  sailTo(id: string) {
    const port = id === HOME_PORT.id ? HOME_PORT : PORTS.find((p) => p.id === id);
    if (!port || !this.state.open) return;
    this.stop();
    if (far(this.boat, port.dock) < THERE) return this.say(`This is ${nameOf(id)}.`);
    this.way = route(this.boat, port.dock);
    this.set({ stage: "sail", bound: id, note: null });
    this.say(id === HOME_PORT.id ? "Back to Calamba we go." : `Next stop, ${nameOf(id)}.`, 5);
  }

  private reel() {
    this.float = null;
    if (this.state.stage === "wait" || this.state.stage === "bite") this.set({ stage: "sail" });
  }

  private say(line: string, seconds = 3.2) {
    this.lineUntil = this.t + seconds;
    if (line !== this.state.line) this.set({ line });
  }

  /** Something Ag says once each time you're out. */
  private once(what: string, line: string, seconds: number) {
    if (this.seen.has(what)) return false;
    this.seen.add(what);
    this.say(line, seconds);
    return true;
  }

  /** Whether there's still a bottle to find in a part of the lake. */
  private bottles(waters: string) {
    return NOTES.some((_, n) => watersOf(n) === waters && !this.state.notes.includes(n));
  }

  /** What Ag says when nothing has just happened. */
  private guide() {
    const { boat } = this;
    const { open, bound } = this.state;
    if (bound) {
      const line = `On the way to ${nameOf(bound)}.`;
      if (line !== this.state.line) this.set({ line });
      return;
    }
    const passing = this.inshore && LANDMARKS.find((l) => l.spotted && Math.abs(l.at[0] - boat.x) < 30);
    if (passing && this.once(passing.id, passing.spotted, 4.5)) return;
    if (open && this.once("map", "The whole lake’s out there. Tap a town on the map.", 6)) return;
    if (open && !this.bottles(this.waters)) {
      const next = WATERS.find((w) => this.bottles(w));
      if (next && this.once(`dry-${this.waters}`, `No more bottles round here. Try ${nameOf(next)}.`, 5)) return;
    }
    const near = this.nearest();
    const by = this.bearingOf(near);
    const side = Math.abs(by) < 0.5 ? "straight ahead" : Math.abs(by) > 2.6 ? "behind us" : null;
    const line =
      far(near, boat) < 36
        ? "See the rings? That’s where they bite."
        : `Fish are jumping ${side ?? `to the ${by < 0 ? "left" : "right"}`}.`;
    if (line !== this.state.line) this.set({ line });
  }

  // ── Fishing ──────────────────────────────────────────────────────────────
  /** The one button, and the space bar: goes to the fish, casts, and pulls. */
  act() {
    const { stage } = this.state;
    if (stage === "sail") {
      const { boat } = this;
      const { x, z } = this.nearest();
      const by = far({ x, z }, boat) || 1;
      this.halt();
      this.way = [
        this.inshore
          ? { x: x + (boat.x < x ? -11 : 11), z: z + 1 }
          : { x: x - ((x - boat.x) / by) * 11, z: z - ((z - boat.z) / by) * 11 },
      ];
      this.set({ stage: "going" });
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
    this.halt();
    const under = this.t + FLY + chance(1.5, 3.6);
    const { x, z } = this.boat;
    const long = far(spot, this.boat);
    // right on top of them, it goes out to the side
    const on =
      long < 1
        ? { x: Math.cos(this.turn), z: -Math.sin(this.turn) }
        : { x: (spot.x - x) / long, z: (spot.z - z) / long };
    const by = Math.max(long, THROW);
    const at = { x: x + on.x * by, z: z + on.z * by };
    if (this.inshore) at.z = Math.max(coast(x) - 4, at.z);
    this.float = { ...at, at: this.t, under: 0 };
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
    if (this.bottles(this.waters) && (this.hauls === 2 || (this.hauls > 2 && (this.dry > 3 || Math.random() < 0.28)))) {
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
      const note = NOTES.findIndex((_, i) => watersOf(i) === this.waters && !notes.includes(i));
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
    const { fish, notes, visited } = this.state;
    try {
      localStorage.setItem(KEY, JSON.stringify({ fish, notes, visited }));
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
    const { open, bound } = this.state;
    const top = open ? mix(SLOW, FAST, smooth(26, 84, clear(boat.x, boat.z))) * (bound ? 1.15 : 1) : SLOW;

    const want = this.wanted(dt, keys, top);
    const rowing = Boolean(want.x || want.z);
    if (rowing && this.float) this.reel();

    const k = 1 - Math.exp(-dt * PULL);
    v.x += (want.x - v.x) * k;
    v.z += (want.z - v.z) * k;
    const was = { x: boat.x, z: boat.z };
    boat.x += v.x * dt;
    boat.z += v.z * dt;
    this.keepOff();

    // it gives up on somewhere it can't get to
    this.stuck = this.way.length && dt && far(was, boat) / dt < 2.5 ? this.stuck + dt : 0;
    if (this.stuck > 0.8) this.halt();
    if (this.state.stage === "going" && !this.way.length && boat.speed < 1) this.set({ stage: "sail" });

    boat.speed = Math.hypot(v.x, v.z);
    if (boat.speed < 0.15 && !rowing) boat.speed = v.x = v.z = 0;
    const astern = want.astern === true;
    if (boat.speed > 1 && !astern) {
      const turn = wrap(Math.atan2(-v.z, v.x) - boat.face);
      const by = turn * (1 - Math.exp(-dt * 4.2));
      boat.face = wrap(boat.face + by);
      boat.lean += (clamp((by / dt) * 0.09, -0.2, 0.2) - boat.lean) * (1 - Math.exp(-dt * 6));
    } else boat.lean *= Math.exp(-dt * 5);

    this.move();
    this.look(dt, calm);
    this.fish(calm, rowing);
    return (
      rowing ||
      boat.speed > 0 ||
      Boolean(this.float ?? this.up ?? this.mood) ||
      Math.abs(boat.lean) > 0.004 ||
      Math.abs(this.spin) > 0.003 ||
      (this.stoop > 0.003 && this.stoop < 0.997) ||
      this.t < 1
    );
  }

  /** How fast it should be going, and which way. */
  private wanted(dt: number, keys: [number, number], top: number): Place & { astern?: boolean } {
    const { boat } = this;
    const held = keys.join();
    if (held !== this.held) {
      this.held = held;
      // the keys mean what they meant on the screen when you pressed them, however the view has turned since
      const atHelm = this.outside();
      if (atHelm && !this.atHelm && keys[1] > 0 && boat.speed > 8) this.flipped = true;
      if (!keys[1]) this.flipped = false;
      this.atHelm = atHelm;
      this.frame = this.turn;
      if (keys[0] || keys[1]) {
        this.halt();
        if (this.state.stage === "going") this.set({ stage: "sail" });
      }
    }
    const [right, back] = keys;
    if (right || back) {
      if (!this.atHelm) {
        const long = Math.hypot(right, back) / top;
        const [s, c] = [Math.sin(this.frame) / long, Math.cos(this.frame) / long];
        this.bearing = boat.face;
        return { x: right * c + back * s, z: back * c - right * s };
      }
      const on = this.flipped ? -back : back;
      this.bearing = wrap(this.bearing - right * HELM * dt);
      const go = on < 0 ? top : on > 0 ? -9 : top * 0.55;
      return { x: Math.cos(this.bearing) * go, z: -Math.sin(this.bearing) * go, astern: on > 0 };
    }
    if (this.helm) {
      const { turn, go } = this.helm;
      this.bearing = wrap(this.bearing - turn * HELM * dt);
      return { x: Math.cos(this.bearing) * top * go, z: -Math.sin(this.bearing) * top * go };
    }
    this.bearing = boat.face;
    while (this.way.length > 1 && far(this.way[0], boat) < 34) this.way.shift();
    const [to] = this.way;
    if (!to) return { x: 0, z: 0 };
    const long = far(to, boat);
    if (this.way.length === 1 && long < 1.4) {
      this.way = [];
      return { x: 0, z: 0 };
    }
    // it only slows down for the last of them
    const fast = this.way.length > 1 ? top : Math.min(top, long * (this.inshore ? 1.9 : 1.25));
    const by = this.past(to, long);
    const on = far(by, boat) || 1;
    return { x: ((by.x - boat.x) / on) * fast, z: ((by.z - boat.z) / on) * fast };
  }

  /** Where to point to get somewhere: at it, or past the side of whatever is in the way. */
  private past(to: Place, long: number): Place {
    const { boat } = this;
    const [dx, dz] = [(to.x - boat.x) / long, (to.z - boat.z) / long];
    let nearest = 48;
    let at = to;
    for (const [x, z, r] of ROUND) {
      const along = (x - boat.x) * dx + (z - boat.z) * dz;
      const off = (x - boat.x) * dz - (z - boat.z) * dx;
      if (along <= 0 || along > Math.min(long, nearest) || Math.abs(off) > r + 1) continue;
      if (Math.hypot(to.x - x, to.z - z) < r + 1) continue;
      nearest = along;
      const side = off > 0 ? -1 : 1;
      const [short, other] = [side, -side].map((s) => ({ x: x + dz * s * (r + 5), z: z - dx * s * (r + 5) }));
      // not the short way round if that's up the beach
      const dry = this.inshore ? short.z < coast(short.x) + 1 : clear(short.x, short.z) < MARGIN + 1;
      at = dry ? other : short;
    }
    return at;
  }

  /** Keeps it on the water, and out of the fish pens. */
  private keepOff() {
    const { boat, v } = this;
    for (const [x, z, r] of ROUND) {
      const d = Math.hypot(boat.x - x, boat.z - z);
      if (d >= r || !d) continue;
      boat.x = x + ((boat.x - x) / d) * r;
      boat.z = z + ((boat.z - z) / d) * r;
    }
    if (this.state.open) {
      const short = MARGIN - clear(boat.x, boat.z);
      if (short > 0) {
        const out = outward(boat);
        boat.x += out.x * short;
        boat.z += out.z * short;
        // along the shore it still goes
        const into = v.x * out.x + v.z * out.z;
        if (into < 0) {
          v.x -= into * out.x;
          v.z -= into * out.z;
        }
      }
      if (!byCalamba(boat.x)) return;
    } else {
      if (boat.x <= NEARBY.from || boat.x >= NEARBY.to) v.x = 0;
      boat.x = clamp(boat.x, NEARBY.from, NEARBY.to);
      if (boat.z >= NEARBY.out) v.z = 0;
      boat.z = Math.min(boat.z, NEARBY.out);
    }
    const near = coast(boat.x);
    const [to] = this.way;
    // at the shore there's nowhere further to go that way
    if (to && to.z < near) to.z = near;
    if (boat.z <= near) v.z = Math.max(0, v.z);
    boat.z = Math.max(boat.z, near);
  }

  /** Works out which part of the lake this is, and whether you've got to a town or left one. */
  private move() {
    const { boat } = this;
    this.inshore = byCalamba(boat.x) && boat.z < (this.inshore ? 86 : 70);
    if (!this.state.open) return;
    const near = [HOME_PORT, ...PORTS].reduce((a, b) => (far(b, boat) < far(a, boat) ? b : a)).id;
    // all of Calamba's shore is Calamba's
    const waters = this.inshore ? HOME_PORT.id : near;
    if (waters !== this.waters) {
      this.waters = waters;
      this.hauls = this.dry = 0;
    }

    const { port, bound, visited } = this.state;
    const at = PORTS.find((p) => p.id === port);
    if (at && far(at.dock, boat) > GONE) {
      this.set({ port: null });
      this.onLeave?.(at.id);
    }
    if (bound && !this.way.length) this.set({ bound: null });
    if (this.state.port || boat.speed > 14) return;
    const here = PORTS.find((p) => far(p.dock, boat) < THERE);
    if (!here) return;
    const first = !visited.includes(here.id);
    const all = first ? [...visited, here.id] : visited;
    this.set({ port: here.id, visited: all });
    this.keep();
    if (first) play("arrive");
    this.mood = { is: "happy", until: this.t + 1.6 };
    this.say(
      first && all.length === TOWNS.length
        ? "That’s every town. You’ve been round the whole lake!"
        : TOWNS.find((t) => t.id === here.id)!.spotted,
      6,
    );
    this.onPort?.(here.id, first);
  }

  /** Turns the view: at Calamba by its shore, at a town you've pulled up at, and otherwise the way you're going. */
  private look(dt: number, calm: boolean) {
    const { boat } = this;
    const { open, stage, port, bound } = this.state;
    if (!open) return;
    const at: Port | undefined = PORTS.find((p) => p.id === (port ?? bound) && far(p.dock, boat) < GONE);
    if (this.inshore) this.looking = 0;
    else if (at && (boat.speed < 16 || bound)) this.looking = at.turn;
    else if (stage === "sail" || stage === "going") {
      const behind = boat.face - Math.PI / 2;
      // not from over the land, where there'd be a hill or a building in the way
      const over = clear(boat.x + Math.sin(behind) * BEHIND, boat.z + Math.cos(behind) * BEHIND);
      if (boat.speed > 6 && over > 14) this.looking = behind;
    }
    const down = at?.tall && this.looking === at.turn ? 1 : 0;
    this.stoop = calm ? down : this.stoop + (down - this.stoop) * (1 - Math.exp(-dt * 1.8));
    const by = wrap(this.looking - this.turn);
    if (calm) {
      // it cuts to the new view and doesn't swing round to it
      if (Math.abs(by) > 0.7 || boat.speed < 1) this.turn = this.looking;
      this.spin = 0;
      return;
    }
    this.spin += (clamp(by * 1.9, -1.7, 1.7) - this.spin) * (1 - Math.exp(-dt * 5));
    this.turn = wrap(this.turn + this.spin * dt);
  }

  private fish(calm: boolean, rowing: boolean) {
    const { boat, t } = this;
    // wherever you go, there are some about
    this.spots.forEach((s, i) => {
      if (far(s, boat) < 210 || s === this.spot) return;
      this.spots.splice(i, 1, this.found());
    });
    if (this.spot && far(this.spot, boat) > 210) this.spot = null;

    const { stage, bound } = this.state;
    if (stage === "sail" || stage === "going" || stage === "here") {
      const near = this.nearest();
      // drifting a little past them doesn't take the button away again as you press it
      const over = !bound && (stage === "here" ? far(near, boat) < NEAR + 6 : far(near, boat) < NEAR && boat.speed < 7);
      if (over !== (stage === "here")) {
        this.set({ stage: over ? "here" : "sail" });
        // with the fish off to one side, the bangka isn't in the way of them
        if (over && this.outside() && !this.state.port) {
          const by = this.bearingOf(near);
          const side = clamp(Math.abs(by), 0.95, 2.1) * (by < 0 ? -1 : 1);
          this.looking = wrap(this.turn + side - by);
        }
      }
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
