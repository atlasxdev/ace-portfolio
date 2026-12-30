"use client";

import Image from "next/image";
import Link from "next/link";

import { Rich } from "@/components/town/rich";
import { Tools } from "@/components/town/tools";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { openChat } from "@/lib/chat-events";
import { type Project, stillOf } from "@/town/road";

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

/** Everything about a project over the town: its film in full, with sound, or a picture of it, then all of the words. */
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sheet" aria-describedby={undefined}>
        {video ? (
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
        ) : (
          <Image className="film-full" src={stillOf(project)} alt="" width={1280} height={720} />
        )}
        <div className="project-text">
          <DialogTitle className="text-[42px] leading-[1.06] portrait:text-[32px]">{project.title}</DialogTitle>
          <p className="meta">{years(project.dates)}</p>
          {video && <p className="font-semibold">{video.blurb}</p>}
          <p>
            <Rich text={project.description} />
          </p>
          <h3>Built with</h3>
          <Tools names={project.technologies} on="project" />
          <ProjectLinks links={project.links} onLeave={() => onOpenChange(false)} />
          <Button
            className="self-start"
            onClick={() => {
              onOpenChange(false);
              openChat(`How did Ace build ${project.title}?`);
            }}>
            Ask Ag how it was built
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
