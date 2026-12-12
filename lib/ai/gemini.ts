import { REVIEWER_SYSTEM_PROMPT, reviewerUserPrompt } from "@/lib/reviewer/prompt";
import { errorText, readSseJson } from "./sse";
import { FriendlyError, newestGeneration, type ModelOption, type Provider } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

type GeminiModel = {
  name: string;
  displayName?: string;
  outputTokenLimit?: number;
  supportedGenerationMethods?: string[];
};

// models that can't write a long text reviewer from a pdf, plus argon, which google is retiring
const SKIP = /embedding|aqa|tts|image|live|audio|vision|learnlm|gemma|robotics|computer-use|veo|imagen|lyria|argon/i;

function friendly(status: number, message: string): FriendlyError {
  if (status === 400 && /api key/i.test(message)) return new FriendlyError("Gemini didn't accept that API key. Check it and try again.");
  if (status === 401) return new FriendlyError("Gemini didn't accept that API key. Check it and try again.");
  if (status === 403 || status === 404) return new FriendlyError("This key can't use that Gemini model. Pick another model.", true);
  if (status === 429) return new FriendlyError("You've used up Gemini's free limit for now. Wait a while, or add another AI's key in Settings as a backup.", true);
  if (status === 400) return new FriendlyError("Gemini couldn't read this PDF. Try a smaller file or fewer pages.");
  if (status >= 500) return new FriendlyError("Gemini is overloaded right now. Try again in a moment.", true);
  return new FriendlyError("Gemini had a problem. Try again in a moment.");
}

function version(id: string): number {
  const match = id.match(/gemini-(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

const stable = (m: ModelOption) => !/preview|exp/i.test(m.id);
const flash = (m: ModelOption) => /flash/i.test(m.id) && !/lite/i.test(m.id);
const lite = (m: ModelOption) => /flash-lite/i.test(m.id);
// gemini 4 hydrogen is the one gemini 4 model on the free tier; neon and carbon are paid only
const hydrogen = (m: ModelOption) => /hydrogen/i.test(m.id);

export const gemini: Provider = {
  id: "gemini",
  name: "Gemini",
  by: "Google",
  keyPlaceholder: "AIza…",
  keyUrl: "https://aistudio.google.com/apikey",
  keyHint: "Get a free key from Google AI Studio",
  autoLabel: "free models only",
  autoBadge: "Free",

  async listModels(apiKey, signal) {
    const response = await fetch(`${BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": apiKey }, signal });
    if (!response.ok) throw friendly(response.status, await errorText(response));
    const body = (await response.json()) as { models?: GeminiModel[] };
    const usable = (body.models ?? [])
      .filter((m) => m.name.includes("gemini") && !SKIP.test(m.name))
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => ({ id: m.name, label: m.displayName ?? m.name.replace("models/", ""), maxOutput: m.outputTokenLimit }));
    // gemini 2.5 shut down on 1 dec 2026; only the two newest generations stay in the list
    return newestGeneration(usable, (m) => version(m.id), 2).sort((a, b) => version(b.id) - version(a.id));
  },

  // auto only uses the free models: gemini 4 hydrogen, then the newest flash, then flash-lite
  // (each has its own free quota). paid ones are only used when picked by hand (ark, 2026-12-13)
  rankForReviewer(models) {
    const groups = [
      models.filter((m) => hydrogen(m) && stable(m)),
      models.filter((m) => flash(m) && stable(m)),
      models.filter((m) => lite(m) && stable(m)),
      models.filter((m) => flash(m) && !stable(m)),
      models.filter((m) => lite(m) && !stable(m)),
      models.filter((m) => hydrogen(m) && !stable(m)),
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
    return readGeminiText(response, onText, "Gemini declined to make a reviewer from this file. Try another model or file.");
  },

  async chat({ apiKey, model, system, messages, onText, signal }) {
    const response = await fetch(`${BASE}/${model.id}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "content-type": "application/json" },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
        generationConfig: { maxOutputTokens: 8192 },
      }),
    });
    if (!response.ok) throw friendly(response.status, await errorText(response));
    return readGeminiText(response, onText, "Gemini won't answer that one. Try asking another way.");
  },
};

// streams gemini's answer text, skipping its thinking parts
async function readGeminiText(response: Response, onText: (chunk: string) => void, blockedMessage: string) {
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
  if (blocked && !text) throw new FriendlyError(blockedMessage);
  return text;
}
