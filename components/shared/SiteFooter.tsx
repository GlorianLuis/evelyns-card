import Logo from "./Logo";
import "./styles/site-footer.css";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Logo size={28} />
          <div>
            <p className="site-footer-name">Evelyn&rsquo;s Card</p>
            <p className="site-footer-line">Made for Eve, and for anyone with a test coming up.</p>
          </div>
        </div>
        <p className="site-footer-small">© 2026 Evelyn&rsquo;s Card · First draft</p>
      </div>
    </footer>
  );
}
