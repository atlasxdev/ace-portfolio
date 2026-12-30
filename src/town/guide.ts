import { DATA } from "@/data/resume";
import { HERO, isProject, PROJECT_AT, stopAt } from "./road";

/** Where Ag's card goes: over Ag, leaning on or back; under the jeepney; off either end of it; or under the arch. */
export type Side = "up" | "back" | "down" | "ahead" | "behind" | "arch";

/** What Ag says at a stop, and the question it offers to answer there. */
export type Told = { line: string; ask: string; side: Side };

const TOUR: Record<string, Told> = {
  [HERO]: { line: "I’m Ag, your guide. Scroll and I’ll drive.", ask: "Who is Ace?", side: "down" },
  home: { line: "This is Calamba, Ace’s hometown.", ask: "What does Ace do?", side: "ahead" },
  "arch-projects": {
    line: `${DATA.projects.length} projects, a building each.`,
    ask: "Which project should I see first?",
    side: "behind",
  },
  office: { line: "The jobs Ace has had so far.", ask: "What does Ace do at VizServe?", side: "down" },
  awards: { line: "Both of these came from work.", ask: "What did Ace win these for?", side: "down" },
  w0: { line: "This is how Ace works.", ask: "How does Ace start a project?", side: "down" },
  "arch-stacks": { line: "Every tool Ace builds with.", ask: "What’s Ace’s main stack?", side: "back" },
  talyer: { line: "Need any of these done?", ask: "What can Ace help me with?", side: "down" },
  line: { line: "You can check every one of these.", ask: "Which certificates does Ace have?", side: "down" },
  campus: { line: "Where Ace studied.", ask: "What did Ace study?", side: "down" },
  roadmap: {
    line: `${DATA.journey.length} stops, from Hello, World! to now.`,
    ask: "How did Ace get into coding?",
    side: "arch",
  },
  "arch-blog": { line: "The newsstand is just ahead.", ask: "What does Ace write about?", side: "back" },
  news: { line: "Ace writes up what got built, and how.", ask: "Which post should I read first?", side: "down" },
  lot: { line: "Drop Ace a letter here.", ask: "Is Ace open to new work?", side: "down" },
  shed: { line: "Fifteen minutes with Ace, on a call.", ask: "What should I ask Ace?", side: "down" },
};
const STALLS: Told = { line: "One stall for each kind of tool.", ask: "What is Ace strongest at?", side: "back" };

/** Ag's part of the tour at a stop. */
export function tourOf(id: string): Told | null {
  if (TOUR[id]) return TOUR[id];
  if (isProject(id))
    return { line: "I know this one well.", ask: `How did Ace build ${PROJECT_AT[id]}?`, side: "down" };
  return stopAt(id)?.brgy?.id === "stacks" ? STALLS : null;
}
