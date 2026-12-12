"use client";

import { useRef } from "react";
import { ArrowLeft, Download, Printer } from "lucide-react";
import Bunny from "@/components/shared/Bunny";
import type { CleanReviewer } from "@/lib/reviewer/clean-html";
import "./styles/reviewer-result.css";

type Props = {
  result: CleanReviewer & { fileName: string; truncated: boolean };
  onNew: () => void;
};

function reviewerName(fileName: string) {
  return `${fileName.replace(/\.pdf$/i, "")} - reviewer`;
}

export default function ReviewerResult({ result, onNew }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const name = reviewerName(result.fileName);

  // the browser's print dialog turns the reviewer into a pdf ("save as pdf"), on phones too
  function savePdf() {
    const frame = frameRef.current?.contentWindow;
    if (!frame) return;
    const doc = frame.document;
    const previousTitle = doc.title;
    doc.title = name;
    frame.focus();
    frame.print();
    doc.title = previousTitle;
  }

  function downloadHtml() {
    const url = URL.createObjectURL(new Blob([result.html], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name}.html`;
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
          <Bunny size={36} />
          <p title={result.fileName}>{name}</p>
        </div>
        <div className="result-actions">
          <button type="button" className="button button-secondary button-small" onClick={downloadHtml}>
            <Download size={18} aria-hidden="true" />
            HTML
          </button>
          <button type="button" className="button button-primary button-small" onClick={savePdf}>
            <Printer size={18} aria-hidden="true" />
            Save as PDF
          </button>
        </div>
      </header>

      {(result.notes || result.truncated) && (
        <div className="result-notes">
          {result.truncated && (
            <p className="result-warn">
              The AI stopped before the end, so the last part may be missing. Try again, or split the lesson into smaller PDFs.
            </p>
          )}
          {result.notes && <p>{result.notes}</p>}
        </div>
      )}

      <div className="result-desk">
        <iframe
          ref={frameRef}
          className="result-frame"
          title={`Reviewer for ${result.fileName}`}
          srcDoc={result.html}
          sandbox="allow-same-origin allow-modals"
        />
      </div>
    </div>
  );
}
