import { ImageResponse } from "next/og";
import { allPosts } from "content-collections";
import { DATA } from "@/data/resume";
import { BLOG_NAME, OG_SIZE, OgTown, SITE_HOST, ogFonts, ogPictures } from "@/lib/og";

export const alt = `Blog — ${DATA.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const count = allPosts.length;
  const [pictures, fonts] = await Promise.all([ogPictures("blog"), ogFonts()]);

  return new ImageResponse(
    (
      <OgTown
        pictures={pictures}
        title={BLOG_NAME}
        line={`${count} ${count === 1 ? "post" : "posts"}, written from systems I actually shipped`}
        address={`${SITE_HOST}/blog`}
      />
    ),
    { ...size, fonts }
  );
}
