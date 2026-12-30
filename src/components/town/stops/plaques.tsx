"use client";

import { Rich } from "@/components/town/rich";
import { Panel, Stop, Title } from "@/components/town/stop";
import { swing } from "@/components/town/stops/swing";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";

/** The awards, as wood and brass plaques. */
export function Plaques() {
  return (
    <Stop id="awards">
      <Panel className="plaques">
        <Title of="awards" className="sr-only">
          Recognition
        </Title>
        <ul>
          {DATA.awards.map((award) => (
            <li key={award.title} className="plaque" onPointerEnter={swing}>
              <span className="plaque-star" aria-hidden />
              <h3>
                <Rich text={award.title} />
              </h3>
              <p>
                <Rich text={award.citation} />
              </p>
              <p className="plaque-by">
                Awarded by{" "}
                <a href={award.issuerUrl} target="_blank" rel="noopener noreferrer">
                  {award.issuer}
                </a>
                <br />
                {award.date}
              </p>
              <Button asChild variant="ink" size="sm" className="min-h-11.5 bg-[#33230a] px-6 hover:bg-[#4a3512]">
                <a
                  href={award.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View certificate for ${award.title}`}>
                  View certificate
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </Stop>
  );
}
