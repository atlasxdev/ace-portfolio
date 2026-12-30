import type { Metadata } from "next";

import { BreadcrumbJsonLd, pageMetadata } from "@/lib/seo";

const DESCRIPTION =
  "Everything I build with, grouped by what it's for — languages, frontend, backend, AI engineering, automation, cloud, testing, and the integrations shipped to production.";

export const metadata: Metadata = pageMetadata({
  title: "Tech Stacks",
  description: DESCRIPTION,
  path: "/tech-stacks",
});

export default function TechStacksPage() {
  return <BreadcrumbJsonLd name="Tech Stacks" path="/tech-stacks" />;
}
