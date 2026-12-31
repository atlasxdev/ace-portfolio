"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useCover } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Stop, Title } from "@/components/town/stop";
import { useLoading } from "@/components/town/stops/nearby";
import { ProjectLinks, ProjectPage, years } from "@/components/town/stops/work/project-page";
import { Tools } from "@/components/town/tools";
import { DATA } from "@/data/resume";
import { type Project, projectHref, PROJECTS, slug, stillOf } from "@/town/road";

/**
 * The town cinema: a poster for every project, all of them at once. Pointing
 * at one plays its film where it hangs, and pressing it opens everything about
 * it. The address says which is open, so each project has a link of its own.
 */
export function Cinema() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  /** The last one opened, which stays there while its page closes. */
  const [project, setProject] = useState<Project | null>(null);
  useCover("project", open);

  const read = useEffectEvent(() => {
    const asked = PROJECTS.find((p) => location.pathname + location.hash === projectHref(p.title));
    setOpen(Boolean(asked));
    if (asked) setProject(asked);
  });
  useEffect(() => {
    const go = () => read();
    go();
    addEventListener("popstate", go);
    addEventListener("hashchange", go);
    return () => {
      removeEventListener("popstate", go);
      removeEventListener("hashchange", go);
    };
  }, [pathname]);

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) history.replaceState(null, "", "/projects");
  };

  return (
    <Stop id="cinema" still>
      <div className="bill" data-scrolls>
        <div className="marquee" data-pin="marquee" data-em="38">
          <Title of="cinema">Everything I&rsquo;ve built</Title>
          <p>
            {PROJECTS.length} projects, now showing. Press a poster, or{" "}
            <a href={DATA.contact.social.GitHub.url} target="_blank" rel="noopener">
              see my code on GitHub
            </a>
            .
          </p>
        </div>
        <ul className="posters" data-pin="posters" data-em="68">
          {PROJECTS.map((p) => (
            <Poster key={p.title} project={p} />
          ))}
        </ul>
      </div>
      {project && <ProjectPage project={project} open={open} onOpenChange={change} />}
    </Stop>
  );
}

function Poster({ project }: { project: Project }) {
  const { title, line, video } = project;
  const loading = useLoading("cinema");
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    const v = film.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // React leaves `muted` out of the server's HTML, and without it browsers refuse to play.
    v.muted = true;
    v.play().catch(() => {});
  };
  const stop = () => {
    setPlaying(false);
    film.current?.pause();
  };

  return (
    <li data-project={title}>
      <Link
        href={projectHref(title)}
        className="poster"
        onPointerEnter={(e) => e.pointerType === "mouse" && play()}
        onPointerLeave={stop}
        onFocus={play}
        onBlur={stop}>
        <span className="poster-still">
          <Image
            src={stillOf(project)}
            alt=""
            width={640}
            height={360}
            sizes="(max-aspect-ratio: 1/1) 46vw, 270px"
            loading={loading}
          />
          {video && (
            <>
              <video
                ref={film}
                src={video.src.replace(/\.mp4$/, "-540p.mp4")}
                preload="none"
                muted
                loop
                playsInline
                tabIndex={-1}
                aria-hidden
                data-playing={playing || undefined}
                onPlaying={() => setPlaying(true)}
              />
              <span className="poster-film">{`Film, 0:${String(video.duration).padStart(2, "0")}`}</span>
            </>
          )}
        </span>
        <h3>{title}</h3>
        <span className="poster-line">{line}</span>
      </Link>
      {/* What its page says, for readers that can't open it: search engines, and a page without 3D. */}
      <div className="film-more">
        <p className="meta">{years(project.dates)}</p>
        {video && <p>{video.blurb}</p>}
        <p>
          <Rich text={project.description} />
        </p>
        <Tools names={project.technologies} on={slug(title)} />
        <ProjectLinks links={project.links} />
      </div>
    </li>
  );
}
