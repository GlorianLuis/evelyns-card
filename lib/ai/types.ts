export type ProviderId = "claude" | "gemini" | "openai";

export type ModelOption = { id: string; label: string; maxOutput?: number };

export type LessonPdf = { name: string; base64: string };

export type GenerateInput = {
  apiKey: string;
  model: ModelOption;
  pdfs: LessonPdf[];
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
  listModels: (apiKey: string, signal?: AbortSignal) => Promise<ModelOption[]>;
  // best first for writing a long, structured reviewer; auto mode tries them in this order
  rankForReviewer: (models: ModelOption[]) => ModelOption[];
  generate: (input: GenerateInput) => Promise<string>;
};

// errors with a message that's safe and friendly to show the person.
// retryable means another model might work (busy, over a limit, not on this key)
export class FriendlyError extends Error {
  constructor(
    message: string,
    public retryable = false,
  ) {
    super(message);
  }
}

export const AUTO_MODEL = "auto";
