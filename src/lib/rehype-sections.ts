import { curly } from "./typography";

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

const el = (tagName: string, className: string, children: Node[]): Node => ({
  type: "element",
  tagName,
  properties: { className: [className] },
  children,
});

/** Curls the quotes in everything but code, one block of text at a time. */
function setType(node: Node) {
  let last = " ";
  const walk = (n: Node) => {
    if (n.type === "text" && n.value) {
      n.value = curly(n.value, last);
      last = n.value.at(-1) ?? last;
    }
    if (n.tagName === "code" || n.tagName === "pre") {
      last = "x";
      return;
    }
    const block = /^(p|li|h\d|t[dh]|blockquote)$/.test(n.tagName ?? "");
    if (block) last = " ";
    n.children?.forEach(walk);
  };
  walk(node);
}

/**
 * Cuts a post at its headings, so each part can be laid out as a newspaper
 * does: the heading in a column of its own, and its text in two beside it.
 * CSS can't do that to a flat run of paragraphs. The words before the first
 * heading open the story.
 */
export function rehypeSections() {
  return (tree: Node) => {
    setType(tree);

    const modules: Node[] = [];
    const parts: { heading?: Node; body: Node[] }[] = [{ body: [] }];
    for (const node of tree.children ?? []) {
      if (node.type === "mdxjsEsm") modules.push(node);
      else if (/^h[12]$/.test(node.tagName ?? "")) parts.push({ heading: node, body: [] });
      else parts[parts.length - 1].body.push(node);
    }

    const shows = (node: Node) => node.type === "element" || node.type.startsWith("mdxJsx");
    tree.children = [
      ...modules,
      ...parts
        .filter(({ heading, body }) => heading || body.some(shows))
        .map(({ heading, body }) =>
          heading
            ? el("section", "story-part", [heading, el("div", "story-cols", body)])
            : el("section", "story-open", [el("div", "story-cols", body)]),
        ),
    ];
  };
}
