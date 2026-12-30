"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Rich } from "@/components/town/rich";
import { Tools } from "@/components/town/tools";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Project } from "@/town/road";

/** "2025 — Present" as a person would say it. */
export const years = (dates: string) => dates.replace(" — ", " to ").replace("Present", "now");

const LABELS: Record<string, string> = {
  Website: "Visit the site",
  Store: "Visit the store",
  Source: "Source code",
};
const label = (type: string) => LABELS[type] ?? `Read the ${type.toLowerCase()}`;

/** Where to read or see more of a project. `onLeave` runs when a link goes somewhere else on this site. */
export function ProjectLinks({ links, onLeave }: { links: Project["links"]; onLeave?: () => void }) {
  if (!links.length) return null;
  return (
    <div className="links">
      {links.map((l) =>
        l.href.startsWith("/") ? (
          <Link key={l.href} href={l.href} onClick={onLeave}>
            {label(l.type)}
          </Link>
        ) : (
          <a key={l.href} href={l.href} target="_blank" rel="noopener">
            {label(l.type)}
          </a>
        ),
      )}
    </div>
  );
}

/** Everything about a project over the town: its film in full, with sound, then all of the words. */
export function ProjectPage({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { video } = project;

  // Back drives the town to the last stop, so the page can't stay lying over it.
  useEffect(() => {
    if (!open) return;
    const close = () => onOpenChange(false);
    addEventListener("popstate", close);
    return () => removeEventListener("popstate", close);
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sheet" aria-describedby={undefined}>
        {video && (
          <video
            className="film-full"
            controls
            autoPlay
            playsInline
            poster={video.poster}
            aria-label={`${project.title}: launch film`}>
            {/* Many phones decode the full-size film in software, and show it far smaller than it is. */}
            <source src={video.src.replace(/\.mp4$/, "-540p.mp4")} type="video/mp4" media="(max-width: 767px)" />
            <source src={video.src} type="video/mp4" />
          </video>
        )}
        <div className="project-text">
          <DialogTitle className="text-[42px] leading-[1.06] portrait:text-[32px]">{project.title}</DialogTitle>
          <p className="meta">{years(project.dates)}</p>
          <p>
            <Rich text={project.description} />
          </p>
          <h3>Built with</h3>
          <Tools names={project.technologies} on="project" />
          <ProjectLinks links={project.links} onLeave={() => onOpenChange(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
