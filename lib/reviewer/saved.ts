import type { ReviewerOutcome } from "./outcome";

// finished reviewers are kept in this browser, so a refresh or a closed tab doesn't lose them (ark, 2026-12-17)
const REVIEWERS_KEY = "evelyns-card:reviewers";

function isOutcome(o: unknown): o is ReviewerOutcome {
  if (!o || typeof o !== "object") return false;
  const saved = o as Record<string, unknown>;
  const texts = saved.ok === true ? ["title", "html", "notes", "modelLabel"] : ["title", "error"];
  return typeof saved.ok === "boolean" && texts.every((key) => typeof saved[key] === "string");
}

export function loadReviewers(): ReviewerOutcome[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(REVIEWERS_KEY) ?? "[]");
    return Array.isArray(saved) && saved.every(isOutcome) && saved.some((o) => o.ok) ? saved : [];
  } catch {
    return [];
  }
}

export function saveReviewers(outcomes: ReviewerOutcome[]) {
  try {
    // cleared first, so if the new ones don't fit, old ones never come back in their place
    localStorage.removeItem(REVIEWERS_KEY);
    if (outcomes.length) localStorage.setItem(REVIEWERS_KEY, JSON.stringify(outcomes));
  } catch {
    // full or blocked storage: the reviewers still work for this visit
  }
}
