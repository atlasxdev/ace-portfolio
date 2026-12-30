import { ImageResponse } from "next/og";
import { DATA } from "@/data/resume";
import { OG_SIZE, OgTown, SITE_HOST, ogFonts, ogPictures } from "@/lib/og";

// Node runtime (the default), not edge: the fonts and the picture are read off
// disk, which lets this route prerender at build time.

export const alt = `${DATA.name} — Full-Stack & Automation Engineer`;
export const size = OG_SIZE;
export const contentType = "image/png";

// His name isn't set here because it stands in the town, in letters as tall as
// the trees.
export default async function Image() {
  const [pictures, fonts] = await Promise.all([ogPictures("home"), ogFonts()]);
  return new ImageResponse(
    (
      <OgTown
        pictures={pictures}
        title="Full-stack and automation engineer"
        line="Open to full-time and contract work"
        address={SITE_HOST}
      />
    ),
    { ...size, fonts }
  );
}
