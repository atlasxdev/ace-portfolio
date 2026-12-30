"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useTap, useTown } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Panel, Stop, Title } from "@/components/town/stop";
import { Spot } from "@/components/town/stops/work/spot";
import { APPROACH } from "@/data/approach";

/** What ticking each line does to the lot, as the sign on it says before you do. */
const PUTS_UP = ["to start the house", "for the floor", "for the frame", "for walls and a roof", "to finish it"];
const LAST = APPROACH.length - 1;

/** How I work, as a list on a yellow pad. Each thing ticked off puts more of the house up on the lot beside it. */
export function ApproachList() {
  const town = useTown();
  const [stage, setStage] = useState(-1);
  const list = useRef<HTMLOListElement>(null);

  const build = (n: number) => {
    setStage(n);
    town.setStage(n);
  };
  /** The next line on the list, or a new house after the last. */
  const next = () => build(stage === LAST ? -1 : stage + 1);
  useTap((id) => {
    if (!id.startsWith("stage")) return false;
    next();
    return true;
  });

  // Tapping the house can move the list on past what's showing, so bring the
  // current line into the panel. Not scrollIntoView: that would also scroll the road.
  useEffect(() => {
    const line = list.current!.children[Math.max(0, stage)];
    const pad = line.closest(".in")!;
    const { top, bottom } = line.getBoundingClientRect();
    const view = pad.getBoundingClientRect();
    const by =
      stage < 1 ? -pad.scrollTop : top < view.top + 40 ? top - view.top - 70 : Math.max(0, bottom - view.bottom + 50);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (by) pad.scrollBy({ top: by, behavior: calm ? "instant" : "smooth" });
  }, [stage]);

  return (
    <Stop id="w0">
      <Panel className="pad">
        <Title of="w0">My list for every build</Title>
        <p className="pad-how">Tick them off and the house gets built.</p>
        <ol ref={list}>
          {APPROACH.map((s, i) => (
            <li key={s.stage}>
              {/* Ticking a line ticks everything before it; pressing the current one unticks it. */}
              <button
                type="button"
                aria-pressed={i <= stage}
                data-next={i === stage + 1 || undefined}
                onClick={() => build(i === stage ? stage - 1 : i)}>
                <svg viewBox="0 0 34 34" aria-hidden>
                  <path d="M5 6.5 28.5 5l1 23.5L6 29.5Z" />
                  <path className="tick" pathLength="1" d="m9 17 7 8L31 3" />
                </svg>
                <b>{s.stage}</b> <strong>{s.title}</strong>
              </button>
              <p>
                <Rich text={s.body} />
              </p>
            </li>
          ))}
        </ol>
        <div className="links">
          <Link href="/blog/sdlc-in-claude-code">Read the full write-up</Link>
        </div>
      </Panel>
      <ul className="lot-sign">
        <Spot id={stage < 0 ? "stage-lot" : `stage${stage}`} up={12} over>
          <button type="button" onClick={next}>
            {stage === LAST ? "House built. Start again" : `Tick ${APPROACH[stage + 1].stage} ${PUTS_UP[stage + 1]}`}
          </button>
        </Spot>
      </ul>
    </Stop>
  );
}
