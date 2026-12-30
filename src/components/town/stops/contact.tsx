"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { CalendlyEmbed } from "@/components/calendly-embed";
import { useCover, useTap } from "@/components/town/context";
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
import { writeToAce } from "@/lib/mail";
import { BLANK, useToday } from "@/lib/use-today";

const { email, social } = DATA.contact;

/** An envelope, addressed and ready: pressing it, or the mailbox beside it, opens the mailbox. */
export function Envelope() {
  useTap((id) => {
    if (id !== "lot") return false;
    writeToAce();
    return true;
  });

  return (
    <Stop id="lot">
      <Panel className="envelope">
        <div className="envelope-from">
          <Title of="lot">Have a system that needs building?</Title>
          <p>A role, a project, or a process that should run itself.</p>
          <div className="links">
            <Button variant="red" onClick={() => writeToAce()}>
              Write to me
            </Button>
            <Link href="/schedule" scroll={false}>
              Schedule a call
            </Link>
          </div>
        </div>
        <div className="envelope-stamp" aria-hidden>
          <Image src="/town/art/ag.png" alt="" width={150} height={170} />
        </div>
        <address>
          <strong>{DATA.name}</strong>
          <span>{DATA.location}</span>
          <a href={`mailto:${email}`}>{email}</a>
          <span>Open to full-time and contract</span>
          <span className="links">
            {[social.LinkedIn, social.GitHub].map(({ name, url }) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer">
                {name}
              </a>
            ))}
          </span>
        </address>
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
