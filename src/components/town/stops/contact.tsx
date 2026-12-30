"use client";

import Link from "next/link";
import { useState } from "react";

import { CalendlyEmbed } from "@/components/calendly-embed";
import { ContactForm } from "@/components/contact-form";
import { useCover } from "@/components/town/context";
import { Panel, Stop, Title } from "@/components/town/stop";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DATA } from "@/data/resume";
import { BLANK, useToday } from "@/lib/use-today";

const { email, social } = DATA.contact;

/** The hoarding every building site puts up: what's being built, and who to ask. */
export function Signboard() {
  return (
    <Stop id="lot">
      <Panel className="board">
        <Title of="lot">Have a system that needs building?</Title>
        <div className="board-plans">
          <ContactForm />
          <dl>
            <div>
              <dt>Contractor</dt>
              <dd>{DATA.name}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{DATA.location}</dd>
            </div>
            <div>
              <dt>Open to</dt>
              <dd>Full-time and contract</dd>
            </div>
            <div>
              <dt>For work, collabs and everything else</dt>
              <dd>
                <a href={`mailto:${email}`}>{email}</a>
              </dd>
            </div>
            <div>
              <dt>Rather talk?</dt>
              <dd>
                <Link href="/schedule" scroll={false}>
                  Schedule a call
                </Link>
              </dd>
            </div>
            <div>
              <dt>Elsewhere</dt>
              <dd className="links">
                {[social.LinkedIn, social.GitHub].map(({ name, url }) => (
                  <a key={name} href={url} target="_blank" rel="noopener noreferrer">
                    {name}
                  </a>
                ))}
              </dd>
            </div>
          </dl>
        </div>
      </Panel>
    </Stop>
  );
}

/** The waiting shed: a leaf off the wall calendar, and a time to talk. */
export function CallShed() {
  const today = useToday();
  const day = today({ day: "numeric" });
  const [booking, setBooking] = useState(false);
  useCover("booking", booking);

  return (
    <Stop id="shed">
      <Panel className="leafed">
        <div className="leaf" data-blank={day === BLANK || undefined}>
          <p>{today({ month: "long", year: "numeric" })}</p>
          <p className="leaf-day">{day}</p>
          <p>{today({ weekday: "long" })}</p>
        </div>
        <Title of="shed">Let&rsquo;s talk</Title>
        <p>Pick a time for a 15-minute call: a role, a project, or just a question.</p>
        <div className="links">
          <Dialog open={booking} onOpenChange={setBooking}>
            <DialogTrigger asChild>
              <Button>Pick a time</Button>
            </DialogTrigger>
            <DialogContent className="max-w-[1000px] portrait:max-w-none">
              <DialogHeader>
                <DialogTitle>Pick a time</DialogTitle>
                <DialogDescription>A 15-minute call: a role, a project, or just a question.</DialogDescription>
              </DialogHeader>
              <CalendlyEmbed />
            </DialogContent>
          </Dialog>
        </div>
      </Panel>
    </Stop>
  );
}
