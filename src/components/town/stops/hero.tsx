"use client";

import { useTown } from "@/components/town/context";
import { Title } from "@/components/town/stop";
import { Tools } from "@/components/town/tools";
import { Button } from "@/components/ui/button";
import { DATA } from "@/data/resume";

const TOOLS = ["TypeScript", "React", "Next.js", "PostgreSQL", "Supabase", "n8n", "Anthropic", "MCP"];

/** The opening: Ace's name stands in the town as letters, and this is what's written on the lake below it. */
export function Hero() {
  const town = useTown();
  return (
    <section className="hero" data-stop="hero" data-there="">
      <Title of="hero" className="sr-only">
        {DATA.name}
      </Title>
      {/* Holds the letters' place until the town is up, and keeps it if there's never any 3D. */}
      <p className="hero-name" aria-hidden>
        {DATA.name.split(" ").map((word) => (
          <span key={word}>{word}</span>
        ))}
      </p>
      <div className="intro">
        <div>
          <p className="intro-kind">Full-stack, automation and AI</p>
          <p className="intro-lead">
            I build production systems <span className="whitespace-nowrap">end-to-end</span>, from the first stakeholder
            call to the thing running in production.
          </p>
          <Tools names={TOOLS} on="hero" />
        </div>
        <div className="intro-go">
          <Button size="lg" className="[@media(max-aspect-ratio:1/1)]:min-h-13.5" onClick={() => town.step(1)}>
            Start the drive
          </Button>
          <p>Open to full-time and contract</p>
        </div>
      </div>
    </section>
  );
}
