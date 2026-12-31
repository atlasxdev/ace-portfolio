"use client";

import { CalendarDays, Mail } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";

import { CalendlyEmbed } from "@/components/calendly-embed";
import { useCover, useTap } from "@/components/town/context";
import { EndCard } from "@/components/town/signs";
import { Stop, Title } from "@/components/town/stop";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DATA } from "@/data/resume";
import { writeToAce } from "@/lib/mail";

const { email, social } = DATA.contact;

/**
 * The end of the road: a signpost with a board for every way to reach me, next
 * to the mailbox. Writing opens the mailbox, and calling opens the calendar.
 */
export function Signpost() {
  useTap((id) => {
    if (id !== "mailbox") return false;
    writeToAce();
    return true;
  });

  return (
    <Stop id="lot" still>
      <div className="signs" data-pin="signs" data-em="56">
        <EndCard />
        <div className="sign-head">
          <Title of="lot">Have a system that needs building?</Title>
          <p>A role, a project, or a process that should run itself.</p>
          <p>
            <b>{DATA.name}</b>, {DATA.location}. Open to full-time and contract.
          </p>
        </div>
        <button type="button" className="sign sign-write" onClick={() => writeToAce()}>
          <Mail aria-hidden />
          Write to me
        </button>
        <Link href="/schedule" scroll={false} className="sign sign-call">
          <CalendarDays aria-hidden />
          <span>
            Schedule a call <small>15 minutes</small>
          </span>
        </Link>
        <a href={`mailto:${email}`} className="sign sign-email">
          {email}
        </a>
        <div className="sign-pair">
          {[social.LinkedIn, social.GitHub].map(({ name, url }) => (
            <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="sign">
              {name}
            </a>
          ))}
        </div>
      </div>
      <Booking />
    </Stop>
  );
}

/** The calendar, over the town. It's open whenever the address is /schedule. */
function Booking() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useCover("booking", open);

  const read = useEffectEvent(() => setOpen(location.pathname === "/schedule"));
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
    if (!next) history.replaceState(null, "", "/#contact");
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="max-w-[620px] portrait:max-w-none">
        <DialogHeader className="pb-5">
          <DialogTitle>Let&rsquo;s talk</DialogTitle>
          <DialogDescription>
            Pick a time for a 15-minute call: a role, a project, or just a question.
          </DialogDescription>
        </DialogHeader>
        <CalendlyEmbed />
      </DialogContent>
    </Dialog>
  );
}
