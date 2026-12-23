import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../components/AuthProvider.jsx";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/account" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password });
      const destination = new URLSearchParams(location.search).get("next");
      navigate(destination?.startsWith("/") && !destination.startsWith("//") ? destination : "/account", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Sign in to AskDSA</h1>
        <p className="auth-intro">Your verified account keeps your practice progress in sync.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>Email<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          <label>Password<input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
          {error && <p className="inline-error" role="alert">{error}</p>}
          {error.toLowerCase().includes("verify") && (
            <Link className="text-link" to={`/resend-verification?email=${encodeURIComponent(email)}`}>Resend verification email</Link>
          )}
          <button className="button-primary" disabled={submitting} type="submit">{submitting ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="auth-footer">New to AskDSA? <Link to="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
