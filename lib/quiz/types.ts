// one multiple choice question. every question carries the words from the lesson that prove
// its answer, so she can check it against the pdf (ark, 2026-12-16)
export type QuizQuestion = {
  id: string;
  question: string;
  // already shuffled
  options: string[];
  answer: string;
  why: string;
  quote: string;
  // where the quote is, e.g. "Week 3.pdf, page 4"
  source: string;
};

export const QUIZ_COUNTS = [5, 10, 20, 30] as const;
