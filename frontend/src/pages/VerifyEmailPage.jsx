import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { fetchApi } from "../lib/api.js";
import { authMessageSchema } from "../lib/authSchema.js";

export default function VerifyEmailPage() {
  const location = useLocation();
  const token = new URLSearchParams(location.hash.slice(1)).get("token");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(token ? "" : "This verification link is missing its token.");
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    setError("");
    setLoading(true);
    try {
      const result = await fetchApi("/api/v1/auth/verify-email", authMessageSchema, {
        method: "POST",
        body: { token },
      });
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card auth-result-card">
        <p className="eyebrow">Email verification</p>
        <h1>{loading ? "Verifying your email…" : message ? "You’re all set" : token ? "Confirm your email" : "Verification link unavailable"}</h1>
        {loading && <p className="auth-intro">Please wait while we confirm your address.</p>}
        {message && <p className="auth-intro" role="status">{message}</p>}
        {error && <p className="inline-error" role="alert">{error}</p>}
        {!loading && !message && token && (
          <div className="auth-result-actions">
            <button className="button-primary" disabled={loading} onClick={handleVerify} type="button">Verify email</button>
          </div>
        )}
        {!loading && message && (
          <div className="auth-result-actions">
            <Link className="button-primary" to="/login">Continue to sign in</Link>
          </div>
        )}
        {error && <div className="auth-result-actions"><Link className="button-secondary" to="/resend-verification">Request a new link</Link></div>}
      </section>
    </main>
  );
}
