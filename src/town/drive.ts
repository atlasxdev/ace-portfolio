import type { Town, TownState } from "@/components/town/context";
import { CITY } from "@/data/career";
import type { Landmark } from "@/data/calamba";
import { infoAt } from "@/data/places";
import { type AgSound, play } from "@/lib/ag-sounds";

import { eyeFor, LOST, type Eye } from "./camera";
import { hourInCalamba, phaseOf } from "./clock";
import { type Side, tourOf } from "./guide";
import type { JeepMood } from "./jeep";
import { isPhone } from "./phone";
import type { Fishing } from "./fishing";
import { BARANGAYS, CLOSED, HERO, HOME, hrefOf, STOPS, stopAt, WEST, X0, X1 } from "./road";
import { callsAt, endsAt, nextStop, type RouteId, routeOf } from "./routes";
import type { Ground, makeWorld, Shot, World } from "./world";

/** The page elements the town is drawn in and driven with. */
export type Parts = {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  /** The wide thing you scroll, what makes it wide, and the window that stays put inside it. */
  road: HTMLElement;
  length: HTMLElement;
  view: HTMLElement;
  slider: HTMLInputElement;
  ag: HTMLElement;
  bubble: HTMLElement;
};

/** The 3D, once it has been downloaded (see load.ts). */
export type Scenery = {
  makeWorld: typeof makeWorld;
  /** The landmarks on the roadmap: which building, and where on the paper. */
  marks: readonly (readonly [string, number, number, number])[];
  /** How far along the map's road each one is, 0 to 1. */
  stopsAt: readonly number[];
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
/** One step from a towards b, never past it. */
const toward = (a: number, b: number, step: number) => (Math.abs(b - a) <= step ? b : a + Math.sign(b - a) * step);

/** A screenful of scrolling drives this many screenfuls of road. */
const PACE = 2.2;
/** What Ag's card keeps clear of at a stop. */
const WORDS = ".panel:not(.jobs), .map-print, .legend, h1, h2, p, li, button, a";
/**
 * How often to draw the town while only the town itself is moving, in milliseconds. The second is for phones, for
 * the view from above, for computers that can't keep up, and once nobody has touched anything for a while.
 */
const IDLE = [33, 50];
const WHILE = 60000;
/** How long it stands still, on one that can't keep up at all. */
const REST = 30000;
/** How long Ag springs about after popping up to speak, in ms. */
const POP = 1000;
/** How long the camera takes to rise over the town or come back down, in seconds. */
const RISE = 0.6;
/**
 * The camera behind the bangka: how far back it stands, how high it is and the height it looks at, and how far
 * past the bangka that is.
 */
const AFLOAT = {
  wide: { back: 60, high: 21, look: 7.6, before: 16, fov: 42, sy: 0.05 },
  tall: { back: 80, high: 30, look: 10, before: 17, fov: 47, sy: 0.08 },
  // a phone on its side, where the card takes up a third of the height
  low: { back: 64, high: 25, look: 6, before: 16, fov: 42, sy: 0.17 },
};
/** Less of a screen than this is a phone on its side, as in the styles. */
const LOW = 480;
/** How steeply it looks down from up there, in radians, from furthest out to closest in. */
const TILT = { wide: [0.9, 0.7], tall: [1.02, 0.86] };
/** How much of the road is across the screen at the closest. */
const CLOSEST = { wide: 46, tall: 27 };
/** How far from the road you can look up there: back over the fields, and out over the lake. */
const DEEP = [-52, 16];
/** Out past the start of the road there's a mountain behind it, and a bay in front. */
const DEEP_WEST = [-96, 46];
/** How long it takes the camera to come down to the bangka, or back up from it, in seconds. */
const BOARD = 0.75;
/** Near enough to tell the buildings apart, so they have names: how many px across a metre is. */
const NEAR = { wide: 6.2, tall: 4.5 };
/** The room the panel up there takes at the side of a wide screen, in px. */
const PANEL = 448;
/** How far a finger may slip and still be a tap, in px. */
const SLIP = 6;
/** How long a scoop of rice takes to reach Ag, in ms. */
const FALL = 440;
/** How long Ag sits at a stop with nobody about before it nods off, by night and by day. */
const NIGHT_NAP = 25_000;
const DAY_NAP = 120_000;
const PETTED = ["Purr.", "Again!", "Shiny and happy.", "Ag approves."];
const ATE = ["Extra rice! My favorite.", "Nom nom. Sarap!", "Is there ulam too?", "One more cup, please."];
const IDS = [HERO, ...STOPS.map((s) => s.id)];
const PLACES = [0, ...STOPS.map((s) => s.x)];
const LAST = IDS.length - 1;
/** Which two stops this is between: the first of them. */
const legOf = (stops: number[], at: number) =>
  clamp(
    stops.findLastIndex((x) => x <= at),
    0,
    LAST - 1,
  );
const ROADMAP = IDS.indexOf("roadmap");
/** Which way each arrow key takes the bangka. */
const ROW: Record<string, Point> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const KEYS: Record<string, 1 | -1> = {
  ArrowRight: 1,
  ArrowDown: 1,
  PageDown: 1,
  " ": 1,
  ArrowLeft: -1,
  ArrowUp: -1,
  PageUp: -1,
};

type Point = [number, number];
/** What you're looking at from above: where, and how close in. */
type Look = Ground & { closer: number };

/** Lays a w by h box over four points of the screen. */
function over(w: number, h: number, [a, b, c, d]: Point[]) {
  const x1 = b[0] - c[0];
  const x2 = d[0] - c[0];
  const x3 = a[0] - b[0] + c[0] - d[0];
  const y1 = b[1] - c[1];
  const y2 = d[1] - c[1];
  const y3 = a[1] - b[1] + c[1] - d[1];
  const k = x1 * y2 - x2 * y1;
  const g = (x3 * y2 - x2 * y3) / k;
  const i = (x1 * y3 - x3 * y1) / k;
  const m = [
    (b[0] - a[0] + g * b[0]) / w,
    (b[1] - a[1] + g * b[1]) / w,
    0,
    g / w,
    (d[0] - a[0] + i * d[0]) / h,
    (d[1] - a[1] + i * d[1]) / h,
    0,
    i / h,
    0,
    0,
    1,
    0,
    a[0],
    a[1],
    0,
    1,
  ];
  return `matrix3d(${m.map((v) => +v.toFixed(7))})`;
}

/**
 * Drives the page. One road, scrolled sideways: the town is drawn on a canvas
 * behind real page text, and every page of the site is a place on it.
 *
 * It's a plain object rather than React state because it runs every frame:
 * React draws the words once, and this moves them. What React does need to
 * know (where you are, whether you're parked) is in `getState()`.
 */
export class Drive implements Town {
  readonly initial: TownState;
  private state: TownState;
  private readonly heard = new Set<() => void>();
  private readonly taps = new Set<(id: string) => boolean | void>();
  private readonly covers = new Set<string>();

  private parts: Parts | null = null;
  private world: World | null = null;
  private scenery: Scenery | null = null;
  private sections: HTMLElement[] = [];
  private pins: { el: HTMLElement; at: number; size: [number, number] | null }[] = [];
  private spots: { el: HTMLElement; at: number }[] = [];
  private off = new AbortController();

  // the screen, and where each stop is on it
  private w = 0;
  private h = 0;
  private short = false;
  private need = 56;
  private at: number[] = [];
  private lift: number[] = [];
  private gap: number[] = [];

  // the drive
  private cur = 0;
  private speed = 0;
  /** How far the road goes for each pixel scrolled. More from above, where everything is smaller. */
  private pace = PACE;
  /** How far up the camera is, 0 to 1, and the signs over the barangays while it's up. */
  private up = 0;
  private signs: HTMLElement[] = [];
  private shelf: HTMLElement | null = null;
  /** From there you can look around: how close in, how far from the road, and aside for what you're reading. */
  private closer = 1;
  private deep = 0;
  private aside = 0;
  /** How far past the start of the road you're looking, which is always 0 or less: there's no road there to scroll. */
  private past = 0;
  /** The lake, once it's there, how far into the bangka the camera has got, and what's steering it. */
  private water: Fishing | null = null;
  private exploring = false;
  private unfolding = false;
  private aboard = 0;
  private helm: Point | null = null;
  private readonly oars = new Set<string>();
  /** Where along the road that is, finer than a scroll position can say. */
  private goal: number | null = null;
  /** What's moving it: on its way to a building, zooming about a point of the screen, or let go of while dragging. */
  private flight: { from: Look; to: Look; dip: number; at: number; ms: number } | null = null;
  private zooming: { to: number; on: Ground | null; x: number; y: number } | null = null;
  private glide: Ground | null = null;
  private sharp = 0;
  private headed = -1;
  private held = false;
  private dir: 1 | -1 = 1;
  private idle: ReturnType<typeof setTimeout> | undefined;
  private running = false;
  private before = 0;
  private late = 0;
  /** Where the jeepney set off from, while it's headed somewhere. */
  private from = 0;
  private plainer = 0;

  // the light
  private preview: number | null = null;
  private hour = 10;

  // Ag
  private line = "";
  private lineUntil = 0;
  private lineBox: [number, number] = [0, 0];
  /** When Ag last popped up to say something about a stop. */
  private poppedAt = -Infinity;
  /** Which side of the jeepney the bubble is on, and what that was worked out for. */
  private side: Side = "up";
  private spot = "";
  /** What the bubble has in it. */
  private said = "";
  private mood: JeepMood = "happy";
  private moodUntil = 0;
  /** Whether the line is about Ag itself, so the rest of its card stays as it is. */
  private aboutAg = false;
  private asleep = false;
  private wokeAt = -Infinity;
  /** When anybody last did anything. */
  private touched = 0;
  private riceAt = -Infinity;
  private pets: number[] = [];
  private meals: number[] = [];
  private crossUntil = 0;

  // things you can play with, kept here so they're right from the first frame
  private mark = 0;
  private stage = -1;
  private city: string[] = [];
  private readonly car = { on: 0, t: 0, back: false, x: 0 };

  // the town by itself
  /** The view as it was last drawn, while nothing in it but the town itself is moving. */
  private view: Shot | null = null;
  /** Something else has changed, so the next frame has to work everything out. */
  private asked = false;
  private drawn = 0;
  private next: ReturnType<typeof setTimeout> | undefined;
  /** This computer can't keep up even with that, so the town stands still until then. */
  private tired = 0;

  private readonly calm = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

  /**
   * @param opened the stop this page's address is at
   * @param onPark called with a stop's address when the jeepney parks there
   * @param page whether that address is a whole page over the town
   * @param onLeave called instead of driving when a whole page (a post, a closed
   *   road) lies over the town: only the router can take that away
   */
  constructor(
    opened: string,
    page: boolean,
    private readonly onPark: (id: string) => void,
    private readonly onLeave: (href: string) => void,
  ) {
    this.initial = {
      opened,
      near: opened,
      parked: null,
      tall: false,
      route: null,
      ready: false,
      plain: false,
      phone: false,
      lost: false,
      above: false,
      picked: null,
      wide: false,
      boat: false,
      page,
      arches: [],
    };
    const phone = typeof window !== "undefined" && isPhone();
    this.state = phone ? { ...this.initial, phone, plain: phone, tall: phone } : this.initial;
  }

  // ── What the rest of the page sees ───────────────────────────────────────

  getState = () => this.state;

  subscribe = (fn: () => void) => {
    this.heard.add(fn);
    return () => void this.heard.delete(fn);
  };

  onTap = (fn: (id: string) => boolean | void) => {
    this.taps.add(fn);
    return () => void this.taps.delete(fn);
  };

  private set(change: Partial<TownState>) {
    const keys = Object.keys(change) as (keyof TownState)[];
    if (keys.every((k) => this.state[k] === change[k])) return;
    this.state = { ...this.state, ...change };
    for (const fn of this.heard) fn();
  }

  // ── Starting and stopping ────────────────────────────────────────────────

  /** Takes over the page. The words are in place from here; the 3D can come later. */
  mount(parts: Parts, start: string) {
    this.parts = parts;
    this.off = new AbortController();
    const { road, view, slider } = parts;
    this.sections = IDS.map((id) => view.querySelector<HTMLElement>(`[data-stop="${id}"]`)!);
    this.cold = IDS.flatMap((_, n) =>
      n
        ? [
            { n, as: "flat" as const },
            { n, as: "tilted" as const },
          ]
        : [],
    );
    const owner = (el: Element) => this.sections.indexOf(el.closest<HTMLElement>("[data-stop]")!);
    this.pins = [...view.querySelectorAll<HTMLElement>("[data-pin]")].map((el) => ({ el, at: owner(el), size: null }));
    this.spots = [...view.querySelectorAll<HTMLElement>("[data-spot]")].map((el) => ({ el, at: owner(el) }));
    this.hour = this.preview ?? hourInCalamba();

    const { signal } = this.off;
    const listen = <K extends keyof WindowEventMap>(k: K, fn: (e: WindowEventMap[K]) => void, passive = true) =>
      addEventListener(k, fn, { signal, passive });

    road.addEventListener("scroll", this.scrolled, { signal, passive: true });
    slider.addEventListener(
      "input",
      () => {
        this.ashore();
        this.headed = -1;
        this.letGo();
        this.past = 0;
        road.scrollLeft = Number(slider.value) / this.pace;
      },
      { signal },
    );
    view.addEventListener(
      "focusin",
      (e) => {
        const i = this.sections.indexOf((e.target as Element).closest<HTMLElement>("[data-stop]")!);
        if (i >= 0 && Math.abs(this.at[i] - this.cur) > this.w * 0.3) this.goTo(i);
      },
      { signal },
    );
    road.addEventListener("click", this.tapped, { signal });
    this.watchPointer(road, signal);
    this.watchTouch(road, signal);
    this.watchHands(road, signal);
    listen("wheel", this.wheeled, false);
    listen("keydown", this.keyed, false);
    listen("keyup", (e) => void this.oars.delete(e.key));
    listen("blur", () => this.oars.clear());
    listen("resize", this.layout);
    listen("pointerdown", () => {
      this.held = true;
      this.touched = performance.now();
    });
    this.touched = performance.now();
    for (const k of ["pointerup", "pointercancel", "touchend"] as const) {
      listen(k, () => {
        this.held = false;
        this.rest(240);
      });
    }
    document.fonts?.addEventListener("loadingdone", this.layout, { signal });
    const clock = setInterval(this.wake, 1000);
    // Ag's card changes size when it first shows, and when its font arrives.
    const { bubble } = this.parts!;
    const sized = new ResizeObserver(() => {
      this.lineBox = [bubble.offsetWidth, bubble.offsetHeight];
      this.wake();
    });
    sized.observe(bubble);
    signal.addEventListener("abort", () => {
      clearInterval(clock);
      sized.disconnect();
    });

    this.layout();
    this.show(start, true);
  }

  /** The 3D has arrived. */
  attach(scenery: Scenery) {
    if (!this.parts || this.world) return;
    const small = Math.min(innerWidth, innerHeight) < 600;
    try {
      this.world = scenery.makeWorld(this.parts.canvas, { shadow: small ? 2048 : 4096, onload: this.wake });
    } catch (e) {
      console.error("The town couldn't be drawn, so the page is a plain one:", e);
      this.fail();
      return;
    }
    this.scenery = scenery;
    this.car.t = scenery.stopsAt[this.mark];
    this.car.x = scenery.marks[this.mark][1];
    this.world.stage(this.stage, true);
    this.world.wear(routeOf(this.state.route));
    this.layout();
    if (this.state.parked) this.warmUp();
  }

  /** No 3D here: the page becomes an ordinary one you read from top to bottom. */
  fail() {
    this.unmount();
    this.set({ plain: true });
  }

  /**
   * On a phone there's nothing to drive: the page is an ordinary one to scroll,
   * with pictures of the town in it (styles/phone.css). This keeps those in the
   * light of the hour, and knows which section you're at. Gives back what ends it.
   */
  stroll(root: HTMLElement, start: string) {
    const off = new AbortController();
    const { signal } = off;
    const head = root.querySelector<HTMLElement>(".town-head")!;
    const sections = [...root.querySelectorAll<HTMLElement>("[data-stop]")];
    let asked = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    this.set({ phone: true, plain: true, tall: true });

    const look = () => {
      asked = 0;
      if (this.away()) return;
      const at = sections.findLast((s) => s.getBoundingClientRect().top <= innerHeight * 0.4) ?? sections[0];
      this.set({ near: at.dataset.stop! });
      const { scrollHeight } = document.documentElement;
      head.style.setProperty("--done", clamp(scrollY / (scrollHeight - innerHeight)).toFixed(4));
    };
    const scrolled = () => {
      asked ||= requestAnimationFrame(look);
      clearTimeout(idle);
      idle = setTimeout(() => !this.away() && !this.covers.size && this.onPark(this.state.near), 250);
    };
    addEventListener("scroll", scrolled, { signal, passive: true });
    addEventListener("resize", scrolled, { signal, passive: true });
    document.addEventListener("visibilitychange", this.light, { signal });
    const clock = setInterval(this.light, 30_000);
    signal.addEventListener("abort", () => {
      clearInterval(clock);
      clearTimeout(idle);
      cancelAnimationFrame(asked);
      this.set({ phone: false, plain: false });
    });

    this.light();
    look();
    // coming back to the page, the browser has already put you where you were
    if (start !== this.state.near) {
      this.walkTo(start, true);
      // the words above it can still change size when their fonts arrive
      const stay = new AbortController();
      const till = { signal: stay.signal, passive: true };
      signal.addEventListener("abort", () => stay.abort(), till);
      for (const k of ["pointerdown", "wheel", "keydown"] as const) addEventListener(k, () => stay.abort(), till);
      const again = () => stay.signal.aborted || this.walkTo(start, true);
      document.fonts?.addEventListener("loadingdone", again, till);
      void document.fonts?.ready.then(again);
    }
    return () => off.abort();
  }

  /** Dresses the page for the hour, where there's no town to light. */
  private readonly light = () => {
    const page = document.documentElement.dataset;
    const phase = phaseOf(this.preview ?? hourInCalamba());
    if (page.t !== phase) page.t = phase;
  };

  /** Scrolls to a section on a phone, or to the part of it that the address names. */
  private walkTo(id: string, now = false, tries = 10) {
    const section = document.querySelector<HTMLElement>(`[data-stop="${id}"]`);
    if (!section) return;
    // under a post that's only now being closed there's nowhere to go yet
    if (!section.getClientRects().length) {
      if (tries) requestAnimationFrame(() => this.walkTo(id, now, tries - 1));
      return;
    }
    const named = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const to = named && section.contains(named) ? named : section;
    const far = Math.abs(to.getBoundingClientRect().top) > innerHeight * 1.5;
    to.scrollIntoView({ behavior: now || far || this.calm?.matches ? "instant" : "smooth" });
  }

  unmount() {
    this.off.abort();
    clearTimeout(this.idle);
    clearTimeout(this.warming);
    clearTimeout(this.next);
    this.world?.dispose();
    this.world = null;
    this.water = null;
    this.exploring = this.unfolding = false;
    this.aboard = 0;
    this.parts = null;
    this.running = false;
    for (const s of this.sections) {
      s.style.transform = s.style.opacity = "";
    }
    this.set({ ready: false, wide: false, boat: false });
  }

  // ── The screen ───────────────────────────────────────────────────────────

  private readonly layout = () => {
    // the card is measured again for the new size
    this.said = "";
    const p = this.parts;
    if (!p) return;
    const keep = this.at.length ? this.nearest() : 0;
    const same = this.w === innerWidth && this.h === innerHeight;
    const looking = this.state.above && this.world ? this.middle() : null;
    const w = (this.w = innerWidth);
    const h = (this.h = innerHeight);
    const wide = w / h;
    const tall = wide <= 1;
    this.short = !tall && h < 690;
    this.need = tall ? mix(27, 46, clamp((wide - 0.45) / 0.5)) : Math.max(56, 35 * wide) * (h < 680 ? 1.14 : 1);
    const unit = w / this.need;
    p.root.style.setProperty("--u", `${unit}px`);
    const lead = w * (tall ? 1.3 : 1.05);
    this.at = PLACES.map((x, i) => (i ? lead + (x - PLACES[1]) * unit : 0));
    this.gap = this.at.map((x, i) => Math.min(w, x - (this.at[i - 1] ?? -w), (this.at[i + 1] ?? x + w) - x));
    if (!same) this.letGo();
    if (this.state.above) this.pace = (PACE * this.span(tall)) / this.need;
    p.length.style.width = `${this.at[LAST] / this.pace + w}px`;
    p.slider.max = String(this.at[LAST]);
    // a late font mustn't stop a drive that's under way
    if (this.headed >= 0) this.rest(60);
    else if (keep && !looking) {
      this.cur = this.at[keep];
      p.road.scrollLeft = this.cur / this.pace;
    }

    // stops out of sight aren't laid out, so they have to come back to be measured
    p.root.dataset.measuring = "";
    // long captions raise the view, so the words always sit on water and never on the sand
    this.lift = this.sections.map((s, i) => {
      const words = s.querySelector<HTMLElement>(i ? ".words" : ".intro");
      if (!words) return 0;
      const foot = parseFloat(i ? getComputedStyle(s).paddingBottom : getComputedStyle(words).bottom);
      const top = h - words.offsetHeight - foot;
      const shore = !i ? (tall ? 0.62 : 0.7) : tall ? 0.5 : s.classList.contains("at-arch") && h > 679 ? 0.66 : 0.7;
      // a phone's first screen has the most to read, and nothing but hills over the name
      return clamp((h * shore + 12 - top) / h, 0, !i && tall ? 0.25 : 0.2);
    });
    for (const el of p.view.querySelectorAll<HTMLElement>(".panel > .in")) {
      const more = el.scrollHeight > el.clientHeight + 6 && getComputedStyle(el).overflowY === "auto";
      el.parentElement!.toggleAttribute("data-more", more);
    }
    this.measure(tall);
    delete p.root.dataset.measuring;

    const arches = BARANGAYS.map((b) => this.at[STOPS.findIndex((s) => s.brgy === b) + 1] / this.at[LAST]);
    this.set({ tall, arches: arches.join() === this.state.arches.join() ? this.state.arches : arches });
    // turned on its side, it still looks at the same place
    if (looking && !same) this.lookAt(looking.x, looking.z);
    this.wake();
  };

  /** Sizes the words that lie on things in the town to what those cover when you're parked there. */
  private measure(tall: boolean) {
    const { world } = this;
    if (!world) return;
    world.things.tarp.o.visible = !tall;
    world.lay(tall);
    for (const pin of this.pins) {
      const { el } = pin;
      const tarp = el.dataset.pin === "tarp";
      // how many letters wide it is, for a wall of words
      const em = Number(el.dataset.em);
      if (tall && (tarp || em)) {
        // on a tall screen the tarpaulin and the walls are ordinary cards
        el.style.cssText = "";
        pin.size = null;
        continue;
      }
      world.aim(this.shot(pin.at, 0, tall));
      const [a, b, c, d] = world.pinAt(el.dataset.pin!, this.w, this.h);
      const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      const w = Math.round((far(a, b) + far(d, c)) / 2);
      const h = Math.round((far(a, d) + far(b, c)) / 2);
      pin.size = [w, h];
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.fontSize = `${em ? w / em : tarp ? Math.min(w / 60, h / 35) : Math.min(w / 40, h / 8.6)}px`;
    }
  }

  /** The stop you're at. From above it's the one you're reading about, if you are. */
  private here() {
    const place = this.state.picked && infoAt(this.state.picked);
    if (!place) return this.nearest();
    return IDS.indexOf(place.part && stopAt(place.part) ? place.part : place.place.stop);
  }

  private nearest(p = this.cur) {
    return this.at.reduce((b, x, i) => (Math.abs(x - p) < Math.abs(this.at[b] - p) ? i : b), 0);
  }

  // ── Driving ──────────────────────────────────────────────────────────────

  go = (id: string, now = false) => {
    if (this.away()) this.onLeave(hrefOf(id));
    else this.show(id, now);
  };

  step = (by: 1 | -1) => {
    const id = nextStop(this.state.route, this.heading(), by) ?? this.heading();
    if (this.state.above) this.goTo(IDS.indexOf(id));
    else this.go(id);
  };

  take = (route: RouteId | null) => {
    if (route === this.state.route || this.state.phone) return;
    this.set({ route });
    this.called = "";
    this.world?.wear(routeOf(route));
    if (route) this.say("Hop in!", { ms: 1300, happy: true });
    this.wake();
  };

  setAbove = (on: boolean) => {
    if (on === this.state.above) return;
    if (!on) return this.land(this.headed >= 0 ? this.headed : this.here());
    if (this.away() || !this.world) return;
    clearTimeout(this.idle);
    clearTimeout(this.warming);
    this.sharp = this.plainer;
    this.headed = -1;
    this.closer = 1;
    this.deep = this.aside = 0;
    this.set({ above: true, parked: null });
    this.scale((PACE * this.span()) / this.need);
    this.wake();
    void this.explore();
  };

  /** Fetches the rest of Calamba, the first time anybody looks at the town from up there. */
  private async explore() {
    const { world } = this;
    if (!world || this.exploring) return;
    this.exploring = true;
    try {
      const { Fishing, makeBeyond } = await import("./beyond");
      await world.extend(makeBeyond);
      if (this.world !== world) return;
      this.water = new Fishing();
      this.set({ wide: true });
      this.wake();
    } catch (e) {
      // the town itself is still all there
      this.exploring = false;
      console.error("The rest of Calamba couldn't be drawn:", e);
    }
  }

  sea = () => this.water;

  board = () => {
    const { water } = this;
    if (!this.state.above || this.state.boat || !water) return;
    this.set({ boat: true, picked: null });
    water.start(matchMedia("(hover: hover)").matches);
    const { x, z } = water.boat;
    this.fly({ x, z: z - 18, closer: clamp(1.8, 1, this.closest()) });
    void this.unfold();
  };

  /** Fetches the rest of the lake, the first time anybody sets out on it. */
  private async unfold() {
    const { world, water } = this;
    if (!world || !water || this.unfolding) return;
    this.unfolding = true;
    try {
      const { makeLagoon } = await import("./lagoon");
      await world.unfold(makeLagoon);
      if (this.world !== world) return;
      water.onPort = (id, first) => first && this.pick(id);
      water.onLeave = (id) => this.state.picked === id && this.pick(null);
      water.unfold();
      this.wake();
    } catch (e) {
      // there's still the water in front of Calamba
      this.unfolding = false;
      console.error("The rest of the lake couldn't be drawn:", e);
    }
  }

  sailTo = (id: string) => {
    if (!this.state.boat) return;
    // you're there already, so it's what Ag has to say about it that you want
    const there = this.water?.getState().port === id;
    this.pick(there ? id : null);
    if (!there) this.water?.sailTo(id);
    this.touched = performance.now();
    this.wake();
  };

  ashore = () => {
    if (!this.state.boat) return;
    this.water?.stop();
    this.helm = null;
    this.oars.clear();
    this.set({ boat: false, picked: null });
    this.wake();
  };

  /** Comes down at a stop, wherever along the road that is. */
  private land(i: number) {
    this.ashore();
    this.letGo();
    this.set({ above: false, picked: null });
    this.plainer = this.sharp;
    this.tired = 0;
    this.scale(PACE);
    this.goTo(i);
    // if it's right underneath there's nothing to scroll, and nothing else would say it's there
    this.rest(180);
  }

  /** Changes how far a scroll goes without moving anything. */
  private scale(pace: number) {
    const { road, length } = this.parts!;
    this.pace = pace;
    length.style.width = `${this.at[LAST] / pace + this.w}px`;
    road.scrollLeft = this.cur / pace;
    this.left = road.scrollLeft;
  }

  /** Flies to a barangay's part of the road, and stays up. */
  flyTo = (id: string) => {
    if (!this.state.boat) this.goTo(IDS.indexOf(id));
  };

  /** Whether something the router put there is in the way of the road. */
  away = () => this.state.lost || this.state.page;

  /** Drives there, whatever lies over the road. */
  show = (id: string, now = false) => {
    const i = IDS.indexOf(id);
    if (i < 0) return;
    if (this.state.phone) this.walkTo(id, now);
    else if (this.state.above) this.land(i);
    else this.goTo(i, now);
  };

  /** Where the jeepney is, or is on its way to. */
  heading = () => (this.state.phone ? this.state.near : IDS[this.headed >= 0 ? this.headed : this.nearest()]);

  private goTo(i: number, now = false) {
    const p = this.parts;
    if (this.state.plain) document.querySelector(`[data-stop="${IDS[i]}"]`)?.scrollIntoView();
    if (!p) return;
    i = clamp(i, 0, LAST);
    this.ashore();
    this.letGo();
    if (this.state.above) this.set({ picked: null });
    if (this.headed < 0) this.from = this.nearest();
    this.headed = i;
    const left = this.at[i] / this.pace;
    if (now || this.calm?.matches) {
      this.cur = this.at[i];
      p.road.scrollLeft = left;
      this.wake();
      this.rest(60);
    } else p.road.scrollTo({ left, behavior: "smooth" });
  }

  private readonly rest = (ms: number) => {
    clearTimeout(this.idle);
    this.idle = setTimeout(this.settle, ms);
  };

  /** Stops whose words have never been drawn, or not in this way yet, nearest first. */
  private cold: { n: number; as: "flat" | "tilted" }[] = [];
  private warming: ReturnType<typeof setTimeout> | undefined;

  /**
   * While you're parked, draws the words at the other stops one by one, too
   * faint to see. A browser is slow the first time it draws anything of a new
   * kind, and otherwise that would be as the jeepney pulls up. Something at an
   * angle is another kind, and that's how they come into view.
   */
  private readonly warmUp = () => {
    clearTimeout(this.warming);
    // it can be called again halfway through one
    for (const s of this.sections) delete s.dataset.warm;
    if (!this.world || this.state.plain || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData)
      return;
    const here = this.nearest();
    this.cold = this.cold.filter(({ n }) => n !== here).sort((a, b) => Math.abs(a.n - here) - Math.abs(b.n - here));
    if (!this.cold.length) return;
    const { n, as } = this.cold[0];
    const s = this.sections[n];
    this.warming = setTimeout(() => {
      if (!this.state.parked || document.hidden) return;
      s.dataset.warm = as;
      this.cold.shift();
      this.warming = setTimeout(() => {
        delete s.dataset.warm;
        this.warmUp();
      }, 130);
    }, 70);
  };

  /** Let go between stops and the jeepney rolls on to the next one; at a stop, it parks. */
  private readonly settle = () => {
    const p = this.parts;
    if (this.held || !p) return;
    // where the road is, even if the picture is still catching up
    const here = p.road.scrollLeft * this.pace;
    const i = this.nearest(here);
    if (this.state.above) {
      // up here you can stop anywhere
      this.headed = -1;
      return;
    }
    if (this.up > 0.2) return this.rest(80);
    if (Math.abs(this.at[i] - here) < 4 && (this.headed < 0 || this.headed === i)) {
      this.headed = -1;
      if (this.state.lost || this.covers.size) return;
      this.set({ parked: IDS[i] });
      this.onPark(IDS[i]);
      this.callOut(IDS[i]);
      this.warmUp();
      return;
    }
    if (this.headed >= 0) return this.goTo(this.headed);
    if (this.calm?.matches) return;
    // with a signboard up, it rolls on past the stops that aren't on the route
    const calls = (n: number) => callsAt(this.state.route, IDS[n]);
    const next =
      this.dir > 0
        ? this.at.findIndex((x, n) => x > here + 4 && calls(n))
        : this.at.findLastIndex((x, n) => x < here - 4 && calls(n));
    this.goTo(next < 0 ? i : next);
  };

  /** The stop Ag last called out, on a phone. */
  private called = "";
  /** A phone has no room for Ag's card, so on a route it says its line as the jeepney pulls up. */
  private callOut(id: string) {
    const { route, tall } = this.state;
    if (!tall || !route || this.called === id || !callsAt(route, id) || endsAt(route, id)) return;
    this.called = id;
    const told = id !== HERO && tourOf(id, route);
    if (told) this.say(told.line, { ms: 3400 });
  }

  private left = 0;
  private readonly scrolled = () => {
    const now = this.parts!.road.scrollLeft;
    if (Math.abs(now - this.left) > 1) this.dir = now > this.left ? 1 : -1;
    this.left = now;
    this.touched = performance.now();
    this.wake();
    this.rest(180);
  };

  private readonly keyed = (e: KeyboardEvent) => {
    this.touched = performance.now();
    this.wake();
    if (this.covers.size || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const at = e.target as Element;
    if (at !== this.parts?.slider && at.closest("input, textarea, select, [role=dialog]")) return;
    // a button or a link keeps the keys that press it
    if (e.key === " " && at.closest("a, button")) return;
    if (this.state.boat) return this.keyedAfloat(e, at);
    if (e.key === "Escape" && this.state.above) {
      // the clock's card shuts first, if that's open, and then what you're reading
      if (document.querySelector('.clock-button[aria-expanded="true"]')) return;
      if (this.state.picked) this.pick(null);
      else this.setAbove(false);
      return;
    }
    if (this.state.above && (e.key === "+" || e.key === "=" || e.key === "-"))
      return this.zoom(e.key === "-" ? 1 / 1.5 : 1.5);
    // what you're reading scrolls with the same keys
    if (at.closest(".info") && !/^Arrow(Left|Right)$/.test(e.key)) return;
    const by = KEYS[e.key];
    if (by) {
      e.preventDefault();
      this.step(by);
    } else if (e.key === "Home") this.goTo(0);
    else if (e.key === "End") this.goTo(LAST);
  };

  /** In the bangka the arrow keys row, and the space bar casts and pulls. */
  private keyedAfloat(e: KeyboardEvent, at: Element) {
    const water = this.water!;
    if (e.key === "Escape") {
      if (document.querySelector('.clock-button[aria-expanded="true"]')) return;
      if (water.getState().note !== null) water.read(null);
      else if (this.state.picked) this.pick(null);
      else this.ashore();
    } else if (ROW[e.key] && !at.closest(".info")) {
      e.preventDefault();
      this.oars.add(e.key);
    } else if (e.key === " " || (e.key === "Enter" && !at.closest("a, button"))) {
      e.preventDefault();
      if (!e.repeat) water.act();
    }
  }

  /** An up-and-down wheel drives too, unless it's over a panel with more to read. */
  private readonly wheeled = (e: WheelEvent) => {
    if (this.state.above) return this.wheeledAbove(e);
    if (e.ctrlKey || this.covers.size || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const el = (e.target as Element).closest?.<HTMLElement>(".panel[data-more] > .in, [data-scrolls]");
    if (el) {
      if (el.hasAttribute("data-scrolls")) return;
      if (e.deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return;
    }
    e.preventDefault();
    this.headed = -1;
    this.parts!.road.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1);
  };

  /** So does an up-and-down swipe, and it keeps rolling when you let go. */
  private watchTouch(road: HTMLElement, signal: AbortSignal) {
    let last: { x: number; y: number; t: number } | null = null;
    let fling = 0;
    const on = <K extends "touchstart" | "touchmove" | "touchend">(k: K, fn: (e: TouchEvent) => void) =>
      road.addEventListener(k, fn, { signal, passive: true });
    on("touchstart", (e) => {
      fling = 0;
      last = null;
      if (this.state.above) return;
      this.headed = -1;
      const reading = (e.target as Element).closest(".panel[data-more] > .in");
      last = reading ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp };
    });
    on("touchmove", (e) => {
      if (!last) return;
      const { clientX: x, clientY: y } = e.touches[0];
      const dy = last.y - y;
      if (Math.abs(dy) > Math.abs(last.x - x)) {
        road.scrollLeft += dy * 1.3;
        fling = (dy * 1.3) / Math.max(8, e.timeStamp - last.t);
      }
      last = { x, y, t: e.timeStamp };
    });
    on("touchend", () => {
      const roll = () => {
        if (Math.abs(fling) < 0.05 || signal.aborted) return;
        road.scrollLeft += fling * 16;
        fling *= 0.94;
        requestAnimationFrame(roll);
      };
      if (!this.calm?.matches && last) roll();
    });
  }

  // ── Touching the town ────────────────────────────────────────────────────

  /** Whether a click landed on the town itself and not on somebody's words. */
  private onGround(e: Event) {
    const el = e.target as Element;
    const p = this.parts!;
    return el === p.road || el === p.view || el === p.length || el.matches("[data-stop]");
  }

  private under(e: MouseEvent, far?: number) {
    return this.world!.pickAt((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, far);
  }

  /** The building under a point of the screen from above, or whose ground it is. */
  private below(e: MouseEvent) {
    const { wide, boat } = this.state;
    const hit = this.under(e, boat ? 400 : this.seen() * 1.1);
    if (wide && hit?.id === "home") {
      // the plaza has two places of its own on it
      const x = hit.x - HOME;
      return x < -3 && x > -14 ? "claypot" : x > 6 ? "shrine" : HERO;
    }
    if (hit && (hit.id === "bangka" || infoAt(hit.id))) return hit.id;
    // out on the lake there's water in front of everything, so you have to mean it
    if (boat) return null;
    const at = this.groundAt(e.clientX, e.clientY);
    if (!at) return null;
    const near = STOPS.find((s) => Math.abs(s.x - at.x) < s.r + 2 && Math.abs(s.z - at.z) < 17);
    return near?.id ?? (Math.hypot(at.x, at.z + 14) < 30 ? HERO : null);
  }

  private readonly tapped = (e: MouseEvent) => {
    if (!this.world || !this.onGround(e)) return;
    if (this.state.boat) return this.tappedAfloat(e);
    if (this.state.above) {
      const id = this.below(e);
      return id === "bangka" ? this.board() : this.pick(id);
    }
    const hit = this.under(e);
    if (!hit) return;
    for (const fn of this.taps) if (fn(hit.id)) return;
    if (hit.id === "jeep") {
      this.say("Beep beep!", { ms: 1200, happy: true });
      return;
    }
    if (!this.calm?.matches) this.world.poke(hit);
    this.wake();
  };

  /** From the bangka: a place opens, a line that's out comes in, and anywhere else is somewhere to go. */
  private tappedAfloat(e: MouseEvent) {
    const water = this.water!;
    const { stage } = water.getState();
    const id = this.below(e);
    if (id && id !== "bangka") this.pick(id);
    else if (stage === "wait" || stage === "bite") water.act();
    else {
      this.pick(null);
      const to = this.waterAt(e.clientX, e.clientY);
      if (to && id !== "bangka") water.head(to);
    }
    this.wake();
  }

  /** The place on the lake under a point of the screen, or as far that way as you can see. */
  private waterAt(px: number, py: number): Ground {
    const { x, z } = this.water!.boat;
    const at = this.groundAt(px, py);
    const [s, c] = [Math.sin(this.water!.turn), Math.cos(this.water!.turn)];
    const side = ((px / this.w) * 2 - 1) * 60;
    const [dx, dz] = at ? [at.x - x, at.z - z] : [side * c - 60 * s, -side * s - 60 * c];
    const far = Math.hypot(dx, dz);
    const k = Math.min(1, (this.water!.outside() ? 170 : 70) / Math.max(1, far));
    return { x: x + dx * k, z: z + dz * k };
  }

  /** The pointer turns into a hand over what can be tapped; checked a few times a second. */
  private watchPointer(road: HTMLElement, signal: AbortSignal) {
    let last = 0;
    road.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || !this.world || e.timeStamp - last < 90) return;
        last = e.timeStamp;
        if (this.state.above) {
          if (this.held) return;
          // the sign of what a tap would open stands out
          const id = this.onGround(e) ? this.below(e) : null;
          const place = id && infoAt(id)?.place.id;
          for (const s of this.signs)
            s.toggleAttribute("data-under", id !== null && (s.dataset.over === id || s.dataset.over === place));
          road.style.cursor = id ? "pointer" : "";
          return;
        }
        road.style.cursor = this.onGround(e) && this.under(e) ? "pointer" : "";
      },
      { signal, passive: true },
    );
  }

  hop = (id: string, height = 1.1) => {
    if (this.calm?.matches) return;
    this.world?.jump(id, height);
    this.wake();
  };

  setMark = (n: number) => {
    this.mark = n;
    if (this.calm?.matches && this.scenery) this.car.x = this.scenery.marks[n][1];
    else this.hop(`mark${n}`);
    this.wake();
  };

  setStage = (n: number) => {
    this.stage = n;
    this.world?.stage(n, this.calm?.matches ?? false);
    this.wake();
  };

  setCity = (ids: string[], now = false) => {
    this.city = ids;
    if (this.state.ready) this.world?.raise(CITY, ids, now || (this.calm?.matches ?? false));
    this.wake();
  };

  run = (n: number) => {
    if (!this.calm?.matches) this.world?.run(`good${n}`);
    this.wake();
  };

  say = (line: string, { ms = 1800, happy = false }: { ms?: number; happy?: boolean } = {}) => {
    const now = performance.now();
    this.line = line;
    this.lineUntil = now + ms;
    this.aboutAg = false;
    this.touched = now;
    if (happy) {
      this.mood = "happy";
      this.moodUntil = now + 1000;
    }
    this.wake();
  };

  /** How Ag takes being played with. */
  private react(line: string, sound: AgSound, mood: JeepMood, ms = 1800) {
    // held at the size it is, so nothing Ag says about itself can move the card
    const card = this.parts?.bubble;
    if (card?.offsetWidth && card.hasAttribute("data-guide")) card.style.width = `${card.offsetWidth}px`;
    this.say(line, { ms });
    this.aboutAg = true;
    this.mood = mood;
    this.moodUntil = performance.now() + (mood === "happy" ? 1000 : ms);
    play(sound);
  }

  pet = () => {
    const now = performance.now();
    if (now < this.crossUntil) return this.react("Hmph.", "huff", "annoyed");
    if (this.asleep || now - this.wokeAt < 800) {
      this.asleep = false;
      this.wokeAt = -Infinity;
      return this.react("Oh! I’m awake.", "startle", "up", 1300);
    }
    this.pets = [...this.pets.filter((t) => now - t < 6000), now];
    if (this.pets.length > 6) {
      this.pets = [];
      this.crossUntil = now + 3000;
      return this.react("Okay! Personal space.", "huff", "annoyed", 3000);
    }
    this.react(PETTED[(this.pets.length - 1) % PETTED.length], "pet", "happy");
  };

  feed = () => {
    const now = performance.now();
    this.meals = this.meals.filter((t) => now - t < 14_000);
    if (this.meals.length > 3) return this.react("Busog! I’m full.", "refuse", "hello");
    this.meals.push(now);
    const forgiven = now < this.crossUntil;
    this.crossUntil = 0;
    this.react(forgiven ? "Fine. You’re forgiven." : ATE[this.meals.length - 1], "feed", "fed", 2600);
    if (this.calm?.matches) return;
    this.riceAt = now;
    this.poppedAt = now + FALL;
  };

  setHour = (hour: number | null) => {
    this.preview = hour;
    if (this.state.phone) this.light();
    this.wake();
  };

  setLost = (lost: boolean) => {
    if (lost) this.drop();
    this.set({ lost, parked: null });
    this.wake();
  };

  /** Back on the road at once: something lies over the whole town. */
  private drop() {
    this.up = 0;
    if (!this.state.above) return;
    this.letGo();
    this.set({ above: false, picked: null });
    this.plainer = this.sharp;
    if (this.parts) this.scale(PACE);
  }

  setCovered = (who: string, covered: boolean) => {
    if (covered) this.covers.add(who);
    else this.covers.delete(who);
    if (this.covers.has("post")) this.drop();
    this.set({ page: this.covers.has("post") });
    if (this.covers.size) this.set({ parked: null });
    else if (this.parts) this.rest(60);
  };

  /**
   * Where the jeepney is on the roadmap: how much of it is there and
   * not on the road, and how far along the map's own road it has got.
   */
  private ride(dt: number) {
    const { car, scenery } = this;
    if (!scenery) return { k: 0, t: 0, back: false };
    const on = !this.up && Math.abs(this.at[ROADMAP] - this.cur) < this.w * 0.22 ? 1 : 0;
    const to = scenery.stopsAt[this.mark];
    const x = scenery.marks[this.mark][1];
    if (this.calm?.matches) {
      car.on = on;
      car.t = to;
      car.x = x;
    } else {
      car.on = toward(car.on, on, dt / 0.42);
      if (car.on > 0.9) {
        car.back = to < car.t - 1e-4 || (car.back && to === car.t);
        car.t = toward(car.t, to, dt * Math.max(0.16, Math.abs(to - car.t) * 2.6));
        if (to > car.t) car.back = false;
      }
      car.x += (x - car.x) * (1 - Math.exp(-dt * 7));
      if (Math.abs(car.x - x) < 0.02) car.x = x;
    }
    return {
      k: ease(car.on),
      t: car.t,
      back: car.back,
      moving: car.on !== on || (on && (car.t !== to || car.x !== x)),
    };
  }

  // ── Drawing ──────────────────────────────────────────────────────────────

  private readonly wake = () => {
    this.asked = true;
    if (!this.parts || (this.running && !this.next)) return;
    clearTimeout(this.next);
    this.next = undefined;
    this.running = true;
    this.before = 0;
    requestAnimationFrame(this.frame);
  };

  private reach(eye: Eye, tall: boolean) {
    if (!eye.fit && !eye.tall) return this.need * (eye.zoom ?? 1);
    const across = (eye.fit ?? 0) * (tall ? Math.max(1, this.w / this.h / 0.47) : 1);
    // 136: the header and the road bar
    return Math.max(across, eye.tall && !tall ? (eye.tall * this.w) / (this.h - 136) : 0);
  }

  /** The camera between stop i and the next one, t of the way there. */
  private shot(i: number, t: number, tall = this.state.tall) {
    const { w, h, need } = this;
    const screen = { tall, short: this.short, square: w / h < 1.5 };
    const j = Math.min(LAST, i + 1);
    const a = eyeFor(IDS[i], screen);
    const b = eyeFor(IDS[j], screen);
    const q = ease(t);
    const wide = w / h;
    const e = i ? 1 : q;
    const at = (key: keyof Eye) => mix(a[key] ?? 0, b[key] ?? 0, q);
    const open = tall ? Math.max(75, (75 * wide) / 0.46) : Math.max(96, 60 * wide);
    const far = (k: number, eye: Eye) => (k ? this.reach(eye, tall) : open);
    // the map is wider than a phone, so there the view slides along it with the jeepney
    const map = tall ? (i === ROADMAP ? 1 - q : j === ROADMAP && i !== j ? q : 0) * this.car.x : 0;
    const parked = -need * 0.29;
    return {
      x: mix(PLACES[i], PLACES[j], t),
      w,
      h,
      need: mix(far(i, a), far(j, b), q),
      high: at("high"),
      look: at("look"),
      side: at("side"),
      ahead: at("ahead"),
      pan: at("pan") + map,
      fov: tall ? mix(44, 40, e) : 32,
      shift: [at("sx"), at("sy") + mix(this.lift[i], this.lift[i + 1] ?? 0, q)] as [number, number],
      jeepAt: tall ? mix(9, mix(a.jeep ?? parked, b.jeep ?? parked, q), e) : at("jeep"),
    };
  }

  /** How much of the road you see across the middle of the screen from above, before you go in closer. */
  private span(tall = this.state.tall) {
    return tall ? Math.max(140, (140 * this.w) / this.h / 0.46) : clamp(this.w / 5.4, 200, 320);
  }

  private seen() {
    return this.span() / this.closer;
  }

  /** The same picture with the camera part of the way up to looking down on the town. */
  private rise(shot: ReturnType<Drive["shot"]>) {
    const k = ease(this.up);
    if (!k) return shot;
    const { w, h } = this;
    const { tall } = this.state;
    const seen = this.seen();
    const tilt = mix(...(TILT[tall ? "tall" : "wide"] as Point), Math.log(this.closer) / Math.log(this.closest()));
    const need = seen * Math.cos(tilt);
    const back = need / (2 * Math.tan((shot.fov * Math.PI) / 360) * (w / h));
    const x = clamp(shot.x + this.past, ...this.ends());
    // the panel is at the side, or on a phone at the foot
    const [right, down] = tall ? [0, 0.23] : [PANEL / w / 2, 0];
    const by = ease(this.aside);
    // the road bends, and at its ends the view stays behind
    const bend = this.world!.depthAt(x) - this.world!.depthAt(shot.x);
    return this.afloat({
      ...shot,
      up: k,
      need: mix(shot.need, need, k),
      high: mix(shot.high, back * Math.tan(tilt), k),
      look: mix(shot.look, 0, k),
      side: mix(shot.side, 0, k),
      ahead: mix(shot.ahead, this.deep + bend, k),
      pan: mix(shot.pan, x - shot.x, k),
      shift: [
        mix(shot.shift[0], right * by, k),
        mix(shot.shift[1], (tall ? -0.07 : h <= LOW ? -0.02 : -0.09) + down * by, k),
      ] as Point,
    });
  }

  /** The same picture with the camera part of the way down to the bangka: low behind it, looking back at the town. */
  private afloat<T extends ReturnType<Drive["shot"]>>(shot: T): T {
    const k = ease(this.aboard);
    if (!k || !this.water) return shot;
    const { x, z } = this.water.boat;
    const { w, h } = this;
    const { tall } = this.state;
    const eye = AFLOAT[tall ? "tall" : h <= LOW ? "low" : "wide"];
    const need = 2 * eye.back * Math.tan((eye.fov * Math.PI) / 360) * (w / h);
    const [right, down] = tall ? [0, 0.2] : [PANEL / w / 2, 0];
    const by = ease(this.aside);
    const { turn, stoop } = this.water;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    // over a hill, it stands on it
    const ground = this.water.floor(x + s * (eye.back - eye.before), z + c * (eye.back - eye.before));
    return {
      ...shot,
      need: mix(shot.need, need, k),
      high: mix(shot.high, Math.max(eye.high * (1 - stoop * 0.38), ground + 12), k),
      look: mix(shot.look, eye.look, k),
      turn: turn * k,
      ahead: mix(shot.ahead, z - c * eye.before - this.world!.depthAt(shot.x), k),
      pan: mix(shot.pan, x - s * eye.before - shot.x, k),
      fov: mix(shot.fov, eye.fov, k),
      shift: [mix(shot.shift[0], right * by, k), mix(shot.shift[1], eye.sy + down * by, k)],
    };
  }

  // ── Looking around from above ────────────────────────────────────────────

  private closest() {
    return this.span() / CLOSEST[this.state.tall ? "tall" : "wide"];
  }

  /** How far along it can look without showing either end of the ground. */
  private ends(): Point {
    const margin = this.seen() * (this.state.tall ? 0.72 : 0.72 + this.aside * 0.16);
    return [(this.state.wide ? WEST : X0) + margin, X1 - margin];
  }

  /** The middle of what you're looking at. */
  private middle(): Look {
    const { at, cur } = this;
    const i = legOf(at, cur);
    const x = clamp(mix(PLACES[i], PLACES[i + 1], (cur - at[i]) / (at[i + 1] - at[i])) + this.past, ...this.ends());
    return { x, z: this.world!.depthAt(x) + this.deep, closer: this.closer };
  }

  /** Looks at another place, as far as the town goes. */
  private lookAt(x: number, z: number) {
    const { at } = this;
    x = clamp(x, ...this.ends());
    this.past = Math.min(0, x);
    x = Math.max(0, x);
    const i = legOf(PLACES, x);
    const west = ease(clamp(-this.past / 150));
    const room = mix(1 - 1 / this.closer, 1, west);
    const [back, front] = DEEP.map((d, n) => mix(d, DEEP_WEST[n], west) * room);
    this.deep = clamp(z - this.world!.depthAt(x), back, front);
    this.cur = this.goal = clamp(mix(at[i], at[i + 1], (x - PLACES[i]) / (PLACES[i + 1] - PLACES[i])), 0, at[LAST]);
    const { road } = this.parts!;
    road.scrollLeft = this.goal / this.pace;
    this.left = road.scrollLeft;
  }

  private groundAt(x: number, y: number) {
    return this.world!.groundAt((x / this.w) * 2 - 1, 1 - (y / this.h) * 2);
  }

  /** Looks where this place on the ground is under that point of the screen. */
  private hold(on: Ground, x: number, y: number) {
    const { at, cur } = this;
    const i = legOf(at, cur);
    this.world!.aim(this.rise(this.shot(i, clamp((cur - at[i]) / (at[i + 1] - at[i])))));
    const now = this.groundAt(x, y);
    if (!now) return;
    const middle = this.middle();
    this.lookAt(middle.x + on.x - now.x, middle.z + on.z - now.z);
  }

  /** Stops whatever is moving the view up there. */
  private letGo() {
    this.goal = this.flight = this.zooming = this.glide = null;
  }

  zoom = (by: number) => this.zoomAt(by, this.w * (this.state.picked && !this.state.tall ? 0.36 : 0.5), this.h * 0.45);

  private zoomAt(by: number, x: number, y: number) {
    if (!this.state.above || this.state.boat || !this.world) return;
    const to = clamp((this.zooming?.to ?? this.closer) * by, 1, this.closest());
    this.letGo();
    this.zooming = { to, on: this.groundAt(x, y), x, y };
    this.touched = performance.now();
    this.wake();
  }

  pick = (id: string | null, stay = false) => {
    if (!this.state.above || !this.world) return;
    const info = id === null ? null : infoAt(id);
    this.set({ picked: info && id });
    this.wake();
    if (info && this.state.boat) this.water!.read(null);
    // from the bangka you read about it where you are
    if (!info || stay || this.state.boat) return;
    const { tall } = this.state;
    if (info.place.told) {
      const { at, across } = info.place as Landmark;
      const free = tall ? 1 : 1 - PANEL / this.w;
      return this.fly({ x: at[0], z: at[1], closer: clamp((this.span() * free) / across, 1, this.closest()) });
    }
    const thing = this.world.things[id!];
    const part = /^(work|did|mark|good|mailbox)/.test(id!) && thing ? thing : null;
    // a list you opened a line of is about where you already are
    if (!part && info.entry) return;
    const stop = stopAt(info.part ?? "") ?? stopAt(stopAt(id!) ? id! : info.place.stop)!;
    const gate = stop.brgy?.stops[0] === stop.id ? stop.brgy.arch : stop.x;
    // the house on Approach goes up at the far edge of its ground
    const [from, to] = [Math.min(gate - 8, stop.x - stop.r), stop.x + (stop.id === "w0" ? 29 : stop.r)];
    const free = tall ? 1 : 1 - PANEL / this.w;
    // a tablet is wider than a phone but no taller for it
    const squat = tall ? Math.max(1, this.w / this.h / 0.47) : 1;
    const name = id === HERO;
    const across = name
      ? 92 * squat
      : tall
        ? (part ? 46 : clamp(stop.r * 2.2, 44, 74)) * squat
        : part
          ? 64
          : to - from + 14;
    const middle = this.middle();
    const [px, , pz] = part?.home ?? [];
    this.fly({
      x:
        px ??
        (name
          ? 0
          : tall
            ? stop.x + (eyeFor(stop.id, { tall, short: false, square: false }).pan ?? 0)
            : (from + to) / 2),
      z: pz ?? (name ? -14 : stop.z - 7),
      // a building keeps you as close as you were; a whole barangay has to fit
      closer: clamp(Math.max(part ? middle.closer : 1, (this.span() * free) / across), 1, this.closest()),
    });
    if (part && !this.calm?.matches) this.world.jump(id!, 1);
  };

  private fly(to: Look) {
    const from = this.middle();
    const far = Math.abs(to.x - from.x);
    this.letGo();
    this.headed = -1;
    // further than you can see, it goes up on the way
    const dip = clamp((far - this.seen()) / 400) * 0.8;
    const ms = this.calm?.matches ? 0 : 420 + Math.min(480, far * 1.2);
    this.flight = { from, to, dip, at: performance.now(), ms };
    this.touched = this.flight.at;
    this.wake();
  }

  /** Moves the view on by one frame, and says whether there's more to come. */
  private lookOn(now: number, dt: number, still: boolean) {
    // on a phone a note is up at the top, clear of the bangka
    const reading = this.state.picked || (this.state.boat && !this.state.tall && this.water!.getState().note !== null);
    const beside = this.state.above && reading ? 1 : 0;
    this.aside = still ? beside : toward(this.aside, beside, dt / 0.3);
    // on its way to a stop, it comes back to the road
    if (this.headed >= 0) this.past = still || this.past > -0.2 ? 0 : this.past * Math.exp(-dt * 9);
    const { boat } = this.state;
    const aboard = boat && !this.flight ? 1 : 0;
    // from the far side of the lake it's a longer way back up
    const long =
      this.water && !boat ? BOARD + Math.min(0.9, Math.hypot(this.water.boat.x, this.water.boat.z) / 900) : BOARD;
    this.aboard = still ? aboard : toward(this.aboard, aboard, dt / long);
    if (!this.aboard && !boat) this.water?.moor();
    if (boat && !this.flight) return this.sail(dt, still) || this.aboard !== aboard || this.aside !== beside;
    if (!this.state.above) {
      // on the way to somewhere far off, it goes back out to see where it's going
      if (!this.up) this.closer = 1;
      else if (this.headed >= 0 && Math.abs(this.at[this.headed] - this.cur) > this.w)
        this.closer = mix(this.closer, 1, 1 - Math.exp(-dt * 9));
      return this.aside !== beside;
    }
    const { flight, zooming, glide } = this;
    if (flight) {
      const k = flight.ms ? ease(clamp((now - flight.at) / flight.ms)) : 1;
      const { from, to, dip } = flight;
      this.closer = Math.max(
        1,
        Math.exp(mix(Math.log(from.closer), Math.log(to.closer), k) * (1 - dip * Math.sin(k * Math.PI))),
      );
      this.lookAt(mix(from.x, to.x, k), mix(from.z, to.z, k));
      if (k === 1) this.flight = null;
    } else if (zooming) {
      const k = still ? 1 : 1 - Math.exp(-dt * 13);
      this.closer = Math.exp(mix(Math.log(this.closer), Math.log(zooming.to), k));
      if (Math.abs(this.closer / zooming.to - 1) < 0.004) this.closer = zooming.to;
      if (zooming.on) this.hold(zooming.on, zooming.x, zooming.y);
      if (this.closer === zooming.to) this.zooming = null;
    } else if (glide) {
      const { x, z } = this.middle();
      this.lookAt(x + glide.x * dt, z + glide.z * dt);
      const slower = Math.exp(-dt * 5);
      this.glide =
        Math.hypot(glide.x, glide.z) < this.seen() * 0.02 ? null : { x: glide.x * slower, z: glide.z * slower };
    }
    return Boolean(this.flight ?? this.zooming ?? this.glide) || this.aside !== beside || this.aboard !== aboard;
  }

  /** Moves the bangka on by one frame, and the view with it. Says whether anything's going on out there. */
  private sail(dt: number, still: boolean) {
    const water = this.water!;
    if (this.helm && water.outside()) {
      // out there it's a wheel: to one side of the bangka turns it, and further from it goes faster
      const [x, y] = this.helm;
      const side = (x - this.w / 2) / Math.min(this.w * 0.36, 420);
      const off = Math.hypot(x - this.w / 2, y - this.h * 0.6) / (this.h * 0.2);
      water.steer(clamp(side, -1, 1) * Math.min(1, Math.abs(side) * 1.6), clamp(off, 0.3, 1));
    } else if (this.helm) water.head(this.waterAt(...this.helm));
    const row: Point = [0, 0];
    for (const key of this.oars) for (const n of [0, 1]) row[n] += ROW[key][n];
    // it waits for you while something's open over the town
    const busy = !this.covers.size && water.step(dt, row, still);
    this.closer = clamp(1.8, 1, this.closest());
    // out in the open there's no road beside you, and the way back is to the landing
    const by = water.outside() ? water.landing : water.boat;
    this.lookAt(by.x, by.z - 18);
    return busy;
  }

  /** The wheel goes in and out up there, about the pointer. Sideways, or with Shift, it goes along. */
  private wheeledAbove(e: WheelEvent) {
    if (this.covers.size || (e.target as Element).closest?.("[data-scrolls]")) return;
    e.preventDefault();
    if (this.state.boat) return;
    const line = e.deltaMode === 1 ? 32 : 1;
    if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
      const { x, z } = this.middle();
      this.letGo();
      this.headed = -1;
      this.lookAt(x + ((e.deltaX || e.deltaY) * line * this.seen()) / this.w, z);
      this.touched = performance.now();
      return this.wake();
    }
    // two fingers on a trackpad come as a wheel with Ctrl held, in much smaller steps
    this.zoomAt(Math.exp(-e.deltaY * line * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
  }

  /** Drags the town along under a finger or the mouse, and pinches it closer. Let go on the move and it glides on. */
  private watchHands(road: HTMLElement, signal: AbortSignal) {
    const hands = new Map<number, Point>();
    let on: Ground | null = null;
    let from: Point = [0, 0];
    let apart = 0;
    let closer = 1;
    let moved = false;
    let trail: { t: number; x: number; z: number }[] = [];
    /** The finger that's steering the bangka, and where it went down. */
    let steer: { id: number; from: Point } | null = null;
    const middle = (): Point => {
      const all = [...hands.values()];
      return [all.reduce((n, p) => n + p[0], 0) / all.length, all.reduce((n, p) => n + p[1], 0) / all.length];
    };
    const width = () => {
      const [a, b] = [...hands.values()];
      return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    };
    const grip = () => {
      if (!hands.size) return;
      from = middle();
      on = this.groundAt(...from);
      apart = width();
      closer = this.closer;
      trail = [];
    };
    const done = (e: PointerEvent) => {
      if (steer?.id === e.pointerId || this.state.boat) {
        steer = null;
        this.helm = null;
        this.water?.letGo();
        road.removeAttribute("data-dragged");
        setTimeout(() => !steer && (moved = false), 40);
        return;
      }
      if (!hands.delete(e.pointerId)) return;
      if (hands.size) return grip();
      road.removeAttribute("data-dragged");
      // the click that ends a drag comes right after it, if it comes at all
      setTimeout(() => !hands.size && (moved = false), 40);
      const [a, b] = [trail[0], trail.at(-1)];
      if (!moved || !a || !b || e.type === "pointercancel" || this.calm?.matches) return;
      const t = (b.t - a.t) / 1000;
      if (t < 0.02 || e.timeStamp - b.t > 60) return;
      const top = this.seen() * 3;
      this.glide = { x: clamp((b.x - a.x) / t, -top, top), z: clamp((b.z - a.z) / t, -top, top) };
      this.wake();
    };
    road.addEventListener(
      "pointerdown",
      (e) => {
        if (e.isPrimary) hands.clear();
        if (!this.state.above || !this.world || this.covers.size || e.button) return;
        if (e.isPrimary) moved = false;
        if (this.state.boat) {
          if (!e.isPrimary || this.flight || !this.onGround(e)) return;
          // a fish won't wait for you to let go
          if (this.water!.getState().stage === "bite") {
            this.water!.act();
            moved = true;
          } else steer = { id: e.pointerId, from: [e.clientX, e.clientY] };
          return this.wake();
        }
        hands.set(e.pointerId, [e.clientX, e.clientY]);
        this.glide = null;
        grip();
      },
      { signal },
    );
    road.addEventListener(
      "pointermove",
      (e) => {
        if (steer?.id === e.pointerId) {
          const [x, y] = steer.from;
          if (!this.helm && Math.hypot(e.clientX - x, e.clientY - y) < SLIP) return;
          if (!this.helm) {
            moved = true;
            this.pick(null);
            road.setPointerCapture(e.pointerId);
            road.setAttribute("data-dragged", "");
          }
          this.helm = [e.clientX, e.clientY];
          this.touched = performance.now();
          return this.wake();
        }
        if (!hands.has(e.pointerId) || !this.state.above) return;
        hands.set(e.pointerId, [e.clientX, e.clientY]);
        const at = middle();
        if (!moved) {
          if (hands.size < 2 && Math.hypot(at[0] - from[0], at[1] - from[1]) < SLIP) return;
          moved = true;
          this.letGo();
          this.headed = -1;
          for (const id of hands.keys()) road.setPointerCapture(id);
          road.setAttribute("data-dragged", "");
          grip();
        }
        if (apart) this.closer = clamp((closer * width()) / apart, 1, this.closest());
        if (on) this.hold(on, ...at);
        const now = this.middle();
        trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { t: e.timeStamp, x: now.x, z: now.z }];
        this.touched = performance.now();
        this.wake();
      },
      { signal, passive: true },
    );
    road.addEventListener("pointerup", done, { signal });
    road.addEventListener("pointercancel", done, { signal });
    // the end of a drag isn't a tap on whatever is there
    road.addEventListener(
      "click",
      (e) => {
        if (!moved || !this.state.above) return;
        moved = false;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      },
      { signal, capture: true },
    );
  }

  private readonly frame = (now: number) => {
    const p = this.parts;
    if (!p) {
      this.running = false;
      return;
    }
    if (this.view && !this.asked) return this.live(now, this.view);
    this.asked = false;
    this.view = null;
    const { w, h, at } = this;
    const { tall, lost } = this.state;
    const still = this.calm?.matches ?? false;
    // never zero: two frames can share a timestamp, and the speed is divided by this
    const dt = this.before ? clamp((now - this.before) / 1000, 0.001, 0.05) : 0.016;
    if (this.before) this.keepUp(now - this.before);
    this.before = now;

    const looking = this.world ? this.lookOn(now, dt, still) : false;
    const target = this.goal ?? p.road.scrollLeft * this.pace;
    const was = this.cur;
    this.cur = still ? target : mix(this.cur, target, 1 - Math.exp(-dt * 10));
    if (Math.abs(target - this.cur) < 0.6) this.cur = target;
    const { cur } = this;
    this.speed = mix(this.speed, (cur - was) / dt / w, 1 - Math.exp(-dt * 12));
    if (Math.abs(this.speed) < 0.002) this.speed = 0;
    const { speed } = this;

    const want = this.preview ?? hourInCalamba();
    this.hour = still || Math.abs(want - this.hour) < 0.01 ? want : mix(this.hour, want, 1 - Math.exp(-dt * 9));
    const light = document.documentElement.dataset;
    const phase = phaseOf(this.hour);
    if (light.t !== phase) light.t = phase;

    // which two stops are we between?
    let i = 0;
    while (i < LAST - 1 && cur >= at[i + 1]) i++;
    // Coming down somewhere far off, it flies there first.
    const { above } = this.state;
    const off = above || this.headed < 0 ? 0 : (Math.abs(at[this.headed] - cur) * this.need) / w;
    const top = above ? 1 : clamp((off - 45) / 60);
    this.up = still ? (above ? 1 : 0) : toward(this.up, top, dt / RISE);
    const high = above || this.up > 0.3;
    p.root.toggleAttribute("data-boat", this.state.boat);
    if (p.root.hasAttribute("data-above") !== high) {
      p.root.toggleAttribute("data-above", high);
      // Ag's card is put up again on the way in
      this.said = "";
    }
    if (!high) this.slide();
    if (document.activeElement !== p.slider || Math.abs(Number(p.slider.value) - cur) > 2) p.slider.value = String(cur);
    // on the bar itself: on the town, every element in it would have to check its styles again
    if (tall) p.slider.closest<HTMLElement>(".road-bar")!.style.setProperty("--done", (cur / at[LAST]).toFixed(4));
    const near = this.here();
    this.set({ near: IDS[near] });
    if (this.state.parked && Math.abs(at[IDS.indexOf(this.state.parked)] - cur) > w * 0.3) this.set({ parked: null });

    let busy = false;
    if (this.world) {
      const shot = this.rise(this.shot(i, clamp((cur - at[i]) / (at[i + 1] - at[i]))));
      const ride = this.ride(dt);
      const jeepAt = lost ? -14 : shot.jeepAt;
      const popped = now - this.poppedAt;
      const popping = popped >= 0 && popped < POP;
      const nap = phase === "night" ? NIGHT_NAP : DAY_NAP;
      const asleep = cur === target && !speed && !lost && !this.covers.size && now - this.touched > nap;
      if (asleep !== this.asleep) {
        this.asleep = asleep;
        if (!asleep) this.wokeAt = now;
        // it only snores for somebody it knows
        else if (this.pets.length || this.meals.length) play("snore");
      }
      const rice = now - this.riceAt < FALL ? (now - this.riceAt) / FALL : null;
      const mood = rice !== null ? "happy" : now < this.moodUntil ? this.mood : null;
      const left = (this.moodUntil - now) / 60;
      const view: Shot = {
        ...shot,
        ...(lost && { x: CLOSED, need: this.need, ...LOST[tall ? "tall" : "wide"] }),
        time: this.hour,
        dpr: Math.min(devicePixelRatio || 1, [tall ? 2 : 1.75, 1.25, 1][this.plainer]),
        moving: cur !== target || Boolean(speed) || this.up !== top || looking || p.road.hasAttribute("data-dragged"),
        jeepAt,
        spin: (shot.x + jeepAt) / 0.754 + ride.t * 90,
        onMap: ride,
        mood: mood ?? (speed > 1.8 ? "down" : speed < -1.8 ? "up" : asleep ? "sleep" : "hello"),
        rice,
        squash:
          clamp(1 + speed * 0.1, 0.72, 1.32) *
          (still
            ? 1
            : mood === "happy"
              ? 1 + Math.sin(left) * 0.07
              : mood === "fed"
                ? 1 - Math.abs(Math.sin(left)) * 0.08
                : 1) *
          (popping ? 1 + Math.sin(popped / 62) * 0.3 * Math.exp(-popped / 230) : 1),
        bump: speed && !still ? Math.abs(Math.sin(cur / 60)) * 0.05 * clamp(Math.abs(speed)) : 0,
        lean: still ? 0 : clamp(speed * 0.012, -0.04, 0.04),
        still,
        paused: this.quiet(),
        sea: this.water,
        aboard: ease(this.aboard),
      };
      this.world.render(view);
      this.view = view;
      if (high) this.point(near);
      else {
        this.follow();
        this.speak(now, near, cur === target && !speed && !this.up);
      }
      if (!this.state.ready) {
        this.set({ ready: true });
        // it only starts to grow once there's somebody to see it
        this.setCity(this.city);
      }
      busy = this.world.busy() || Boolean(ride.moving) || now - this.poppedAt < POP;
    }

    const changing = Math.abs(want - this.hour) > 0.004;
    if (
      cur !== target ||
      speed ||
      changing ||
      now < this.lineUntil ||
      now < this.moodUntil ||
      busy ||
      this.up !== top ||
      looking
    ) {
      this.view = null;
      requestAnimationFrame(this.frame);
    } else if (this.view && !this.quiet()) this.later(now);
    else this.running = false;
  };

  /** Whether nobody would see the town move by itself, or would rather it didn't. */
  private quiet() {
    // on a wide screen the chat is a panel at the side
    const covered = [...this.covers].some((who) => who !== "chat" || this.state.tall);
    return covered || performance.now() < this.tired || document.hidden || (this.calm?.matches ?? false);
  }

  /** How long to wait between frames that only the town itself is moving in. */
  private every() {
    const few =
      this.state.tall || (this.up && !this.state.boat) || this.plainer || performance.now() - this.touched > WHILE;
    return IDLE[few ? 1 : 0];
  }

  /**
   * Comes back for the next of them. A phone sleeps in between: being woken for every frame only to skip most of
   * them costs it nearly as much as drawing. A computer's timers are too coarse for that.
   */
  private later(now: number) {
    this.drawn = now;
    const ask = () => {
      this.next = undefined;
      requestAnimationFrame(this.frame);
    };
    if (this.state.tall) this.next = setTimeout(ask, this.every() - 12);
    else ask();
  }

  /** One more frame of the same view, for what moves in the town by itself. The words stay as they are. */
  private live(now: number, view: Shot) {
    if (!this.world || this.quiet()) {
      this.running = false;
      return;
    }
    const wait = now - this.drawn;
    // a screen is ready every 7 to 17 ms, so nearly time is as close as it gets
    if (wait < this.every() - 5) {
      requestAnimationFrame(this.frame);
      return;
    }
    this.keepUp(wait > this.every() * 1.4 ? 30 : 16, 1);
    // the wait since the last one isn't a slow frame, or time to move the camera by
    this.before = 0;
    this.world.render(view, true);
    this.later(now);
  }

  /** A computer that can't keep up gets a picture with fewer pixels, in two steps, and stays with it. */
  private keepUp(ms: number, ease = 0.25) {
    // one long pause is something loading, so only a run of slow frames counts
    this.late = ms > 26 && ms < 250 ? this.late + 1 : Math.max(0, this.late - ease);
    if (this.late < 14) return;
    this.late = 0;
    if (this.plainer < 2) this.plainer++;
    else if (this.view) this.tired = performance.now() + REST;
  }

  /** Moves each stop's words with the road, and fades them as you leave. */
  private slide() {
    const { w, cur } = this;
    this.sections.forEach((s, n) => {
      const d = this.at[n] - cur;
      // on the way somewhere, the words at the stops in between go by too fast to read, and drawing them is slow
      const passing = this.headed >= 0 && n !== this.headed && n !== this.from;
      const far = passing || Math.abs(d) > w * 1.05;
      if (s.hasAttribute("data-off") !== far) s.toggleAttribute("data-off", far);
      if (far) {
        s.removeAttribute("data-there");
        return;
      }
      const lies = s.classList.contains("still");
      const beside = lies || s.classList.contains("at-panel");
      const o = !n
        ? 1
        : beside
          ? clamp(2.05 - Math.abs(d) / (this.gap[n] * 0.33))
          : clamp(1.6 - Math.abs(d) / (this.gap[n] * 0.27));
      if (!lies) s.style.transform = `translate3d(${d}px,0,0)`;
      s.style.opacity = String(o);
      s.toggleAttribute("data-there", o > 0.5);
    });
  }

  private readonly sizes = new WeakMap<HTMLElement, Point>();
  /** How big a sign is, measured once: it only changes when you go in closer, or it's the one you're reading about. */
  private sizeOf(s: HTMLElement) {
    let size = this.sizes.get(s);
    if (!size?.[0]) this.sizes.set(s, (size = [s.offsetWidth, s.offsetHeight]));
    return size;
  }

  /** Holds each barangay's sign over its arch, seen from above, and close in, each building's name over it. */
  private point(near: number) {
    if (!this.state.above) return;
    // React puts them up a moment after the camera sets off, and more once the rest of Calamba is there
    this.signs = [
      ...(this.shelf?.isConnected ? this.shelf : this.parts!.view).querySelectorAll<HTMLElement>("[data-over]"),
    ];
    this.shelf = this.signs[0]?.parentElement ?? null;
    const { w, h } = this;
    const here = stopAt(IDS[near])?.brgy?.id ?? HERO;
    const { boat } = this.state;
    const close = boat || w / this.seen() > NEAR[this.state.tall ? "tall" : "wide"];
    const taken: DOMRect[] = [];
    if (this.shelf && this.shelf.hasAttribute("data-near") !== close) {
      // from far off, a place worth seeing only has its name up
      this.shelf.toggleAttribute("data-near", close);
      for (const s of this.signs) if (s.dataset.sight) this.sizes.delete(s);
    }
    // the one you're reading about first, so its name is never the one that has no room
    const { picked } = this.state;
    for (const s of [...this.signs].sort(
      (a, b) => Number(b.dataset.over === picked) - Number(a.dataset.over === picked),
    )) {
      const { over: id, up, sight } = s.dataset;
      if (s.hasAttribute("data-picked") !== (id === picked)) {
        s.toggleAttribute("data-picked", id === picked);
        this.sizes.delete(s);
      }
      // the ones with an `up` are the names of single buildings
      const [x, y, far] = up ? this.world!.spotAt(id!, Number(up), 0, w, h) : this.world!.signAt(id!, w, h);
      let out = x < -60 || x > w + 60 || (boat && (id === "bangka" || far > (up ? 175 : sight ? 780 : 380)));
      if (up || sight || boat) {
        const [wide, high] = this.sizeOf(s);
        const box = new DOMRect(x - wide / 2, y - high, wide, high);
        const covered = taken.some(
          (b) => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top,
        );
        out ||= (Boolean(up) && !close) || y - high < 74 || y > h || covered;
        if (!out) taken.push(box);
      } else if (!out) {
        const [wide, high] = this.sizeOf(s);
        taken.push(new DOMRect(x - wide / 2, y - high, wide, high));
      }
      s.toggleAttribute("data-out", out);
      s.toggleAttribute("data-here", id === here);
      // one that's out of sight waits in the middle, so that focusing it doesn't scroll the page
      s.style.transform = `translate(${(out ? w / 2 : x).toFixed(1)}px,${(out ? h / 2 : y).toFixed(1)}px) translate(-50%,-100%)`;
    }
  }

  /** Keeps the words that lie on things on those things, and the signs above theirs. */
  private follow() {
    const { w, h } = this;
    const world = this.world!;
    for (const { el, at, size } of this.pins) {
      if (size && !this.sections[at].hasAttribute("data-off")) {
        el.style.transform = over(...size, world.pinAt(el.dataset.pin!, w, h));
      }
    }
    for (const { el, at } of this.spots) {
      if (this.sections[at].hasAttribute("data-off")) continue;
      if (this.state.tall && el.closest(".machines")) {
        // no room for tags on a phone: there they're a list of buttons
        el.style.transform = "";
        continue;
      }
      const { spot, up, out } = el.dataset;
      const [left, y] = world.spotAt(spot!, Number(up ?? 0), Number(out ?? 0), w, h);
      // A stop's words slide with the road. A sign among them stays on its thing.
      const x = this.sections[at].classList.contains("still") ? left : left - (this.at[at] - this.cur);
      const above = el.classList.contains("over") ? "-100%" : "0";
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${above})`;
    }
  }

  /** Ag's button and speech bubble, over Ag. */
  private speak(now: number, near: number, still: boolean) {
    const { ag, bubble } = this.parts!;
    const { w, h, speed } = this;
    const { tall, lost } = this.state;
    const [x, y] = this.world!.agAt(w, h);
    ag.style.transform = `translate(${x}px,${y + 38}px)`;
    if (Math.abs(speed) > 2.4 && now > this.lineUntil) this.say(speed > 0 ? "Wheee!" : "Backing up!", { ms: 700 });
    // Between stops it only calls out. At one it's your guide, and stays up as long as you're there.
    const { route } = this.state;
    const told = still && !lost && !tall ? tourOf(IDS[near], route) : null;
    const talking = now < this.lineUntil;
    const line = talking ? this.line : lost ? "Wrong way!" : told && this.asleep ? "Zzz…" : (told?.line ?? "");
    const guide = line && (!talking || this.aboutAg) ? told : null;
    const words = bubble.querySelector(".ag-line")!;
    const ask = bubble.querySelector(".ag-ask")!;
    // at the end of a route the card has what you came for on it, instead of a question
    if (guide) bubble.toggleAttribute("data-end", endsAt(route, IDS[near]));
    if (line && this.said && guide && ask.textContent === guide.ask) {
      // the same card with other words on it, so it stays where it is under your finger
      if (this.said !== line) words.textContent = this.said = line;
    } else if (line && (this.said !== line || bubble.hasAttribute("data-guide") !== Boolean(guide))) {
      this.said = line;
      words.textContent = line;
      ask.textContent = guide?.ask ?? "";
      bubble.toggleAttribute("data-guide", Boolean(guide));
      bubble.style.width = "";
      this.lineBox = [bubble.offsetWidth, bubble.offsetHeight];
      if (guide && !this.calm?.matches) this.poppedAt = now;
      // the last thing it said may be on its way out: this one starts again from nothing
      bubble.removeAttribute("data-up");
      void bubble.offsetWidth;
    }
    if (!line) this.said = "";
    bubble.toggleAttribute("data-up", Boolean(line));
    if (!line) return;

    const [wide, high] = this.lineBox;
    const jeep = this.world!.jeepAt(w, h);
    const arch = this.world!.archAt(w, h);
    // room for Ag's head, which stands out over the top of the card
    const under = this.short || w < 1181 ? 16 : 30;
    const place: Record<Side, [number, number]> = {
      down: [jeep.x - wide * 0.4, jeep.y + under],
      under: [jeep.x - 34, jeep.y + under],
      ahead: [jeep.front + 18, jeep.y - high * 0.8],
      behind: [jeep.back - wide - 18, jeep.y - high],
      back: [x - wide + 34, y - high - 16],
      up: [x - 18, y - high - 16],
      arch: [arch.x - wide / 2, arch.y - high * 0.5],
    };
    // the sheet under the map is taller at the steps with more to say
    const sheet = this.sections[near].querySelector(".legend")?.getBoundingClientRect().top || h;
    const at = (side: Side) => {
      const [left, top] = place[side];
      return [clamp(left, 12, Math.max(12, w - wide - 22)), clamp(top, 82, Math.min(h - 74, sheet + 12) - high)];
    };
    // Its own spot at this stop, or wherever else round the jeepney is clear of the words on this screen.
    const spot = `${guide?.ask ?? line} ${w} ${h} ${wide} ${high}`;
    if (this.spot !== spot) {
      this.spot = spot;
      this.side = guide?.side ?? "up";
      if (guide) {
        const taken = [...this.sections[near].querySelectorAll(WORDS)].map((el) => el.getBoundingClientRect());
        taken.push(arch.sign);
        // the name on the hill is as wide as this, and higher up the more there is to read under it
        if (!near) taken.push(new DOMRect(w * 0.14, h * (0.31 - this.lift[0]), w * 0.67, h * 0.26));
        const clock = document.getElementById("clock");
        if (!near && clock && getComputedStyle(clock).visibility === "visible")
          taken.push(clock.getBoundingClientRect());
        // the whole of the map, not only the flags on it
        const map = [...this.sections[near].querySelectorAll(".flags li, .map-print")].map((el) =>
          el.getBoundingClientRect(),
        );
        if (map.length) {
          const l = Math.min(...map.map((r) => r.left));
          const t = Math.min(...map.map((r) => r.top));
          const right = Math.max(...map.map((r) => r.right));
          taken.push(new DOMRect(l, t, right - l, Math.max(...map.map((r) => r.bottom)) - t));
        } else {
          // on the map the jeepney may still be on its way in through the arch, and won't stay there
          taken.push(new DOMRect(jeep.back, y, jeep.front - jeep.back, jeep.y - y));
        }
        const covered = (side: Side) => {
          const [left, top] = at(side);
          return taken.reduce((sum, r) => {
            const across = Math.min(left + wide, r.right) - Math.max(left, r.left);
            const down = Math.min(top + high, r.bottom) - Math.max(top, r.top);
            return sum + Math.max(0, across) * Math.max(0, down);
          }, 0);
        };
        const sides = [guide.side, ...(Object.keys(place) as Side[])];
        this.side = sides.reduce((best, side) => (covered(side) < covered(best) ? side : best));
      }
      bubble.dataset.side = this.side;
    }
    const [left, top] = at(this.side);
    bubble.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`;
    // where the tail is: always at the one it's coming from, however far the card had to move
    const from = this.side === "arch" ? arch.x : this.side === "down" || this.side === "under" ? jeep.x : x;
    bubble.style.setProperty("--tail", `${clamp(from - left, 14, wide - 14).toFixed(0)}px`);
  }
}
