"use client";

import Image from "next/image";
import { useState } from "react";

import { useTown } from "@/components/town/context";
import { Rich } from "@/components/town/rich";
import { Panel, Stop, Title, Words } from "@/components/town/stop";
import { useLoading } from "@/components/town/stops/nearby";
import { Tossable } from "@/components/town/stops/tossable";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";

/** Milestones with a picture in public/town/art (j0.jpg, j1.jpg…). Raise it as pictures are added. */
const PICTURES = 7;

export function JourneyGate() {
  return (
    <Stop id="arch-journey">
      <Words>
        <Title of="arch-journey">How I got here</Title>
        <p>Every milestone along the way, from the first line of code to now.</p>
      </Words>
    </Stop>
  );
}

function Picture({ of: n, sizes, loading }: { of: number; sizes: string; loading: "eager" | "lazy" }) {
  if (n >= PICTURES) return null;
  return (
    <Image
      src={`/town/art/j${n}.jpg`}
      alt=""
      width={960}
      height={640}
      sizes={sizes}
      loading={loading}
      draggable={false}
    />
  );
}

const FULL = "(max-aspect-ratio: 1/1) 100vw, 50vw";

/**
 * A milestone, as a postcard: the message first, the picture on the other
 * side, and the two before it in a pile underneath.
 */
export function Postcard({ n }: { n: number }) {
  const town = useTown();
  const loading = useLoading(`j${n}`);
  const [pictured, setPictured] = useState(false);
  const milestone = DATA.journey[n];
  const when = milestone.dates.replace(/ [–-] /, " to ");
  const title = milestone.title
    .replace(" — ", ", ")
    .replace(": Multimedia Booking System", ", a multimedia booking system");
  const year = milestone.dates.match(/\d{4}/g)?.pop() ?? "Hi";
  const turn = () => setPictured((was) => !was);

  return (
    <Stop id={`j${n}`}>
      <Panel className="postal">
        <div className="postcard-pile" aria-hidden>
          {[n - 2, n - 1]
            .filter((before) => before >= 0)
            .map((before) => (
              <span key={before}>
                <Picture of={before} sizes={FULL} loading={loading} />
              </span>
            ))}
        </div>

        <Tossable
          className="postcard"
          data-side={pictured ? "picture" : "message"}
          onTap={turn}
          onToss={(way) => town.step(way === "left" ? 1 : -1)}>
          <div className="postcard-picture" inert={!pictured}>
            <Picture of={n} sizes={FULL} loading={loading} />
            <p>
              <b>{when}</b>
              <span>{milestone.location}</span>
            </p>
          </div>
          <div className="postcard-back" inert={pictured}>
            <div className="postcard-message">
              <Title of={`j${n}`}>
                <Rich text={title} />
              </Title>
              <p>
                <Rich text={milestone.description} />
              </p>
              {milestone.links.length > 0 && (
                <div className="links">
                  {milestone.links.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                      See the {link.type.toLowerCase()}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <div className="postcard-address">
              <div className="postcard-stamp">
                <Picture of={n} sizes="170px" loading={loading} />
              </div>
              <Postmark year={year} />
              <p className="postcard-to">
                <span>{when}</span>
                <span>{milestone.location}</span>
              </p>
            </div>
          </div>
        </Tossable>

        <Button variant="ink" size="sm" className="postcard-turn px-4.5 text-[17px] font-semibold" onClick={turn}>
          {pictured ? "Read the back" : "See the picture"}
        </Button>
      </Panel>
    </Stop>
  );
}

function Postmark({ year }: { year: string }) {
  return (
    <svg className="postcard-mark" viewBox="0 0 190 104" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2.4">
        <circle cx="52" cy="52" r="44" />
        <circle cx="52" cy="52" r="30" />
        {[34, 48, 62, 76].map((y) => (
          <path key={y} d={`M98 ${y}q12-9 24 0t24 0 24 0 24 0`} />
        ))}
      </g>
      <text x="52" y="58" textAnchor="middle" fill="currentColor">
        {year}
      </text>
    </svg>
  );
}
