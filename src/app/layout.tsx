import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { allPosts } from "content-collections";

import { Town } from "@/components/town/town";
import { DATA } from "@/data/resume";
import { clashDisplay, figtree, geistMono, gochi, newsreader } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import { LIGHT_SCRIPT } from "@/town/clock";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(DATA.url),
  title: {
    default: `${DATA.name} - Full-Stack & Automation Engineer`,
    template: `%s | ${DATA.name}`,
  },
  description: DATA.description,
  openGraph: {
    title: `${DATA.name}`,
    description: DATA.description,
    url: DATA.url,
    siteName: `${DATA.name}`,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${DATA.name}`,
    description: DATA.description,
    // No `creator` handle: there's no X account in DATA.contact.social, and a
    // guessed @handle either 404s or credits somebody else's account.
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  applicationName: DATA.name,
  authors: [{ name: DATA.name, url: DATA.url }],
  creator: DATA.name,
  publisher: DATA.name,
  category: "technology",
  keywords: [
    "Ace Guevarra",
    "full-stack engineer",
    "automation engineer",
    "AI engineer",
    "system engineer",
    "Next.js developer",
    "TypeScript",
    "React",
    "Supabase",
    "PostgreSQL",
    "n8n",
    "workflow automation",
    "Model Context Protocol",
    "MCP server",
    "Claude Code",
    "remote software engineer",
    "Philippines",
  ],
  // Feed discovery — this is what lets a reader hand the site URL to their
  // reader app and have it find the feed on its own.
  //
  // NOTE: no `canonical` here. A canonical set on the root layout becomes the
  // default for every route that doesn't override it, so declaring the homepage
  // URL here told Google that /blog, /tech-stacks and every post were
  // duplicates of the homepage and should be dropped. Each route sets its own.
  alternates: {
    types: { "application/rss+xml": `${DATA.url}/feed.xml` },
  },
  // Icons come from the app/ file conventions (favicon.ico, icon.svg,
  // apple-icon.tsx). favicon.ico is what Google Search falls back to.
  // Declaring them here as well would emit duplicate <link> tags.
  // No icon.png: alongside icon.svg it panics the Turbopack build (Next 16.1.1).
  verification: {
    google: "",
    yandex: "",
  },
};

export const viewport: Viewport = { themeColor: "#0d2f3a", viewportFit: "cover" };

/** The newspaper on the road needs only the headlines; the posts themselves stay on their own pages. */
const POSTS = allPosts
  .map(({ _meta, title, summary, publishedAt, cover }) => ({ slug: _meta.path, title, summary, publishedAt, cover }))
  .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The light script marks <html> before React sees it.
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(figtree.variable, clashDisplay.variable, newsreader.variable, gochi.variable, geistMono.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LIGHT_SCRIPT }} />
      </head>
      <body>
        <Town posts={POSTS}>{children}</Town>
        {/* Cookieless, so there's no consent banner to add. Speed Insights
            reports real Core Web Vitals from actual visitors, which is the only
            honest read on what the 3D costs. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
