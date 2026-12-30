import localFont from "next/font/local";

// Every face is self-hosted (latin woff2 in src/fonts, all OFL): next/font/google
// downloads them at build time, and a failed download there fails the whole
// Vercel build.

/** Everything you read. */
export const figtree = localFont({
  src: "../fonts/Figtree-latin.woff2",
  variable: "--font-figtree",
  weight: "400 700",
  display: "swap",
});

/** The signs: headings, the name, the clock. Also what the letters in the town are cut from. */
export const clashDisplay = localFont({
  src: "../../public/fonts/ClashDisplay-Semibold.ttf",
  variable: "--font-clash",
  weight: "600",
  display: "swap",
});

/** The newspaper: the blog's front page and its posts. */
export const newsreader = localFont({
  src: [
    { path: "../fonts/Newsreader-latin.woff2", style: "normal", weight: "400 700" },
    { path: "../fonts/NewsreaderItalic-latin.woff2", style: "italic", weight: "400 600" },
  ],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});

/** The handwriting on the Approach list. */
export const gochi = localFont({
  src: "../fonts/GochiHand-latin.woff2",
  variable: "--font-gochi",
  weight: "400",
  display: "swap",
  preload: false,
});

/** Code in the posts. */
export const geistMono = localFont({
  src: "../fonts/GeistMono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
  preload: false,
});
