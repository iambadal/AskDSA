import { Link, NavLink } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "./AuthProvider.jsx";

const navigation = [
  { to: "/companies", label: "Companies" },
  { to: "/problems", label: "Problems" },
];

export default function AppLayout({ children }) {
  const { user, loading, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" to="/" aria-label="AskDSA home">
            <span className="brand-mark" aria-hidden="true"><span>A</span><i /></span>
            <span className="brand-name">ask<span>dsa</span></span>
          </Link>
          <nav className="main-nav" aria-label="Main navigation">
            {navigation.map(({ to, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                {label}
              </NavLink>
            ))}
            <a className="nav-link nav-link-muted" href="/#how-it-works">How it works</a>
          </nav>
          <div className="topbar-actions">
            {!loading && (user ? (
              <>
                <Link className="nav-account" to="/account"><span className="account-avatar">{user.name?.slice(0, 1) || "A"}</span><span>My workspace</span></Link>
                {user.role === "ADMIN" && <Link className="nav-admin" to="/admin/problems">Admin</Link>}
                <button className="nav-logout" onClick={handleLogout} type="button">Sign out</button>
              </>
            ) : (
              <>
                <Link className="nav-signin" to="/login">Sign in</Link>
                <Link className="nav-cta" to="/register">Get started <span aria-hidden="true">↗</span></Link>
              </>
            ))}
          </div>
        </div>
      </header>
      {logoutError && <p className="inline-error layout-error" role="alert">{logoutError}</p>}
      <div id="main-content" tabIndex="-1">{children}</div>
      <footer className="site-footer">
        <Link className="brand footer-brand" to="/">
          <span className="brand-mark" aria-hidden="true"><span>A</span><i /></span>
          <span className="brand-name">ask<span>dsa</span></span>
        </Link>
        <p>Practice with intention. Show up ready.</p>
        <span className="footer-note">Company question data is reported, not official.</span>
      </footer>
    </>
  );
}
