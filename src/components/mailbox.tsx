"use client";

import { useEffect, useState } from "react";

import { ContactForm, EMPTY, MAX_MESSAGE } from "@/components/contact-form";
import { useCover, useTown } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { WRITE_EVENT } from "@/lib/mail";

/**
 * The mailbox. Its door drops open on a letter to me; send it, and the door
 * shuts and the flag goes up. Anything on the site can open it (see lib/mail),
 * with words already in the letter. What you've written waits here if you close it.
 */
export function Mailbox() {
  const town = useTown();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [letter, setLetter] = useState(EMPTY);
  useCover("mailbox", open);

  useEffect(() => {
    // The words somebody was sent here with last, so new ones replace those and never what they typed.
    let before = "";
    const write = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (text) {
        const was = before;
        before = text;
        setLetter((l) => ({
          ...l,
          message: (!l.message.trim() || l.message === was ? text : `${l.message.trimEnd()}\n\n${text}`).slice(
            0,
            MAX_MESSAGE,
          ),
        }));
      }
      setSent(false);
      setOpen(true);
    };
    addEventListener(WRITE_EVENT, write);
    return () => removeEventListener(WRITE_EVENT, write);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* Its door swings out past everything, so nothing round it can scroll or clip. */}
      <DialogContent className="mailbox w-[min(840px,calc(100vw-48px))] bg-transparent landscape:pr-21 portrait:px-2 portrait:pt-2.5 *:data-[slot=dialog-body]:flex *:data-[slot=dialog-body]:overflow-visible portrait:*:data-[slot=dialog-body]:pb-11.5 portrait:*:data-[slot=dialog-close]:-mx-2">
        <div className="mailbox-flag" data-up={sent || undefined} aria-hidden />
        <div className="mailbox-body" data-sent={sent || undefined}>
          <div className="mailbox-in">
            <div className="letter" inert={sent}>
              <DialogTitle>Write to me</DialogTitle>
              <DialogDescription>
                A role, a project, or a process that should run itself. Tell me what you&rsquo;re working on.
              </DialogDescription>
              <ContactForm
                letter={letter}
                onChange={setLetter}
                sent={sent}
                onSent={() => {
                  setLetter(EMPTY);
                  setSent(true);
                  town.say("Sent! Ace will write back.", { ms: 4000, happy: true });
                }}
              />
            </div>
          </div>
          <div className="mailbox-door">
            <div className="mailbox-front" role="status" inert={!sent}>
              {sent && (
                <>
                  <p className="mailbox-sent">Message sent.</p>
                  <p>
                    Thanks. A confirmation is on its way to your inbox, and I&rsquo;ll reply within one to two working
                    days.
                  </p>
                  <Button type="button" onClick={() => setSent(false)}>
                    Send another
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
