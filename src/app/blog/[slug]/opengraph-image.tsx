import { ImageResponse } from "next/og";
import { allPosts } from "content-collections";
import { OG_SIZE, OgPaper, ogFonts, ogPictures } from "@/lib/og";

export const alt = "Blog post";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = allPosts.find((p) => p._meta.path.replace(/\.mdx$/, "") === slug);
  const [pictures, fonts] = await Promise.all([ogPictures("post"), ogFonts()]);

  if (!post) {
    return new ImageResponse(<OgPaper pictures={pictures} title="Post not found" />, { ...size, fonts });
  }

  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : undefined;

  return new ImageResponse(
    <OgPaper pictures={pictures} title={post.title} body={post.summary} date={date} />,
    { ...size, fonts }
  );
}
