import "./styles/feature-switch.css";

export type Feature = "card" | "chat" | "quiz";

const FEATURES: { id: Feature; label: string }[] = [
  { id: "card", label: "Card" },
  { id: "chat", label: "Chat" },
  { id: "quiz", label: "Quiz" },
];

type Props = { value: Feature; onChange: (feature: Feature) => void; className?: string };

// picks the one feature on the page, on every screen size (ark, 2026-12-16)
export default function FeatureSwitch({ value, onChange, className = "" }: Props) {
  return (
    <nav className={`feature-switch ${className}`} aria-label="Features">
      {FEATURES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-current={value === id ? "page" : undefined}
          className={`feature-tab ${value === id ? "is-on" : ""}`}
          onClick={() => onChange(id)}
        >
          <span className="feature-label">{label}</span>
        </button>
      ))}
    </nav>
  );
}
