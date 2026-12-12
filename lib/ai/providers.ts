import { claude } from "./claude";
import { gemini } from "./gemini";
import { openai } from "./openai";
import type { Provider, ProviderId } from "./types";

// gemini first: it has a free tier, so it's the easiest way to start (ark, 2026-12-13)
export const PROVIDERS: Provider[] = [gemini, claude, openai];

export function getProvider(id: ProviderId): Provider {
  return PROVIDERS.find((p) => p.id === id) ?? gemini;
}
