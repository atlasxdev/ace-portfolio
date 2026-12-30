import type { Metadata } from "next";

import { PersonSchema } from "@/components/person-schema";
import { VideoSchema } from "@/components/video-schema";
import { DATA } from "@/data/resume";

export const metadata: Metadata = {
  alternates: { canonical: DATA.url },
};

/** The page itself is the town, in the root layout; every route is a place on its road. */
export default function Page() {
  return (
    <>
      <PersonSchema />
      <VideoSchema />
    </>
  );
}
