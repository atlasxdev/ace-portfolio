import { Icons } from "@/components/icons";
import { HomeIcon, NotebookIcon } from "lucide-react";

export const DATA = {
  name: "Ace Guevarra",
  initials: "AG",
  url: "https://www.aceguevarra.xyz",
  location: "Calamba City, Laguna",
  locationLink: "https://www.google.com/maps/place/Calamba,+Laguna",
  description:
    "Ace Guevarra, full-stack and automation engineer. I build production systems end-to-end — full-stack, automation, and AI-augmented delivery.",
  summary:
    "I'm a **full-stack and automation engineer**. I build web apps, internal tools and automations, and these days I'm focused on **AI-augmented development**.\n\nI love taking a rough idea, or a process stuck in a spreadsheet, and turning it into something people actually use.",
  avatarUrl: "/me-light.jpg",
  navbar: [
    { href: "/", icon: HomeIcon, label: "Home" },
    { href: "/blog", icon: NotebookIcon, label: "Blog" },
  ],
  /** The full-stack one from resume/, printed without the phone number: this copy is public. */
  resume: { href: "/ace-guevarra-resume.pdf", file: "Ace Guevarra Resume.pdf" },
  contact: {
    email: "aceguevarra.dev@gmail.com",
    tel: "0907 925 1189",
    // Booking link — embedded on /schedule.
    calendly: "https://calendly.com/aceguevarra-dev/15min",
    social: {
      GitHub: {
        name: "GitHub",
        url: "https://github.com/atlasxdev",
        icon: Icons.github,
        navbar: true,
      },
      LinkedIn: {
        name: "LinkedIn",
        url: "https://www.linkedin.com/in/devace-guevarra/",
        icon: Icons.linkedin,
        navbar: true,
      },
      email: {
        name: "Send Email",
        url: "mailto:aceguevarra.dev@gmail.com",
        icon: Icons.email,
        navbar: false,
      },
    },
  },

  /** Newest first. On Experience a job is a building, each role some floors of it, and what was done there its landmarks. */
  work: [
    {
      company: "VizServe Private Limited",
      href: "https://vizserve.com",
      location: "Remote/Hybrid",
      logoUrl: "/orgs/vizserve.png",
      wall: "#4457a8",
      roles: [
        { title: "System Engineer I", start: "January 2026", end: "Present" },
        { title: "Associate System Developer", start: "January 2025", end: "January 2026" },
      ],
      did: [
        {
          what: "Admissions portal",
          headline: "Replaced the old admissions portal with one parents use themselves",
          sign: "Parents enrol themselves",
          landmark: "school",
          project: "Online Admission System",
          text: "Replaced a legacy admissions portal with a self-service parent portal, carrying 1,539 applications across 3 academic years, serving 888 parents in AY2025 and digitizing 11,368 documents.",
        },
        {
          what: "Hiring pipeline",
          headline: "Cut hiring screening from 3 days to same day",
          sign: "3 days to same day",
          landmark: "hiring",
          project: "Recruitment Process Automation",
          text: "Configured Manatal ATS and built a WordPress careers portal on its REST API, cutting screening from 3 days to same-day for 200+ monthly applicants and manual data entry by 80%.",
        },
        {
          what: "Background checks",
          headline: "Automated background and reference checks",
          sign: "Automated",
          landmark: "checks",
          project: "Recruitment Process Automation",
          text: "Automated background and reference checks in n8n for 100+ candidates weekly, lifting response rates 25%.",
        },
        {
          what: "School records",
          headline: "Cut report cards from days to minutes",
          sign: "Days to minutes",
          landmark: "records",
          project: "Student Information System",
          text: "Consolidated spreadsheet-based school operations into one platform, collapsing a multi-day per-term report card process to minutes.",
        },
        {
          what: "Online store",
          headline: "Launched the online store, replacing manual orders",
          sign: "Orders moved online",
          landmark: "shop",
          project: "HAPI Online Store",
          text: "Launched a HitPay online store and inventory for the group's uniform and supplies shop across 7 product categories, giving families a single checkout in place of manual order-taking.",
        },
      ],
    },
    {
      company: "Lamina Studios",
      href: "https://laminastudios.com/",
      location: "Remote",
      logoUrl: "/orgs/lamina-studios.png",
      wall: "#2b3338",
      roles: [{ title: "Frontend Developer Intern", start: "January 2024", end: "May 2024" }],
      did: [
        {
          what: "Driver registration",
          headline: "Took driver sign-up off paper",
          text: "Built a registration system for truck drivers and helpers in Laravel and BladewindUI, taking sign-up off paper and into a single reviewable flow.",
        },
        {
          what: "Forms that save",
          headline: "Built forms you can stop and come back to",
          text: "Designed multi-step forms with saved drafts and field-level validation, so applicants could stop and resume without losing an entry and submissions arrived complete.",
        },
      ],
    },
  ],
  education: [
    {
      school: "Laguna University",
      href: "https://lu.edu.ph",
      degree: "Bachelor of Science in Information Technology",
      logoUrl: "/orgs/laguna-university.png",
      start: "2019",
      end: "2024",
    },
    {
      school: "Codebility",
      href: "https://www.codebility.tech/",
      // A training programme, not a job — the wording says so on purpose.
      degree: "Frontend Developer Training Program",
      logoUrl: "/certs/codebility.svg",
      start: "Jul 2024",
      end: "Dec 2024",
    },
  ],
  projects: [
    {
      title: "HAPI Online Store",
      line: "A school’s uniforms and supplies, sold online.",
      still: "/projects/hapi-store.jpg",
      href: "https://hapistore.hfse.edu.sg/",
      dates: "2026 — Present",
      active: true,
      description:
        "Configured a HitPay storefront and inventory for HFSE Global Education Group's uniform and supplies shop — seven product categories across official, PE, Youngstarters and casual uniforms, plus school supplies, books and merchandise, with cart, search and checkout. Also designed the store page itself.",
      technologies: ["HitPay", "E-commerce", "Inventory", "Payments"],
      image: "",
      links: [{ type: "Store", href: "https://hapistore.hfse.edu.sg/" }],
    },
    {
      title: "Online Admission System",
      line: "Parents enrol online, and drafts save themselves.",
      href: "https://enrol.hfse.edu.sg/",
      dates: "2025 — Present",
      active: true,
      description:
        "Self-service enrollment portal replacing a legacy admissions system for HFSE International School. Auto-saved drafts and prior-year carry-over turn re-enrollment into a review-and-confirm step; uploads are validated and multi-page documents merged server-side. A Pending Actions dashboard shows parents and staff exactly what is outstanding, which removed the chase-up email entirely.",
      technologies: [
        "Next.js",
        "TypeScript",
        "Supabase",
        "PostgreSQL",
        "TanStack Query",
        "React Hook Form",
        "Zod",
        "Tailwind CSS",
      ],
      image: "/online-admission-login.png",
      video: {
        src: "/projects/admissions-demo.mp4",
        poster: "/projects/admissions-demo.jpg",
        duration: 21,
        uploadDate: "2026-10-06",
        shows:
          "enrolment that used to mean chasing paperwork; documents checked (missing and expired passes flagged) before they're sent; the parent dashboard showing exactly what's missing; drafts that save themselves; and a live clip of a parent resuming a draft.",
        blurb:
          "Self-service enrolment for parents: drafts that save themselves, and documents checked before they're sent.",
      },
      links: [
        { type: "Case study", href: "/blog/admissions-portal-rebuild" },
        { type: "Website", href: "https://enrol.hfse.edu.sg/" },
      ],
    },
    {
      title: "Student Information System",
      line: "One record behind grades and report cards.",
      href: "",
      dates: "2026 — Present",
      active: true,
      description:
        "Consolidated a school's spreadsheet-based operations into one platform — admissions, student records, grades, attendance and parent access all working off a single student record. Teachers enter raw scores and the system computes grades and renders the printable report card, collapsing a multi-day per-term process to minutes.",
      technologies: ["Next.js", "TypeScript", "PostgreSQL", "Supabase", "Zod"],
      image: "",
      video: {
        src: "/projects/sis-demo.mp4",
        poster: "/projects/sis-demo.jpg",
        duration: 22,
        uploadDate: "2026-10-06",
        shows:
          "school records that used to live in spreadsheets; a grading sheet where teachers enter raw scores and the system computes the totals and grades; a report card that builds itself; one student record behind every module; and a live clip from a class list to a report card.",
        blurb:
          "One student record behind grades, attendance and report cards. Teachers enter raw scores; the system does the maths.",
      },
      links: [],
    },
    {
      title: "HFSE Web Properties",
      line: "A school’s website, and its careers portal.",
      still: "/projects/hfse-web.jpg",
      href: "https://careers.hfse.edu.sg/",
      dates: "2025 — Present",
      active: true,
      description:
        "Redesigned the school's main website and built the GEG careers portal, whose Elementor application form posts candidates directly into Manatal over its REST API — removing the hand-keying step between applying and being screened. Maintain both sites: content, new pages and ongoing changes.",
      technologies: ["WordPress", "Elementor", "Manatal", "REST API"],
      image: "",
      links: [{ type: "Website", href: "https://careers.hfse.edu.sg/" }],
    },
    {
      title: "Fathom AI MCP Server",
      line: "Puts meeting notes in front of Claude.",
      still: "/projects/fathom-mcp.jpg",
      href: "/blog/fathom-mcp-server",
      dates: "2025",
      active: true,
      description:
        "A local Model Context Protocol server exposing Fathom AI meeting notes and action items to Claude Desktop and Claude Code — built before an official integration existed. Requirements captured in client calls flow straight into implementation and code review instead of being re-typed from notes.",
      technologies: ["MCP", "TypeScript", "Anthropic", "Fathom AI"],
      image: "",
      links: [{ type: "Write-up", href: "/blog/fathom-mcp-server" }],
    },
    {
      title: "Recruitment Process Automation",
      line: "Screening, from three days to the same day.",
      still: "/projects/recruitment.jpg",
      href: "/blog/recruitment-automation",
      dates: "2025 — 2026",
      active: true,
      description:
        "Manatal ATS configured around the real hiring process, plus n8n workflows that dispatch background and reference checks automatically. Screening dropped from three days to same-day for 200+ monthly applicants and manual data entry fell 80%.",
      technologies: ["n8n", "Manatal", "REST API", "Webhooks", "WordPress"],
      image: "/manatal-process-automation.png",
      links: [{ type: "Case study", href: "/blog/recruitment-automation" }],
    },
    {
      title: "Marginalia",
      line: "Your notes become flashcards and quizzes.",
      href: "https://marginalia.aceguevarra.xyz/",
      dates: "2026",
      active: true,
      description:
        "A study app that turns a student's own lecture notes into flashcards and studies them with them. Notes from PDF, Word and Markdown files are indexed in Postgres with pgvector, and Gemini writes flashcards from them, each linked to the line it came from. Study sessions mix cards, quizzes and typed answers that are checked against the notes, with spaced repetition bringing cards back before they're forgotten. Miss one and it explains the idea from the notes, then checks your own explanation; timed practice exams score every topic and point to the weak ones. A pixel study buddy sits on every card and levels up, and students can play their own study music.",
      technologies: ["Next.js", "TypeScript", "Supabase", "pgvector", "Google Gemini", "TanStack Query", "Zod"],
      image: "",
      video: {
        src: "/projects/marginalia-study.mp4",
        poster: "/projects/marginalia-study.jpg",
        duration: 28,
        uploadDate: "2026-10-13",
        shows:
          "an exam three days away and the notes piling up; Mochi, the pixel study buddy, popping in; a PDF of lecture notes turning into flashcards; a study session where Mochi slumps at a wrong answer and the card flips to an explanation; and a practice exam score, the weak topics and a study playlist.",
        blurb:
          "Your own notes become flashcards, and a pixel buddy studies them with you: it checks your answers, explains what you miss and runs practice exams.",
      },
      links: [
        { type: "Website", href: "https://marginalia.aceguevarra.xyz/" },
        { type: "Source", href: "https://github.com/atlasxdev/marginalia" },
      ],
    },
    {
      title: "Diabetes Meal Assistant",
      line: "Type a meal, see what it does to blood sugar.",
      href: "https://diabetes-meal-assistant.vercel.app/",
      dates: "2025",
      active: true,
      description:
        "An LLM app that analyzes free-text meal descriptions and returns portion guidance and healthier swaps, with Supabase-backed caching to cut repeat model calls. Handles Filipino and international meals.",
      technologies: ["Next.js", "TypeScript", "Google Gemini", "Supabase", "Zod", "TanStack Query"],
      image: "/diabetes-meal-assistant.png",
      video: {
        src: "/projects/dma-demo.mp4",
        poster: "/projects/dma-demo.jpg",
        duration: 22,
        uploadDate: "2026-10-06",
        shows:
          "a meal typed in plain words (sinigang na baboy with rice) on the live site; how each part affects blood sugar; the healthier swaps it suggested; and the portion tip drawn as a plate (half vegetables, a quarter protein, a quarter carbs).",
        blurb:
          "Describe a meal in your own words and get how it affects blood sugar, healthier swaps and portion tips. Filipino dishes included.",
      },
      links: [
        { type: "Website", href: "https://diabetes-meal-assistant.vercel.app/" },
        { type: "Source", href: "https://github.com/atlasxdev/diabetes-meal-assistant" },
      ],
    },
    // {
    //   title: "Shop Quickie",
    //   href: "https://shop-quickie.vercel.app/",
    //   dates: "2024",
    //   active: true,
    //   description:
    //     "A fast, responsive e-commerce front end — category browsing, cart management, multi-step checkout with delivery and payment details, order tracking and profile management.",
    //   technologies: ["Next.js", "Zustand", "TanStack Query", "React Hook Form", "Zod", "shadcn/ui"],
    //   image: "/shop-quickie.png",
    //   links: [
    //     { type: "Website", href: "https://shop-quickie.vercel.app/" },
    //     { type: "Source", href: "https://github.com/atlasxdev/shop-quickie" },
    //   ],
    // },
  ],
  /**
   * Awards, kept separate from `certifications` on purpose. A certification
   * says a course was completed; an award says someone chose you over the
   * alternatives. Merged into one list the second claim reads as the first,
   * so they render as their own section.
   *
   * `citation` is the certificate's own wording, trimmed. Using the issuer's
   * sentence rather than a paraphrase means the PDF a reader opens says what
   * the page said.
   */
  awards: [
    {
      // The certificate reads "FOUNDERS' CHOICE AWARD" — plural possessive.
      // Kept exactly as printed so the page and the PDF agree.
      title: "Founders' Choice Award",
      issuer: "VizServe Private Limited",
      issuerUrl: "https://vizserve.com",
      date: "June 2026",
      logoUrl: "/orgs/vizserve.png",
      citation:
        "For exceptional dedication and delivery of high-impact solutions that embody the vision and values of our founders.",
      credentialUrl: "/certs/founders-choice-award.pdf",
    },
    {
      title: "The Code Builder Award",
      issuer: "VizServe Private Limited",
      issuerUrl: "https://vizserve.com",
      date: "June 2026",
      logoUrl: "/orgs/vizserve.png",
      citation:
        "For technical excellence and dedication to developing reliable, efficient, and high-quality systems that support the organization's success.",
      credentialUrl: "/certs/code-builder-award.pdf",
    },
  ],
  certifications: [
    {
      title: "Building RAG Apps Using MongoDB",
      issuer: "MongoDB",
      issuerUrl: "https://learn.mongodb.com/",
      date: "October 2026",
      // MongoDB's full-colour logo with the wordmark recoloured white for the dark plate
      logoUrl: "/certs/mongodb.svg",
      credentialUrl: "https://www.credly.com/badges/54d4d044-949e-4247-8f36-08574e1839cb",
    },
    {
      title: "Introduction to Agent Skills",
      issuer: "Anthropic",
      issuerUrl: "https://anthropic.skilljar.com/",
      date: "October 2026",
      logoUrl: "/certs/anthropic.svg",
      credentialUrl: "https://verify.skilljar.com/c/qs4mg86iepij",
    },
    {
      title: "JavaScript Essentials 1",
      issuer: "Cisco",
      issuerUrl: "https://www.netacad.com/",
      date: "October 2026",
      logoUrl: "/certs/cisco.svg",
      credentialUrl: "https://www.credly.com/badges/cef4e0fa-c7db-4b05-ad2c-a4d14c6f2b84",
    },
    {
      title: "Frontend Developer Training Program",
      issuer: "Codebility",
      issuerUrl: "https://www.codebility.tech/",
      date: "Jul – Dec 2024",
      // Local copies — the old LinkedIn URLs were signed links that expired in
      // March 2026. Both are white wordmarks, so they render on a dark chip.
      logoUrl: "/certs/codebility.svg",
      // The certificate itself, served locally. Replaces the old LinkedIn
      // media link, which was a signed URL that expired in March 2026.
      credentialUrl: "/certs/codebility-cert.jpg",
    },
    {
      title: "Responsive Web Design",
      issuer: "freeCodeCamp",
      issuerUrl: "https://www.freecodecamp.org/",
      date: "August 2024",
      logoUrl: "/certs/freecodecamp.svg",
      credentialUrl:
        "https://www.freecodecamp.org/certification/fcc605edcd8-ef96-4788-9703-10f2cef1b54c/responsive-web-design",
      credentialId: "fcc605edcd8-ef96-4788-9703-10f2cef1b54c-rwd",
    },
  ],
  journey: [
    {
      title: "Hello, World!",
      dates: "Early Beginnings",
      location: "Calamba City, Laguna",
      description:
        "Every developer has a beginning — mine was a simple `Hello, World!` printed on a screen. That one line of output was enough to ignite a passion for coding that I've carried ever since throughout my studies and career.",
      image: "",
      links: [],
    },
    {
      title: "Frontend Competition — 4th Place",
      short: "Frontend competition",
      dates: "2022",
      location: "Laguna University",
      description:
        "While studying at Laguna University, I joined a school frontend development competition and placed 4th. It was my first taste of competitive programming and pushed me to take web development more seriously, sharpening both my skills and my drive to improve.",
      image: "",
      links: [],
    },
    {
      title: "Capstone Project — IGotYou: Multimedia Booking System",
      short: "Capstone project",
      dates: "2023 - 2024",
      location: "Laguna University",
      description:
        "For our capstone project, I took on the role of sole developer for our entire group — handling everything from system design to implementation. Building IGotYou end-to-end on my own was a defining milestone — it proved I could take a project from concept to completion independently.",
      image: "",
      links: [],
    },
    {
      title: "Graduation",
      dates: "July 2024",
      location: "Laguna University",
      description:
        "After five years at Laguna University (Aug 2019 – July 2024), I earned my Bachelor of Science in Information Technology. Graduating as the sole developer behind our capstone project was a proud moment that marked the end of one chapter and the start of the next.",
      image: "",
      links: [],
    },

    {
      title: "Frontend Developer Training — Codebility",
      short: "Codebility training",
      dates: "July – December 2024",
      location: "Codebility",
      description:
        "Straight out of university I completed Codebility's Frontend Developer Training Program (29 July – 2 December 2024) — modern web frameworks, Next.js, version control with Git, and building responsive, accessible interfaces. I shipped two projects on the programme: a responsive Deadpool and Wolverine site and an e-commerce storefront. It was the bridge between graduating and being hired.",
      image: "",
      links: [{ type: "Certificate", href: "/certs/codebility-cert.jpg" }],
    },
    {
      title: "Hired at VizServe",
      dates: "January 2025",
      location: "VizServe Private Limited",
      description:
        "Shortly after graduating, I was hired at VizServe Private Limited as an Associate System Developer. Since then I've been building and revamping real-world systems — online admission platforms, recruitment automation, a student information system, and WordPress sites serving thousands of users monthly.",
      image: "",
      links: [],
    },
    {
      title: "Promoted to System Engineer I",
      short: "Promoted",
      dates: "January 2026",
      location: "VizServe Private Limited",
      description:
        "Twelve months after joining, I moved up from Associate System Developer to System Engineer I — by then owning the admissions portal, the recruitment automation and the student information system end-to-end.",
      image: "",
      links: [],
    },
  ],
};
