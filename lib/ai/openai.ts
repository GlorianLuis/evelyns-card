import { REVIEWER_SYSTEM_PROMPT, reviewerUserPrompt } from "@/lib/reviewer/prompt";
import { errorText, readSseJson } from "./sse";
import { FriendlyError, newestGeneration, type ModelOption, type Provider } from "./types";

const BASE = "https://api.openai.com/v1";

// chat models that can read a pdf; skips audio, image, embedding and other special models
const KEEP = /^(gpt-\d|o\d)/;
const SKIP = /audio|realtime|tts|transcribe|image|search|embedding|instruct|codex|nano|oss|chat-latest/i;

function friendly(status: number): FriendlyError {
  if (status === 401) return new FriendlyError("OpenAI didn't accept that API key. Check it and try again.");
  if (status === 403 || status === 404) return new FriendlyError("This key can't use that OpenAI model. Pick another model.", true);
  if (status === 429) return new FriendlyError("OpenAI is busy, or your account is out of credit. Wait a minute or check your billing.", true);
  if (status === 400) return new FriendlyError("OpenAI couldn't read this PDF. Try a smaller file or fewer pages.");
  if (status >= 500) return new FriendlyError("OpenAI is overloaded right now. Try again in a moment.", true);
  return new FriendlyError("OpenAI had a problem. Try again in a moment.");
}

// newest full gpt first, then its mini, dated snapshots last
function rank(id: string): number {
  const match = id.match(/^gpt-(\d+(?:\.\d+)?)/);
  const base = match ? parseFloat(match[1]) * 10 : 0;
  return base - (/mini/.test(id) ? 1 : 0) - (/\d{4}-\d{2}-\d{2}/.test(id) ? 2 : 0);
}

export const openai: Provider = {
  id: "openai",
  name: "ChatGPT",
  by: "OpenAI",
  keyPlaceholder: "sk-…",
  keyUrl: "https://platform.openai.com/api-keys",
  keyHint: "Get a key from the OpenAI dashboard",
  autoLabel: "lowest cost",
  autoBadge: "Low cost",

  async listModels(apiKey, signal) {
    const response = await fetch(`${BASE}/models`, { headers: { authorization: `Bearer ${apiKey}` }, signal });
    if (!response.ok) {
      await errorText(response);
      throw friendly(response.status);
    }
    const body = (await response.json()) as { data?: { id: string }[] };
    return (body.data ?? [])
      .map((m) => m.id)
      .filter((id) => KEEP.test(id) && !SKIP.test(id))
      .sort((a, b) => rank(b) - rank(a) || a.localeCompare(b))
      .map((id): ModelOption => ({ id, label: id }));
  },

  // openai has no free models, so auto picks the cheapest current ones: the newest gpt's mini first,
  // no dated snapshots and no older generations (ark, 2026-12-13)
  rankForReviewer(models) {
    const current = newestGeneration(
      models.filter((m) => /^gpt-\d/.test(m.id) && !/pro|\d{4}-\d{2}-\d{2}/.test(m.id)),
      (m) => parseFloat(m.id.match(/^gpt-(\d+(?:\.\d+)?)/)?.[1] ?? "0"),
    );
    const mini = current.filter((m) => /mini/.test(m.id));
    const full = current.filter((m) => !/mini/.test(m.id));
    return [...mini, ...full];
  },

  async generate({ apiKey, model, pdfs, onText, signal }) {
    const response = await fetch(`${BASE}/responses`, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      signal,
      body: JSON.stringify({
        model: model.id,
        instructions: REVIEWER_SYSTEM_PROMPT,
        stream: true,
        max_output_tokens: 64000,
        input: [
          {
            role: "user",
            content: [
              ...pdfs.map((pdf) => ({ type: "input_file", filename: pdf.name, file_data: `data:application/pdf;base64,${pdf.base64}` })),
              { type: "input_text", text: reviewerUserPrompt(pdfs.map((pdf) => pdf.name)) },
            ],
          },
        ],
      }),
    });
    if (!response.ok) {
      await errorText(response);
      throw friendly(response.status);
    }

    return readOpenAiText(response, onText);
  },

  async chat({ apiKey, model, system, messages, onText, signal }) {
    const response = await fetch(`${BASE}/responses`, {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      signal,
      body: JSON.stringify({
        model: model.id,
        instructions: system,
        stream: true,
        max_output_tokens: 8000,
        input: messages.map((m) => ({ role: m.role, content: m.text })),
      }),
    });
    if (!response.ok) {
      await errorText(response);
      throw friendly(response.status);
    }
    return readOpenAiText(response, onText);
  },
};

async function readOpenAiText(response: Response, onText: (chunk: string) => void) {
  let text = "";
  for await (const event of readSseJson(response)) {
    if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
      text += event.delta;
      onText(event.delta);
    } else if (event.type === "response.failed" || event.type === "error") {
      throw new FriendlyError("OpenAI stopped partway through. Try again in a moment.", !text);
    }
  }
  return text;
}
