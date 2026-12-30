import { isValidElement, type ComponentProps } from "react";
import { codeToHtml } from "shiki";

import { CopyButton } from "@/components/mdx/copy-button";

type CodeProps = ComponentProps<"code"> & { "data-title"?: string };

const highlight = (code: string, lang: string) =>
  codeToHtml(code, {
    lang,
    themes: { light: "github-light-default", dark: "github-dark-default" },
    defaultColor: false,
  });

/** A block of code in a post, coloured on the server so none of the highlighter reaches the browser. */
export async function CodeBlock({ children }: ComponentProps<"pre">) {
  const { className, children: text, "data-title": title } = isValidElement<CodeProps>(children) ? children.props : {};
  const code = String(text ?? "").replace(/\n$/, "");
  const lang = className?.match(/language-([\w+#-]+)/)?.[1] ?? "text";
  // A language the highlighter doesn't know is still worth printing.
  const html = await highlight(code, lang).catch(() => highlight(code, "text"));

  return (
    <figure className="story-code">
      {title && <figcaption>{title}</figcaption>}
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <CopyButton text={code} />
    </figure>
  );
}
