import { DATA } from "@/data/resume";
import { WIDE } from "@/data/shelves";

/**
 * The road through town: where everything stands, in order, with no 3D in it,
 * so the page can use it without loading three.js.
 *
 * Every section of the site is a barangay on the same road. The ones with a
 * `page` have their own address and open on their welcome arch; the others
 * live at `/#id`. Those, and any that are `whole`, keep their arch beside their first stop.
 */

export type Project = (typeof DATA.projects)[number];

/** What's showing at the cinema: the ones with a film first. */
export const PROJECTS: Project[] = [...DATA.projects].sort(
  (a, b) => Number(Boolean(b.video)) - Number(Boolean(a.video)),
);
/** Two rows of posters, so the cinema gets wider as there's more to show. */
export const POSTERS_ACROSS = Math.max(4, Math.ceil(PROJECTS.length / 2));

/** A still from its film, or a picture of it. */
export const stillOf = (p: Project) => p.video?.poster ?? p.still ?? "";

/** How many milestones the roadmap has to fit. */
export const MILESTONES = DATA.journey.length;

/** `/projects#online-admission-system` */
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Its address, which opens it over the cinema. */
export const projectHref = (title: string) => `/projects#${slug(title)}`;

/** panel: words with the building. arch: the way into a barangay, with its words on the lake. */
export type Kind = "panel" | "arch";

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
  /** Its page opens on its first stop, which has the arch beside it. */
  whole?: boolean;
};

const PLAN: Plan[] = [
  { id: "projects", label: "Projects", color: "#d23a2a", page: "/projects", stops: ["cinema"], whole: true },
  { id: "experience", label: "Experience", color: "#2352c9", stops: ["office"] },
  { id: "recognition", label: "Recognition", color: "#c97a12", stops: ["awards"] },
  { id: "approach", label: "Approach", color: "#1f827b", stops: ["w0"] },
  {
    id: "stacks",
    label: "Stacks",
    color: "#6b45b8",
    page: "/tech-stacks",
    stops: ["store", "talyer"],
    whole: true,
  },
  { id: "certifications", label: "Certifications", color: "#27803f", stops: ["line"] },
  { id: "education", label: "Education", color: "#2f69bd", stops: ["campus"] },
  { id: "journey", label: "Journey", color: "#b94a26", page: "/journey", stops: ["roadmap"], whole: true },
  { id: "blog", label: "Blog", color: "#1b6480", page: "/blog", stops: ["news"] },
  { id: "contact", label: "Contact", color: "#d23a2a", stops: ["lot"], whole: true },
];

/** The big ones need more road: how far on they stand, how far before them their arch is, and how wide they are. */
export const ROOM: Record<string, [on: number, arch: number, r: number]> = {
  cinema: [POSTERS_ACROSS * 6.2 + 62, POSTERS_ACROSS * 6.2 + 11, POSTERS_ACROSS * 6.2 + 5],
  roadmap: [92, 36, 28],
  lot: [84, 27, 24],
  w0: [70, -1, 19],
  store: [WIDE / 2 + 62, WIDE / 2 + 9, WIDE / 2 + 9],
  talyer: [60, 0, 33],
  // the city stands to the right of its arch
  office: [106, 31, 38],
  // clear of the city's last buildings
  awards: [80, 13, 17],
};

/** Where the plaza is, the first stop after the name on the hill. */
export const HOME = 82;

const NAMES: Record<string, string> = {
  cinema: "Projects",
  office: "Experience",
  roadmap: "Journey",
  w0: "Approach",
  store: "Tools",
  talyer: "What I do",
  news: "Blog posts",
  lot: "Contact",
};

/** The addresses that aren't just the barangay's own. */
const HREFS: Record<string, string> = {
  cinema: "/projects",
  roadmap: "/journey",
  talyer: "/tech-stacks#what-i-do",
  store: "/tech-stacks",
  news: "/blog#posts",
  lot: "/#contact",
};

function build() {
  const stops: Stop[] = [{ id: "home", x: HOME, z: 0, kind: "panel", r: 13, name: "Calamba", href: "/#about" }];
  const barangays: Barangay[] = [];
  let x = HOME;
  for (const { whole, ...plan } of PLAN) {
    const brgy: Barangay = { ...plan, arch: 0 };
    barangays.push(brgy);
    if (brgy.page && !whole) {
      x += 50;
      brgy.arch = x;
      stops.push({ id: `arch-${brgy.id}`, x, z: 0, kind: "arch", brgy, r: 9, name: brgy.label, href: brgy.page });
    }
    brgy.stops.forEach((id, i) => {
      if (i) x += stops[stops.length - 1].r + (ROOM[id]?.[2] ?? 13) + 20;
      else x += ROOM[id]?.[0] ?? (brgy.page ? 42 : 60);
      if (!i && (!brgy.page || whole)) brgy.arch = x - (ROOM[id]?.[1] ?? 13);
      stops.push({
        id,
        x,
        z: 0,
        kind: "panel",
        brgy,
        r: ROOM[id]?.[2] ?? (["line", "campus"].includes(id) ? 17 : 13),
        name: NAMES[id] ?? brgy.label,
        href: HREFS[id] ?? `/#${brgy.id}`,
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
/** And how far it goes once Calamba past the road is there too (see beyond.ts). */
export const WEST = -500;
export const X1 = STOPS[STOPS.length - 1].x + 130;
/** Where the road runs out, for an address that doesn't exist. */
export const CLOSED = X1 - 45;

/** The name on the hill, before the first stop. */
export const HERO = "hero";

export const stopAt = (id: string) => STOPS.find((s) => s.id === id);
export const hrefOf = (id: string) => (id === HERO ? "/" : (stopAt(id)?.href ?? "/"));

/** Section links from before the redesign, so old links still land. */
const OLD: Record<string, string> = {
  "/#projects": "cinema",
  "/#capabilities": "talyer",
  "/tech-stacks#frontend": "store",
  "/tech-stacks#ai-and-automation": "store",
  "/tech-stacks#cloud-and-testing": "store",
  "/#blog": "news",
  "/#contact-cta": "lot",
  "/schedule": "lot",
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
