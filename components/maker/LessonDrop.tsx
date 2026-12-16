"use client";

import { useState, type DragEvent } from "react";
import { FileText, FileUp, Plus, X } from "lucide-react";
import "./styles/lesson-drop.css";

export type MakeMode = "each" | "combined";

type Props = {
  files: File[];
  error: string;
  // left out where the lessons always go together, like the quiz
  mode?: MakeMode;
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  onMode?: (mode: MakeMode) => void;
  // the card and the quiz both have one on the page, so their ids must differ
  idPrefix?: string;
};

function size(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// one hidden input serves both the empty drop zone and the "add more" row
function PickInput({ id, onAdd, describedBy }: { id: string; onAdd: (files: File[]) => void; describedBy?: string }) {
  return (
    <input
      id={id}
      className="drop-input"
      type="file"
      multiple
      accept="application/pdf,.pdf"
      aria-describedby={describedBy}
      onChange={(event) => {
        onAdd(Array.from(event.target.files ?? []));
        event.target.value = "";
      }}
    />
  );
}

export default function LessonDrop({ files, error, mode, onAdd, onRemove, onMode, idPrefix = "" }: Props) {
  const [over, setOver] = useState(false);
  const inputId = `${idPrefix}lesson-input`;
  const errorId = error ? `${idPrefix}lesson-error` : undefined;

  const dropProps = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setOver(false);
      onAdd(Array.from(event.dataTransfer.files ?? []));
    },
  };

  return (
    <div className="field">
      {files.length > 0 && (
        <div className="lessons-head">
          <p className="field-label">
            {files.length} {files.length === 1 ? "lesson" : "lessons"}
          </p>
          {files.length > 1 && onMode && (
            <div className="mode-switch" role="radiogroup" aria-label="How to make the reviewers">
              {(
                [
                  ["each", "One Each"],
                  ["combined", "All in One"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={mode === value}
                  className={`mode-option ${mode === value ? "is-on" : ""}`}
                  onClick={() => onMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {files.length === 0 ? (
        <label className={`drop ${over ? "is-over" : ""} ${error ? "has-error" : ""}`} {...dropProps}>
          <PickInput id={inputId} onAdd={onAdd} describedBy={errorId} />
          <FileUp className="drop-icon" size={28} strokeWidth={1.8} aria-hidden="true" />
          <span className="drop-text">
            <span className="drop-name">Choose Lesson PDFs</span>
            <span className="drop-meta">or drop them here · one or more, up to 15 MB each</span>
          </span>
        </label>
      ) : (
        <div className={`lessons ${over ? "is-over" : ""} ${error ? "has-error" : ""}`} {...dropProps}>
          <ul className="lessons-list">
            {files.map((file, index) => (
              <li key={`${file.name}-${file.size}-${index}`} className="lesson-row">
                <FileText className="lesson-icon" size={20} strokeWidth={1.8} aria-hidden="true" />
                <span className="lesson-name" title={file.name}>
                  {file.name}
                </span>
                <span className="lesson-size">{size(file.size)}</span>
                <button type="button" className="lesson-remove" data-sfx="remove" onClick={() => onRemove(index)} aria-label={`Remove ${file.name}`}>
                  <X size={18} />
                </button>
              </li>
            ))}
          </ul>
          <label className="lessons-add">
            <PickInput id={inputId} onAdd={onAdd} describedBy={errorId} />
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
            Add More PDFs
          </label>
        </div>
      )}

      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
