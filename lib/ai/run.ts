import { FriendlyError, type LessonPdf, type ModelOption, type Provider } from "./types";

type RunInput = {
  provider: Provider;
  apiKey: string;
  candidates: ModelOption[];
  pdfs: LessonPdf[];
  signal: AbortSignal;
  onText: (chunk: string) => void;
  onModel: (model: ModelOption) => void;
};

// auto mode: try the best model first, and move to the next one only when the failure
// says another model might work and nothing has been written yet (ark, 2026-12-13)
export async function runReviewer({ provider, apiKey, candidates, pdfs, signal, onText, onModel }: RunInput) {
  let lastError: unknown = new FriendlyError("No model is available for this key.");

  for (const model of candidates) {
    let wrote = false;
    onModel(model);
    try {
      const raw = await provider.generate({
        apiKey,
        model,
        pdfs,
        signal,
        onText: (chunk) => {
          wrote = true;
          onText(chunk);
        },
      });
      return { raw, model };
    } catch (error) {
      lastError = error;
      const tryNext = error instanceof FriendlyError && error.retryable && !wrote && !signal.aborted;
      if (!tryNext) throw error;
    }
  }
  throw lastError;
}
