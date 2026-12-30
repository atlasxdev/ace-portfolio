"use client";

import { Check, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useParked, useTown } from "@/components/town/context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DATA } from "@/data/resume";
import { PREFILL_EVENT } from "@/lib/prefill";

type Status = "idle" | "sending" | "sent" | "error";

const MAX_MESSAGE = 5000;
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
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject());
    script.onerror = () => {
      turnstileLoad = null;
      reject();
    };
    document.head.appendChild(script);
  });
  return turnstileLoad;
}

/** What to say about each field that isn't filled in yet, in the order they're read. */
const NEEDED = { name: "Add your name first.", email: "Add an email I can reply to.", message: "Tell me what needs building." };
type Field = keyof typeof NEEDED;
const FIELDS = Object.keys(NEEDED) as Field[];

/**
 * The form on the signboard. Posts to /api/contact, which emails the message to
 * Ace and sends the visitor a one-time auto-reply.
 *
 * Bot checks: a honeypot field people never see, the time the form was first
 * rendered (so the route can drop instant submissions), and a Cloudflare
 * Turnstile widget whose token the route verifies with Cloudflare.
 */
export function ContactForm() {
  const town = useTown();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [missing, setMissing] = useState<Field | null>(null);
  const [message, setMessage] = useState("");
  const startedAt = useRef(0);
  const prefilled = useRef("");
  const widgetEl = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  // Without a site key there's no widget to wait for.
  const [verified, setVerified] = useState(!TURNSTILE_SITE_KEY);

  // The form is on the road for the whole visit, so Cloudflare is only called
  // on once somebody stops here or starts typing.
  const parked = useParked("lot");
  const [wanted, setWanted] = useState(false);
  if (parked && !wanted) setWanted(true);

  // Set on mount, not during render: the server render would otherwise stamp
  // the build time, and every submission would look minutes old.
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Words sent over from elsewhere on the road. They replace the last ones sent,
  // but never what the visitor typed: those go above.
  useEffect(() => {
    const fill = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      const before = prefilled.current;
      prefilled.current = text;
      setMessage((typed) =>
        (!typed.trim() || typed === before ? text : `${typed.trimEnd()}\n\n${text}`).slice(0, MAX_MESSAGE),
      );
      setStatus((s) => (s === "sent" ? "idle" : s));
    };
    window.addEventListener(PREFILL_EVENT, fill);
    return () => window.removeEventListener(PREFILL_EVENT, fill);
  }, []);

  // Rendered explicitly, once it's wanted. It adds a hidden
  // `cf-turnstile-response` input to the form, which FormData picks up.
  const sent = status === "sent";
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !wanted || sent) return;
    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !widgetEl.current) return;
        widgetId.current = turnstile.render(widgetEl.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: document.documentElement.dataset.t === "night" ? "dark" : "light",
          size: "flexible",
          // most people never see it; it only takes up room when it has to ask
          appearance: "interaction-only",
          callback: () => setVerified(true),
          "expired-callback": () => setVerified(false),
          "error-callback": () => setVerified(false),
        });
      })
      .catch(() => console.error("Contact form: Turnstile failed to load"));
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [wanted, sent]);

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

    setStatus("sending");
    setError("");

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
          setVerified(false);
        }
        setError(json.error || "Something went wrong. Please email me directly.");
        setStatus("error");
        return;
      }

      form.reset();
      setMessage("");
      setVerified(!TURNSTILE_SITE_KEY);
      setStatus("sent");
      town.say("Sent! Ace will write back.", { happy: true });
    } catch {
      setError("Couldn’t reach the server. Please email me directly.");
      setStatus("error");
    }
  }

  if (sent) {
    return (
      <div className="board-form" role="status">
        <p className="board-note flex items-center gap-2.5">
          <Check className="size-5 text-available" aria-hidden />
          Message sent.
        </p>
        <p>
          Thanks — a confirmation is on its way to your inbox, and I&rsquo;ll reply within one to two working days.
        </p>
        <Button type="button" variant="outline" onClick={() => setStatus("idle")}>
          Send another
        </Button>
      </div>
    );
  }

  const sending = status === "sending";
  const flag = (name: Field) =>
    missing === name ? ({ "aria-invalid": true, "aria-describedby": "contact-note" } as const) : {};

  return (
    <form noValidate onSubmit={onSubmit} onFocus={() => setWanted(true)} className="board-form">
      <p>A role, a project, or a process that should run itself. Tell me what you&rsquo;re working on.</p>

      <div className="board-pair">
        <Label>
          Your name
          <Input name="name" required maxLength={100} autoComplete="name" {...flag("name")} />
        </Label>
        <Label>
          Your email
          <Input name="email" type="email" required maxLength={254} autoComplete="email" {...flag("email")} />
        </Label>
      </div>

      <Label>
        What needs building?
        <Textarea
          name="message"
          required
          maxLength={MAX_MESSAGE}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          {...flag("message")}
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

      {TURNSTILE_SITE_KEY && <div ref={widgetEl} className="w-full" />}

      <Button
        type="submit"
        disabled={sending || !verified}
        title={verified ? undefined : "Waiting for the verification check"}>
        {sending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {sending ? "Sending" : "Send message"}
      </Button>

      <p id="contact-note" role="status" className="board-note">
        {missing && NEEDED[missing]}
        {!missing && status === "error" && (
          <>
            {error} <a href={`mailto:${DATA.contact.email}`}>{DATA.contact.email}</a>
          </>
        )}
      </p>
    </form>
  );
}
