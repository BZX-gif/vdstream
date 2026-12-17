import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="brand-mark" aria-hidden="true">▶</span>
          <strong>VDStream</strong>
          <p>A premium HLS streaming experience.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          <Link to="/">Home</Link>
          <Link to="/browse">Browse</Link>
        </nav>
        <p className="footer-note">
          Streams are served via authorized proxy endpoints. Demo entries use
          publicly available test assets.
        </p>
      </div>
    </footer>
  );
}
