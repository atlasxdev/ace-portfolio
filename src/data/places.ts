import { APPROACH } from "@/data/approach";
import { LANDMARKS, TOWNS } from "@/data/calamba";
import { didIn, FLOORS, SIGHTS } from "@/data/career";
import { DATA } from "@/data/resume";
import { SERVICES } from "@/data/services";
import { STACK_GROUPS } from "@/data/stacks";
import { BARANGAYS, HERO, hrefOf, projectHref, PROJECTS, slug, stopAt } from "@/town/road";

/**
 * What there is to read at each place in the town, for whoever looks at it from
 * above and taps a building. It's the same copy the stops use, all of it, as
 * plain lists. There's no 3D in here.
 */
export type Go = {
  label: string;
  href: string;
  about?: string;
  /** It downloads, under this name. */
  file?: string;
};
export type Entry = {
  id: string;
  title: string;
  /** Who, where or when. */
  meta?: string;
  /** With words, it opens; without, the whole row is its link. */
  text?: string;
  links?: Go[];
};
export type Part = {
  /** The building it's about, if it has one of its own. */
  id?: string;
  title?: string;
  /** A few lines under the title, like the roles in a job. */
  lines?: { what: string; when: string }[];
  entries: Entry[];
};
export type PlaceInfo = {
  id: string;
  label: string;
  color: string;
  /** What's there, in a few words, for its sign. */
  holds: string;
  /** The stop it lands at. */
  stop: string;
  href: string;
  title: string;
  lead?: string;
  /** It's a real place and not a part of the site, so Ag tells you about it and `href` is where it is. */
  told?: boolean;
  parts: Part[];
};
/** The posts live in files, so the page hands them over. */
export type Post = { slug: string; title: string; publishedAt: string };

const span = (dates: string) => dates.replace(/ [–—-] /, " to ").replace(/Present/, "now");
const project = (title: string): Go => ({ label: "See the project", href: projectHref(title), about: title });
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const tools = STACK_GROUPS.reduce((n, g) => n + g.items.length, 0);

const READS: Record<string, { holds: string; title: string; lead?: string; parts: Part[] }> = {
  projects: {
    holds: count(PROJECTS.length, "project"),
    title: "Projects",
    parts: [
      {
        entries: PROJECTS.map((p) => ({
          id: `project-${slug(p.title)}`,
          title: p.title,
          meta: span(p.dates),
          text: p.description,
          links: [project(p.title)],
        })),
      },
      {
        id: "code",
        entries: [
          { id: "github", title: "My code on GitHub", links: [{ label: "", href: DATA.contact.social.GitHub.url }] },
        ],
      },
    ],
  },
  experience: {
    holds: count(DATA.work.length, "job"),
    title: "Where I’ve worked",
    parts: [
      ...DATA.work.map((job, j) => ({
        id: `work${j}`,
        title: job.company,
        lines: job.roles.map((r) => ({ what: r.title, when: `${r.start} to ${r.end.replace("Present", "now")}` })),
        entries: didIn(job).map((did, i) => ({
          id: `did${j}-${i}`,
          title: did.headline,
          text: did.text,
          links: did.project ? [project(did.project)] : [],
        })),
      })),
      {
        id: "resume",
        entries: [
          {
            id: "cv",
            title: "Download my resume",
            meta: "PDF, one page",
            links: [{ label: "", href: DATA.resume.href, file: DATA.resume.file }],
          },
        ],
      },
    ],
  },
  recognition: {
    holds: count(DATA.awards.length, "award"),
    title: "Recognition",
    parts: [
      {
        entries: DATA.awards.map((a) => ({
          id: `award-${slug(a.title)}`,
          title: a.title,
          meta: `${a.issuer}, ${a.date}`,
          text: a.citation,
          links: [{ label: "View certificate", href: a.credentialUrl, about: a.title }],
        })),
      },
    ],
  },
  approach: {
    holds: count(APPROACH.length, "step"),
    title: "How I build",
    parts: [
      {
        entries: APPROACH.map((s, i) => ({
          id: `step${i}`,
          title: `${i + 1}. ${s.stage}`,
          meta: s.title,
          text: s.body,
        })),
      },
    ],
  },
  stacks: {
    holds: `${tools} tools, ${SERVICES.length} services`,
    title: "Stacks",
    parts: [
      {
        id: "store",
        title: "Tools I build with",
        entries: STACK_GROUPS.map((g) => ({
          id: `tools-${slug(g.group)}`,
          title: g.group,
          meta: count(g.items.length, "tool"),
          text: g.items.map((t) => t.name).join(", "),
        })),
      },
      {
        id: "talyer",
        title: "What I do",
        entries: SERVICES.map((s, i) => ({
          id: `good${i}`,
          title: s.name,
          text: s.line,
          links: s.projects.map((p) => ({ label: p, href: projectHref(p) })),
        })),
      },
    ],
  },
  certifications: {
    holds: count(DATA.certifications.length, "certificate"),
    title: "Certifications",
    parts: [
      {
        entries: DATA.certifications.map((c) => ({
          id: `cert-${slug(c.title)}`,
          title: c.title,
          meta: `${c.issuer}, ${span(c.date)}`,
          links: [{ label: "View certificate", href: c.credentialUrl }],
        })),
      },
    ],
  },
  education: {
    holds: "Degree and training",
    title: "Education",
    parts: [
      {
        entries: DATA.education.map((e) => ({
          id: `school-${slug(e.school)}`,
          title: e.school,
          meta: `${e.degree}, ${e.start} to ${e.end}`,
          links: [{ label: "Open its site", href: e.href }],
        })),
      },
    ],
  },
  journey: {
    holds: count(DATA.journey.length, "milestone"),
    title: "How I got here",
    parts: [
      {
        entries: DATA.journey.map((m, i) => ({
          id: `mark${i}`,
          title: "short" in m && m.short ? m.short : m.title,
          meta: `${span(m.dates)}, ${m.location}`,
          text: m.description,
          links: (m.links as readonly { type: string; href: string }[]).map((l) => ({
            label: `See the ${l.type.toLowerCase()}`,
            href: l.href,
          })),
        })),
      },
    ],
  },
  blog: { holds: "Notes", title: "Blog", lead: "Written from systems I actually shipped.", parts: [] },
  contact: {
    holds: "Write or book a call",
    title: "Contact",
    lead: "Have a system that needs building? A role, a project, or a process that should run itself.",
    parts: [
      {
        entries: [
          { id: "mailbox", title: "Write to me", meta: "Opens the mailbox" },
          { id: "call", title: "Schedule a call", meta: "15 minutes", links: [{ label: "", href: "/schedule" }] },
          {
            id: "email",
            title: DATA.contact.email,
            links: [{ label: "", href: `mailto:${DATA.contact.email}` }],
          },
          ...[DATA.contact.social.LinkedIn, DATA.contact.social.GitHub].map(({ name, url }) => ({
            id: slug(name),
            title: name,
            links: [{ label: "", href: url }],
          })),
        ],
      },
    ],
  },
};

export const PLACES: PlaceInfo[] = [
  {
    id: HERO,
    label: "Home",
    color: "#0d2f3a",
    holds: "About me",
    stop: "home",
    href: hrefOf("home"),
    title: `I’m Ace, from ${DATA.location}.`,
    lead: DATA.summary,
    parts: [],
  },
  ...BARANGAYS.map((b) => ({
    id: b.id,
    label: b.label,
    color: b.color,
    stop: b.stops[0],
    href: b.page ?? hrefOf(b.stops[0]),
    ...READS[b.id],
  })),
];

/** Signs over single buildings, once you're near enough to tell them apart. `up` is how high over it. */
export type Name = { id: string; what: string; sub?: string; up: number };
export const NAMES: Name[] = [
  // a job's is over its newest floors
  ...FLOORS.filter((f) => f.role === 0).map((f) => ({
    id: f.id,
    what: DATA.work[f.job].company.replace(/ Private Limited$/, ""),
    sub: DATA.work[f.job].roles[0].title,
    up: f.floors * 2.7 + 2.6,
  })),
  ...SIGHTS.map((s) => {
    const did = didIn(DATA.work[s.job])[s.did];
    return { id: s.id, what: did.what, sub: did.sign, up: s.kind === "records" ? 11 : 9.4 };
  }),
  ...DATA.journey.map((m, i) => ({
    id: `mark${i}`,
    what: "short" in m && m.short ? m.short : m.title,
    sub: span(m.dates),
    up: 4.6,
  })),
  ...SERVICES.map((s, i) => ({ id: `good${i}`, what: s.name.replace(/-to-/g, "‑to‑"), up: 5.4 })),
  { id: "mailbox", what: "Write to me", up: 9 },
];

/** Things that belong to a place but have nothing of their own to say. */
const PART_OF: Record<string, string> = { tindera: "store", shed: "talyer", tarp: HERO, home: HERO };

/** What tapping a thing in the town opens: its place, and the part or the entry that's about it. */
export function infoAt(id: string): { place: PlaceInfo; part?: string; entry?: string } | null {
  const thing = PART_OF[id] ?? id;
  const own = [...PLACES, ...LANDMARKS, ...TOWNS].find((p) => p.id === thing.replace(/^gate-/, ""));
  if (own) return { place: own };
  const job = /^(work\d+)-\d+$/.exec(thing)?.[1];
  for (const place of PLACES) {
    for (const part of place.parts) {
      if (part.entries.some((e) => e.id === thing)) return { place, part: part.id, entry: thing };
      if (part.id && part.id === (job ?? thing)) return { place, part: part.id };
    }
  }
  const stop = stopAt(thing) ?? (/^stage/.test(thing) ? stopAt("w0") : undefined);
  const place = stop && PLACES.find((p) => p.id === (stop.brgy?.id ?? HERO));
  return place ? { place } : null;
}
