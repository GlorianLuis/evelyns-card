// the chat is kept in this browser, so it's still there next time (ark, 2026-12-13)
export type ChatEntry = { id: string; role: "user" | "assistant"; text: string; error?: boolean };

const CHAT_KEY = "evelyns-card:chat";
const MAX_SAVED = 60;

export function loadChat(): ChatEntry[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((m) => m && typeof m.text === "string" && (m.role === "user" || m.role === "assistant")) : [];
  } catch {
    return [];
  }
}

export function saveChat(entries: ChatEntry[]) {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(entries.filter((m) => !m.error).slice(-MAX_SAVED)));
  } catch {
    // full or blocked storage: the chat still works for this visit
  }
}

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}
