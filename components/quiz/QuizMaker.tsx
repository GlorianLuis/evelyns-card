"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Mascot, { type Mood } from "@/components/shared/Mascot";
import LessonDrop from "@/components/maker/LessonDrop";
import { play } from "@/lib/sound/sfx";
import { LESSON_PATIENCE, runAcrossAis, switchMessage, type Route } from "@/lib/ai/run";
import { FriendlyError } from "@/lib/ai/types";
import { MAX_COMBINED, readLessons, totalSize } from "@/lib/lesson/read-lesson";
import { parseQuiz, shuffle } from "@/lib/quiz/parse";
import { loadQuiz, saveQuiz } from "@/lib/quiz/progress";
import { QUIZ_SYSTEM_PROMPT, quizUserPrompt } from "@/lib/quiz/prompt";
import type { QuizQuestion } from "@/lib/quiz/types";
import QuizPlay from "./QuizPlay";
import QuizScore from "./QuizScore";
import "@/components/shared/styles/button.css";
import "@/components/maker/styles/making-progress.css";
import "./styles/quiz.css";

type Props = {
  className?: string;
  // the lessons are shared with the card, so she only attaches them once (ark, 2026-12-16)
  files: File[];
  fileError: string;
  onFileError: (message: string) => void;
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  // the same ai and key fields the card shows
  aiFields: ReactNode;
  keyFailed: boolean;
  // when the key isn't ready: a message to show, or an empty one if the key box already says it
  checkKey: () => { ready: boolean; message: string };
  getRoutes: () => Route[];
};

type Stage = "form" | "writing" | "playing" | "score";

// how many models auto tries on each ai, same as for reviewers
const TRIES = 3;

export default function QuizMaker(props: Props) {
  const { className = "", files, fileError, onFileError, onAdd, onRemove, aiFields, keyFailed, checkKey, getRoutes } = props;
  const [stage, setStage] = useState<Stage>("form");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState({ written: 0, modelLabel: "", switchNote: "", lessonName: "" });

  // everything the lesson gave, and the part being played now (a retry can be only the missed ones)
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [round, setRound] = useState<QuizQuestion[]>([]);
  const [roundId, setRoundId] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [loaded, setLoaded] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // pick up the quiz she was on before a refresh (ark, 2026-12-16)
  useEffect(() => {
    const saved = loadQuiz();
    /* eslint-disable react-hooks/set-state-in-effect -- the saved quiz is only known in the browser */
    if (saved) {
      setQuiz(saved.quiz);
      setRound(saved.round);
      setAnswers(saved.answers);
      setNote(saved.note);
      setStage(saved.stage);
    }
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // saved after every answer; going back to the form lets go of it
  useEffect(() => {
    if (loaded) saveQuiz(stage === "playing" || stage === "score" ? { stage, quiz, round, answers, note } : null);
  }, [loaded, stage, quiz, round, answers, note]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function start(questions: QuizQuestion[]) {
    setRound(questions);
    setAnswers({});
    setRoundId((id) => id + 1);
    setStage("playing");
  }

  // the same questions again, in a new order
  function replay(questions: QuizQuestion[]) {
    setNote("");
    start(shuffle(questions).map((q) => ({ ...q, options: shuffle(q.options) })));
  }

  async function makeQuiz() {
    setError("");
    if (!files.length) {
      play("error");
      onFileError("Choose at least one lesson PDF first.");
      document.getElementById("quiz-lesson-input")?.focus();
      return;
    }
    if (totalSize(files) > MAX_COMBINED) {
      play("error");
      onFileError("Together these PDFs are over 15 MB. Remove a lesson to make a quiz.");
      return;
    }
    const key = checkKey();
    if (!key.ready) {
      play("error");
      setError(key.message);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const names = files.map((f) => f.name);
    let written = "";
    setProgress({
      written: 0,
      modelLabel: "",
      switchNote: "",
      lessonName: names.length === 1 ? `“${names[0]}”` : `${names.length} lessons`,
    });
    play("start");
    setStage("writing");

    try {
      const pdfs = await readLessons(files);
      const { raw } = await runAcrossAis({
        routes: getRoutes(),
        tries: TRIES,
        patience: LESSON_PATIENCE,
        signal: controller.signal,
        call: (ai, apiKey, model, onText, signal) =>
          ai.generate({
            apiKey,
            model,
            pdfs,
            system: QUIZ_SYSTEM_PROMPT,
            prompt: quizUserPrompt(names),
            onText,
            signal,
          }),
        onModel: (model, ai, switchedFrom, wentQuiet) => {
          written = "";
          setProgress((p) => ({
            ...p,
            written: 0,
            modelLabel: model.label,
            switchNote: switchMessage(model, ai, switchedFrom, wentQuiet) || p.switchNote,
          }));
        },
        onText: (chunk) => {
          written += chunk;
          const started = written.match(/"question"\s*:/g)?.length ?? 0;
          setProgress((p) => (p.written === started ? p : { ...p, written: started }));
        },
      });
      if (controller.signal.aborted) {
        setStage("form");
        return;
      }

      const { questions, cutOff } = parseQuiz(raw, names);
      if (!questions.length) {
        throw new FriendlyError("No questions came out of this lesson. Try again, pick another model, or check that the PDF has readable text.");
      }
      setQuiz(questions);
      setNote(cutOff ? "The AI stopped before the end, so the last part of your lesson may be missing. For full coverage, quiz fewer lessons at a time." : "");
      play("success");
      start(questions);
    } catch (problem) {
      if (!controller.signal.aborted) {
        play("error");
        setError(problem instanceof FriendlyError ? problem.message : "Something went wrong while making the quiz. Try again.");
      }
      setStage("form");
    } finally {
      abortRef.current = null;
    }
  }

  function finish() {
    // ending before any answer has nothing to score
    if (!Object.keys(answers).length) {
      setStage("form");
      return;
    }
    play("success");
    setStage("score");
  }

  const mood: Mood = stage === "writing" ? "sleepy" : stage === "form" && (error || fileError || keyFailed) ? "crying" : "happy";

  return (
    <div className={`quiz ${className}`}>
      <Mascot className="maker-mascot" mood={mood} size={120} />
      <section className="maker-card" aria-labelledby="quiz-title">
        <header className={stage === "form" || stage === "writing" ? "maker-head" : "visually-hidden"}>
          <h1 id="quiz-title" className="maker-title">
            Evelyn&rsquo;s Quiz
          </h1>
          <p className="maker-sub">Multiple choice, covering your whole lesson.</p>
        </header>

        {stage === "form" && (
          <div className="maker-form">
            {error && (
              <p className="maker-alert" role="alert">
                {error}
              </p>
            )}
            <LessonDrop idPrefix="quiz-" files={files} error={fileError} onAdd={onAdd} onRemove={onRemove} />
            {aiFields}
            <button type="button" className="button button-primary button-wide" onClick={makeQuiz} data-sfx="none">
              Make My Quiz
            </button>
          </div>
        )}

        {stage === "writing" && (
          <div className="making" role="status" aria-live="polite">
            <div className="making-bar" aria-hidden="true">
              <span />
            </div>
            <p className="making-title">{progress.written ? "Writing your quiz…" : "Reading your lesson…"}</p>
            <p className="making-text">
              {progress.written
                ? `${progress.written} ${progress.written === 1 ? "question" : "questions"} so far, covering all of ${progress.lessonName}.`
                : `Reading every page of ${progress.lessonName}. Long lessons can take a few minutes.`}
            </p>
            {progress.modelLabel && <p className="making-model">Using {progress.modelLabel}</p>}
            {progress.switchNote && <p className="making-switch">{progress.switchNote}</p>}
            <p className="making-tip">Keep this tab open until it&rsquo;s done.</p>
            <button type="button" className="button button-tertiary" onClick={() => abortRef.current?.abort()}>
              Cancel
            </button>
          </div>
        )}

        {stage === "playing" && (
          <QuizPlay
            key={roundId}
            questions={round}
            answers={answers}
            note={note}
            onAnswer={(id, option) => setAnswers((prev) => ({ ...prev, [id]: option }))}
            onFinish={finish}
          />
        )}

        {stage === "score" && (
          <QuizScore
            questions={round}
            answers={answers}
            onRetryMissed={replay}
            onRetake={() => replay(quiz)}
            onNew={() => setStage("form")}
          />
        )}
      </section>
    </div>
  );
}
