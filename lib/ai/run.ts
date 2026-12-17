import { FriendlyError, type ModelOption, type Provider } from "./types";

// one ai to try: its key, and the models to try in order (left out = auto, found when it's reached)
export type Route = { provider: Provider; apiKey: string; candidates?: ModelOption[] };

// how long a model may stay silent, in ms: before its first word, and between words after that
type Patience = { first: number; between: number };

// reading whole pdfs can take minutes before the first word, but once it's writing, a long silence means it's stuck
export const LESSON_PATIENCE: Patience = { first: 180_000, between: 90_000 };
export const CHAT_PATIENCE: Patience = { first: 45_000, between: 45_000 };
const LIST_WITHIN = 30_000;

type RunInput = {
  routes: Route[];
  // the actual request to one model: making a reviewer, or one chat reply
  call: (provider: Provider, apiKey: string, model: ModelOption, onText: (chunk: string) => void, signal: AbortSignal) => Promise<string>;
  signal: AbortSignal;
  patience: Patience;
  // how many models auto tries on each ai
  tries: number;
  onText: (chunk: string) => void;
  // a model is starting from nothing, so anything written so far is dropped. switchedFrom is set when the
  // work just hopped over from another ai, and wentQuiet when the model before this one stopped answering
  onModel: (model: ModelOption, provider: Provider, switchedFrom?: Provider, wentQuiet?: ModelOption) => void;
};

// try the chosen ai's models in order; when one is busy or its usage runs out before anything
// was written, move to the next model, then hop to the next ai that has a saved key (ark, 2026-12-13).
// one that goes silent is given up on even halfway, and the next one starts over
export async function runAcrossAis({ routes, call, signal, patience, tries, onText, onModel }: RunInput) {
  // the first failure is the one worth showing if every backup fails too
  let firstError: unknown = null;
  let lastProvider: Provider | undefined;
  let wentQuiet: ModelOption | undefined;

  for (const route of routes) {
    let candidates = route.candidates;
    if (!candidates) {
      // a backup ai: check its key and find its models only when it's needed
      try {
        const listSignal = AbortSignal.any([signal, AbortSignal.timeout(LIST_WITHIN)]);
        candidates = route.provider.rankForReviewer(await route.provider.listModels(route.apiKey, listSignal)).slice(0, tries);
      } catch {
        if (signal.aborted) break;
        continue;
      }
    }

    for (const model of candidates) {
      let wrote = false;
      onModel(model, route.provider, lastProvider && lastProvider !== route.provider ? lastProvider : undefined, wentQuiet);
      lastProvider = route.provider;
      wentQuiet = undefined;
      // a model can accept the request and never answer, or stop halfway without an error
      const silence = new AbortController();
      let timer = setTimeout(() => silence.abort(), patience.first);
      try {
        const raw = await call(
          route.provider,
          route.apiKey,
          model,
          (chunk) => {
            wrote = true;
            clearTimeout(timer);
            timer = setTimeout(() => silence.abort(), patience.between);
            onText(chunk);
          },
          AbortSignal.any([signal, silence.signal]),
        );
        return { raw, model, provider: route.provider };
      } catch (caught) {
        const quiet = silence.signal.aborted && !signal.aborted;
        if (quiet) wentQuiet = model;
        const error = quiet
          ? new FriendlyError(
              wrote
                ? `${model.label} stopped answering partway. Try again, or pick another model in Settings.`
                : `${model.label} is taking too long to answer. Try again, or pick another model in Settings.`,
              true,
            )
          : caught;
        firstError ??= error;
        const tryNext = error instanceof FriendlyError && error.retryable && (quiet || !wrote) && !signal.aborted;
        if (!tryNext) throw error;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw firstError ?? new FriendlyError("No free model is available for this key. Pick a model in Settings.");
}

// tells her why the progress started over
export function switchMessage(model: ModelOption, provider: Provider, switchedFrom?: Provider, wentQuiet?: ModelOption) {
  if (wentQuiet) return `${wentQuiet.label} went quiet, so ${model.label} is starting over.`;
  if (switchedFrom) return `${switchedFrom.name} ran out for now, so ${provider.name} took over.`;
  return "";
}
