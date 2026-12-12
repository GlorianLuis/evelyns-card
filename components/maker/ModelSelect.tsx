"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import "./styles/model-select.css";

export type SelectOption = { value: string; label: string; hint?: string; badge?: string };

type Props = {
  id: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
};

// a dropdown in the app's own pink style; the browser's built-in one can't be styled (ark, 2026-12-13).
// the list opens inside the page flow, so it's never cut off at the edge of the settings panel
export default function ModelSelect({ id, value, options, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  // a click anywhere else closes the list
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openList() {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
    document.getElementById(id)?.focus();
  }

  function onListKey(event: KeyboardEvent<HTMLUListElement>) {
    const last = options.length - 1;
    if (event.key === "ArrowDown") setActive((i) => Math.min(last, i + 1));
    else if (event.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
    else if (event.key === "Home") setActive(0);
    else if (event.key === "End") setActive(last);
    else if (event.key === "Enter" || event.key === " ") choose(active);
    else if (event.key === "Escape") {
      // closes only the list, not the whole settings panel
      setOpen(false);
      document.getElementById(id)?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
      return;
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className={`mselect ${open ? "is-open" : ""}`} ref={rootRef}>
      <button
        id={id}
        type="button"
        className="mselect-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openList();
          }
        }}
      >
        <span className="mselect-value">
          <span className="mselect-label">{current?.label}</span>
          {current?.hint && <span className="mselect-hint">{current.hint}</span>}
        </span>
        <ChevronDown className="mselect-chevron" size={20} aria-hidden="true" />
      </button>

      {open && (
        <ul
          id={listId}
          ref={listRef}
          className="mselect-list"
          role="listbox"
          tabIndex={-1}
          aria-labelledby={id}
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKey}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              data-index={index}
              role="option"
              aria-selected={option.value === value}
              className={`mselect-option ${index === active ? "is-active" : ""}`}
              onPointerEnter={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <span className="mselect-value">
                <span className="mselect-label">{option.label}</span>
                {option.hint && <span className="mselect-hint">{option.hint}</span>}
              </span>
              {option.badge && <span className="mselect-badge">{option.badge}</span>}
              <Check className="mselect-check" size={18} aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
