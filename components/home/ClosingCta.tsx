import Link from "next/link";
import "@/components/shared/styles/button.css";
import "@/components/shared/styles/section.css";
import "./styles/closing-cta.css";

// the main action repeats at the bottom of the page (ark, 2026-12-13)
export default function ClosingCta() {
  return (
    <section className="section closing">
      <h2 className="section-title">Got a lesson to review?</h2>
      <p className="section-lead">Make your first reviewer now. Pick a style, connect an AI, and you&rsquo;re set.</p>
      <Link href="/new" className="button button-primary">
        Make a Reviewer
      </Link>
    </section>
  );
}
