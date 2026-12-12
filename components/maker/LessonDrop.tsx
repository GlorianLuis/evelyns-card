"use client";

import { useState } from "react";
import { FileText, FileUp } from "lucide-react";
import "./styles/lesson-drop.css";

type Props = { file: File | null; error: string; onFile: (file: File | null) => void };

function size(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function LessonDrop({ file, error, onFile }: Props) {
  const [over, setOver] = useState(false);

  return (
    <div className="field">
      <label
        className={`drop ${over ? "is-over" : ""} ${file ? "has-file" : ""} ${error ? "has-error" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          onFile(event.dataTransfer.files?.[0] ?? null);
        }}
      >
        <input
          id="lesson-input"
          className="drop-input"
          type="file"
          accept="application/pdf,.pdf"
          aria-describedby={error ? "lesson-error" : undefined}
          onChange={(event) => {
            onFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
        {file ? (
          <>
            <FileText className="drop-icon" size={28} strokeWidth={1.8} aria-hidden="true" />
            <span className="drop-text">
              <span className="drop-name">{file.name}</span>
              <span className="drop-meta">{size(file.size)} · Tap to change</span>
            </span>
          </>
        ) : (
          <>
            <FileUp className="drop-icon" size={28} strokeWidth={1.8} aria-hidden="true" />
            <span className="drop-text">
              <span className="drop-name">Choose a Lesson PDF</span>
              <span className="drop-meta">or drop it here · up to 15 MB</span>
            </span>
          </>
        )}
      </label>
      {error && (
        <p id="lesson-error" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
