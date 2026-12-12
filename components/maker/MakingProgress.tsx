import "./styles/making-progress.css";

type Props = { words: number; providerName: string; fileName: string; onCancel: () => void };

export default function MakingProgress({ words, providerName, fileName, onCancel }: Props) {
  return (
    <div className="making" role="status" aria-live="polite">
      <div className="making-bar" aria-hidden="true">
        <span />
      </div>
      <p className="making-title">{words ? "Writing your reviewer…" : "Reading your lesson…"}</p>
      <p className="making-text">
        {words
          ? `${words.toLocaleString()} words so far. ${providerName} is covering every part of “${fileName}”.`
          : `${providerName} is reading every page. Long lessons can take a few minutes.`}
      </p>
      <p className="making-tip">Keep this tab open until it&rsquo;s done.</p>
      <button type="button" className="button button-tertiary" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
