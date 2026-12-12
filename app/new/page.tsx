import Link from "next/link";
import SiteHeader from "@/components/shared/SiteHeader";
import SiteFooter from "@/components/shared/SiteFooter";
import "@/components/shared/styles/button.css";
import "@/components/shared/styles/section.css";

// placeholder until the upload flow is built in the next draft (ark, 2026-12-13)
export default function NewReviewer() {
  return (
    <>
      <SiteHeader />
      <main className="section" style={{ borderTop: 0, textAlign: "center" }}>
        <h1 className="section-title">The reviewer maker is coming next</h1>
        <p className="section-lead">
          This is where you&rsquo;ll upload a lesson, pick a style and choose your AI. It&rsquo;s being built now.
        </p>
        <Link href="/" className="button button-secondary">
          Back to Home
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
