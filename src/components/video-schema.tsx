import { DATA } from "@/data/resume";

/*
 * The films only load once you're parked beside them, and search engines never
 * park. So every film is also described as a VideoObject (the same facts the
 * sitemap lists), which is what makes them eligible for video results: title,
 * description, thumbnail, file, duration and upload date.
 */
const abs = (path: string) => `${DATA.url}${path}`;
const VIDEO_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": DATA.projects.flatMap((p) =>
    p.video
      ? [
          {
            "@type": "VideoObject",
            name: `${p.title}: launch film`,
            description: `${p.video.blurb} The film shows ${p.video.shows}`,
            thumbnailUrl: abs(p.video.poster),
            contentUrl: abs(p.video.src),
            uploadDate: p.video.uploadDate,
            duration: `PT${p.video.duration}S`,
            inLanguage: "en",
            creator: { "@type": "Person", name: DATA.name, url: DATA.url },
          },
        ]
      : [],
  ),
}).replace(/</g, "\\u003c");

/** The project films, for search engines. */
export function VideoSchema() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: VIDEO_LD }} />;
}
