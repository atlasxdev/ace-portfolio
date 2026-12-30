import { AskAgButton } from "@/components/ask-ag-button";
import { CaseStudy } from "@/components/case-study";
import { PostCover } from "@/components/post-cover";
import { Reader } from "@/components/reader";
import { DATA } from "@/data/resume";
import { curly, minutes, shortDate } from "@/lib/typography";
import { mdxComponents } from "@/mdx-components";
import { MDXContent } from "@content-collections/mdx/react";
import { allPosts } from "content-collections";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

function getSortedPosts() {
  return [...allPosts].sort((a, b) => {
    if (new Date(a.publishedAt) > new Date(b.publishedAt)) {
      return -1;
    }
    return 1;
  });
}

export async function generateStaticParams() {
  return allPosts.map((post) => ({
    slug: post._meta.path.replace(/\.mdx$/, ""),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    slug: string;
  }>;
}): Promise<Metadata | undefined> {
  const { slug } = await params;
  const post = allPosts.find((p) => p._meta.path.replace(/\.mdx$/, "") === slug);

  if (!post) {
    return undefined;
  }

  const { title, publishedAt: publishedTime, updatedAt: modifiedTime, summary: description, image } = post;

  return {
    title,
    description,
    // Each post is its own canonical. Without this they inherited whatever the
    // root layout declared, which is how every route ended up pointing at the
    // homepage.
    alternates: { canonical: `${DATA.url}/blog/${slug}` },
    authors: [{ name: post.author ?? DATA.name, url: DATA.url }],
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime,
      ...(modifiedTime && { modifiedTime }),
      authors: [post.author ?? DATA.name],
      siteName: DATA.name,
      locale: "en_US",
      url: `${DATA.url}/blog/${slug}`,
      ...(image && {
        images: [
          {
            url: `${DATA.url}${image}`,
          },
        ],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image && {
        images: [`${DATA.url}${image}`],
      }),
    },
  };
}

export default async function Blog({
  params,
}: {
  params: Promise<{
    slug: string;
  }>;
}) {
  const { slug } = await params;
  const sortedPosts = getSortedPosts();
  const currentIndex = sortedPosts.findIndex((p) => p._meta.path.replace(/\.mdx$/, "") === slug);
  const post = sortedPosts[currentIndex];

  if (!post) {
    notFound();
  }

  const previousPost = currentIndex > 0 ? sortedPosts[currentIndex - 1] : null;
  const nextPost = currentIndex < sortedPosts.length - 1 ? sortedPosts[currentIndex + 1] : null;

  const getSlug = (post: (typeof sortedPosts)[0]) => post._meta.path.replace(/\.mdx$/, "");

  // Two graphs: the post itself, and the trail Google needs to render
  // breadcrumbs in the result instead of a bare URL. `dateModified` reads the
  // post's own updatedAt — it previously repeated publishedAt, which told
  // crawlers nothing had ever been revised.
  const jsonLdContent = JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt ?? post.publishedAt,
      description: post.summary,
      image: post.image ? `${DATA.url}${post.image}` : `${DATA.url}/blog/${slug}/opengraph-image`,
      url: `${DATA.url}/blog/${slug}`,
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": `${DATA.url}/blog/${slug}`,
      },
      inLanguage: "en",
      author: {
        "@type": "Person",
        name: post.author ?? DATA.name,
        url: DATA.url,
      },
      publisher: {
        "@type": "Person",
        name: DATA.name,
        url: DATA.url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: DATA.url },
        {
          "@type": "ListItem",
          position: 2,
          name: "Blog",
          item: `${DATA.url}/blog`,
        },
        { "@type": "ListItem", position: 3, name: post.title },
      ],
    },
  ]).replace(/</g, "\u003c");

  return (
    <>
      <script type="application/ld+json" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: jsonLdContent }} />

      <Reader key={slug} slug={slug}>
        <article className="story">
          <div className="dateline">
            <span>Notes from the build</span>
            <time dateTime={post.publishedAt}>{shortDate(post.publishedAt)}</time>
            <span>{minutes(post.content)} minute read</span>
          </div>

          <h1 id="post-title">{curly(post.title)}</h1>

          <div className="story-top">
            <PostCover first src={post.cover} sizes="(max-aspect-ratio: 1/1) 100vw, 760px" />
            <div>
              <p className="story-lede">{curly(post.summary)}</p>
              <p className="story-by">
                By {post.author ?? DATA.name}, {DATA.location}
              </p>
              <AskAgButton />
            </div>
          </div>

          <CaseStudy
            problem={post.problem}
            constraint={post.constraint}
            decision={post.decision}
            outcome={post.outcome}
          />

          <MDXContent code={post.mdx} components={mdxComponents} />

          {(previousPost || nextPost) && (
            <nav className="story-turn" aria-label="Previous and next post">
              {previousPost && (
                <Link href={`/blog/${getSlug(previousPost)}`} scroll={false} rel="prev">
                  <span>Previous</span>
                  {curly(previousPost.title)}
                </Link>
              )}
              {nextPost && (
                <Link href={`/blog/${getSlug(nextPost)}`} scroll={false} rel="next">
                  <span>Next</span>
                  {curly(nextPost.title)}
                </Link>
              )}
            </nav>
          )}

          {sortedPosts.length > 1 && (
            <section className="story-more">
              <h2>More posts</h2>
              <ul>
                {sortedPosts
                  .filter((p) => p !== post)
                  .map((p) => (
                    <li key={p._meta.path}>
                      <Link href={`/blog/${getSlug(p)}`} scroll={false}>
                        {curly(p.title)}
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </article>
      </Reader>
    </>
  );
}
