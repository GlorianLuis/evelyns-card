import type { QuizQuestion } from "./types";

// the quiz being played is kept in this browser, so a refresh or a closed tab doesn't lose it (ark, 2026-12-16)
export type QuizProgress = {
  stage: "playing" | "score";
  // everything the lesson gave, and the part being played now
  quiz: QuizQuestion[];
  round: QuizQuestion[];
  answers: Record<string, string>;
  note: string;
};

const QUIZ_KEY = "evelyns-card:quiz";

function isQuestion(q: unknown): q is QuizQuestion {
  if (!q || typeof q !== "object") return false;
  const { id, question, options, answer, quote } = q as Partial<QuizQuestion>;
  return [id, question, answer, quote].every((value) => typeof value === "string") && Array.isArray(options) && options.includes(answer!);
}

const isQuiz = (list: unknown) => Array.isArray(list) && list.length > 0 && list.every(isQuestion);

export function loadQuiz(): QuizProgress | null {
  try {
    const saved = JSON.parse(localStorage.getItem(QUIZ_KEY) ?? "null") as QuizProgress | null;
    if (!saved || !isQuiz(saved.quiz) || !isQuiz(saved.round) || !saved.answers || typeof saved.answers !== "object") return null;
    // a score needs at least one answer
    const scored = saved.stage === "score" && saved.round.some((q) => saved.answers[q.id] !== undefined);
    return { ...saved, stage: scored ? "score" : "playing", note: typeof saved.note === "string" ? saved.note : "" };
  } catch {
    return null;
  }
}

export function saveQuiz(progress: QuizProgress | null) {
  try {
    if (progress) localStorage.setItem(QUIZ_KEY, JSON.stringify(progress));
    else localStorage.removeItem(QUIZ_KEY);
  } catch {
    // full or blocked storage: the quiz still works for this visit
  }
}
