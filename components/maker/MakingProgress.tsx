import { useEffect, useState } from "react";
import "./styles/making-progress.css";

type Props = {
  words: number;
  modelLabel: string;
  switchNote: string;
  lessonName: string;
  step: number;
  steps: number;
  onCancel: () => void;
};

const QUIET_AFTER = 20_000;

// remounted on every new word, so it only shows once the writing has paused for a while
function QuietNote() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setQuiet(true), QUIET_AFTER);
    return () => clearTimeout(timer);
  }, []);
  return quiet ? <p className="making-switch">No new words for a bit. If it doesn&rsquo;t pick up soon, we&rsquo;ll stop waiting for it.</p> : null;
}

export default function MakingProgress({ words, modelLabel, switchNote, lessonName, step, steps, onCancel }: Props) {
  return (
    <div className="making" role="status" aria-live="polite">
      <div className="making-bar" aria-hidden="true">
        <span />
      </div>
      {steps > 1 && (
        <p className="making-step">
          Reviewer {step} of {steps}
        </p>
      )}
      <p className="making-title">{words ? "Writing your reviewer…" : "Reading your lesson…"}</p>
      <p className="making-text">
        {words
          ? `${words.toLocaleString()} words so far, covering every part of “${lessonName}”.`
          : `Reading every page of “${lessonName}”. Long lessons can take a few minutes.`}
      </p>
      {words > 0 && <QuietNote key={words} />}
      <p className="making-model">Using {modelLabel}</p>
      {switchNote && <p className="making-switch">{switchNote}</p>}
      <p className="making-tip">Keep this tab open until it&rsquo;s done.</p>
      <button type="button" className="button button-tertiary" onClick={onCancel}>
        {steps > 1 && step > 1 ? "Stop Here" : "Cancel"}
      </button>
    </div>
  );
}
