import { DATA } from "@/data/resume";
import { HERO } from "./road";
import { type RouteId, routeOf } from "./routes";

/** Where Ag's card goes: over Ag, leaning on or back; under the jeepney; off either end of it; or under the arch. */
export type Side = "up" | "back" | "down" | "under" | "ahead" | "behind" | "arch";

/** What Ag says at a stop, and the question it offers to answer there. */
export type Told = { line: string; ask: string; side: Side };

const TOUR: Record<string, Told> = {
  [HERO]: { line: "I’m Ag, your guide. Pick a sign, or just scroll.", ask: "Who is Ace?", side: "down" },
  home: { line: "This is Calamba, Ace’s hometown.", ask: "What does Ace do?", side: "ahead" },
  cinema: {
    line: `${DATA.projects.length} projects, all showing now.`,
    ask: "Which project should I see first?",
    side: "down",
  },
  office: { line: "Tap a building for more.", ask: "What does Ace do now?", side: "down" },
  awards: { line: "Both of these came from work.", ask: "What did Ace win these for?", side: "down" },
  w0: { line: "This is how Ace works.", ask: "How does Ace start a project?", side: "down" },
  store: { line: "Tap a tool to see where Ace used it.", ask: "What’s Ace’s main stack?", side: "down" },
  talyer: { line: "Tap a machine and watch it work.", ask: "What can Ace build?", side: "down" },
  line: { line: "You can check every one of these.", ask: "Which certificates does Ace have?", side: "down" },
  campus: { line: "Where Ace studied.", ask: "What did Ace study?", side: "down" },
  roadmap: {
    line: `${DATA.journey.length} stops, and still driving.`,
    ask: "How did Ace start?",
    side: "arch",
  },
  "arch-blog": { line: "The newsstand is just ahead.", ask: "What does Ace write about?", side: "back" },
  news: { line: "Ace writes up what got built, and how.", ask: "Which post should I read first?", side: "down" },
  lot: { line: "Drop Ace a letter here.", ask: "Is Ace open to new work?", side: "down" },
};

/** Ag's part of the tour at a stop, said for whoever the route on the jeepney is for. */
export function tourOf(id: string, route: RouteId | null = null): Told | null {
  const told = TOUR[id];
  if (!told) return null;
  const { line = told.line, ask = told.ask } = routeOf(route)?.stops.find((s) => s.id === id) ?? {};
  return { line, ask, side: told.side };
}
