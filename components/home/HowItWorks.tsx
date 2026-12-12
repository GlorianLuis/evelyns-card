import { FileUp, ListChecks, Sparkles, Download } from "lucide-react";
import "@/components/shared/styles/section.css";

const steps = [
  {
    icon: FileUp,
    title: "Upload your lesson",
    text: "Drop in the PDF your teacher gave you, slides or notes. Scanned pages work too.",
  },
  {
    icon: ListChecks,
    title: "Pick a reviewer style",
    text: "Each style follows its own set of instructions, like a compact exam reviewer or a quick summary.",
  },
  {
    icon: Sparkles,
    title: "Choose your AI",
    text: "Use Claude, Gemini or another model you connect. It reads the lesson and writes the reviewer.",
  },
  {
    icon: Download,
    title: "Download and study",
    text: "Get a printable PDF with tables, warnings and practice questions, ready for your phone or paper.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="section">
      <h2 className="section-title">How it works</h2>
      <p className="section-lead">Four steps, about a minute from lesson to reviewer.</p>
      <ol className="row-list">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="row">
            <Icon className="row-icon" size={24} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3 className="row-title">{title}</h3>
              <p className="row-text">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
