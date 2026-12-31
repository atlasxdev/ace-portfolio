"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DATA } from "@/data/resume";

type Status = "idle" | "checking" | "sending" | "error";

/** Where Cloudflare's check has got to: still at it, wanting a tick, passed, or not working here. */
type Check = "wait" | "ask" | "pass" | "fail";

export const MAX_MESSAGE = 5000;
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

// One script tag for the page, however many times the form comes back.
let turnstileLoad: Promise<Turnstile> | null = null;
function loadTurnstile() {
  turnstileLoad ??= new Promise<Turnstile>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement("script");
    script.src = TURNSTILE_SRC;
    script.async = true;
    const fail = () => {
      turnstileLoad = null;
      script.remove();
      reject();
    };
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return turnstileLoad;
}

/** The narrowest Cloudflare draws the check, in px. */
const NARROWEST = 300;

/** How long to wait on the check before saying it isn't working, in ms. */
const SLOW = 15_000;

/** What to say about each field that isn't filled in yet, in the order they're read. */
const NEEDED = {
  name: "Add your name first.",
  email: "Add an email I can reply to.",
  message: "Tell me what needs building.",
};
type Field = keyof typeof NEEDED;
const FIELDS = Object.keys(NEEDED) as Field[];

/** What's been written so far. */
export type Letter = Record<Field, string>;
export const EMPTY: Letter = { name: "", email: "", message: "" };

/**
 * The letter in the mailbox. Posts to /api/contact, which emails the message to
 * Ace and sends the visitor a one-time auto-reply.
 *
 * Bot checks: a honeypot field people never see, the time the form was first
 * rendered (so the route can drop instant submissions), and a Cloudflare
 * Turnstile widget whose token the route verifies with Cloudflare.
 */
export function ContactForm({
  letter,
  onChange,
  sent,
  onSent,
}: {
  letter: Letter;
  onChange: (letter: Letter) => void;
  sent: boolean;
  onSent: () => void;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [missing, setMissing] = useState<Field | null>(null);
  const startedAt = useRef(0);
  const widgetEl = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const formEl = useRef<HTMLFormElement>(null);
  const noteEl = useRef<HTMLParagraphElement>(null);
  // Without a site key there's no widget to wait for.
  const [check, setCheck] = useState<Check>(TURNSTILE_SITE_KEY ? "wait" : "pass");
  const [tries, setTries] = useState(0);

  // Set on mount, not during render, which has to stay pure.
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Rendered explicitly, and again for every new letter. It adds a hidden
  // `cf-turnstile-response` input to the form, which FormData picks up.
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || sent) return;
    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        const el = widgetEl.current;
        if (cancelled || !el) return;
        // a phone's letter is narrower than that, so there it's drawn at its narrowest and shrunk to fit
        const room = el.parentElement!.clientWidth;
        if (room < NARROWEST) Object.assign(el.style, { width: `${NARROWEST}px`, scale: String(room / NARROWEST) });
        widgetId.current = turnstile.render(el, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: document.documentElement.dataset.t === "night" ? "dark" : "light",
          size: "flexible",
          // always there to see: hidden, a check that's slow or stuck looks like a form that's broken
          appearance: "always",
          callback: () => setCheck("pass"),
          "before-interactive-callback": () => setCheck("ask"),
          "expired-callback": () => setCheck("wait"),
          "timeout-callback": () => setCheck("ask"),
          "error-callback": () => setCheck("fail"),
        });
      })
      .catch(() => {
        if (!cancelled) setCheck("fail");
      });
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [sent, tries]);

  // Sent before the check was done: it goes as soon as it is.
  useEffect(() => {
    if (status !== "checking") return;
    if (check === "pass") return formEl.current?.requestSubmit();
    const late = setTimeout(() => setCheck((now) => (now === "wait" ? "fail" : now)), SLOW);
    return () => clearTimeout(late);
  }, [status, check]);

  // What it says about the check can come up under the edge of a phone's letter.
  useEffect(() => {
    if (status === "checking" || status === "error") noteEl.current?.scrollIntoView({ block: "nearest" });
  }, [status, check]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    const field = (name: Field) => form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;
    const first = FIELDS.find((name) => !field(name).value.trim() || !field(name).validity.valid) ?? null;
    setMissing(first);
    if (first) {
      setStatus("idle");
      field(first).focus();
      return;
    }

    setError("");
    if (check !== "pass") {
      // it didn't work the last time, so it's started over
      if (check === "fail") {
        setCheck("wait");
        setTries((n) => n + 1);
      }
      return setStatus("checking");
    }
    setStatus("sending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, startedAt: startedAt.current }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        // A token is single-use, so a failed attempt needs a fresh one.
        if (widgetId.current) {
          window.turnstile?.reset(widgetId.current);
          setCheck("wait");
        }
        setError(json.error || "Something went wrong. Please email me directly.");
        setStatus("error");
        return;
      }

      setCheck(TURNSTILE_SITE_KEY ? "wait" : "pass");
      setStatus("idle");
      onSent();
    } catch {
      setError("Couldn’t reach the server. Please email me directly.");
      setStatus("error");
    }
  }

  const checking = status === "checking" && check !== "fail";
  const sending = status === "sending" || (checking && check !== "ask");
  const stuck = status === "checking" && check === "fail";
  const flag = (name: Field) =>
    missing === name ? ({ "aria-invalid": true, "aria-describedby": "contact-note" } as const) : {};
  const field = (name: Field) => ({
    name,
    required: true,
    value: letter[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...letter, [name]: e.target.value }),
    ...flag(name),
  });

  return (
    <form ref={formEl} noValidate onSubmit={onSubmit} className="letter-form">
      <div className="letter-pair">
        <Label>
          Your name
          <Input {...field("name")} maxLength={100} autoComplete="name" />
        </Label>
        <Label>
          Your email
          <Input {...field("email")} type="email" maxLength={254} autoComplete="email" />
        </Label>
      </div>

      <Label>
        What needs building?
        {/* As tall as what's in it, within reason. */}
        <Textarea
          {...field("message")}
          maxLength={MAX_MESSAGE}
          className="field-sizing-content max-h-[min(264px,26dvh)] min-h-[min(132px,16dvh)] [@media(max-height:680px)]:max-h-[20dvh]"
        />
      </Label>

      {/* Honeypot. Off-screen rather than display:none, which some bots skip;
          hidden from assistive tech and the tab order so people never hit it. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {/* As tall as the check is from the start, so nothing moves when it comes. */}
      {TURNSTILE_SITE_KEY && <div ref={widgetEl} className="min-h-[65px] w-full origin-top-left" />}

      <Button type="submit" disabled={sending}>
        {sending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {sending ? "Sending" : "Send message"}
      </Button>

      <p ref={noteEl} id="contact-note" role="status" className="letter-note">
        {missing && NEEDED[missing]}
        {!missing && checking && check === "ask" && "Tick the box above and it sends."}
        {!missing && stuck && (
          <>
            The spam check didn’t load. Try again, or email me:{" "}
            <a href={`mailto:${DATA.contact.email}`}>{DATA.contact.email}</a>
          </>
        )}
        {!missing && status === "error" && (
          <>
            {error} <a href={`mailto:${DATA.contact.email}`}>{DATA.contact.email}</a>
          </>
        )}
      </p>
    </form>
  );
}
