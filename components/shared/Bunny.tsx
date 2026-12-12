import "./styles/bunny.css";

// evelyn's own bunny: white, pink-lined ears, a bow and rosy cheeks. an original
// character, drawn inline so it stays sharp and costs no download (ark, 2026-12-13)
export default function Bunny({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={`bunny ${className}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      {/* ears */}
      <path className="bunny-fill" d="M38 52C30 30 30 10 40 6s16 18 16 44Z" />
      <path className="bunny-inner" d="M41 46c-4-14-4-28 1-31s9 12 9 31Z" />
      <path className="bunny-fill" d="M70 50c2-22 10-40 20-38s8 22-4 42Z" />
      <path className="bunny-inner" d="M75 47c2-16 7-28 12-27s4 15-4 30Z" />
      {/* head */}
      <ellipse className="bunny-fill" cx="60" cy="76" rx="38" ry="32" />
      {/* bow on the right ear */}
      <path className="bunny-bow" d="M72 48l-14-9c-3-2-6 1-5 4l3 9c1 3 4 4 7 2Z" />
      <path className="bunny-bow" d="M78 50l15-6c3-1 5 2 4 5l-5 8c-2 3-5 3-7 1Z" />
      <circle className="bunny-bow-knot" cx="75" cy="50" r="5" />
      {/* face */}
      <ellipse className="bunny-eye" cx="46" cy="76" rx="3.4" ry="4.2" />
      <ellipse className="bunny-eye" cx="74" cy="76" rx="3.4" ry="4.2" />
      <ellipse className="bunny-cheek" cx="38" cy="86" rx="6" ry="3.6" />
      <ellipse className="bunny-cheek" cx="82" cy="86" rx="6" ry="3.6" />
      <path className="bunny-nose" d="M57 83h6l-3 3.4Z" />
      <path className="bunny-mouth" d="M60 86.5c0 3-2 4.5-4 4.5M60 86.5c0 3 2 4.5 4 4.5" />
    </svg>
  );
}
