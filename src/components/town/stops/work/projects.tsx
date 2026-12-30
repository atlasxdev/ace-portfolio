"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useCover, useParked, useTownState } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Panel, Stop, Title } from "@/components/town/stop";
import { ProjectLinks, ProjectPage, years } from "@/components/town/stops/work/project-page";
import { Spot } from "@/components/town/stops/work/spot";
import { Tools } from "@/components/town/tools";
import { Button } from "@/components/ui/button";
import { hrefOf, PROJECT_AT, PROJECT_IDS, projectAt, stopAt, type Project, type ProjectId } from "@/town/road";

/** The way into Projects: every building on an island of its own, with its name on a sign. */
export function ProjectsGate() {
  return (
    <Stop id="arch-projects" still>
      <div className="shore">
        <Title of="arch-projects">Everything I’ve built</Title>
        <p>
          Every project is a building in this town. Tap one and the jeepney takes you there, to its film or what it
          does.
        </p>
      </div>
      <ul className="isles">
        {PROJECT_IDS.map((id, i) => (
          <Spot key={id} id={`isle${i}`} out={4.6}>
            <Link href={hrefOf(id)}>{PROJECT_AT[id]}</Link>
          </Spot>
        ))}
      </ul>
    </Stop>
  );
}

/** What the boards without a film are painted. */
const PAINT: Partial<Record<ProjectId, string>> = {
  store: "#1f7f79",
  sign: "#1b4aad",
  tower: "#c62d1f",
  hiring: "#b04f16",
};

/** A roadside billboard: the project's film up top if it has one, or its name in paint. */
export function Billboard({ id }: { id: ProjectId }) {
  const project = projectAt(id);
  return (
    <Stop id={id}>
      <Panel className="billboard">
        {project.video ? (
          <FilmBoard id={id} project={project} video={project.video} />
        ) : (
          <PaintedBoard id={id} project={project} color={PAINT[id] ?? "#1b4aad"} />
        )}
      </Panel>
    </Stop>
  );
}

function PaintedBoard({ id, project, color }: { id: ProjectId; project: Project; color: string }) {
  return (
    <div className="ad painted" data-project={project.title} style={{ "--paint": color } as React.CSSProperties}>
      <div>
        <Title of={id}>{project.title}</Title>
        <p className="meta">{years(project.dates)}</p>
      </div>
      <div>
        <p>
          <Rich text={project.description} />
        </p>
        <Tools names={project.technologies} on={id} />
        <ProjectLinks links={project.links} />
      </div>
    </div>
  );
}

function FilmBoard({ id, project, video }: { id: ProjectId; project: Project; video: NonNullable<Project["video"]> }) {
  const [open, setOpen] = useState(false);
  const parked = useParked(id);
  useCover("project", open);

  return (
    <>
      <Film id={id} title={project.title} video={video} playing={parked && !open} onOpen={() => setOpen(true)} />
      <div className="ad" data-project={project.title}>
        <div>
          <Title of={id}>{project.title}</Title>
          <p className="meta">{years(project.dates)}</p>
          <Button className="mt-auto self-start" onClick={() => setOpen(true)}>
            See the project
          </Button>
        </div>
        <div>
          <p>
            <Rich text={video.blurb} />
          </p>
          <ProjectLinks links={project.links} />
        </div>
        {/* What the project page says, for readers that can't open it: search engines, and a page without 3D. */}
        <div className="film-more">
          <p>
            <Rich text={project.description} />
          </p>
          <Tools names={project.technologies} on={id} />
        </div>
      </div>
      <ProjectPage project={project} open={open} onOpenChange={setOpen} />
    </>
  );
}

/** The film as the billboard's picture, silent and only while you're parked beside it. Pressing it opens the full one. */
function Film({
  id,
  title,
  video,
  playing,
  onOpen,
}: {
  id: ProjectId;
  title: string;
  video: NonNullable<Project["video"]>;
  playing: boolean;
  onOpen: () => void;
}) {
  const film = useRef<HTMLVideoElement>(null);
  // The four posters wait until you're in Barangay Projects, so they never slow the way in.
  const nearby = useTownState((s) => s.plain || stopAt(s.near)?.brgy === stopAt(id)?.brgy);

  useEffect(() => {
    const v = film.current!;
    // React leaves `muted` out of the server's HTML, and without it browsers refuse to play.
    v.muted = true;
    if (playing && !matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
    else v.pause();
  }, [playing]);

  return (
    <button
      type="button"
      className="film"
      aria-label={`Watch the ${title} film, ${video.duration} seconds`}
      onClick={onOpen}>
      <video
        ref={film}
        src={video.src.replace(/\.mp4$/, "-540p.mp4")}
        poster={nearby ? video.poster : undefined}
        preload="none"
        muted
        loop
        playsInline
        tabIndex={-1}
      />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image would load it with scripts on too */}
        <img src={video.poster} alt="" />
      </noscript>
      <span className="film-play" />
      <span className="film-length">{`0:${String(video.duration).padStart(2, "0")}`}</span>
    </button>
  );
}
