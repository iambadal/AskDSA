import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../components/AuthProvider.jsx";
import { fetchApi } from "../lib/api.js";
import { authMessageSchema, registrationPasswordSchema } from "../lib/authSchema.js";

export default function RegisterPage() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/account" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    const parsedPassword = registrationPasswordSchema.safeParse(password);
    if (!parsedPassword.success) {
      setError(parsedPassword.error.issues[0]?.message ?? "Choose a valid password.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await fetchApi("/api/v1/auth/register", authMessageSchema, {
        method: "POST",
        body: { name, email, password },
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
        <p className="eyebrow">Start tracking</p>
        <h1>Create your account</h1>
        <p className="auth-intro">Verify your email to enable personal progress tracking.</p>
        {message ? (
          <div className="auth-success" role="status">
            <strong>Check your inbox</strong>
            <p>{message}</p>
            <Link to={`/resend-verification?email=${encodeURIComponent(email)}`}>Need another verification email?</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>Name<input autoComplete="name" maxLength="100" onChange={(event) => setName(event.target.value)} required value={name} /></label>
            <label>Email<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
            <label>Password (at least 10 characters)<input autoComplete="new-password" minLength="10" maxLength="128" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
            <small>Use 10 to 128 characters and avoid commonly used passwords.</small>
            {error && <p className="inline-error" role="alert">{error}</p>}
            {error.toLowerCase().includes("already exists") || error.toLowerCase().includes("could not send") ? (
              <Link className="text-link" to={`/resend-verification?email=${encodeURIComponent(email)}`}>
                Resend verification email
              </Link>
            ) : null}
            <button className="button-primary" disabled={submitting} type="submit">{submitting ? "Creating account…" : "Create account"}</button>
          </form>
        )}
        <p className="auth-footer">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
