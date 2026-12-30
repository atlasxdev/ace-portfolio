import type { Metadata } from "next";

import { DATA } from "@/data/resume";
import { BreadcrumbJsonLd, pageMetadata } from "@/lib/seo";

const DESCRIPTION = `Book a 15-minute call with ${DATA.name}, full-stack and automation engineer — about a role, a project, or a question.`;

export const metadata: Metadata = pageMetadata({
  title: "Schedule a call",
  description: DESCRIPTION,
  path: "/schedule",
});

/** This address drives to the signpost at the end of the road and opens the calendar over it (Booking). */
export default function SchedulePage() {
  return <BreadcrumbJsonLd name="Schedule a call" path="/schedule" />;
}
