"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, CircleAlert, Download, FileDown, Info, LoaderCircle } from "lucide-react";
import Mascot from "@/components/shared/Mascot";
import Toggles from "@/components/shared/Toggles";
import type { ReviewerOutcome } from "@/lib/reviewer/outcome";
import { exportReviewerPdf } from "@/lib/reviewer/export-pdf";
import { play } from "@/lib/sound/sfx";
import CheerBubble from "./CheerBubble";
import "@/components/shared/styles/button.css";
import "./styles/reviewer-result.css";

type Props = {
  outcomes: ReviewerOutcome[];
  onNew: () => void;
  // the card | chat | quiz switch, shown in this page's top row
  features: ReactNode;
};

// on phones the last lines need room to scroll above the floating bar. this is only for the screen:
// the saved html and pdf use the reviewer as it is. the size matches the phone layout in reviewer-result.css
const BAR_ROOM = "<style>@media screen and (max-width: 640px), screen and (max-height: 520px) { body { padding-bottom: 96px !important; } }</style>";

function withBarRoom(html: string) {
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${BAR_ROOM}</head>`) : html + BAR_ROOM;
}

// the finished reviewer is a sheet of paper in a pink folder, with one tab per lesson (ark, 2026-12-17)
export default function ReviewerResult({ outcomes, onNew, features }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState(() => Math.max(0, outcomes.findIndex((o) => o.ok)));
  const [saving, setSaving] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const current = outcomes[active];
  const notes = current.ok ? current.notes : "";

  useEffect(() => {
    if (!notesOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [notesOpen]);

  function openTab(index: number) {
    setActive(index);
    setNotesOpen(false);
  }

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

  const name = (outcome: ReviewerOutcome) => outcome.title.replace(/ - reviewer$/, "");

  return (
    <div className="result">
      <header className="result-bar">
        <div className="result-bar-start">
          <button type="button" className="button button-tertiary button-small result-back" onClick={onNew}>
            <ArrowLeft size={20} aria-hidden="true" />
            New Reviewer
          </button>
          <Mascot className="result-bar-face" size={40} />
        </div>
        {features}
        <Toggles className="result-toggles" />
      </header>

      <div className="result-desk">
        {outcomes.length > 1 ? (
          <nav className="result-tabs" aria-label="Reviewers">
            {outcomes.map((outcome, index) => (
              <button
                key={`${outcome.title}-${index}`}
                type="button"
                className={`result-tab ${index === active ? "is-on" : ""} ${outcome.ok ? "" : "is-failed"}`}
                aria-current={index === active ? "page" : undefined}
                title={name(outcome)}
                onClick={() => openTab(index)}
              >
                {!outcome.ok && <CircleAlert size={16} aria-label="Didn't work:" />}
                <span>{name(outcome)}</span>
              </button>
            ))}
          </nav>
        ) : (
          <span className="result-tab-blank" aria-hidden="true" />
        )}

        <section className="result-folder" aria-labelledby="result-title">
          <div className="result-head">
            <Mascot className="result-face" size={60} />
            <div className="result-name">
              <h1 id="result-title" title={name(current)}>
                {name(current)}
              </h1>
              {current.ok && <p>Made with {current.modelLabel}</p>}
            </div>
            {/* beside the title on desktop, a floating bar at the bottom on phones (ark, 2026-12-17) */}
            <div className="result-actions">
              <button type="button" className="result-icon-button" onClick={onNew} aria-label="New Reviewer">
                <ArrowLeft size={22} aria-hidden="true" />
              </button>
              {notes && (
                <button
                  type="button"
                  className="result-icon-button"
                  onClick={() => setNotesOpen(true)}
                  aria-label="What's Inside"
                  aria-expanded={notesOpen}
                  aria-controls="result-notes"
                >
                  <Info size={22} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={downloadHtml}
                disabled={!current.ok}
                aria-label="Download HTML"
              >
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
          </div>

          {current.ok && current.truncated && (
            <p className="result-warn">
              The AI stopped before the end, so the last part may be missing. Try again, or split the lesson into smaller PDFs.
            </p>
          )}
          {notes && (
            <>
              {/* phones: tapping anywhere else closes the summary, even over the reviewer */}
              {notesOpen && <div className="result-notes-away" onClick={() => setNotesOpen(false)} />}
              <p id="result-notes" className={`result-notes ${notesOpen ? "is-open" : ""}`}>
                {notes}
              </p>
            </>
          )}

          {current.ok ? (
            <iframe
              key={active}
              ref={frameRef}
              className="result-frame"
              title={current.title}
              srcDoc={withBarRoom(current.html)}
              sandbox="allow-same-origin allow-modals"
            />
          ) : (
            <div className="result-failed" role="alert">
              <Mascot mood="crying" size={120} />
              <p className="result-failed-title">This one didn&rsquo;t work</p>
              <p>{current.error}</p>
            </div>
          )}
        </section>
      </div>
      {outcomes.some((o) => o.ok) && <CheerBubble className="result-cheer" />}
    </div>
  );
}
