import { FriendlyError, type ModelOption, type Provider } from "./types";

// one ai to try: its key, and the models to try in order (left out = auto, found when it's reached)
export type Route = { provider: Provider; apiKey: string; candidates?: ModelOption[] };

type RunInput = {
  routes: Route[];
  // the actual request to one model: making a reviewer, or one chat reply
  call: (provider: Provider, apiKey: string, model: ModelOption, onText: (chunk: string) => void, signal: AbortSignal) => Promise<string>;
  signal: AbortSignal;
  // how long one model may stay silent before its first word, in ms; left out = no limit
  firstWordWithin?: number;
  // how many models auto tries on each ai
  tries: number;
  onText: (chunk: string) => void;
  // switchedFrom is set when the work just hopped over from another ai
  onModel: (model: ModelOption, provider: Provider, switchedFrom?: Provider) => void;
};

// try the chosen ai's models in order; when one is busy or its usage runs out before anything
// was written, move to the next model, then hop to the next ai that has a saved key (ark, 2026-12-13)
export async function runAcrossAis({ routes, call, signal, firstWordWithin, tries, onText, onModel }: RunInput) {
  // the first failure is the one worth showing if every backup fails too
  let firstError: unknown = null;
  let lastProvider: Provider | undefined;

  for (const route of routes) {
    let candidates = route.candidates;
    if (!candidates) {
      // a backup ai: check its key and find its models only when it's needed
      try {
        const listSignal = firstWordWithin ? AbortSignal.any([signal, AbortSignal.timeout(firstWordWithin)]) : signal;
        candidates = route.provider.rankForReviewer(await route.provider.listModels(route.apiKey, listSignal)).slice(0, tries);
      } catch {
        if (signal.aborted) break;
        continue;
      }
    }

    for (const model of candidates) {
      let wrote = false;
      onModel(model, route.provider, lastProvider && lastProvider !== route.provider ? lastProvider : undefined);
      lastProvider = route.provider;
      // a model can accept the request and then never answer, so a silent one is stopped and counts as busy
      const silence = new AbortController();
      const timer = firstWordWithin ? setTimeout(() => silence.abort(), firstWordWithin) : undefined;
      try {
        const raw = await call(
          route.provider,
          route.apiKey,
          model,
          (chunk) => {
            wrote = true;
            clearTimeout(timer);
            onText(chunk);
          },
          AbortSignal.any([signal, silence.signal]),
        );
        return { raw, model, provider: route.provider };
      } catch (caught) {
        const error =
          silence.signal.aborted && !signal.aborted
            ? new FriendlyError(`${model.label} is taking too long to answer. Try again, or pick another model in Settings.`, true)
            : caught;
        firstError ??= error;
        const tryNext = error instanceof FriendlyError && error.retryable && !wrote && !signal.aborted;
        if (!tryNext) throw error;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw firstError ?? new FriendlyError("No free model is available for this key. Pick a model in Settings.");
}
