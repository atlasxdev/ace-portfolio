/* eslint-disable @next/next/no-img-element */

interface MediaContainerProps {
  src: string;
  alt?: string;
  type?: "image" | "video";
}

export function MediaContainer({ src, alt = "", type = "image" }: MediaContainerProps) {
  return (
    <figure className="story-media">
      {type === "image" ? <img src={src} alt={alt} loading="lazy" /> : <video src={src} controls />}
    </figure>
  );
}
