import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark" aria-hidden="true">▶</span>
          VD<span className="brand-accent">Stream</span>
        </NavLink>

        <button
          className="nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          ☰
        </button>

        <nav className={`nav-links${open ? " open" : ""}`}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            onClick={() => setOpen(false)}
          >
            Home
          </NavLink>
          <NavLink
            to="/browse"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            onClick={() => setOpen(false)}
          >
            Browse
          </NavLink>
          <form
            className="nav-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q");
              setOpen(false);
              navigate(`/browse?q=${encodeURIComponent(String(q ?? ""))}`);
            }}
          >
            <input
              name="q"
              type="search"
              placeholder="Search videos…"
              aria-label="Search videos"
            />
            <button type="submit" aria-label="Search">⌕</button>
          </form>
        </nav>
      </div>
    </header>
  );
}
