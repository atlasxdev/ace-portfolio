import type { Told } from "./guide";
import { HERO, STOPS, stopAt } from "./road";

/**
 * The jeepney's routes: one for each kind of visitor, picked on the first
 * screen by its signboard. A route is only some of the stops on the road, in
 * the order the road has them, and all of them end at Contact, where Ag hands
 * over what that visitor came for (see components/town/signs.tsx).
 */
export type RouteId = "hiring" | "build" | "code" | "look";

/** What a signboard is painted in, on the page and on the jeepney alike. */
export type Paint = { board: string; lit: string; letters: string; shade: string; words: string };

export type Route = {
  id: RouteId;
  /** What's on the signboard, and the same on the jeepney's side, in lines. */
  sign: string;
  side: string[];
  via: string;
  paint: Paint;
  /** What Ag says to this visitor at each stop, and what it offers to answer. No words means the same as everyone gets. */
  stops: ({ id: string } & Partial<Pick<Told, "line" | "ask">>)[];
};

const RED: Paint = { board: "#c62d1f", lit: "#d63a2b", letters: "#ffd15c", shade: "#71120a", words: "#ffffff" };
const YELLOW: Paint = { board: "#ffc22e", lit: "#ffd15c", letters: "#a31c10", shade: "#ffffff", words: "#0d2f3a" };
const BLUE: Paint = { board: "#1f4fbf", lit: "#2b5fd6", letters: "#ffffff", shade: "#0a2263", words: "#ffffff" };
const GREEN: Paint = { board: "#1c6b3c", lit: "#247a46", letters: "#fff3d6", shade: "#082e18", words: "#ffffff" };

export const ROUTES: Route[] = [
  {
    id: "hiring",
    sign: "Hiring",
    side: ["Hiring"],
    via: "Experience, awards, resume",
    paint: RED,
    stops: [
      {
        id: "office",
        line: "Tap a building to see what Ace built.",
        ask: "What has Ace built at work?",
      },
      { id: "awards", line: "Both are from work, for systems Ace built." },
      { id: "line", line: "You can verify every one of these yourself." },
      { id: "lot", line: "That’s the short version. Take the resume with you.", ask: "Is Ace open to new work?" },
    ],
  },
  {
    id: "build",
    sign: "Need something built",
    side: ["Need something", "built"],
    via: "Projects, approach, a call",
    paint: YELLOW,
    stops: [
      {
        id: "cinema",
        line: "Things Ace has built. Press a poster to see one.",
        ask: "Which project is closest to what I need?",
      },
      { id: "w0", line: "This is how your project would go, step by step." },
      { id: "talyer", line: "Which of these do you need?", ask: "What can Ace automate?" },
      { id: "lot", line: "Last stop. Tell Ace what you need built.", ask: "How do I start a project with Ace?" },
    ],
  },
  {
    id: "code",
    sign: "Developer",
    side: ["Developer"],
    via: "Projects, stack, blog, code",
    paint: BLUE,
    stops: [
      {
        id: "cinema",
        line: "Press a poster for the stack behind it.",
        ask: "Which project should a developer see first?",
      },
      { id: "store" },
      { id: "news", line: "How Ace built things, and why that way.", ask: "Which post is the most technical?" },
      { id: "lot", line: "Last stop. The code is on GitHub.", ask: "What is Ace’s code like?" },
    ],
  },
  {
    id: "look",
    sign: "Just looking around",
    side: ["Just looking", "around"],
    via: "The whole road",
    paint: GREEN,
    stops: STOPS.map(({ id }) =>
      id === "lot" ? { id, line: "End of the road. Say hi before you go!", ask: "What should I ask Ace?" } : { id },
    ),
  },
];

export const routeOf = (id: RouteId | null) => ROUTES.find((r) => r.id === id) ?? null;

const ALONG = [HERO, ...STOPS.map((s) => s.id)];
const END = ALONG[ALONG.length - 1];

/** Whether the jeepney pulls up here on this route. Without one it pulls up everywhere. */
export const callsAt = (route: RouteId | null, id: string) =>
  id === HERO || (routeOf(route)?.stops.some((s) => s.id === id) ?? true);

/** The next stop on this route from anywhere on the road, or the one before. Null at either end. */
export function nextStop(route: RouteId | null, from: string, by: 1 | -1): string | null {
  for (let i = ALONG.indexOf(from) + by; ALONG[i]; i += by) if (callsAt(route, ALONG[i])) return ALONG[i];
  return null;
}

/** Whether this is where the route ends. */
export const endsAt = (route: RouteId | null, id: string) => route !== null && id === END;

/** What a stop is called on the way: by its barangay, except where that has more than one. */
export const calledAt = (id: string) => (id === HERO ? "Home" : (stopAt(id)?.name ?? ""));
