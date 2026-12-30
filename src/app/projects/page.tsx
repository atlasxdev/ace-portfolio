import type { Metadata } from "next";

import { VideoSchema } from "@/components/video-schema";
import { BreadcrumbJsonLd, pageMetadata } from "@/lib/seo";

const DESCRIPTION =
  "Projects by Ace Guevarra: web platforms, internal tools, automations and storefronts, built end-to-end.";

export const metadata: Metadata = pageMetadata({ title: "Projects", description: DESCRIPTION, path: "/projects" });

export default function ProjectsPage() {
  return (
    <>
      <BreadcrumbJsonLd name="Projects" path="/projects" />
      <VideoSchema />
    </>
  );
}
