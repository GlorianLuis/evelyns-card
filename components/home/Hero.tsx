import Link from "next/link";
import ReviewerPreview from "./ReviewerPreview";
import "@/components/shared/styles/button.css";
import "./styles/hero.css";

export default function Hero() {
  return (
    <section className="hero">
      <p className="hero-eyebrow">Lesson in, reviewer out</p>
      <h1 className="hero-title">Turn your lesson PDFs into reviewers you&rsquo;ll actually read.</h1>
      <p className="hero-lead">
        Upload a lesson, pick a reviewer style, and let the AI you choose (Claude, Gemini or another) turn it into a
        clean, printable reviewer PDF.
      </p>
      <div className="hero-actions">
        <Link href="/new" className="button button-primary">
          Make a Reviewer
        </Link>
        <a href="#how-it-works" className="button button-tertiary">
          See How It Works
        </a>
      </div>
      <ReviewerPreview />
    </section>
  );
}
