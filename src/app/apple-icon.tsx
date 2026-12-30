import { ImageResponse } from "next/og";

// iOS home-screen icon: the AG plate, square to the edges because iOS cuts its
// own corners. Apple doesn't accept SVG here, so this renders the drawing to
// PNG. icon.svg is the same plate with its corners cut and the letters set to
// land on whole pixels at 16px. The contact emails use this one too.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const AG =
  "M6 48 15 16h8l9 32h-7.4l-1.7-6h-7.8l-1.7 6ZM16.8 36h4.4L19 27.6Z" +
  "M50.8 27H58v-4.5L51.5 16h-11L34 22.5v19L40.5 48H58V31H45.5v6h5.3v4.5h-7.3L41.2 39.2V24.8l2.3-2.3h5l2.3 2.3Z";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex" }}>
        <svg width="180" height="180" viewBox="0 0 64 64">
          <path fill="#f2604b" d="M0 0H64L60 4H4Z" />
          <path fill="#a32219" d="M64 0V64L60 60V4Z" />
          <path fill="#6f120c" d="M64 64H0L4 60H60Z" />
          <path fill="#d8392a" d="M0 64V0L4 4V60Z" />
          <path fill="#c62d1f" d="M4 4H60V60H4Z" />
          <path fill="#d63a2b" d="M4 4H54L4 47Z" />
          <path fill="#7d150d" d={AG} transform="translate(2 3)" />
          <path fill="#ffc22e" d={AG} />
        </svg>
      </div>
    ),
    size
  );
}
