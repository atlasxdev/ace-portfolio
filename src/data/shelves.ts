import { STACK_GROUPS, type Tech } from "@/data/stacks";
import { DATA } from "@/data/resume";

export type Group = (typeof STACK_GROUPS)[number];

/** How many tools fit side by side on a shelf. */
const ACROSS = Math.max(10, ...STACK_GROUPS.map((g) => g.items.length));
/** How wide the shelves are, in units of the town, and the post between one group and the next. */
export const WIDE = ACROSS * 5;
export const POST = 2;

/** One group's own part of a shelf: where it begins, how wide it is, and its colour. */
export type Bay = { group: Group; x: number; w: number; shade: string };

/** A colour for each group, all dark enough for white words. */
const SHADES = ["#a8322a", "#2458b8", "#2a7a3f", "#6b45b8", "#a35400", "#0f7282", "#3a4f8f", "#a62a68", "#6a4a2c"];

/** The store's shelves: each group goes on the first one with room for all of it, and a new shelf goes up when none has. */
export const SHELVES: Bay[][] = [];
const rows: Group[][] = [];
for (const group of STACK_GROUPS) {
  const room = rows.find((row) => row.reduce((n, g) => n + g.items.length, 0) + group.items.length <= ACROSS);
  if (room) room.push(group);
  else rows.push([group]);
}
for (const row of rows) {
  const count = row.reduce((n, g) => n + g.items.length, 0);
  const each = Math.min(5.6, (WIDE - POST * (row.length - 1)) / count);
  let x = 0;
  SHELVES.push(
    row.map((group) => {
      const w = each * group.items.length;
      const bay = { group, x, w, shade: SHADES[STACK_GROUPS.indexOf(group) % SHADES.length] };
      x += w + POST;
      return bay;
    }),
  );
}

/** What a project's own list of technologies calls a tool, where that isn't its name here. */
const ALSO: Record<string, string[]> = {
  React: ["Next.js"],
  SQL: ["PostgreSQL", "pgvector"],
  PostgreSQL: ["pgvector"],
  "REST APIs": ["REST API"],
  "E-commerce configuration": ["E-commerce"],
  "Inventory management": ["Inventory"],
};

/** Used in a project that says so in its description, not in its list. */
const TOLD: Record<string, string[]> = {
  "Storefront design": ["HAPI Online Store"],
  "Claude Code": ["Fathom AI MCP Server"],
};

/** What this website is made with, or runs on. */
const HERE = new Set([
  "TypeScript",
  "React",
  "Next.js",
  "Tailwind CSS",
  "shadcn/ui",
  "Framer Motion",
  "Zod",
  "Google Gemini",
  "Resend",
  "Calendly",
  "Vercel",
  "Git",
  "GitHub",
]);

/** The projects a tool was used in, by title, and whether this website is one more. */
export function usedIn({ name }: Tech) {
  const names = [name, ...(ALSO[name] ?? [])];
  const projects = DATA.projects
    .filter((p) => p.technologies.some((t) => names.includes(t)) || TOLD[name]?.includes(p.title))
    .map((p) => p.title);
  return { projects, here: HERE.has(name) };
}
