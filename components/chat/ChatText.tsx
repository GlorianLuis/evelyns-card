import { Fragment, type ReactNode } from "react";

// a tiny markdown reader for chat replies: paragraphs, lists, headings, code, **bold**, *italic*.
// it builds react elements, never raw html, so nothing in a reply can run as code (ark, 2026-12-13)

function inline(text: string, key: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g);
  return parts.map((part, i) => {
    const k = `${key}-${i}`;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={k}>{part.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(part)) return <code key={k}>{part.slice(1, -1)}</code>;
    if (/^(\*[^*]+\*|_[^_]+_)$/.test(part)) return <em key={k}>{part.slice(1, -1)}</em>;
    return <Fragment key={k}>{part}</Fragment>;
  });
}

type Block = { kind: "p" | "h"; lines: string[] } | { kind: "ul" | "ol"; items: string[] } | { kind: "code"; lines: string[] };

function blocks(text: string): Block[] {
  const out: Block[] = [];
  let inCode = false;
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trimEnd();
    const last = out[out.length - 1];
    if (/^```/.test(line.trim())) {
      if (inCode) inCode = false;
      else {
        inCode = true;
        out.push({ kind: "code", lines: [] });
      }
      continue;
    }
    if (inCode && last?.kind === "code") {
      last.lines.push(raw);
      continue;
    }
    if (!line.trim()) {
      out.push({ kind: "p", lines: [] });
      continue;
    }
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (bullet) {
      if (last?.kind === "ul") last.items.push(bullet[1]);
      else out.push({ kind: "ul", items: [bullet[1]] });
    } else if (numbered) {
      if (last?.kind === "ol") last.items.push(numbered[1]);
      else out.push({ kind: "ol", items: [numbered[1]] });
    } else if (heading) {
      out.push({ kind: "h", lines: [heading[1]] });
    } else if (last?.kind === "p" && last.lines.length) {
      last.lines.push(line);
    } else {
      out.push({ kind: "p", lines: [line] });
    }
  }
  return out.filter((b) => ("lines" in b ? b.lines.length > 0 : b.items.length > 0));
}

export default function ChatText({ text }: { text: string }) {
  return (
    <>
      {blocks(text).map((block, i) => {
        const key = `b${i}`;
        if (block.kind === "ul" || block.kind === "ol") {
          const List = block.kind;
          return (
            <List key={key}>
              {block.items.map((item, j) => (
                <li key={j}>{inline(item, `${key}-${j}`)}</li>
              ))}
            </List>
          );
        }
        if (block.kind === "code") return <pre key={key}>{block.lines.join("\n")}</pre>;
        if (!("lines" in block)) return null;
        if (block.kind === "h")
          return (
            <p key={key} className="chat-heading">
              {inline(block.lines[0], key)}
            </p>
          );
        return (
          <p key={key}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(line, `${key}-${j}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}
