import "./styles/decor.css";

// soft background sprinkles: hearts, strawberries and dots. static on purpose, nothing loops (ark, 2026-12-13)
function Heart({ className }: { className: string }) {
  return (
    <svg className={`decor-item ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path className="decor-heart" d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3.1A4.6 4.6 0 0 1 20 10c0 5.8-8 11-8 11Z" />
    </svg>
  );
}

function Strawberry({ className }: { className: string }) {
  return (
    <svg className={`decor-item ${className}`} viewBox="0 0 32 32" aria-hidden="true">
      <path className="decor-berry" d="M16 29C8 25 5 17 7 12c2-4 16-4 18 0 2 5-1 13-9 17Z" />
      <path className="decor-leaf" d="M9 11c2-3 5-3 7-1 2-2 5-2 7 1-3 1-5 2-7 1-2 1-4 0-7-1Z" />
      <circle className="decor-seed" cx="12" cy="16" r="0.9" />
      <circle className="decor-seed" cx="19" cy="15" r="0.9" />
      <circle className="decor-seed" cx="16" cy="20" r="0.9" />
      <circle className="decor-seed" cx="12" cy="22" r="0.9" />
      <circle className="decor-seed" cx="20" cy="21" r="0.9" />
    </svg>
  );
}

export default function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <Heart className="d1" />
      <Strawberry className="d2" />
      <Heart className="d3" />
      <Heart className="d4" />
      <Strawberry className="d5" />
      <Heart className="d6" />
      <Strawberry className="d7" />
      <Heart className="d8" />
    </div>
  );
}
