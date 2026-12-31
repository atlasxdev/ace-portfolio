"use client";

import { ClockButton } from "@/components/town/clock-card";
import { Scene } from "@/components/town/scene";
import { Signs } from "@/components/town/signs";
import { Title } from "@/components/town/stop";
import { Tools } from "@/components/town/tools";
import { DATA } from "@/data/resume";

const TOOLS = ["TypeScript", "React", "Next.js", "PostgreSQL", "Supabase", "n8n", "Anthropic", "MCP"];

/** The opening: Ace's name stands in the town as letters, and this is what's written on the lake below it. */
export function Hero() {
  return (
    <section className="hero" data-stop="hero" data-there="">
      <Title of="hero" className="sr-only">
        {DATA.name}
      </Title>
      <Scene of="hero" />
      <ClockButton className="phone-clock" />
      {/* Holds the letters' place until the town is up, and keeps it if there's never any 3D. */}
      <p className="hero-name" aria-hidden>
        {DATA.name.split(" ").map((word) => (
          <span key={word}>{word}</span>
        ))}
      </p>
      <div className="intro">
        <div>
          <p className="intro-kind">
            Full-stack, automation and AI. <span>Open to full-time and contract.</span>
          </p>
          <p className="intro-lead">
            I build production systems <span className="whitespace-nowrap">end-to-end</span>, from the first stakeholder
            call to the thing running in production.
          </p>
          <Tools names={TOOLS} on="hero" />
        </div>
        <nav className="intro-go" aria-labelledby="pick-a-sign">
          <h2 id="pick-a-sign">What brings you here?</h2>
          <Signs />
        </nav>
      </div>
    </section>
  );
}
