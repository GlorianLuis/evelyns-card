"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import "./styles/ai-settings.css";

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
};

// the AI choice, key and model live here once a key works, so the form stays short (ark, 2026-12-13)
// a centered card on desktop, a bottom sheet on phones
export default function AiSettings({ open, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="settings"
      aria-labelledby="settings-title"
      onClose={onClose}
      // a click on the dimmed area outside the panel closes it
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="settings-panel">
        <header className="settings-head">
          <h2 id="settings-title" className="settings-title">
            Settings
          </h2>
          <button type="button" className="settings-close" onClick={onClose} aria-label="Close settings">
            <X size={22} />
          </button>
        </header>
        <div className="settings-fields">{children}</div>
        <button type="button" className="button button-primary button-wide" onClick={onClose}>
          Done
        </button>
      </div>
    </dialog>
  );
}
