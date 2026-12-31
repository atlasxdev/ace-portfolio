// The website on a clock that only moves when it's told to, so footage of it is
// smooth however slow this computer is. Every step moves time on by a set
// amount; timers, animation frames, CSS animations and the page's own videos all follow it.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

/** Runs in the page before anything else does. */
function clockwork(startHour, sharp) {
  // the town never draws itself finer than 1.75 or 2 dots to a pixel; a close-up needs more
  if (sharp) {
    const min = Math.min;
    Math.min = (...a) => (a.length === 2 && (a[1] === 1.75 || a[1] === 2) && a[0] === devicePixelRatio ? a[0] : min(...a));
  }
  const realRaf = requestAnimationFrame.bind(window);
  const realTimeout = setTimeout.bind(window);
  const day = new Date();
  // the wall clock starts at an hour in Calamba (UTC+8)
  const base = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()) + (startHour - 8) * 36e5;
  let t = 0;
  let id = 1;
  let free = true;
  const rafs = new Map();
  const timers = new Map();
  const RealDate = Date;
  performance.now = () => t;
  // chance is the same every time too, and it can be told what to say: the fish bite when the film needs them to
  let seed = 11;
  Math.random = () => window.__rig?.luck ?? (seed = (seed * 16807) % 2147483647) / 2147483647;
  window.Date = class extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(base + t);
    }
    static now() {
      return base + t;
    }
  };
  window.requestAnimationFrame = (f) => (rafs.set(id, f), id++);
  window.cancelAnimationFrame = (i) => void rafs.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => (timers.set(id, { f, a, at: t + Math.max(0, ms || 0) }), id++);
  window.setInterval = (f, ms = 0, ...a) => (timers.set(id, { f, a, at: t + Math.max(4, ms), every: Math.max(4, ms) }), id++);
  window.clearTimeout = window.clearInterval = (i) => void timers.delete(i);
  const run = (f, ...a) => {
    try {
      if (typeof f === "function") f(...a);
    } catch (e) {
      console.error("in a step: " + (e.stack || e));
    }
  };
  const advance = (ms) => {
    const to = t + ms;
    for (let guard = 0; guard < 4000; guard++) {
      let next = null;
      for (const [i, k] of timers) if (k.at <= to && (!next || k.at < next[1].at)) next = [i, k];
      if (!next) break;
      const [i, k] = next;
      t = Math.max(t, k.at);
      if (k.every) k.at += k.every;
      else timers.delete(i);
      run(k.f, ...k.a);
    }
    t = to;
    const due = [...rafs.values()];
    rafs.clear();
    for (const f of due) run(f, t);
  };

  // CSS animations and transitions: held, and moved on by hand
  const seen = new WeakMap();
  const animate = (ms) => {
    for (const a of document.getAnimations()) {
      let s = seen.get(a);
      if (s === undefined) {
        a.pause();
        s = 0;
      }
      s += ms;
      seen.set(a, s);
      const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity);
      if (s < end) a.currentTime = s;
      else
        try {
          a.finish();
        } catch {
          a.cancel();
        }
    }
  };

  // videos in the page: play() only marks them, and each step seeks them
  const films = new Set();
  const media = HTMLMediaElement.prototype;
  media.play = function () {
    films.add(this);
    this.preload = "auto";
    this.__on = true;
    this.dispatchEvent(new Event("playing"));
    return Promise.resolve();
  };
  media.pause = function () {
    this.__on = false;
  };
  Object.defineProperty(media, "paused", { get() { return !this.__on; } });
  const seek = (ms) =>
    Promise.all(
      [...films].map((v) => {
        if (!v.__on || !v.isConnected || v.readyState < 1) return;
        return new Promise((done) => {
          v.addEventListener("seeked", done, { once: true });
          realTimeout(done, 700);
          const to = v.currentTime + ms / 1000;
          v.currentTime = to < v.duration ? to : 0;
        });
      }),
    );

  // smooth scrolling runs in the browser's own time, so it's done here instead
  const glide = (el, left, top) => {
    const from = [el.scrollLeft, el.scrollTop];
    const t0 = t;
    const go = () => {
      const u = Math.min(1, (t - t0) / 460);
      const e = 1 - (1 - u) ** 3;
      el.scrollLeft = from[0] + (left - from[0]) * e;
      el.scrollTop = from[1] + (top - from[1]) * e;
      if (u < 1) requestAnimationFrame(go);
    };
    go();
  };
  const scrollTo = Element.prototype.scrollTo;
  Element.prototype.scrollTo = function (o, y) {
    if (o?.behavior !== "smooth") return y === undefined ? scrollTo.call(this, o) : scrollTo.call(this, o, y);
    glide(this, o.left ?? this.scrollLeft, o.top ?? this.scrollTop);
  };
  Element.prototype.scrollBy = function (o, y) {
    const [left, top] = typeof o === "object" ? [o.left ?? 0, o.top ?? 0] : [o, y];
    this.scrollTo({ left: this.scrollLeft + left, top: this.scrollTop + top, behavior: o?.behavior });
  };

  // until filming starts, the clock runs by itself so the page can load
  const loop = () => {
    if (!free) return;
    advance(16.667);
    realRaf(loop);
  };
  realRaf(loop);
  const task = () =>
    new Promise((done) => {
      const c = new MessageChannel();
      c.port1.onmessage = done;
      c.port2.postMessage(0);
    });
  // when the town was first drawn, which is when everything that moves by itself set off
  let born = 0;
  const { drawElements } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.drawElements = function (...a) {
    born = t;
    WebGL2RenderingContext.prototype.drawElements = drawElements;
    return drawElements.apply(this, a);
  };
  window.__rig = {
    hold: () => void (free = false),
    /** How long the town has been going, in ms. */
    age: () => t - born,
    /** Moves time on. `along` is how far along the road to be, in the page's pixels. */
    async step(ms, along) {
      const road = document.querySelector(".road");
      if (along !== null) {
        // a scroll goes further from above than on the road
        const pace = Number(document.querySelector('.road-bar input[type="range"]').max) / (road.scrollWidth - road.clientWidth);
        const left = along / pace;
        if (Math.abs(road.scrollLeft - left) > 1e-3) {
          road.scrollLeft = left;
          road.dispatchEvent(new Event("scroll"));
        }
      }
      // Left alone, the town only draws itself 20 or 30 times a second. A key that does nothing makes it draw every
      // time, and keeps Ag awake.
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }));
      advance(ms);
      await seek(ms);
      await task();
      animate(ms);
      const ag = document.querySelector(".ag").getBoundingClientRect();
      return [ag.left + ag.width / 2, ag.top + ag.height / 2];
    },
    hour(h) {
      const i = document.querySelector(".clock-sky input");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, String(h));
      i.dispatchEvent(new Event("input", { bubbles: true }));
    },
  };
}

/** Opens the site at a size, `w` by `h` CSS pixels, with the clock held once the town is up. */
export async function open({ base, w, h, dpr, hour, path = "/", kept = {} }) {
  const size = { w, h };
  if (!existsSync(CHROME)) throw new Error(`No Chrome at ${CHROME}: set CHROME`);
  const puppeteer = createRequire(import.meta.url)("puppeteer-core");
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    // Graphite takes a second to hand over each picture with this graphics card; without it, a tenth of that
    args: ["--use-angle=d3d11", "--disable-features=SkiaGraphite", "--hide-scrollbars", "--force-color-profile=srgb", "--mute-audio"],
  });
  const tall = h > w;
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: tall, hasTouch: tall });
  page.on("pageerror", (e) => console.log("  page error:", e.message.slice(0, 200)));
  await page.evaluateOnNewDocument(clockwork, hour, dpr > (tall ? 2 : 1.75));
  // what somebody who's been here before would have
  await page.evaluateOnNewDocument((kept) => Object.entries(kept).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), kept);
  await page.evaluateOnNewDocument(() => {
    addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.id = "film";
      document.head.append(s);
    });
  });
  await page.goto(new URL(path, base).href, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".town[data-ready]", { timeout: 60_000 });
  // pictures and fonts come in, and the words at each stop are drawn once
  await new Promise((r) => setTimeout(r, 7000));
  await page.evaluate(() => window.__rig.hold());
  const cdp = await page.createCDPSession();
  return {
    browser,
    page,
    step: (ms, along = null) => page.evaluate((ms, x) => window.__rig.step(ms, x), ms, along),
    age: () => page.evaluate(() => window.__rig.age()),
    style: (css) =>
      page.evaluate((css) => void (document.querySelector("#film").textContent = css), `*{caret-color:transparent!important;cursor:none!important}${css}`),
    hour: (h) => page.evaluate((h) => window.__rig.hour(h), h),
    /** What chance says from now on, 0 to 1, or null for anything. */
    luck: (v) => page.evaluate((v) => void (window.__rig.luck = v ?? undefined), v),
    /**
     * The part of the page a 9:16 window looks at, at the size it will be in the film. The browser only cuts at
     * whole pixels, so this is a little more than was asked for, and says from where and how big it came out.
     */
    async picture([x, y, w], across) {
      const [left, top] = [Math.max(0, Math.floor(x) - 1), Math.max(0, Math.floor(y) - 1)];
      const clip = {
        x: left,
        y: top,
        width: Math.min(size.w - left, Math.ceil(w) + 3),
        height: Math.min(size.h - top, Math.ceil((w * 16) / 9) + 3),
        scale: across / w,
      };
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 97, optimizeForSpeed: true, clip });
      return { jpeg: Buffer.from(data, "base64"), from: [left, top], view: [x, y, w] };
    },
    /** How far along the road each stop is, asked of the page itself: it says so when a link to one is followed. */
    async places() {
      return page.evaluate(() => {
        const road = document.querySelector(".road");
        const length = road.scrollWidth - road.clientWidth;
        const slider = document.querySelector('.road-bar input[type="range"]');
        const pace = Number(slider.max) / length;
        const own = Object.getOwnPropertyDescriptor(road, "scrollTo");
        const at = { hero: 0 };
        let to = 0;
        road.scrollTo = (o) => void (to = o.left);
        const ids = [...document.querySelectorAll("[data-stop]")].map((e) => e.dataset.stop);
        const next = document.querySelector(".road-step:not([data-back])");
        for (const id of ids.slice(1)) {
          next.click();
          at[id] = to * pace;
        }
        if (own) Object.defineProperty(road, "scrollTo", own);
        else delete road.scrollTo;
        // and it isn't on its way anywhere now
        slider.value = "0";
        slider.dispatchEvent(new Event("input", { bubbles: true }));
        return at;
      });
    },
  };
}
