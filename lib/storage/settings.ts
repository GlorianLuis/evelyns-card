import type { ProviderId } from "@/lib/ai/types";

// keys and choices live only in this browser's localStorage, never on a server (ark, 2026-12-13)
const STORE = "evelyns-card:settings";

export type SavedSettings = {
  provider?: ProviderId;
  keys?: Partial<Record<ProviderId, string>>;
  models?: Partial<Record<ProviderId, string>>;
  mode?: "each" | "combined";
  // the feature that was open, so a refresh comes back to it
  view?: "card" | "chat" | "quiz";
};

export function loadSettings(): SavedSettings {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as SavedSettings;
  } catch {
    return {};
  }
}

export function saveSettings(settings: SavedSettings) {
  try {
    localStorage.setItem(STORE, JSON.stringify(settings));
  } catch {
    // private mode or full storage: the app still works, it just won't remember
  }
}
