export type ProviderId = "claude" | "gemini" | "openai";

export type ModelOption = { id: string; label: string; maxOutput?: number };

export type LessonPdf = { name: string; base64: string };

export type GenerateInput = {
  apiKey: string;
  model: ModelOption;
  pdfs: LessonPdf[];
  // what to make from the lessons: a reviewer or a quiz
  system: string;
  prompt: string;
  onText: (chunk: string) => void;
  signal: AbortSignal;
};

export type ChatMessage = { role: "user" | "assistant"; text: string };

export type ChatInput = {
  apiKey: string;
  model: ModelOption;
  system: string;
  messages: ChatMessage[];
  onText: (chunk: string) => void;
  signal: AbortSignal;
};

export type Provider = {
  id: ProviderId;
  name: string;
  by: string;
  keyPlaceholder: string;
  keyUrl: string;
  keyHint: string;
  // what auto picks on this ai, shown in the model list
  autoLabel: string;
  // the tag on models auto may use, in the model list
  autoBadge: string;
  listModels: (apiKey: string, signal?: AbortSignal) => Promise<ModelOption[]>;
  // best first for writing a long, structured reviewer; auto mode tries them in this order
  rankForReviewer: (models: ModelOption[]) => ModelOption[];
  generate: (input: GenerateInput) => Promise<string>;
  // a normal back-and-forth chat for evelyn's chat
  chat: (input: ChatInput) => Promise<string>;
};

// errors with a message that's safe and friendly to show the person.
// retryable means another model, or another ai, might work (busy, over a limit, out of credit, not on this key)
export class FriendlyError extends Error {
  constructor(
    message: string,
    public retryable = false,
  ) {
    super(message);
  }
}

// keeps only the newest generations in a list (e.g. gemini 4 and 3 when 4 is out): older generations
// are being shut down, so they're dropped (ark, 2026-12-13)
export function newestGeneration<T>(items: T[], version: (item: T) => number, keep = 1): T[] {
  const newest = Math.max(0, ...items.map((item) => Math.floor(version(item))));
  return newest ? items.filter((item) => Math.floor(version(item)) > newest - keep) : items;
}

export const AUTO_MODEL = "auto";
