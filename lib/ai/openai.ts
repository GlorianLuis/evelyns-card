import { REVIEWER_SYSTEM_PROMPT, reviewerUserPrompt } from "@/lib/reviewer/prompt";
import { errorText, readSseJson } from "./sse";
import { FriendlyError, type ModelOption, type Provider } from "./types";

const BASE = "https://api.openai.com/v1";

// chat models that can read a pdf; skips audio, image, embedding and other special models
const KEEP = /^(gpt-\d|o\d)/;
const SKIP = /audio|realtime|tts|transcribe|image|search|embedding|instruct|codex|nano|oss|chat-latest/i;

function friendly(status: number): FriendlyError {
  if (status === 401) return new FriendlyError("OpenAI didn't accept that API key. Check it and try again.");
  if (status === 403 || status === 404) return new FriendlyError("This key can't use that OpenAI model. Pick another model.");
  if (status === 429) return new FriendlyError("OpenAI is busy, or your account is out of credit. Wait a minute or check your billing.");
  if (status === 400) return new FriendlyError("OpenAI couldn't read this PDF. Try a smaller file or fewer pages.");
  return new FriendlyError("OpenAI had a problem. Try again in a moment.");
}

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

  pickDefault(models) {
    return models.find((m) => m.id.startsWith("gpt-") && !/mini|\d{4}-\d{2}-\d{2}/.test(m.id)) ?? models[0];
  },

  async generate({ apiKey, model, pdfBase64, fileName, onText, signal }) {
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
              { type: "input_file", filename: fileName, file_data: `data:application/pdf;base64,${pdfBase64}` },
              { type: "input_text", text: reviewerUserPrompt(fileName) },
            ],
          },
        ],
      }),
    });
    if (!response.ok) {
      await errorText(response);
      throw friendly(response.status);
    }

    let text = "";
    for await (const event of readSseJson(response)) {
      if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
        text += event.delta;
        onText(event.delta);
      } else if (event.type === "response.failed" || event.type === "error") {
        throw new FriendlyError("OpenAI stopped partway through. Try again in a moment.");
      }
    }
    return text;
  },
};
