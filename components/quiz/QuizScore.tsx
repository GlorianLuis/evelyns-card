import { useEffect, useRef } from "react";
import type { QuizQuestion } from "@/lib/quiz/types";
import LessonProof from "./LessonProof";

type Props = {
  questions: QuizQuestion[];
  answers: Record<string, string>;
  onRetryMissed: (missed: QuizQuestion[]) => void;
  onRetake: () => void;
  onNew: () => void;
};

function cheer(share: number) {
  if (share === 1) return "Perfect! You got every one.";
  if (share >= 0.75) return "Great job! Almost everything.";
  if (share >= 0.5) return "Nice start. Go over the ones below.";
  return "Keep going. Read the ones below, then try again.";
}

export default function QuizScore({ questions, answers, onRetryMissed, onRetake, onNew }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // ending early scores only what she answered
  const done = questions.filter((q) => answers[q.id] !== undefined);
  const missed = done.filter((q) => answers[q.id] !== q.answer);
  const right = done.length - missed.length;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="quiz-score">
      <h2 className="quiz-total" ref={headingRef} tabIndex={-1}>
        {right} out of {done.length}
      </h2>
      <p className="maker-sub">{cheer(right / done.length)}</p>
      {done.length < questions.length && (
        <p className="field-help">
          You answered {done.length} of {questions.length} questions.
        </p>
      )}

      <div className="quiz-actions">
        {missed.length > 0 ? (
          <button type="button" className="button button-primary button-wide" onClick={() => onRetryMissed(missed)}>
            {missed.length === 1 ? "Retry 1 Missed Question" : `Retry ${missed.length} Missed Questions`}
          </button>
        ) : (
          <button type="button" className="button button-primary button-wide" onClick={onNew}>
            New Quiz
          </button>
        )}
        <div className="quiz-actions-more">
          <button type="button" className="button button-tertiary button-small" onClick={onRetake}>
            Retake Full Quiz
          </button>
          {missed.length > 0 && (
            <button type="button" className="button button-tertiary button-small" onClick={onNew}>
              New Quiz
            </button>
          )}
        </div>
      </div>

      {missed.length > 0 && (
        <section className="quiz-missed" aria-labelledby="quiz-missed-title">
          <h3 id="quiz-missed-title">Go Over These</h3>
          <ul>
            {missed.map((q) => (
              <li key={q.id}>
                <p className="quiz-missed-question">{q.question}</p>
                <p className="quiz-missed-wrong">Your answer: {answers[q.id]}</p>
                <p className="quiz-missed-right">Correct answer: {q.answer}</p>
                <LessonProof question={q} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
