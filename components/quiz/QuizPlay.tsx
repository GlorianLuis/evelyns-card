"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { play } from "@/lib/sound/sfx";
import type { QuizQuestion } from "@/lib/quiz/types";
import LessonProof from "./LessonProof";

type Props = {
  questions: QuizQuestion[];
  answers: Record<string, string>;
  note: string;
  onAnswer: (id: string, option: string) => void;
  onFinish: () => void;
};

const LETTERS = ["A", "B", "C", "D"];

// one question at a time; the answer and its proof from the lesson show right after a tap (ark, 2026-12-16)
export default function QuizPlay({ questions, answers, note, onAnswer, onFinish }: Props) {
  // a quiz picked up after a refresh opens on the first question without an answer
  const [index, setIndex] = useState(() => {
    const next = questions.findIndex((q) => answers[q.id] === undefined);
    return next === -1 ? questions.length - 1 : next;
  });
  const questionRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const current = questions[index];
  const picked = answers[current.id];
  const answered = picked !== undefined;
  const last = index === questions.length - 1;

  // each new question starts at its top, for long ones on phones and for screen readers
  useEffect(() => {
    questionRef.current?.focus();
  }, [index]);

  // the proof and the next button can land below the fold on phones
  useEffect(() => {
    if (answered) feedbackRef.current?.scrollIntoView({ block: "nearest" });
  }, [answered]);

  function choose(option: string) {
    if (answered) return;
    play(option === current.answer ? "key" : "error");
    onAnswer(current.id, option);
  }

  return (
    <div className="quiz-play">
      <div className="quiz-top">
        <p className="quiz-step">
          Question {index + 1} of {questions.length}
        </p>
        <button type="button" className="button button-tertiary button-small quiz-end" onClick={onFinish}>
          End Quiz
        </button>
      </div>
      <div className="quiz-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${(index + (answered ? 1 : 0)) / questions.length})` }} />
      </div>
      {note && index === 0 && <p className="field-help">{note}</p>}

      <h2 className="quiz-question" ref={questionRef} tabIndex={-1}>
        {current.question}
      </h2>

      <ul className="quiz-options">
        {current.options.map((option, i) => {
          const right = answered && option === current.answer;
          const wrong = answered && option === picked && !right;
          return (
            <li key={option}>
              <button
                type="button"
                className={`quiz-option ${right ? "is-right" : ""} ${wrong ? "is-wrong" : ""} ${answered ? "is-done" : ""}`}
                aria-disabled={answered}
                onClick={() => choose(option)}
                data-sfx="none"
              >
                <span className="quiz-letter">{LETTERS[i]}</span>
                <span className="quiz-option-text">{option}</span>
                {right && <Check size={20} role="img" aria-label="Correct answer" />}
                {wrong && <X size={20} role="img" aria-label="Your answer, wrong" />}
              </button>
            </li>
          );
        })}
      </ul>

      <div ref={feedbackRef} className="quiz-feedback">
        <div aria-live="polite">
          {answered && (
            <>
              <p className={`quiz-verdict ${picked === current.answer ? "is-right" : "is-wrong"}`}>
                {picked === current.answer ? "Correct!" : "Not quite."}
              </p>
              <LessonProof question={current} />
            </>
          )}
        </div>
        {answered && (
          <button
            type="button"
            className="button button-primary button-wide"
            onClick={last ? onFinish : () => setIndex(index + 1)}
            data-sfx={last ? "none" : undefined}
          >
            {last ? "See My Score" : "Next Question"}
          </button>
        )}
      </div>
    </div>
  );
}
