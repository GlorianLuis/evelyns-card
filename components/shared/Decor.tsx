import "./styles/decor.css";

// glassy water bubbles and a few pink hearts floating on the wash. all static: nothing loops (ark, 2026-12-13)
function Heart({ className }: { className: string }) {
  return (
    <svg className={`decor-item ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path className="decor-heart" d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3.1A4.6 4.6 0 0 1 20 10c0 5.8-8 11-8 11Z" />
      <path className="decor-heart-shine" d="M7.2 8.2c.6-1.3 2-1.9 3-1.4" />
    </svg>
  );
}

export default function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <span className="decor-blob b1" />
      <span className="decor-blob b2" />
      <span className="decor-bubble u1" />
      <span className="decor-bubble u2" />
      <span className="decor-bubble u3" />
      <span className="decor-bubble u4" />
      <span className="decor-bubble u5" />
      <span className="decor-bubble u6" />
      <Heart className="h1" />
      <Heart className="h2" />
      <Heart className="h3" />
      <Heart className="h4" />
    </div>
  );
}
