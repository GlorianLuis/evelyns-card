import { REVIEWER_SYSTEM_PROMPT, reviewerUserPrompt } from "@/lib/reviewer/prompt";
import { errorText, readSseJson } from "./sse";
import { FriendlyError, type ModelOption, type Provider } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

type GeminiModel = {
  name: string;
  displayName?: string;
  outputTokenLimit?: number;
  supportedGenerationMethods?: string[];
};

// models that can't write a long text reviewer from a pdf
const SKIP = /embedding|aqa|tts|image|live|audio|vision|learnlm|gemma|robotics|computer-use|veo|imagen|lyria/i;

function friendly(status: number, message: string): FriendlyError {
  if (status === 400 && /api key/i.test(message)) return new FriendlyError("Gemini didn't accept that API key. Check it and try again.");
  if (status === 401) return new FriendlyError("Gemini didn't accept that API key. Check it and try again.");
  if (status === 403 || status === 404) return new FriendlyError("This key can't use that Gemini model. Pick another model.", true);
  if (status === 429) return new FriendlyError("You've hit Gemini's free limit for now. Wait a minute, or try a Flash model.", true);
  if (status === 400) return new FriendlyError("Gemini couldn't read this PDF. Try a smaller file or fewer pages.");
  if (status >= 500) return new FriendlyError("Gemini is overloaded right now. Try again in a moment.", true);
  return new FriendlyError("Gemini had a problem. Try again in a moment.");
}

function version(id: string): number {
  const match = id.match(/gemini-(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

const stable = (m: ModelOption) => !/preview|exp/i.test(m.id);
const pro = (m: ModelOption) => /pro/i.test(m.id);
const flash = (m: ModelOption) => /flash/i.test(m.id) && !/lite/i.test(m.id);

export const gemini: Provider = {
  id: "gemini",
  name: "Gemini",
  by: "Google",
  keyPlaceholder: "AIza…",
  keyUrl: "https://aistudio.google.com/apikey",
  keyHint: "Get a free key from Google AI Studio",

  async listModels(apiKey, signal) {
    const response = await fetch(`${BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": apiKey }, signal });
    if (!response.ok) throw friendly(response.status, await errorText(response));
    const body = (await response.json()) as { models?: GeminiModel[] };
    return (body.models ?? [])
      .filter((m) => m.name.includes("gemini") && !SKIP.test(m.name))
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => ({ id: m.name, label: m.displayName ?? m.name.replace("models/", ""), maxOutput: m.outputTokenLimit }))
      .sort((a, b) => version(b.id) - version(a.id));
  },

  // pro writes the most complete reviewers; flash is next and has the friendlier free limits,
  // so auto falls back to it when pro is busy or over the free quota (ark, 2026-12-13)
  rankForReviewer(models) {
    const groups = [
      models.filter((m) => pro(m) && stable(m)),
      models.filter((m) => flash(m) && stable(m)),
      models.filter((m) => pro(m) && !stable(m)),
      models.filter((m) => flash(m) && !stable(m)),
      models,
    ];
    const ranked: ModelOption[] = [];
    for (const group of groups) for (const m of group) if (!ranked.includes(m)) ranked.push(m);
    return ranked;
  },

  async generate({ apiKey, model, pdfs, onText, signal }) {
    const response = await fetch(`${BASE}/${model.id}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "content-type": "application/json" },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: REVIEWER_SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [
              ...pdfs.map((pdf) => ({ inline_data: { mime_type: "application/pdf", data: pdf.base64 } })),
              { text: reviewerUserPrompt(pdfs.map((pdf) => pdf.name)) },
            ],
          },
        ],
        generationConfig: { maxOutputTokens: Math.min(model.maxOutput ?? 65536, 65536) },
      }),
    });
    if (!response.ok) throw friendly(response.status, await errorText(response));

    let text = "";
    let blocked = false;
    for await (const event of readSseJson(response)) {
      const candidate = (event.candidates as { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[] | undefined)?.[0];
      for (const part of candidate?.content?.parts ?? []) {
        if (part.text && !part.thought) {
          text += part.text;
          onText(part.text);
        }
      }
      if (candidate?.finishReason && /SAFETY|BLOCKLIST|PROHIBITED/.test(candidate.finishReason)) blocked = true;
    }
    if (blocked && !text) throw new FriendlyError("Gemini declined to make a reviewer from this file. Try another model or file.");
    return text;
  },
};
