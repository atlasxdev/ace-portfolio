"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { PostCover } from "@/components/post-cover";
import { Panel, Stop, Title, Words } from "@/components/town/stop";
import { DATA } from "@/data/resume";
import { curly, shortDate } from "@/lib/typography";
import { useToday } from "@/lib/use-today";

/** What the front page needs to know about a post. */
export type PostCard = { slug: string; title: string; summary: string; publishedAt: string; cover?: string };

export function BlogGate() {
  return (
    <Stop id="arch-blog">
      <Words>
        <Title of="arch-blog">Notes from the build</Title>
        <p>
          Written from systems I actually shipped: what the problem was, what I did about it, and what I&rsquo;d do
          differently.
        </p>
      </Words>
    </Stop>
  );
}

function Story({ post, lead = false }: { post: PostCard; lead?: boolean }) {
  return (
    <article className={lead ? "paper-lead" : undefined}>
      {lead && <PostCover src={post.cover} sizes="(max-aspect-ratio: 1/1) 100vw, 400px" />}
      <h3>
        <Link href={`/blog/${post.slug}`} scroll={false}>
          {curly(post.title)}
        </Link>
      </h3>
      <p className="paper-date">{shortDate(post.publishedAt)}</p>
      <p>{curly(post.summary)}</p>
    </article>
  );
}

/**
 * The blog's front page: the newest post leads, the next four stand beside it,
 * and anything older runs in columns underneath.
 */
export function Newspaper({ posts }: { posts: PostCard[] }) {
  const today = useToday();
  // With a post open over the town, the post's own title is the page's h1.
  const reading = usePathname().startsWith("/blog/");
  const [lead, ...rest] = posts;
  const beside = rest.slice(0, 4);
  const below = rest.slice(4);

  return (
    <Stop id="news" scene={null}>
      <Panel className="paper">
        {reading ? <h2>Notes from the build</h2> : <Title of="news">Notes from the build</Title>}
        <div className="dateline">
          <span>{DATA.location}</span>
          <span className="dateline-today">
            {today({ weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </span>
          <span>Written by {DATA.name}</span>
        </div>
        {lead ? (
          <div className="paper-front">
            <Story post={lead} lead />
            {beside.length > 0 && (
              <div className="paper-beside">
                {beside.map((post) => (
                  <Story key={post.slug} post={post} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <p>Nothing published yet.</p>
        )}
        {below.length > 0 && (
          <div className="paper-below">
            {below.map((post) => (
              <Story key={post.slug} post={post} />
            ))}
          </div>
        )}
      </Panel>
    </Stop>
  );
}
