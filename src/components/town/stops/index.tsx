"use client";

import { About, Certificates, Blackboard, Hero, Plaques, Roadmap } from "@/components/town/stops/story";
import { BlogGate, Newspaper, type PostCard } from "@/components/town/stops/blog";
import { CallShed, Envelope } from "@/components/town/stops/contact";
import { ApproachList, Billboard, Goods, Jobs, ProjectsGate, Stalls, StacksGate } from "@/components/town/stops/work";
import { HERO, isProject } from "@/town/road";

/** What stands at each stop, by its id in src/town/road.ts. */
export function StopAt({ id, posts }: { id: string; posts: PostCard[] }) {
  if (isProject(id)) return <Billboard id={id} />;
  if (/^m\d+$/.test(id)) return <Stalls n={Number(id.slice(1))} />;
  switch (id) {
    case HERO:
      return <Hero />;
    case "home":
      return <About />;
    case "arch-projects":
      return <ProjectsGate />;
    case "office":
      return <Jobs />;
    case "awards":
      return <Plaques />;
    case "w0":
      return <ApproachList />;
    case "arch-stacks":
      return <StacksGate />;
    case "talyer":
      return <Goods />;
    case "line":
      return <Certificates />;
    case "campus":
      return <Blackboard />;
    case "roadmap":
      return <Roadmap />;
    case "arch-blog":
      return <BlogGate />;
    case "news":
      return <Newspaper posts={posts} />;
    case "lot":
      return <Envelope />;
    case "shed":
      return <CallShed />;
    default:
      return null;
  }
}
