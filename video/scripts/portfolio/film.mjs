// Films the website for PortfolioTikTok, shot by shot.
//
//   node scripts/portfolio/film.mjs                                   every shot, from http://localhost:3003
//   node scripts/portfolio/film.mjs --base http://localhost:3000 map  one shot, from another build
//   node scripts/portfolio/film.mjs --draft store workshop            a quick look: 12 frames a second, no blur, no clip
//
// Shots next to each other are one take of the town, and it's always run from its start: that way the same people walk
// by at the same moment however many of them are filmed, and a new shot joins its neighbours.
//
// Writes public/portfolio/<shot>.mp4 and, in src/portfolio/taps.json, where on screen everything was pressed.
// Frames are kept in FRAMES (a temporary folder), not here.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";

import { open } from "./rig.mjs";
import { BEAT, FPS, SHOTS, TAKES } from "./shots.mjs";

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 1).length > 0 : false);
const value = (name, or) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : or);
const draft = flag("--draft");
const base = value("--base", "http://localhost:3003");
const names = args.length ? args : Object.keys(SHOTS);
for (const name of names) if (!SHOTS[name]) throw new Error(`No shot called ${name}. There's ${Object.keys(SHOTS).join(", ")}.`);
const FRAMES = process.env.FRAMES ?? join(tmpdir(), "portfolio-film");
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const CLIPS = here("../../public/portfolio/");
const TAPS = here("../../src/portfolio/taps.json");
const FFMPEG = here("../../node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe");
const W = 1080;
/** How far something may move between the pictures that are averaged, in pixels of the film. */
const SMEAR = 5;
const MOST = 14;
/** How much of each frame the shutter is open for. */
const SHUTTER = 0.5;
/**
 * How long the town has been going when a take starts, in ms. The people, the clouds and the birds go by this, so it
 * decides who walks past when. It has to be longer than the page takes to load.
 */
const AGE = 24_000;

/** Workers that develop frames while the next ones are being filmed. */
function darkroom(n) {
  const idle = [];
  const waiting = [];
  const all = Array.from({ length: n }, () => new Worker(new URL("./develop.mjs", import.meta.url)));
  let left = 0;
  let done = null;
  const next = (w) => {
    const job = waiting.shift();
    if (job) w.postMessage(job);
    else idle.push(w);
  };
  for (const w of all) {
    w.on("message", () => {
      left--;
      next(w);
      if (!left) done?.();
    });
    w.on("error", (e) => {
      throw e;
    });
    idle.push(w);
  }
  return {
    async add(job) {
      left++;
      waiting.push(job);
      const w = idle.pop();
      if (w) next(w);
      while (waiting.length > 6) await new Promise((r) => setTimeout(r, 20));
    },
    finish: () => (left ? new Promise((r) => (done = r)) : Promise.resolve()),
    close: () => all.forEach((w) => w.terminate()),
  };
}

/** Finds "selector >> 2" or "selector >> words" and says where its middle is. */
const find = (page, where) =>
  page.evaluate((where) => {
    const [sel, which] = where.split(" >> ");
    const plain = (t) => t.replace(/\u00ad/g, "").replace(/\u2011/g, "-").trim();
    const all = [...document.querySelectorAll(sel)];
    const el = which === undefined ? all[0] : /^\d+$/.test(which) ? all[which] : all.find((e) => plain(e.textContent).includes(which));
    if (!el) throw new Error("nothing at " + where);
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height];
  }, where);

/** Winds the films on the posters to a time each, in seconds. */
const cue = (page, times) =>
  page.evaluate(async (times) => {
    for (const li of document.querySelectorAll("[data-project]")) {
      const v = li.querySelector("video");
      const at = times[li.dataset.project];
      if (at === undefined) continue;
      v.preload = "auto";
      v.load();
      await new Promise((done) => v.addEventListener("loadeddata", done, { once: true }));
      v.currentTime = at;
      await new Promise((done) => v.addEventListener("seeked", done, { once: true }));
    }
  }, times);

/** Presses things and waits, before a take starts: how it gets out on the lake. */
async function prepare(town, steps) {
  for (const s of steps) {
    if (s.click) {
      await find(town.page, s.click);
      await town.page.evaluate((where) => {
        const [sel, words] = where.split(" >> ");
        [...document.querySelectorAll(sel)].find((e) => !words || e.textContent.includes(words)).click();
      }, s.click);
    }
    if ("luck" in s) await town.luck(s.luck);
    if (s.key) await town.page.keyboard.down(s.key);
    const { until, wait = until ? 30_000 : 100 } = s;
    for (let ms = 0; ms < wait; ms += 25) {
      await town.step(25, null);
      if (until && (await town.page.evaluate(`!!(${until})`))) break;
      if (until && ms + 25 >= wait) throw new Error("never got to: " + until);
      // what's still being downloaded comes in its own time
      if (s.loads) await new Promise((r) => setTimeout(r, 10));
    }
    if (s.key) await town.page.keyboard.up(s.key);
  }
}

/** Films shots that are in the same take, in one go: from its start, so that everybody is where they'd be. */
async function film(names) {
  const first = SHOTS[names[0]];
  const { take } = first;
  const dirs = {};
  for (const name of names) {
    dirs[name] = join(FRAMES, name + (draft ? "-draft" : ""));
    rmSync(dirs[name], { recursive: true, force: true });
    mkdirSync(dirs[name], { recursive: true });
  }
  const t0 = Date.now();
  const town = await open({ base, w: take.w, h: take.h, dpr: draft ? 1 : first.dpr ?? take.dpr, hour: take.hour(take.start), kept: take.kept });
  const at = await town.places();
  const ids = Object.keys(at);
  const far = ([id, on]) => at[id] + (on ? (at[ids[ids.indexOf(id) + 1]] - at[id]) * on : 0);
  // out on the lake nobody's on the road
  const road = (b) => (!take.road || b >= take.leaves ? null : take.road(b, (k) => (Array.isArray(k) ? far(k) : k)));
  await town.style(first.css);
  if (take.cue) await cue(town.page, take.cue);
  const room = darkroom(3);
  const ms = 1000 / FPS;
  let hour = null;
  const light = async (b) => {
    const h = +take.hour(b).toFixed(3);
    if (h !== hour) await town.hour((hour = h));
  };
  await light(take.start);
  // not so far at a time that the town thinks this computer can't keep up
  if (take.loads) await prepare(town, take.loads);
  for (let age = await town.age(); age < AGE; age += 25) await town.step(Math.min(25, AGE - age), road(take.start));
  if ((await town.age()) > AGE + 1) throw new Error("It took too long to load: put AGE up");
  if (take.before) await prepare(town, take.before);

  const acts = take.acts.map(([b, a]) => ({ b, ...a, done: false }));
  const letters = [];
  let taps = [];
  const act = async (b, i) => {
    for (const a of acts) {
      if (a.done || b < a.b - 1e-6) continue;
      a.done = true;
      if (a.skip) {
        // time the film leaves out
        for (let ms = 0; ms < a.skip; ms += 25) await town.step(25, null);
        continue;
      }
      if (a.type) {
        const [x, y] = await find(town.page, a.into);
        await town.page.mouse.click(x, y);
        [...a.type].forEach((c, k) => letters.push({ c, b: a.b + (k / a.type.length) * a.beats }));
        continue;
      }
      if (a.click) {
        // something the film doesn't show
        await town.page.evaluate((s) => document.querySelector(s).click(), a.click);
        continue;
      }
      const [x, y, w, h] = await find(town.page, a.press ?? a.over);
      const p = [x + (a.by?.[0] ?? 0), y + (a.by?.[1] ?? 0)];
      await town.page.mouse.move(...p);
      if (a.press) await town.page.mouse.click(...p);
      // the finger's drawn next to words rather than on them
      const f = a.beside ? [x + (a.beside[0] * w) / 2 + (a.beside[2] ?? 0), y + (a.beside[1] * h) / 2 + (a.beside[3] ?? 0)] : p;
      if (i >= 0) taps.push({ f: i, at: f, kind: a.press ? "tap" : "over" });
    }
    while (letters.length && letters[0].b <= b) await town.page.keyboard.type(letters.shift().c);
  };

  let b0 = Math.round(take.start * BEAT);
  for (const name of names) {
    const shot = SHOTS[name];
    // up to where the shot starts
    for (; b0 < shot.from * BEAT; b0++) {
      const b = b0 / BEAT;
      await light(b);
      await act(b, -1);
      await town.step(ms, road(b + 1 / BEAT));
    }
    await town.style(shot.css);
    const view = take.view;
    const frames = shot.beats * BEAT;
    const ag = [];
    taps = [];
    let taken = 0;
    for (let i = 0; i < frames; i++, b0++) {
      const b = b0 / BEAT;
      await light(b);
      await act(b, i);
      // the page is a tenth of a second behind the scroll, so look at how fast it has been going
      const pixels = (k) => (road(b) === null ? 0 : road(b - k / BEAT + 1 / BEAT) - road(b - k / BEAT));
      const [v, u] = [view(b), view(b + 1 / BEAT)];
      const speed = Math.max(...[0, 4, 8, 12].map((k) => Math.abs(pixels(k)))) / (shot.high ?? 1) + Math.hypot(u[0] - v[0], u[1] - v[1]);
      const n = draft ? 1 : Math.min(MOST, Math.max(road(b) === null ? 3 : 1, Math.ceil((speed * SHUTTER * W) / v[2] / SMEAR)));
      const look = !draft || i % 5 === 0;
      const pictures = [];
      const shut = n > 1 ? 1 - SHUTTER : 0;
      if (shut) await town.step(ms * shut, road(b + shut / BEAT));
      for (let k = 1; k <= n; k++) {
        const c = b + (shut + ((1 - shut) * k) / n) / BEAT;
        const where = await town.step((ms * (1 - shut)) / n, road(c));
        if (k === n) ag.push(where.map(Math.round));
        if (look) pictures.push(await town.picture(view(c), W));
      }
      taken += pictures.length;
      if (look) await room.add({ job: i, pictures, file: join(dirs[name], String(draft ? i / 5 : i).padStart(5, "0") + ".jpg") });
    }
    await room.finish();
    console.log(`${name}: ${frames} frames, ${taken} pictures, ${((Date.now() - t0) / 1000).toFixed(0)}s so far`);
    if (draft) {
      console.log("  Ag:", ag.filter((_, i) => i % 25 === 0).map((p) => p.join(",")).join("  "));
      continue;
    }

    // where each press was on screen, for as long as its ring lasts
    const marks = taps.map(({ f, at: [x, y], kind }) => ({
      f,
      kind,
      path: Array.from({ length: 30 }, (_, k) => {
        const [l, t, w] = view(shot.from + (f + k + 1) / BEAT);
        return [x - l, y - t].map((p) => Math.round((p * W) / w));
      }),
    }));
    const said = existsSync(TAPS) ? JSON.parse(readFileSync(TAPS, "utf8")) : {};
    writeFileSync(TAPS, JSON.stringify({ ...said, [name]: marks }) + "\n");
    mkdirSync(CLIPS, { recursive: true });
    const { status, stderr } = spawnSync(FFMPEG, [
      ...["-v", "error", "-y", "-framerate", String(FPS), "-i", join(dirs[name], "%05d.jpg")],
      ...["-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p"],
      ...["-c:v", "libx264", "-preset", "slow", "-crf", "15", "-g", "20", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"],
      ...["-movflags", "+faststart", join(CLIPS, name + ".mp4")],
    ]);
    if (status) throw new Error(String(stderr));
    console.log("  " + join(CLIPS, name + ".mp4"), readdirSync(dirs[name]).length, "frames");
  }
  room.close();
  await town.browser.close();
}

mkdirSync(here("../../src/portfolio/"), { recursive: true });
const passes = new Map();
for (const name of Object.keys(SHOTS).filter((n) => names.includes(n))) {
  const { take, dpr = take.dpr } = SHOTS[name];
  const key = `${Object.values(TAKES).indexOf(take)} ${dpr}`;
  passes.set(key, [...(passes.get(key) ?? []), name]);
}
for (const list of passes.values()) await film(list);
