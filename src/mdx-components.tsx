import Link from "next/link";
import type { ComponentProps } from "react";

import { CodeBlock } from "@/components/mdx/code-block";
import { MediaContainer } from "@/components/mdx/media-container";

/** What a post's Markdown turns into. How it all looks is in src/styles/paper.css, under `.story`. */
export const mdxComponents = {
  MediaContainer,
  pre: CodeBlock,
  a: ({ href = "", children, ...props }: ComponentProps<"a">) => {
    if (href.startsWith("/")) {
      return (
        <Link href={href} scroll={false} {...props}>
          {children}
        </Link>
      );
    }
    const away = href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" };
    return (
      <a href={href} {...away} {...props}>
        {children}
      </a>
    );
  },
  table: (props: ComponentProps<"table">) => (
    <div className="story-table" tabIndex={0}>
      <table {...props} />
    </div>
  ),
} as const;
