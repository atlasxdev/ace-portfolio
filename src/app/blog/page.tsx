import type { Metadata } from "next";

import { DATA } from "@/data/resume";
import { BreadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Notes from the build — an MCP server, a hiring pipeline, an admissions portal, and how the whole lifecycle gets run.",
  alternates: { canonical: `${DATA.url}/blog` },
  openGraph: {
    title: `Blog | ${DATA.name}`,
    description: "Notes from the build.",
    url: `${DATA.url}/blog`,
    siteName: DATA.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Blog | ${DATA.name}`,
    description: "Notes from the build.",
  },
};

/** The posts are on the newspaper beside the road (Newspaper), which this address drives to. */
export default function BlogPage() {
  return <BreadcrumbJsonLd name="Blog" path="/blog" />;
}
