"use client";

import Image from "next/image";

import { Rich } from "@/components/town/rich";
import { Stop, Title } from "@/components/town/stop";
import { useLoading } from "@/components/town/stops/nearby";
import { DATA } from "@/data/resume";

/** Who Ace is, printed on the tarpaulin at the plaza. The town lays `data-pin` over the cloth and sizes its text. */
export function About() {
  const loading = useLoading("home");
  return (
    <Stop id="home" still>
      <div className="tarp" data-pin="tarp">
        <Image
          src={DATA.avatarUrl}
          alt={`${DATA.name} sitting on a mountain ridge`}
          width={1536}
          height={2048}
          sizes="(max-aspect-ratio: 1/1) 104px, 22vw"
          loading={loading}
        />
        <div>
          <Title of="home">I’m Ace, from {DATA.location}.</Title>
          {DATA.summary.split("\n\n").map((paragraph) => (
            <p key={paragraph}>
              <Rich text={paragraph} />
            </p>
          ))}
        </div>
      </div>
    </Stop>
  );
}
