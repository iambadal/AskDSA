import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchApi } from "../lib/api.js";
import { authMessageSchema } from "../lib/authSchema.js";

export default function ResendVerificationPage() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const result = await fetchApi("/api/v1/auth/verification-email", authMessageSchema, {
        method: "POST",
        body: { email },
      });
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">Email verification</p>
        <h1>Request a new link</h1>
        <p className="auth-intro">If your account still needs verification, we’ll send a fresh link.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>Email<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          {message && <p className="auth-success" role="status">{message}</p>}
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button-primary" disabled={submitting} type="submit">{submitting ? "Sending…" : "Send verification email"}</button>
        </form>
        <p className="auth-footer"><Link to="/login">Back to sign in</Link></p>
      </section>
    </main>
  );
}
