import "./styles/logo.css";

// a small tilted index card with a heart, drawn inline so it costs no download (ark, 2026-12-13)
export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="7" width="22" height="18" rx="3" transform="rotate(-8 16 16)" className="logo-back" />
      <rect x="5" y="7" width="22" height="18" rx="3" className="logo-front" />
      <path
        d="M16 21.2s-5.2-3.1-5.2-6.6a2.9 2.9 0 0 1 5.2-1.8 2.9 2.9 0 0 1 5.2 1.8c0 3.5-5.2 6.6-5.2 6.6Z"
        className="logo-heart"
      />
    </svg>
  );
}
