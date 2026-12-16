import type { QuizQuestion } from "./types";

// finds every complete {...} in the reply. ais don't always keep to one object per line, and a
// reply that was cut off still gives back the questions that were finished
function findObjects(raw: string): { found: unknown[]; cutOff: boolean } {
  const found: unknown[] = [];
  let depth = 0;
  let start = 0;
  let inString = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"' && depth > 0) inString = true;
    else if (c === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (c === "}" && depth > 0) {
      depth--;
      if (depth === 0) {
        try {
          found.push(JSON.parse(raw.slice(start, i + 1)));
        } catch {
          // one broken question is skipped, the rest still count
        }
      }
    }
  }
  return { found, cutOff: depth > 0 };
}

const text = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");
const same = (value: string) => value.toLowerCase().replace(/\s+/g, " ");

export function shuffle<T>(items: T[]): T[] {
  const mixed = [...items];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

// cutOff is true when the ai stopped in the middle of a question
export function parseQuiz(raw: string, fileNames: string[]): { questions: QuizQuestion[]; cutOff: boolean } {
  const { found, cutOff } = findObjects(raw);
  const objects = found.flatMap((o) => {
    const list = (o as { questions?: unknown }).questions;
    return Array.isArray(list) ? list : [o];
  });

  const questions: QuizQuestion[] = [];
  const seen = new Set<string>();
  for (const item of objects) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const question = text(o.question);
    const answer = text(o.correct);
    const quote = text(o.quote).replace(/^["“]+|["”]+$/g, "");
    const options = [answer, ...(Array.isArray(o.wrong) ? o.wrong.map(text).slice(0, 3) : [])];
    // no passage from the lesson means no question (ark, 2026-12-16)
    if (!question || !quote || seen.has(same(question))) continue;
    if (options.length !== 4 || options.some((option) => !option) || new Set(options.map(same)).size !== 4) continue;

    seen.add(same(question));
    const page = Number(o.page);
    const name = fileNames.length === 1 ? fileNames[0] : fileNames[Number(o.lesson) - 1];
    questions.push({
      id: `q${questions.length + 1}`,
      question,
      options: shuffle(options),
      answer,
      why: text(o.why),
      quote,
      source: [name ?? "Your lesson", Number.isInteger(page) && page > 0 ? `page ${page}` : ""].filter(Boolean).join(", "),
    });
  }
  return { questions, cutOff };
}
