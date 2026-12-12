import { ChevronDown } from "lucide-react";
import "@/components/shared/styles/section.css";
import "./styles/faq.css";

const questions = [
  {
    q: "Do I have to pay?",
    a: "Evelyn's Card is free. You only pay your AI provider if your account isn't on a free tier. Gemini has a free tier that covers most lessons.",
  },
  {
    q: "Can I use my Claude subscription?",
    a: "Not directly. A Claude.ai subscription can't be shared with other websites, so you'll connect an API key from the Anthropic Console instead. It takes about two minutes.",
  },
  {
    q: "What happens to my lesson PDF?",
    a: "It goes to the AI you picked to make the reviewer, then it's gone. We don't keep a copy.",
  },
  {
    q: "What kinds of PDFs work best?",
    a: "Lecture slides, handouts and typed notes. Very blurry scans may lose some words.",
  },
];

export default function Faq() {
  return (
    <section className="section">
      <h2 className="section-title">Questions</h2>
      <div className="faq-list">
        {questions.map(({ q, a }) => (
          <details key={q} className="faq-item">
            <summary className="faq-question">
              <span>{q}</span>
              <ChevronDown className="faq-chevron" size={20} strokeWidth={1.8} aria-hidden="true" />
            </summary>
            <p className="faq-answer">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
