import { DATA } from "@/data/resume";

/**
 * The road through town: where everything stands, in order, with no 3D in it,
 * so the page can use it without loading three.js.
 *
 * Every section of the site is a barangay on the same road. The ones with a
 * `page` have their own address and open on their welcome arch; the others
 * live at `/#id`. Those, and the roadmap, keep their arch beside their first stop.
 */

/** Which building each project gets. A new project needs a name here and a lot in places.ts. */
export const PROJECT_AT = {
  school: "Online Admission System",
  records: "Student Information System",
  study: "Marginalia",
  carinderia: "Diabetes Meal Assistant",
  store: "HAPI Online Store",
  sign: "HFSE Web Properties",
  tower: "Fathom AI MCP Server",
  hiring: "Recruitment Process Automation",
} as const;

export type ProjectId = keyof typeof PROJECT_AT;
export const PROJECT_IDS = Object.keys(PROJECT_AT) as ProjectId[];
export type Project = (typeof DATA.projects)[number];

const homeless = DATA.projects.filter((p) => !Object.values<string>(PROJECT_AT).includes(p.title));
if (homeless.length || DATA.projects.length !== PROJECT_IDS.length) {
  throw new Error(
    `Give every project a building in src/town/road.ts. Check: ${homeless.map((p) => p.title).join(", ")}`,
  );
}

export const projectAt = (id: ProjectId): Project => DATA.projects.find((p) => p.title === PROJECT_AT[id])!;
export const isProject = (id: string): id is ProjectId => id in PROJECT_AT;

/** How many milestones the roadmap has to fit. */
export const MILESTONES = DATA.journey.length;

/** `/projects#online-admission-system` */
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** panel: words beside the building. note: words on the lake, under it. arch: the way into a barangay. */
export type Kind = "panel" | "note" | "arch";

export type Barangay = {
  id: string;
  label: string;
  color: string;
  /** Its own page, if it has one. */
  page?: string;
  /** Where its arch stands. */
  arch: number;
  stops: string[];
};

export type Stop = {
  id: string;
  /** How far along the road. */
  x: number;
  /** How far back from the road; set when the world is built. */
  z: number;
  kind: Kind;
  /** Half the room it takes up beside the road. */
  r: number;
  brgy?: Barangay;
  /** What it's called, for screen readers and the road bar. */
  name: string;
  /** Its address. */
  href: string;
};

type Plan = Omit<Barangay, "arch"> & {
  /** Its stops have their words on the lake. */
  note?: boolean;
  /** One stop is the whole of it, arch and all. */
  whole?: boolean;
};

const PLAN: Plan[] = [
  { id: "projects", label: "Projects", color: "#d23a2a", page: "/projects", stops: PROJECT_IDS },
  { id: "experience", label: "Experience", color: "#2352c9", stops: ["office"] },
  { id: "recognition", label: "Recognition", color: "#c97a12", stops: ["awards"] },
  { id: "approach", label: "Approach", color: "#1f827b", stops: ["w0"] },
  {
    id: "stacks",
    label: "Stacks",
    color: "#6b45b8",
    page: "/tech-stacks",
    note: true,
    stops: ["talyer", "m0", "m1", "m2"],
  },
  { id: "certifications", label: "Certifications", color: "#27803f", stops: ["line"] },
  { id: "education", label: "Education", color: "#2f69bd", stops: ["campus"] },
  { id: "journey", label: "Journey", color: "#b94a26", page: "/journey", stops: ["roadmap"], whole: true },
  { id: "blog", label: "Blog", color: "#1b6480", page: "/blog", stops: ["news"] },
  { id: "contact", label: "Contact", color: "#d23a2a", stops: ["lot", "shed"] },
];

/** The big ones need more road: how far on they stand, how far before them their arch is, and how wide they are. */
export const ROOM: Record<string, [on: number, arch: number, r: number]> = {
  roadmap: [92, 36, 28],
  w0: [70, -1, 19],
  talyer: [60, 0, 33],
};

/** Where the plaza is, the first stop after the name on the hill. */
export const HOME = 82;

const NAMES: Record<string, string> = {
  office: "Experience",
  roadmap: "Journey",
  w0: "Approach",
  talyer: "What I do",
  news: "Blog posts",
  lot: "Contact",
  shed: "Schedule a call",
};

/** The addresses that aren't just the barangay's own. */
const HREFS: Record<string, string> = {
  roadmap: "/journey",
  talyer: "/tech-stacks#what-i-do",
  m0: "/tech-stacks#frontend",
  m1: "/tech-stacks#ai-and-automation",
  m2: "/tech-stacks#cloud-and-testing",
  news: "/blog#posts",
  shed: "/schedule",
};

function build() {
  const stops: Stop[] = [{ id: "home", x: HOME, z: 0, kind: "panel", r: 13, name: "Calamba", href: "/#about" }];
  const barangays: Barangay[] = [];
  let x = HOME;
  for (const { note, whole, ...plan } of PLAN) {
    const brgy: Barangay = { ...plan, arch: 0 };
    barangays.push(brgy);
    if (brgy.page && !whole) {
      x += brgy.id === "projects" ? 62 : 50;
      brgy.arch = x;
      stops.push({ id: `arch-${brgy.id}`, x, z: 0, kind: "arch", brgy, r: 9, name: brgy.label, href: brgy.page });
    }
    brgy.stops.forEach((id, i) => {
      const onLake = Boolean(note) && id !== "talyer";
      const stall = id[0] === "m";
      const prev = stops[stops.length - 1];
      if (i) x += onLake && prev.kind === "note" ? (stall ? 31 : 28) : prev.id === "talyer" ? 70 : 46;
      else x += ROOM[id]?.[0] ?? (brgy.page ? 42 : 60);
      if (!i && (!brgy.page || whole)) brgy.arch = x - (ROOM[id]?.[1] ?? 13);
      stops.push({
        id,
        x,
        z: 0,
        kind: onLake ? "note" : "panel",
        brgy,
        r: ROOM[id]?.[2] ?? (stall ? 15 : onLake ? 10 : ["office", "line", "awards", "campus"].includes(id) ? 17 : 13),
        name: isProject(id) ? PROJECT_AT[id] : (NAMES[id] ?? (stall ? "Tools" : brgy.label)),
        href: isProject(id) ? `/projects#${slug(PROJECT_AT[id])}` : (HREFS[id] ?? `/#${brgy.id}`),
      });
    });
  }
  return { stops, barangays };
}

const road = build();
export const STOPS = road.stops;
export const BARANGAYS = road.barangays;

/** Where the ground begins and ends. */
export const X0 = -170;
export const X1 = STOPS[STOPS.length - 1].x + 130;
/** Where the road runs out, for an address that doesn't exist. */
export const CLOSED = X1 - 45;

/** The name on the hill, before the first stop. */
export const HERO = "hero";

export const stopAt = (id: string) => STOPS.find((s) => s.id === id);
export const hrefOf = (id: string) => (id === HERO ? "/" : (stopAt(id)?.href ?? "/"));

/** Section links from before the redesign, so old links still land. */
const OLD: Record<string, string> = {
  "/#projects": "arch-projects",
  "/#capabilities": "talyer",
  "/#blog": "news",
  "/#contact-cta": "lot",
};

/** Which stop an address is, or null if it isn't on the road. */
export function stopFor(pathname: string, hash = ""): string | null {
  const path = pathname.replace(/\/$/, "") || "/";
  const full = path + (hash.length > 1 ? hash : "");
  if (full === "/") return HERO;
  const exact = STOPS.find((s) => s.href === full)?.id ?? OLD[full];
  if (exact) return exact;
  if (path.startsWith("/blog/")) return "news";
  return path === "/" ? HERO : (STOPS.find((s) => s.href === path)?.id ?? null);
}
