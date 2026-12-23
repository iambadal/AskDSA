import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../components/AuthProvider.jsx";
import { fetchApi } from "../lib/api.js";
import { progressSummarySchema } from "../lib/authSchema.js";

export default function AccountPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    fetchApi("/api/v1/me/progress", progressSummarySchema, { signal: controller.signal })
      .then(setSummary)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      });
    return () => controller.abort();
  }, [user]);

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (requestError) {
      setLogoutError(requestError.message);
    }
  }

  if (authLoading) return <main className="catalog-page"><p className="muted-message">Loading account…</p></main>;
  if (!user) return <Navigate to="/login?next=%2Faccount" replace />;

  return (
    <main className="account-page">
      <p className="eyebrow">Your practice</p>
      <div className="account-heading">
        <h1>Welcome, {user.name || user.email}</h1>
        <button className="button-secondary" onClick={handleLogout} type="button">Sign out</button>
      </div>
      <p className="account-email">{user.email} <span>Verified</span></p>
      <section className="account-stats" aria-label="Your problem progress">
        {[
          ["Attempted", summary?.attempted],
          ["Solved", summary?.solved],
          ["Revisit", summary?.revisit],
          ["Solved-day streak", summary?.streakDays],
        ].map(([label, count]) => (
          <article className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{count ?? "—"}</strong>
          </article>
        ))}
      </section>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {logoutError && <p className="inline-error" role="alert">{logoutError}</p>}
      {!summary && !error && <p className="muted-message">Loading your progress…</p>}
      <div className="account-next">
        <div>
          <h2>Keep your momentum</h2>
          <p>Update a problem’s status from its detail page to keep your progress here.</p>
        </div>
        <Link className="button-primary" to="/problems">Browse problems</Link>
      </div>
    </main>
  );
}
