import Anthropic from "@anthropic-ai/sdk";
import { REVIEWER_SYSTEM_PROMPT, reviewerUserPrompt } from "@/lib/reviewer/prompt";
import { FriendlyError, type ModelOption, type Provider } from "./types";

// the key never leaves the person's browser: the call goes straight to anthropic (ark, 2026-12-13)
function client(apiKey: string) {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

// models that accept server-side refusal fallbacks; others get the plain request
const FALLBACK_MODELS = /^claude-(fable-5|mythos-5|opus-5|sonnet-5-5)/;

function friendly(error: unknown): Error {
  if (error instanceof Anthropic.AuthenticationError) return new FriendlyError("Claude didn't accept that API key. Check it and try again.");
  if (error instanceof Anthropic.PermissionDeniedError) return new FriendlyError("This key can't use that Claude model. Pick another model.");
  if (error instanceof Anthropic.RateLimitError) return new FriendlyError("Claude is busy or your account hit its limit. Wait a minute and try again.");
  if (error instanceof Anthropic.BadRequestError) {
    const message = error.message.toLowerCase();
    if (message.includes("credit")) return new FriendlyError("Your Anthropic account is out of credits. Add some in the Anthropic Console.");
    return new FriendlyError("Claude couldn't read this PDF. Try a smaller file or fewer pages.");
  }
  if (error instanceof Anthropic.APIConnectionError) return new FriendlyError("Couldn't reach Claude. Check your internet connection.");
  if (error instanceof Anthropic.APIError) return new FriendlyError("Claude had a problem. Try again in a moment.");
  return error instanceof Error ? error : new Error(String(error));
}

export const claude: Provider = {
  id: "claude",
  name: "Claude",
  by: "Anthropic",
  keyPlaceholder: "sk-ant-…",
  keyUrl: "https://console.anthropic.com/settings/keys",
  keyHint: "Get a key from the Anthropic Console",

  async listModels(apiKey, signal) {
    try {
      const models: ModelOption[] = [];
      for await (const model of client(apiKey).models.list({ limit: 100 }, { signal })) {
        models.push({ id: model.id, label: model.display_name });
      }
      return models;
    } catch (error) {
      throw friendly(error);
    }
  },

  pickDefault(models) {
    return models.find((m) => m.id === "claude-opus-5-5") ?? models.find((m) => m.id.includes("opus")) ?? models[0];
  },

  async generate({ apiKey, model, pdfBase64, fileName, onText, signal }) {
    try {
      const useFallbacks = FALLBACK_MODELS.test(model.id);
      const stream = client(apiKey).beta.messages.stream(
        {
          model: model.id,
          max_tokens: 64000,
          system: REVIEWER_SYSTEM_PROMPT,
          output_config: { effort: "medium" },
          ...(useFallbacks ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
          messages: [
            {
              role: "user",
              content: [
                { type: "document", source: { type: "base64", media_type: "application/pdf", data: pdfBase64 } },
                { type: "text", text: reviewerUserPrompt(fileName) },
              ],
            },
          ],
        },
        { signal },
      );
      stream.on("text", onText);
      const message = await stream.finalMessage();

      if (message.stop_reason === "refusal") {
        throw new FriendlyError("Claude declined to make a reviewer from this file. Try another model or file.");
      }
      return message.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    } catch (error) {
      if (error instanceof FriendlyError || signal.aborted) throw error;
      throw friendly(error);
    }
  },
};
