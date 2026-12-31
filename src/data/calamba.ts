import { didIn } from "@/data/career";
import type { PlaceInfo } from "@/data/places";
import { DATA } from "@/data/resume";
import { HERO, HOME, projectHref, PROJECTS } from "@/town/road";

/**
 * Calamba past the road, for whoever looks at the town from above or takes the
 * bangka out: the real places you can see from there, the fish in the lake,
 * and the notes that turn up in bottles. There's no 3D in here.
 */
export type Landmark = PlaceInfo & {
  /** Where it is, and how much of the view it needs to fit. */
  at: [x: number, z: number];
  across: number;
  /** What Ag says as you sail by. */
  spotted: string;
};

const map = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

const SEEN: (Pick<Landmark, "id" | "label" | "holds" | "at" | "across" | "spotted"> & { told: string; q: string })[] = [
  {
    id: "claypot",
    label: "The giant banga",
    holds: "How Calamba got its name",
    at: [HOME - 8, -11],
    across: 46,
    spotted: "That’s the giant banga. My big cousin.",
    told: "They say two Spaniards once asked a woman here what this place was called. She thought they meant what she was carrying, a stove and a water jar, so she said “kalan at banga”. That turned into Calamba.\n\nThis banga is in the city plaza, and it has the names of the barangays on it. I’m a banga too, so we’re family.",
    q: "Calamba Claypot, Calamba, Laguna",
  },
  {
    id: "shrine",
    label: "Rizal Shrine",
    holds: "Where Rizal was born",
    at: [HOME + 13.4, -14],
    across: 46,
    spotted: "That’s the Rizal Shrine, where Rizal was born.",
    told: "José Rizal was born here on June 19, 1861. The first house is gone. This one was built on the same spot, mostly with money from schoolchildren, and it opened on his birthday in 1950.\n\nIt’s a museum now. The old well beside it is one of the few things left from the first house.",
    q: "Rizal Shrine, Calamba, Laguna",
  },
  {
    id: "lake",
    label: "Laguna de Bay",
    holds: "Tilapia, bangus, kanduli",
    at: [-84, 12],
    across: 120,
    spotted: "",
    told: "The biggest lake in the Philippines, and a shallow one: about 2.8 metres deep on average.\n\nTilapia, bangus and kanduli all live in it. The bamboo rings are fish pens. Take the bangka out and see what bites.",
    q: "Laguna de Bay",
  },
  {
    id: "pansol",
    label: "Pansol",
    holds: "Hot springs",
    at: [-206, -22],
    across: 84,
    spotted: "That’s Pansol. Those pools are warm.",
    told: "A barangay at the foot of Makiling, full of hot spring resorts. The water comes out of the mountain already warm, so nobody has to heat the pools.",
    q: "Pansol, Calamba, Laguna",
  },
  {
    id: "makiling",
    label: "Mt. Makiling",
    holds: "Home of Maria Makiling",
    at: [-268, -92],
    across: 190,
    spotted: "That’s Mt. Makiling, with a cloud for a hat.",
    told: "An old volcano, about 1,090 metres high, that Laguna shares with Batangas. Nobody has a record of it ever erupting.\n\nIts forest is an ASEAN Heritage Park. In the stories, Maria Makiling lives up there and looks after it.",
    q: "Mount Makiling",
  },
];

export const LANDMARKS: Landmark[] = SEEN.map(({ told, q, ...seen }) => ({
  ...seen,
  color: "#7a4826",
  // the two on the plaza are at a stop of their own, and the rest are nearest the start of the road
  stop: seen.at[0] > 0 ? "home" : HERO,
  href: map(q),
  title: seen.label,
  lead: told,
  told: true,
  parts: [],
}));

// ── In the lake ────────────────────────────────────────────────────────────
export type Fish = "tilapia" | "bangus" | "kanduli";
export type Catch = Fish | "bottle";

/** What's in there, how often it bites, and what Ag has to say about it. */
export const FISH: Record<Fish, { name: string; often: number; says: string[] }> = {
  tilapia: {
    name: "Tilapia",
    often: 0.45,
    says: ["Tilapia! Straight to the grill.", "Another tilapia. Fry this one."],
  },
  bangus: {
    name: "Bangus",
    often: 0.33,
    says: ["Bangus! Mind the bones.", "Bangus again. Breakfast is sorted."],
  },
  kanduli: {
    name: "Kanduli",
    often: 0.22,
    says: ["Kanduli! A catfish, good in sinigang.", "Another kanduli. Mind the whiskers."],
  },
};
export const KINDS = Object.keys(FISH) as Fish[];

/** A note in a bottle: something true about Ace, and where to read more. */
export type Note = { text: string; label: string; href: string };

const did = DATA.work.flatMap((job) => didIn(job));
export const NOTES: Note[] = [
  // what each project changed if that's written down, and what it is if not
  ...PROJECTS.map((p) => ({
    text:
      did.find((d) => d.project === p.title)?.headline ?? `${p.title}: ${p.line[0].toLowerCase()}${p.line.slice(1)}`,
    label: "See the project",
    href: projectHref(p.title),
  })),
  { text: "I’m open to full-time and contract work", label: "Write to me", href: "/#contact" },
].map((n) => ({ ...n, text: n.text.replace(/\.$/, "") }));
