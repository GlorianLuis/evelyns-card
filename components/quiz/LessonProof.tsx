import type { QuizQuestion } from "@/lib/quiz/types";

// why the answer is right, with the lesson's own words and where to find them (ark, 2026-12-16)
export default function LessonProof({ question }: { question: QuizQuestion }) {
  return (
    <div className="quiz-proof">
      {question.why && <p>{question.why}</p>}
      <figure className="quiz-quote">
        <blockquote>&ldquo;{question.quote}&rdquo;</blockquote>
        <figcaption>{question.source}</figcaption>
      </figure>
    </div>
  );
}
