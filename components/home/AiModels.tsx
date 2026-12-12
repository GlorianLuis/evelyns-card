import { KeyRound } from "lucide-react";
import "@/components/shared/styles/section.css";
import "./styles/ai-models.css";

// bring-your-own-key: each person connects their own ai account, so the site has no ai bill (ark, 2026-12-13)
const models = [
  { name: "Claude", by: "Anthropic", note: "Strong at long lessons and careful tables." },
  { name: "Gemini", by: "Google", note: "Has a free tier, a good place to start." },
  { name: "ChatGPT", by: "OpenAI", note: "Works with an OpenAI API key." },
];

export default function AiModels() {
  return (
    <section id="ai-models" className="section">
      <h2 className="section-title">Use the AI you already like</h2>
      <p className="section-lead">
        Connect your own account once. Evelyn&rsquo;s Card sends your lesson to that model and nothing else.
      </p>
      <ul className="model-list">
        {models.map((model) => (
          <li key={model.name} className="model-row">
            <div>
              <p className="model-name">{model.name}</p>
              <p className="model-by">by {model.by}</p>
            </div>
            <p className="model-note">{model.note}</p>
          </li>
        ))}
      </ul>
      <p className="model-key">
        <KeyRound size={20} strokeWidth={1.8} aria-hidden="true" />
        <span>Your API key stays in your browser. It&rsquo;s never saved on our side.</span>
      </p>
    </section>
  );
}
