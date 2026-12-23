import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchApi } from "../lib/api.js";
import { companyDetailSchema } from "../lib/companySchema.js";
import { problemListSchema } from "../lib/problemSchema.js";
import ProblemGrid from "../components/ProblemGrid.jsx";

export default function CompanyPage() {
  const { slug } = useParams();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [problems, setProblems] = useState([]);
  const [problemsLoading, setProblemsLoading] = useState(true);
  const [problemsError, setProblemsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setCompany(null);
    setLoading(true);
    setError("");

    fetchApi(`/api/v1/companies/${encodeURIComponent(slug)}`, companyDetailSchema, {
      signal: controller.signal,
    })
      .then(setCompany)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    const controller = new AbortController();
    setProblems([]);
    setProblemsLoading(true);
    setProblemsError("");

    fetchApi(`/api/v1/problems?company=${encodeURIComponent(slug)}&limit=100`, problemListSchema, {
      signal: controller.signal,
    })
      .then(setProblems)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setProblemsError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setProblemsLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  if (loading) {
    return <main className="catalog-page"><p className="muted-message">Loading company…</p></main>;
  }

  if (error || !company) {
    return (
      <main className="catalog-page">
        <p className="inline-error" role="alert">{error || "Company not found."}</p>
        <Link className="text-link" to="/companies">← Back to companies</Link>
      </main>
    );
  }

  return (
    <main className="company-detail-page">
      <Link className="back-link" to="/companies">← All companies</Link>
      <section className="company-detail-hero">
        <div className={`company-mark company-mark-large company-mark-${company.type.toLowerCase()}`}>
          {company.name.slice(0, 1)}
        </div>
        <div>
          <p className="eyebrow">{company.type.toLowerCase()} company</p>
          <h1>{company.name}</h1>
          <p className="detail-description">
            {company.description || `Explore reported interview practice for ${company.name}.`}
          </p>
        </div>
      </section>

      <section className="stats-grid" aria-label={`${company.name} question counts`}>
        <article className="stat-card stat-card-total">
          <span>Total questions</span>
          <strong>{company.problemCount}</strong>
        </article>
        <article className="stat-card">
          <span>Easy</span>
          <strong>{company.easyCount}</strong>
        </article>
        <article className="stat-card">
          <span>Medium</span>
          <strong>{company.mediumCount}</strong>
        </article>
        <article className="stat-card">
          <span>Hard</span>
          <strong>{company.hardCount}</strong>
        </article>
      </section>

      <section className="company-problems">
        <div>
          <p className="eyebrow">Your practice list</p>
          <h2>Questions for {company.name}</h2>
        </div>
        {problemsError ? (
          <p className="inline-error" role="alert">{problemsError}</p>
        ) : problemsLoading ? (
          <div className="loading-grid" aria-label="Loading questions">
            {Array.from({ length: 3 }, (_, index) => <div className="skeleton-card" key={index} />)}
          </div>
        ) : problems.length ? (
          <ProblemGrid problems={problems} />
        ) : (
          <div className="empty-state compact-empty">
            <span className="empty-icon" aria-hidden="true">✳</span>
            <h3>Questions are being prepared</h3>
            <p>We’re building a carefully sourced list. Check back soon.</p>
            <p className="data-note">
              Company question data is reported by candidates and public sources; it is not official.
              {company.dataAsOf && ` Data current as of ${new Date(company.dataAsOf).toLocaleDateString()}.`}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
