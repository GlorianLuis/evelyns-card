// the model's reply should be a whole html document; trim anything around it and
// strip scripts and event handlers so it only ever shows text (ark, 2026-12-13)

export type CleanReviewer = { html: string; notes: string };

export function cleanReviewerHtml(raw: string): CleanReviewer {
  let html = raw.trim();

  const start = html.search(/<!doctype html|<html/i);
  if (start > 0) html = html.slice(start);
  const end = html.toLowerCase().lastIndexOf("</html>");
  if (end !== -1) html = html.slice(0, end + "</html>".length);

  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/<link\b[^>]*>/gi, "");

  // the notes often quote words from the slides, so they only end at the quote that closes the tag
  const notesMatch = html.match(/<meta\s+name=["']reviewer-notes["']\s+content=(["'])([\s\S]*?)\1\s*\/?>/i);
  return { html, notes: notesMatch ? decodeEntities(notesMatch[2]).trim() : "" };
}

const ENTITIES: Record<string, string> = { quot: '"', apos: "'", "#39": "'", "#x27": "'", lt: "<", gt: ">", amp: "&" };

function decodeEntities(text: string) {
  return text.replace(/&(quot|apos|#39|#x27|lt|gt|amp);/gi, (_, name: string) => ENTITIES[name.toLowerCase()]);
}

// a reply that never reached </html> was cut off
export function looksComplete(raw: string): boolean {
  return /<\/html>\s*$/i.test(raw.trim().replace(/```\s*$/, "").trim());
}
