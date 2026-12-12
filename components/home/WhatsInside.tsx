import { Table2, TriangleAlert, Hash, MessageCircleQuestion } from "lucide-react";
import "@/components/shared/styles/section.css";

const parts = [
  {
    icon: Table2,
    title: "Tables that sum it up",
    text: "Terms, steps and comparisons laid out side by side so you can scan a whole topic at once.",
  },
  {
    icon: TriangleAlert,
    title: "Watch-out boxes",
    text: "The mix-ups and trick points teachers love to test, marked so you don't miss them.",
  },
  {
    icon: Hash,
    title: "A numbers cheat sheet",
    text: "Every date, value and formula from the lesson in one short list.",
  },
  {
    icon: MessageCircleQuestion,
    title: "Practice questions with answers",
    text: "Questions from the lesson, answered, so you can test yourself before the real thing.",
  },
];

export default function WhatsInside() {
  return (
    <section className="section">
      <h2 className="section-title">What&rsquo;s in a reviewer</h2>
      <p className="section-lead">Short enough to finish, complete enough to trust.</p>
      <ul className="row-list">
        {parts.map(({ icon: Icon, title, text }) => (
          <li key={title} className="row">
            <Icon className="row-icon" size={24} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3 className="row-title">{title}</h3>
              <p className="row-text">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
