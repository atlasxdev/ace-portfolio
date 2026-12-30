import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { DATA } from "@/data/resume";

/**
 * The link-preview cards: a picture of the town with the words on painted
 * shapes, the way they sit on the site itself. The homepage and the blog share
 * the road bar; every post is the newspaper.
 *
 * Rendered by Satori (next/og), which takes inline styles only and needs every
 * multi-child <div> to be an explicit flex container.
 *
 * The pictures are renders of the town in 256 colours. They stay PNGs on
 * purpose: the card itself is always a PNG, and a JPEG's noise makes it four
 * times heavier than some chat apps will fetch.
 */

export const OG_SIZE = { width: 1200, height: 630 };

export const SITE_HOST = new URL(DATA.url).host.replace(/^www\./, "");

/** The paper's name, on its masthead and on the blog's own card. */
export const BLOG_NAME = "Notes from the build";

// The site's paints (globals.css), always by day: the card is shown in other
// apps, where the light over Calamba doesn't reach.
const SUN = "#ffc22e";
const SUN_LIGHT = "#ffd15c";
const INK = "#0d2f3a";
const INK_LIGHT = "#133b48";
const PAPER = { sheet: "#eceae4", lit: "#f5f4f1", fold: "#c9c5ba", ink: "#1c1b19", body: "#383632" };

// Read off disk, not fetched, so the routes don't depend on the live site being
// reachable. Each path is written out in full so the build ships these files
// with the routes, and not everything in public/.
export async function ogFonts() {
  try {
    const [clash, figtree, newsBold, news] = await Promise.all([
      readFile(join(process.cwd(), "public/fonts/ClashDisplay-Semibold.ttf")),
      readFile(join(process.cwd(), "public/town/og/Figtree-SemiBold.ttf")),
      readFile(join(process.cwd(), "public/town/og/Newsreader-Bold.ttf")),
      readFile(join(process.cwd(), "public/town/og/Newsreader-Regular.ttf")),
    ]);
    return [
      { name: "Clash Display", data: clash, weight: 600 as const, style: "normal" as const },
      { name: "Figtree", data: figtree, weight: 600 as const, style: "normal" as const },
      { name: "Newsreader", data: newsBold, weight: 700 as const, style: "normal" as const },
      { name: "Newsreader", data: news, weight: 400 as const, style: "normal" as const },
    ];
  } catch (error) {
    console.error("OG image: could not load fonts", error);
    return undefined;
  }
}

const PICTURES = {
  home: () => readFile(join(process.cwd(), "public/town/og/home.png")),
  blog: () => readFile(join(process.cwd(), "public/town/og/blog.png")),
  post: () => readFile(join(process.cwd(), "public/town/og/post.png")),
};

/** Satori can't resolve local paths, so pictures go in as data URIs. */
const dataUri = (png: Buffer) => `data:image/png;base64,${png.toString("base64")}`;

/** A view of the town, and the AG plate, ready to hand to a card. */
export async function ogPictures(view: keyof typeof PICTURES) {
  const [town, plate] = await Promise.all([
    PICTURES[view](),
    readFile(join(process.cwd(), "public/town/logo.png")),
  ]);
  return { town: dataUri(town), plate: dataUri(plate) };
}

type Pictures = Awaited<ReturnType<typeof ogPictures>>;

const Town = ({ src }: { src: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- Satori renders <img>, not next/image
  <img src={src} alt="" {...OG_SIZE} style={{ position: "absolute", left: 0, top: 0 }} />
);

const Plate = ({ src, width }: { src: string; width: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- as above
  <img src={src} alt="" width={width} height={Math.round((width * 420) / 660)} />
);

const BAR = 132;

/** The town with the road bar under it: what this is, and where to find it. */
export function OgTown({
  pictures,
  title,
  line,
  address,
}: {
  pictures: Pictures;
  title: string;
  line: string;
  address: string;
}) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: INK }}>
      <Town src={pictures.town} />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: OG_SIZE.width,
          height: BAR,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 40px",
          backgroundColor: INK,
          backgroundImage: `linear-gradient(117deg, ${INK_LIGHT} 46%, ${INK} 46%)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Plate src={pictures.plate} width={112} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontFamily: "Clash Display",
                fontSize: 40,
                fontWeight: 600,
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
                color: "#ffffff",
              }}
            >
              {title}
            </div>
            <div
              style={{
                marginTop: 6,
                fontFamily: "Figtree",
                fontSize: 25,
                fontWeight: 600,
                lineHeight: 1.2,
                color: "#d3e4e9",
              }}
            >
              {line}
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 68,
            padding: "0 26px",
            backgroundColor: SUN,
            backgroundImage: `linear-gradient(117deg, ${SUN_LIGHT} 38%, ${SUN} 38%)`,
            fontFamily: "Figtree",
            fontSize: 28,
            fontWeight: 600,
            color: INK,
          }}
        >
          {address}
        </div>
      </div>
    </div>
  );
}

const SHEET = { width: 780, height: 562, fold: 52 };

/** A post on the front page of the town's paper, held up beside the newsstand. */
export function OgPaper({
  pictures,
  title,
  body,
  date,
}: {
  pictures: Pictures;
  title: string;
  body?: string;
  date?: string;
}) {
  const { width: w, height: h, fold } = SHEET;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundColor: INK }}>
      <Town src={pictures.town} />
      <div style={{ position: "absolute", right: 40, top: 36, display: "flex" }}>
        <Plate src={pictures.plate} width={124} />
      </div>
      <div style={{ position: "absolute", left: 40, top: 34, width: w, height: h, display: "flex" }}>
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <path fill={PAPER.sheet} d={`M0 0H${w}V${h - fold}L${w - fold} ${h}H0Z`} />
          <path fill={PAPER.lit} d={`M0 0H430L144 ${h}H0Z`} />
          <path fill={PAPER.fold} d={`M${w} ${h - fold}H${w - fold}V${h}Z`} />
        </svg>
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            padding: "22px 42px 30px",
            fontFamily: "Newsreader",
            fontWeight: 400,
            color: PAPER.ink,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              paddingBottom: 13,
              borderBottom: `4px solid ${PAPER.ink}`,
              fontFamily: "Clash Display",
              fontSize: 36,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            {BLOG_NAME}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0 7px",
              borderBottom: `1px solid ${PAPER.ink}`,
              fontSize: 23,
              lineHeight: 1.2,
            }}
          >
            <div>{DATA.location}</div>
            {date && <div>{date}</div>}
            <div>{`By ${DATA.name}`}</div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div
              style={{
                fontSize: titleSizeFor(title),
                fontWeight: 700,
                lineHeight: 0.98,
                letterSpacing: "-0.03em",
                textWrap: "balance",
              }}
            >
              {curl(title)}
            </div>
            {body && (
              <div style={{ marginTop: 20, fontSize: 28, lineHeight: 1.28, color: PAPER.body, paddingRight: 20 }}>
                {curl(clampBody(body))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Typeset apostrophes: a newspaper wouldn't print a straight one. */
const curl = (text: string) => text.replace(/'/g, "’");

// Three lines of body under a headline hold ~150 characters. Past that, keep
// the first sentences that fit; otherwise cut at a word and mark it with an
// ellipsis, so the card never ends on a dangling "and".
const BODY_MAX = 150;

function clampBody(text: string) {
  if (text.length <= BODY_MAX) return text;
  const sentences = text.slice(0, BODY_MAX).match(/^.+[.!?](?=\s)/)?.[0];
  if (sentences) return sentences;
  const cut = text.slice(0, BODY_MAX);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:–—-]\s*$/, "")}…`;
}

/** Scales a headline down as it gets longer, so it stays on three or four lines. */
function titleSizeFor(title: string) {
  if (title.length <= 28) return 96;
  if (title.length <= 54) return 78;
  if (title.length <= 80) return 68;
  return 56;
}
