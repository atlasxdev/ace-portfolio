"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowUp,
  Briefcase,
  CalendarDays,
  CircleCheck,
  Code,
  FileText,
  Layers,
  Lightbulb,
  Mail,
  Mountain,
  Square,
  X,
  type LucideIcon, MapPin
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import type { ChatEvent } from "@/app/api/chat/route";
import { AgFace } from "@/components/ag-face";
import { PaletteSnake } from "@/components/palette-snake";
import { PaletteSource } from "@/components/palette-source";
import { useCover, useTown, useTownState } from "@/components/town/context";
import { Button, buttonVariants } from "@/components/ui/button";
import { DATA } from "@/data/resume";
import { TECH_BAND } from "@/data/stacks";
import { OPEN_CHAT_EVENT, questionIn } from "@/lib/chat-events";
import { findChatProject } from "@/lib/chat-projects";
import { writeToAce } from "@/lib/mail";
import { QUICK } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { tourOf } from "@/town/guide";
import { PROJECT_AT, PROJECT_IDS } from "@/town/road";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** The reply is still arriving. */
  streaming?: boolean;
  /** The request failed or the stream broke before any text arrived. */
  failed?: boolean;
  /** It failed because the visitor asked too much too fast (a 429). */
  limited?: boolean;
  /** The visitor stopped the reply. */
  stopped?: boolean;
  /** The model judged the visitor wants to reach Ace: offer the contact form. */
  showContact?: boolean;
  /** The visitor wants a call: offer the booking page. */
  showSchedule?: boolean;
  /** Titles of the projects the reply is about, shown as cards. */
  projects?: string[];
  /** Questions the visitor might ask next. */
  followUps?: string[];
};

type Starter = { icon: LucideIcon; text: string; contact?: boolean; brief?: boolean };

const RECRUITER: Starter = { icon: Briefcase, text: "I'm a recruiter. Give me the TL;DR", brief: true };
const MESSAGE: Starter = { icon: Mail, text: "Send Ace a message", contact: true };

const STARTERS: Starter[] = [
  { icon: Layers, text: "What has Ace built recently?" },
  { icon: Code, text: "Which tools does Ace work with?" },
  { icon: FileText, text: "What's the hardest thing Ace has built?" },
  { icon: CircleCheck, text: "Is Ace open to new work?" },
  RECRUITER,
  MESSAGE,
];

/** On a blog post, the chat opens on questions about that post (the route is
 *  told which one the visitor is reading). */
const POST_STARTERS: Starter[] = [
  { icon: FileText, text: "Give me the short version of this post" },
  { icon: Mountain, text: "What was the hardest part here?" },
  { icon: Lightbulb, text: "Why did Ace build it this way?" },
  RECRUITER,
  MESSAGE,
];

const isPost = (path: string) => /^\/blog\/[\w-]+\/?$/.test(path);

/** Ace's biggest builds, the two a recruiter should see first. */
const FLAGSHIP = ["Online Admission System", "Student Information System"];

/**
 * The recruiter's TL;DR, put together from the site's own data rather than
 * asked of the model: it's the same every time, it's instant, and it still
 * works when the model's daily quota has run out.
 */
function recruiterBrief() {
  const [job] = DATA.work;
  return {
    content: [
      `${DATA.name} is a full-stack and automation engineer, currently ${job.title} at ${job.company} (since ${job.start}). He builds web apps, internal tools and automations, and lately focuses on AI-augmented development.`,
      `Core stack: ${TECH_BAND.slice(0, 8)
        .map((t) => t.name)
        .join(", ")}.`,
      "Two projects worth a look are below. To talk, message him or book a 15-minute call.",
    ].join("\n\n"),
    projects: FLAGSHIP.filter((t) => DATA.projects.some((p) => p.title === t)),
    followUps: ["Walk me through the SIS", "Walk me through the admissions portal"],
  };
}

/** Hidden commands: typing "/" in the chat lists them instead of asking the assistant. */
const COMMANDS = [
  { cmd: "/play", label: "Snake", desc: "A quick game, right here" },
  { cmd: "/source", label: "How this site is built", desc: "The stack behind it" },
];

/** What a command opens inside the chat, in place of the conversation. */
type Screen = "play" | "source";

/** Ag's news when a reply lands after the chat was closed. */
const ANSWERED = "Got your answer!";
const LOST = "Couldn't answer that one.";

const matchCommands = (text: string) => COMMANDS.filter((c) => c.cmd.startsWith(text.trim().toLowerCase()));

/** Reads the route's newline-delimited JSON events as they arrive. */
async function readEvents(body: ReadableStream<Uint8Array>, onEvent: (event: ChatEvent) => void) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) onEvent(JSON.parse(line) as ChatEvent);
    }
  }
}

/**
 * Lets streamed text out at a steady typing pace. The model sends it in
 * uneven bursts, often a whole sentence at once, which reads as a jump
 * rather than as writing. Long backlogs drain faster so it never lags far.
 */
function useTypedText(text: string, animate: boolean) {
  const reduced = useReducedMotion();
  // Decided once, at mount: a reply that arrived streaming keeps typing out
  // after the stream ends, rather than jumping to the end with the backlog.
  const [streamed] = useState(animate);
  const [shown, setShown] = useState(animate ? 0 : text.length);
  const smooth = streamed && !reduced;

  useEffect(() => {
    if (!smooth || shown >= text.length) return;
    const frame = requestAnimationFrame(() =>
      setShown((s) => Math.min(text.length, s + Math.max(2, Math.ceil((text.length - s) / 24)))),
    );
    return () => cancelAnimationFrame(frame);
  }, [smooth, shown, text.length]);

  return smooth ? text.slice(0, shown) : text;
}

/** `asked` is set if it was opened before it had loaded (see DeferredChat): the question it was opened with, or "". */
export default function Chatbot({ asked = null }: { asked?: string | null }) {
  const [isOpen, setIsOpen] = useState(asked !== null);
  const [screen, setScreen] = useState<Screen | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  /** The highlighted starter, moved with the arrow keys. */
  const [active, setActive] = useState(0);
  // Closing the chat, however it closes, leaves any command screen.
  if (!isOpen && (screen || active)) {
    setScreen(null);
    setActive(0);
  }
  const town = useTown();
  useCover("chat", isOpen);
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const router = useRouter();
  // The question Ag offers at this stop comes first.
  const near = useTownState((s) => s.near);
  const here = tourOf(near)?.ask;
  const starters = isPost(pathname)
    ? POST_STARTERS
    : here
      ? [{ icon: MapPin, text: here }, ...STARTERS.slice(1)]
      : STARTERS;

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  /** Whatever had focus when the chat opened, to give it back to. */
  const opener = useRef<HTMLElement | null>(null);
  // Set when the chat closes to go somewhere: focus shouldn't go back to a
  // button at the stop you're driving away from.
  const handingOff = useRef(false);
  const isOpenRef = useRef(isOpen);
  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
  });

  const answer = useEffectEvent((question: string) => {
    if (question) ask(question);
  });
  useEffect(() => {
    const open = (e: Event) => {
      setIsOpen(true);
      answer(questionIn(e));
    };
    window.addEventListener(OPEN_CHAT_EVENT, open);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, open);
  }, []);
  useEffect(() => {
    if (asked) answer(asked);
  }, [asked]);

  // ⌘K / Ctrl+K toggles the chat from anywhere; "/" opens it unless you're
  // already typing somewhere. Esc closing comes free from the dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((open) => !open);
        return;
      }
      if (e.key === "/" && !mod && !e.altKey && !isOpenRef.current) {
        const t = e.target as HTMLElement | null;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        e.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Keep the newest text in view while it streams, unless the visitor has
  // scrolled up to reread something. Everything else is read from the top.
  const talking = messages.length > 0 && !screen;
  useEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    if (!isOpen || !scroller || !content) return;
    if (!talking) {
      scroller.scrollTop = 0;
      return;
    }
    let pinned = true;
    const onScroll = () => {
      pinned = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48;
    };
    const observer = new ResizeObserver(() => {
      if (pinned) scroller.scrollTop = scroller.scrollHeight;
    });
    scroller.addEventListener("scroll", onScroll, { passive: true });
    observer.observe(content);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [isOpen, talking]);

  const stop = () => abortRef.current?.abort();

  const runCommand = (cmd: string) => {
    setInput("");
    setScreen(cmd === "/play" ? "play" : "source");
    inputRef.current?.focus();
  };

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    if (question.startsWith("/")) {
      const [command] = matchCommands(question);
      if (command) runCommand(command.cmd);
      return;
    }
    setScreen(null);

    const user: Message = { id: nextId.current++, role: "user", content: question };
    const reply: Message = { id: nextId.current++, role: "assistant", content: "", streaming: true };
    const history = [...messages.filter((m) => m.content), user];
    setMessages((prev) => [...prev, user, reply]);
    setInput("");
    setBusy(true);
    inputRef.current?.focus();

    const patch = (fn: (m: Message) => Message) =>
      setMessages((prev) => prev.map((m) => (m.id === reply.id ? fn(m) : m)));

    const controller = new AbortController();
    abortRef.current = controller;
    // What Ag calls out from the jeepney if the chat has been closed by then.
    let news = ANSWERED;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // The latest exchanges are enough context (an odd count, so it opens on a question); the route caps the length.
          messages: history.slice(-19).map(({ role, content }) => ({ role, content })),
          page: pathname,
        }),
        signal: controller.signal,
      });
      // Rate limited, by Cloudflare's rule on this route or the route's own.
      if (response.status === 429) {
        news = "Slow down a bit!";
        patch((m) => ({ ...m, failed: true, limited: true }));
        return;
      }
      if (!response.ok || !response.body) throw new Error(`Chat request failed (${response.status})`);
      await readEvents(response.body, (event) => {
        if (event.type === "delta") patch((m) => ({ ...m, content: m.content + event.text }));
        else if (event.type === "done") {
          patch((m) => ({
            ...m,
            showContact: event.showContact,
            showSchedule: event.showSchedule,
            projects: event.projects,
            followUps: event.followUps,
          }));
        } else {
          news = LOST;
          patch((m) => ({ ...m, failed: !m.content }));
        }
      });
    } catch (error) {
      if (controller.signal.aborted) {
        news = "";
        patch((m) => ({ ...m, stopped: true }));
      } else {
        console.error("Error sending message:", error);
        news = LOST;
        patch((m) => ({ ...m, failed: !m.content }));
      }
    } finally {
      patch((m) => ({ ...m, streaming: false }));
      abortRef.current = null;
      setBusy(false);
      if (news && !isOpenRef.current) town.say(news, { ms: 4000, happy: news === ANSWERED });
    }
  };

  const leave = () => {
    handingOff.current = true;
    setIsOpen(false);
  };

  /** Closes the chat and drives to a stop. From a blog post, which lies over
   *  the road, the town makes it a link. */
  const drive = (stop: string) => {
    leave();
    town.go(stop);
    town.say("This way!", { happy: true });
  };

  const messageAce = () => {
    leave();
    writeToAce();
  };

  const schedule = () => {
    leave();
    router.push("/schedule");
  };

  const showProject = (title: string) => {
    const building = PROJECT_IDS.find((id) => PROJECT_AT[id] === title);
    if (building) drive(building);
  };

  const brief = () => {
    if (busy) return;
    setScreen(null);
    const user: Message = { id: nextId.current++, role: "user", content: RECRUITER.text };
    const reply: Message = {
      id: nextId.current++,
      role: "assistant",
      streaming: true,
      showContact: true,
      showSchedule: true,
      ...recruiterBrief(),
    };
    setMessages((prev) => [...prev, user, reply]);
    setInput("");
    inputRef.current?.focus();
    // Mounted as streaming so it types out like any other reply.
    setTimeout(() => setMessages((prev) => prev.map((m) => (m.id === reply.id ? { ...m, streaming: false } : m))), 50);
  };

  const pickStarter = (starter: Starter) =>
    starter.contact ? messageAce() : starter.brief ? brief() : ask(starter.text);

  const newChat = () => {
    stop();
    setMessages([]);
    setActive(0);
    inputRef.current?.focus();
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (screen || messages.length > 0 || input) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + starters.length) % starters.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pickStarter(starters[active]);
    }
  };

  const empty = messages.length === 0;
  const commandMode = input.trimStart().startsWith("/");
  const last = messages[messages.length - 1];

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
      <AnimatePresence>
        {isOpen && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={QUICK}
                className="fixed inset-0 z-[60] hidden bg-[#071c26c2] lg:block"
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onOpenAutoFocus={(e) => {
                // Land on the question field, not on the close button.
                e.preventDefault();
                opener.current = document.activeElement as HTMLElement | null;
                inputRef.current?.focus();
              }}
              onCloseAutoFocus={(e) => {
                // Radix only gives focus back to its own trigger, and this has none.
                e.preventDefault();
                if (!handingOff.current) opener.current?.focus({ preventScroll: true });
                handingOff.current = false;
              }}
              onEscapeKeyDown={(e) => {
                // Esc stops a reply in progress first, or leaves a command
                // screen; otherwise it closes.
                if (busy) {
                  e.preventDefault();
                  stop();
                } else if (screen) {
                  e.preventDefault();
                  setScreen(null);
                }
              }}>
              <motion.div
                initial={{ opacity: 0, y: reduced ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduced ? 0 : 10 }}
                transition={QUICK}
                className={cn(
                  // Phones and tablets: the whole screen.
                  "chat-panel fixed inset-0 z-[60] flex h-dvh flex-col bg-card text-foreground",
                  // Desktop: a palette in the middle of it.
                  "lg:m-auto lg:h-fit lg:max-h-[min(82vh,760px)] lg:w-[min(92vw,780px)]",
                )}>
                <DialogPrimitive.Title className="sr-only">Ask Ag about Ace</DialogPrimitive.Title>

                {/* header: touch layouts only; the palette's field is its header */}
                <div className="order-1 flex items-center justify-between gap-3 border-b border-rule py-2 pr-2 pl-3 lg:hidden">
                  <div className="flex items-center gap-2.5">
                    <AgFace thinking={busy} className="w-12" />
                    <div className="leading-tight whitespace-nowrap">
                      <p className="font-bold">Ag</p>
                      <p className="text-sm text-muted-foreground">{busy ? "Thinking" : "Ace's AI assistant"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {screen ? (
                      <Button variant="ghost" size="sm" onClick={() => setScreen(null)} className="px-3">
                        Back
                      </Button>
                    ) : (
                      !empty && (
                        <Button variant="ghost" size="sm" onClick={newChat} className="px-3">
                          New chat
                        </Button>
                      )
                    )}
                    <DialogPrimitive.Close asChild>
                      <Button variant="ghost" size="icon" aria-label="Close chat">
                        <X className="size-6" aria-hidden />
                      </Button>
                    </DialogPrimitive.Close>
                  </div>
                </div>

                {/* question field: the palette's top bar on desktop, the composer at the bottom on touch */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    ask(input);
                  }}
                  className="order-3 bg-soft px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:order-1 lg:border-b lg:border-rule lg:bg-transparent lg:p-0">
                  <div className="flex h-13 items-center gap-2 bg-card pr-1 pl-4 focus-within:shadow-[inset_0_0_0_2px_var(--ink)] md:mx-auto md:max-w-2xl lg:mx-0 lg:h-19 lg:max-w-none lg:gap-3.5 lg:pr-13 lg:pl-6 lg:focus-within:shadow-none">
                    <AgFace thinking={busy} className="hidden w-12 lg:block" />
                    <label htmlFor="chat-question" className="sr-only">
                      {empty ? "Ask Ag about Ace's work" : "Ask a follow-up"}
                    </label>
                    <input
                      id="chat-question"
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={onInputKey}
                      placeholder={empty || screen ? "Ask Ag about Ace's work" : "Ask a follow-up"}
                      autoComplete="off"
                      maxLength={1000}
                      className="h-11 flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted-foreground lg:text-[20px]"
                    />
                    {busy ? (
                      <Button type="button" variant="secondary" size="sm" onClick={stop} aria-label="Stop reply">
                        <Square className="size-3 fill-current" aria-hidden />
                        Stop
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        size="icon"
                        aria-label="Send message"
                        disabled={!input.trim()}
                        // On desktop Enter does it (the footer says so), so the button only turns up once there's something to send.
                        className="lg:disabled:hidden">
                        <ArrowUp className="size-5.5" strokeWidth={2.5} aria-hidden />
                      </Button>
                    )}
                  </div>
                </form>

                {/* transcript */}
                <div
                  ref={scrollRef}
                  className={cn(
                    "order-2 min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]",
                    (empty || commandMode || screen) && "lg:flex-none",
                  )}>
                  <div
                    ref={contentRef}
                    className={cn(
                      "flex min-h-full flex-col md:mx-auto md:max-w-2xl lg:max-w-none",
                      !empty && !commandMode && !screen && "px-4 py-5 lg:px-8 lg:py-6",
                    )}>
                    {commandMode ? (
                      <CommandList matches={matchCommands(input)} onRun={runCommand} />
                    ) : screen === "play" ? (
                      <PaletteSnake />
                    ) : screen === "source" ? (
                      <PaletteSource />
                    ) : empty ? (
                      <Welcome
                        starters={starters}
                        onPost={isPost(pathname)}
                        active={active}
                        onHover={setActive}
                        onPick={pickStarter}
                      />
                    ) : (
                      <div role="log" aria-label="Conversation" className="flex flex-col gap-5">
                        {messages.map((m) =>
                          m.role === "user" ? (
                            <p key={m.id} className="chat-bubble max-w-[85%] self-end px-4 py-2.5 font-semibold">
                              {m.content}
                            </p>
                          ) : (
                            <AssistantMessage
                              key={m.id}
                              message={m}
                              isLast={m === last}
                              onAsk={ask}
                              onContact={messageAce}
                              onSchedule={schedule}
                              onShow={showProject}
                              onLeave={leave}
                            />
                          ),
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* palette footer: who you're talking to, and the keys */}
                <div className="order-4 hidden min-h-12 items-center justify-between bg-soft px-6 text-sm text-muted-foreground lg:flex">
                  <span className="flex items-center gap-4">
                    Ag, Ace&apos;s AI assistant
                    {!empty && !screen && (
                      <button
                        type="button"
                        onClick={newChat}
                        className="min-h-9 font-bold text-foreground underline underline-offset-4">
                        New chat
                      </button>
                    )}
                  </span>
                  <span className="flex items-center gap-5">
                    {screen && !commandMode ? (
                      <>
                        {screen === "play" && <Hint keys={["←", "↑", "↓", "→"]}>to steer</Hint>}
                        <Hint keys={["Esc"]}>to go back</Hint>
                      </>
                    ) : busy ? (
                      <Hint keys={["Esc"]}>to stop</Hint>
                    ) : commandMode ? (
                      <Hint keys={["Enter"]}>to run</Hint>
                    ) : (
                      <>
                        {empty && <Hint keys={["↑", "↓"]}>to move</Hint>}
                        <Hint keys={["Enter"]}>to ask</Hint>
                        <Hint keys={["/"]}>for commands</Hint>
                      </>
                    )}
                  </span>
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="min-w-6 bg-card px-1.5 text-center font-sans text-xs leading-6 font-semibold text-foreground">
      {children}
    </kbd>
  );
}

function Hint({ keys, children }: { keys: string[]; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((k) => (
        <Key key={k}>{k}</Key>
      ))}
      <span className="ml-0.5">{children}</span>
    </span>
  );
}

/** A row to pick: a painted block on touch, on desktop only the highlighted one is. */
const ROW =
  "flex min-h-13 w-full items-center gap-3.5 bg-soft px-4 py-2 text-left font-semibold lg:bg-transparent lg:px-3.5";

function CommandList({ matches, onRun }: { matches: typeof COMMANDS; onRun: (cmd: string) => void }) {
  return (
    <div className="mt-auto flex flex-col gap-2 px-4 py-5 lg:mt-0 lg:gap-1 lg:p-3 lg:pb-4">
      <p className="text-sm text-muted-foreground lg:px-3.5 lg:py-1.5">Hidden commands</p>
      {matches.length === 0 ? (
        <p className="lg:px-3.5 lg:pb-2">No command by that name.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 lg:gap-0">
          {matches.map((c, i) => (
            <li key={c.cmd}>
              <button type="button" onClick={() => onRun(c.cmd)} className={cn(ROW, "lg:hover:bg-soft", i === 0 && "lg:bg-soft")}>
                <span className="min-w-18 font-bold">{c.cmd}</span>
                <span>{c.label}</span>
                <span className="hidden font-normal text-muted-foreground sm:inline">{c.desc}</span>
                {i === 0 && (
                  <span className="ml-auto hidden lg:inline">
                    <Key>Enter</Key>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Welcome({
  starters,
  onPost,
  active,
  onHover,
  onPick,
}: {
  starters: Starter[];
  onPost: boolean;
  active: number;
  onHover: (i: number) => void;
  onPick: (starter: Starter) => void;
}) {
  return (
    <div className="mt-auto flex flex-col gap-5 px-4 py-5 lg:mt-0 lg:gap-1 lg:p-3 lg:pb-4">
      <div className="lg:hidden">
        <AgFace className="mb-3 w-28" />
        <h2 className="text-[30px] leading-[1.08]">
          {onPost ? "Hi, I'm Ag. Ask me about this post." : "Hi, I'm Ag. Ask me about Ace's work."}
        </h2>
        <p className="mt-2 text-muted-foreground">
          I know his projects, the tools he builds with, and how to reach him.
        </p>
      </div>
      <p className="hidden px-3.5 py-1.5 text-sm text-muted-foreground lg:block">
        {onPost ? "About this post" : "Try asking"}
      </p>
      <ul className="flex flex-col gap-1.5 lg:gap-0">
        {starters.map((starter, i) => {
          const Icon = starter.icon;
          const on = i === active;
          return (
            <li key={starter.text}>
              <button
                type="button"
                onClick={() => onPick(starter)}
                onMouseEnter={() => onHover(i)}
                className={cn(ROW, on && "lg:bg-soft")}>
                <Icon className="size-5 shrink-0" aria-hidden />
                {starter.text}
                {on && (
                  <span className="ml-auto hidden lg:inline">
                    <Key>Enter</Key>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AssistantMessage({
  message,
  isLast,
  onAsk,
  onContact,
  onSchedule,
  onShow,
  onLeave,
}: {
  message: Message;
  isLast: boolean;
  onAsk: (text: string) => void;
  onContact: () => void;
  onSchedule: () => void;
  onShow: (title: string) => void;
  onLeave: () => void;
}) {
  const typed = useTypedText(message.content, !!message.streaming);
  const typing = typed.length < message.content.length;
  const settled = !message.streaming && !typing;
  const projects = (message.projects ?? []).map(findChatProject).filter((p) => p !== undefined);

  if (message.streaming && !message.content) {
    return (
      <div role="status" className="flex items-center gap-1 text-muted-foreground">
        <span className="chat-dot" aria-hidden />
        <span className="chat-dot" aria-hidden />
        <span className="chat-dot" aria-hidden />
        <span className="ml-2">Ag is looking through Ace&apos;s projects</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {message.failed ? (
        <p>
          {message.limited
            ? "That's a lot of questions at once. Give Ag a few seconds, then ask again."
            : "Ag couldn't answer that. Try again in a moment, or message Ace directly."}
        </p>
      ) : message.stopped && !message.content ? (
        <p className="text-muted-foreground">Stopped.</p>
      ) : (
        <p className="text-pretty whitespace-pre-wrap">
          {typed}
          {(message.streaming || typing) && <span className="chat-caret" aria-hidden />}
        </p>
      )}

      {settled && (projects.length > 0 || message.showContact || message.showSchedule || message.failed) && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={QUICK}
          className="flex flex-col gap-4">
          {projects.length > 0 && (
            <div className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
              {projects.map((p) => (
                <ProjectCard
                  key={p.title}
                  {...p}
                  className={projects.length > 1 ? "w-[84%] md:w-auto" : "w-full md:w-auto"}
                  onShow={onShow}
                  onLeave={onLeave}
                />
              ))}
            </div>
          )}
          {(message.showContact || message.showSchedule || message.failed) && (
            <div className="flex flex-wrap gap-2">
              {(message.showContact || message.failed) && (
                <Button size="sm" onClick={onContact}>
                  <Mail className="size-4.5" aria-hidden />
                  Message Ace
                </Button>
              )}
              {message.showSchedule && (
                <Button variant="outline" size="sm" onClick={onSchedule}>
                  <CalendarDays className="size-4.5" aria-hidden />
                  Book a call
                </Button>
              )}
            </div>
          )}
        </motion.div>
      )}

      {settled && isLast && !!message.followUps?.length && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...QUICK, delay: 0.1 }}
          className="flex flex-wrap gap-2">
          {message.followUps.map((q) => (
            <Button key={q} variant="secondary" size="sm" onClick={() => onAsk(q)} className="font-semibold">
              {q}
            </Button>
          ))}
        </motion.div>
      )}
    </div>
  );
}

/** What a project's own link says, by what it leads to. */
const LINK_TEXT: Record<string, string> = {
  Website: "Visit the site",
  Store: "Visit the store",
  Source: "Source code",
};

function ProjectCard({
  title,
  href,
  tag,
  summary,
  className,
  onShow,
  onLeave,
}: NonNullable<ReturnType<typeof findChatProject>> & {
  className?: string;
  onShow: (title: string) => void;
  onLeave: () => void;
}) {
  const label = tag ? (LINK_TEXT[tag] ?? `Read the ${tag.toLowerCase()}`) : "Open it";
  const link = "flex min-h-11 items-center font-semibold underline";
  return (
    <div className={cn("flex shrink-0 snap-start flex-col bg-soft px-4 pt-3.5 pb-3", className)}>
      <h3>{title}</h3>
      <p className="mt-1 mb-3 line-clamp-3 text-sm text-muted-foreground">{summary}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1">
        <button type="button" onClick={() => onShow(title)} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "hover:bg-card")}>
          Show me
        </button>
        {href?.startsWith("/") ? (
          <Link href={href} onNavigate={onLeave} className={link}>
            {label}
          </Link>
        ) : (
          href && (
            <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
              {label}
            </a>
          )
        )}
      </div>
    </div>
  );
}
