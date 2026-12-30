import type { Metadata } from "next";

import { BreadcrumbJsonLd, pageMetadata } from "@/lib/seo";

const DESCRIPTION =
  "Ace Guevarra's full history as a full-stack and automation engineer: where I've worked, and the milestones that got me here.";

export const metadata: Metadata = pageMetadata({ title: "Journey", description: DESCRIPTION, path: "/journey" });

export default function JourneyPage() {
  return <BreadcrumbJsonLd name="Journey" path="/journey" />;
}
