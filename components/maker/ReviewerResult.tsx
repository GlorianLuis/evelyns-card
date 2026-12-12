"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Download, FileDown, LoaderCircle } from "lucide-react";
import Mascot from "@/components/shared/Mascot";
import Toggles from "@/components/shared/Toggles";
import type { ReviewerOutcome } from "@/lib/reviewer/outcome";
import { exportReviewerPdf } from "@/lib/reviewer/export-pdf";
import { play } from "@/lib/sound/sfx";
import CheerBubble from "./CheerBubble";
import "@/components/shared/styles/button.css";
import "./styles/reviewer-result.css";

type Props = { outcomes: ReviewerOutcome[]; onNew: () => void };

export default function ReviewerResult({ outcomes, onNew }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState(() => Math.max(0, outcomes.findIndex((o) => o.ok)));
  const [saving, setSaving] = useState(false);
  const current = outcomes[active];

  // saves a .pdf file straight away; the print dialog is only the fallback (ark, 2026-12-13)
  async function savePdf() {
    if (!current.ok || saving) return;
    setSaving(true);
    try {
      await exportReviewerPdf(current.html, current.title);
      play("success");
    } catch {
      printPdf();
    } finally {
      setSaving(false);
    }
  }

  // the browser's print dialog, where "save as pdf" is one of the printers
  function printPdf() {
    const frame = frameRef.current?.contentWindow;
    if (!frame || !current.ok) return;
    const doc = frame.document;
    const previousTitle = doc.title;
    doc.title = current.title;
    frame.focus();
    frame.print();
    doc.title = previousTitle;
  }

  function downloadHtml() {
    if (!current.ok) return;
    const url = URL.createObjectURL(new Blob([current.html], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${current.title}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="result">
      <header className="result-bar">
        <button type="button" className="button button-tertiary button-small result-back" onClick={onNew}>
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="label-long">New Reviewer</span>
          <span className="label-short">New</span>
        </button>
        <div className="result-name">
          <Mascot size={40} />
          <p title={current.title}>{current.title}</p>
        </div>
        <Toggles className="result-toggles" />
        <div className="result-actions">
          <button type="button" className="button button-secondary button-small" onClick={downloadHtml} disabled={!current.ok}>
            <Download size={18} aria-hidden="true" />
            HTML
          </button>
          <button
            type="button"
            className="button button-primary button-small"
            onClick={savePdf}
            disabled={!current.ok}
            aria-busy={saving}
            data-sfx="none"
          >
            {saving ? <LoaderCircle className="result-spin" size={18} aria-hidden="true" /> : <FileDown size={18} aria-hidden="true" />}
            {saving ? "Saving…" : "Save as PDF"}
          </button>
        </div>
      </header>

      {outcomes.length > 1 && (
        <nav className="result-tabs" aria-label="Reviewers">
          {outcomes.map((outcome, index) => (
            <button
              key={`${outcome.title}-${index}`}
              type="button"
              className={`result-tab ${index === active ? "is-on" : ""} ${outcome.ok ? "" : "is-failed"}`}
              aria-current={index === active ? "page" : undefined}
              onClick={() => setActive(index)}
            >
              {outcome.title.replace(/ - reviewer$/, "")}
            </button>
          ))}
        </nav>
      )}

      {current.ok && (current.notes || current.truncated) && (
        <div className="result-notes">
          {current.truncated && (
            <p className="result-warn">
              The AI stopped before the end, so the last part may be missing. Try again, or split the lesson into smaller PDFs.
            </p>
          )}
          {current.notes && <p>{current.notes}</p>}
          <p className="result-model">Made with {current.modelLabel}</p>
        </div>
      )}

      <div className="result-desk">
        {current.ok ? (
          <iframe
            key={active}
            ref={frameRef}
            className="result-frame"
            title={current.title}
            srcDoc={current.html}
            sandbox="allow-same-origin allow-modals"
          />
        ) : (
          <div className="result-failed" role="alert">
            <Mascot mood="crying" size={120} />
            <p className="result-failed-title">This one didn&rsquo;t work</p>
            <p>{current.error}</p>
          </div>
        )}
      </div>
      {outcomes.some((o) => o.ok) && <CheerBubble />}
    </div>
  );
}
