import Link from "next/link";
import Logo from "./Logo";
import "./styles/button.css";
import "./styles/site-header.css";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand">
          <Logo />
          <span>Evelyn&rsquo;s Card</span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <a href="#how-it-works" className="site-nav-link">
            How It Works
          </a>
          <a href="#ai-models" className="site-nav-link">
            AI Models
          </a>
          <Link href="/new" className="button button-primary button-small">
            Make a Reviewer
          </Link>
        </nav>
      </div>
    </header>
  );
}
