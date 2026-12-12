export type ProviderId = "claude" | "gemini" | "openai";

export type ModelOption = { id: string; label: string; maxOutput?: number };

export type GenerateInput = {
  apiKey: string;
  model: ModelOption;
  pdfBase64: string;
  fileName: string;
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
  pickDefault: (models: ModelOption[]) => ModelOption | undefined;
  generate: (input: GenerateInput) => Promise<string>;
};

// errors with a message that's safe and friendly to show the person
export class FriendlyError extends Error {}
