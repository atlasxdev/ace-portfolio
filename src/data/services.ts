import { CAPABILITIES } from "@/data/stacks";

/** What I do, in plain words, with the projects that show it and what I do it with. */
export type Service = {
  name: string;
  /** What you get. */
  line: string;
  /** Titles from DATA.projects. */
  projects: string[];
  /** Names from STACK_GROUPS. */
  tools: string[];
};

const ABOUT: Record<string, Omit<Service, "name">> = {
  "Full-stack product development": {
    line: "A whole web app, from the database to the screens people use.",
    projects: ["Online Admission System", "Student Information System", "Marginalia"],
    tools: ["Next.js", "TypeScript", "Supabase", "PostgreSQL"],
  },
  "REST API design & integration": {
    line: "Two systems that pass data to each other, so nobody types it in twice.",
    projects: ["HFSE Web Properties", "Recruitment Process Automation"],
    tools: ["REST APIs", "Webhooks", "Manatal"],
  },
  "Workflow & business process automation": {
    line: "Work that repeats, like sending out background checks, done without anyone doing it.",
    projects: ["Recruitment Process Automation"],
    tools: ["n8n", "Webhooks", "Manatal"],
  },
  "CRM and ATS configuration": {
    line: "Hiring and customer systems, set up around the way your team really works.",
    projects: ["Recruitment Process Automation", "HFSE Web Properties"],
    tools: ["Manatal", "GoHighLevel"],
  },
  "E-commerce & inventory configuration": {
    line: "An online shop with its stock, cart and checkout, ready to sell.",
    projects: ["HAPI Online Store"],
    tools: ["HitPay", "Inventory management", "Storefront design"],
  },
  "MCP server development": {
    line: "Your own notes and tools, where an AI like Claude can reach them.",
    projects: ["Fathom AI MCP Server"],
    tools: ["MCP", "TypeScript", "Anthropic"],
  },
  "LLM application integration": {
    line: "AI inside an app with one real job, like turning notes into flashcards.",
    projects: ["Marginalia", "Diabetes Meal Assistant"],
    tools: ["Google Gemini", "TypeScript", "Supabase"],
  },
  "End-to-end delivery ownership": {
    line: "One person from the first call to launch day, and for the changes after it.",
    projects: ["Online Admission System", "HFSE Web Properties"],
    tools: ["GitHub", "CI/CD", "Vercel"],
  },
  "Stakeholder requirements gathering": {
    line: "I talk to the people who’ll use it, and those calls become the plan I build from.",
    projects: ["Fathom AI MCP Server", "Recruitment Process Automation"],
    tools: ["Fathom AI", "ClickUp"],
  },
};

export const SERVICES: Service[] = CAPABILITIES.flat().map((name) => ({
  name,
  ...(ABOUT[name] ?? { line: "", projects: [], tools: [] }),
}));
