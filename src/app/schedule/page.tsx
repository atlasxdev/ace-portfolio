import type { Metadata } from "next";

import { DATA } from "@/data/resume";
import { BreadcrumbJsonLd, pageMetadata } from "@/lib/seo";

const DESCRIPTION = `Book a 15-minute call with ${DATA.name}, full-stack and automation engineer — about a role, a project, or a question.`;

export const metadata: Metadata = pageMetadata({
  title: "Schedule a call",
  description: DESCRIPTION,
  path: "/schedule",
});

/** The words are at the waiting shed on the road (CallShed), which this address drives to. */
export default function SchedulePage() {
  return <BreadcrumbJsonLd name="Schedule a call" path="/schedule" />;
}
