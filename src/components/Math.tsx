import katex from "katex";
import { Fragment } from "react";

function render(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, { displayMode, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

/** LaTeX en bloque o en línea. */
export function TeX({ children, block = false, className }: { children: string; block?: boolean; className?: string }) {
  const html = render(children.trim().replace(/^\$\$?|\$\$?$/g, ""), block);
  const Tag = block ? "div" : "span";
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Texto con matemáticas entre $...$ (en línea) o $$...$$ (bloque). */
export function RichText({ children, className }: { children: string; className?: string }) {
  const parts: { math: boolean; block: boolean; text: string }[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(children))) {
    if (m.index > last) parts.push({ math: false, block: false, text: children.slice(last, m.index) });
    const block = m[1] !== undefined || m[2] !== undefined;
    parts.push({ math: true, block, text: (m[1] ?? m[2] ?? m[3] ?? m[4]) as string });
    last = re.lastIndex;
  }
  if (last < children.length) parts.push({ math: false, block: false, text: children.slice(last) });

  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.math ? (
          <TeX key={i} block={p.block}>
            {p.text}
          </TeX>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </span>
  );
}
