import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../components/AuthProvider.jsx";
import { fetchApi } from "../lib/api.js";
import {
  problemDetailSchema,
  problemHintSchema,
  problemProgressSchema,
  problemSolutionSchema,
} from "../lib/problemSchema.js";

const difficultyLabels = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
const languages = [
  ["PYTHON", "Python"],
  ["JS", "JavaScript"],
];

export default function ProblemPage() {
  const { slug } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [problem, setProblem] = useState(null);
  const [userProgress, setUserProgress] = useState(null);
  const [progressError, setProgressError] = useState("");
  const [progressSaving, setProgressSaving] = useState(false);
  const [hints, setHints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hintError, setHintError] = useState("");
  const [tried, setTried] = useState(false);
  const [language, setLanguage] = useState("PYTHON");
  const [solution, setSolution] = useState(null);
  const [solutionError, setSolutionError] = useState("");
  const [solutionLoading, setSolutionLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setProblem(null);
    setHints([]);
    setTried(false);
    setSolution(null);
    setLoading(true);
    setError("");

    fetchApi(`/api/v1/problems/${encodeURIComponent(slug)}`, problemDetailSchema, {
      signal: controller.signal,
    })
      .then(setProblem)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    setProgressError("");
    if (!user || !problem) {
      setUserProgress(null);
      return undefined;
    }

    const controller = new AbortController();
    fetchApi(`/api/v1/me/problems/${encodeURIComponent(slug)}/progress`, problemProgressSchema, {
      signal: controller.signal,
    })
      .then(setUserProgress)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setProgressError(requestError.message);
      });
    return () => controller.abort();
  }, [slug, user, problem]);

  async function updateProgress(status) {
    setProgressSaving(true);
    setProgressError("");
    try {
      const progress = await fetchApi(
        `/api/v1/me/problems/${encodeURIComponent(slug)}/progress`,
        problemProgressSchema,
        { method: "PUT", body: { status } },
      );
      setUserProgress(progress);
    } catch (requestError) {
      setProgressError(requestError.message);
    } finally {
      setProgressSaving(false);
    }
  }

  async function revealHint() {
    if (!problem || hints.length >= problem.hintCount) return;
    setHintError("");
    try {
      const hint = await fetchApi(
        `/api/v1/problems/${encodeURIComponent(slug)}/hints/${hints.length + 1}`,
        problemHintSchema,
      );
      setHints((current) => [...current, hint]);
    } catch (requestError) {
      setHintError(requestError.message);
    }
  }

  async function revealSolution() {
    if (!problem || !tried) return;
    setSolutionLoading(true);
    setSolutionError("");
    try {
      const result = await fetchApi(
        `/api/v1/problems/${encodeURIComponent(slug)}/solutions`,
        problemSolutionSchema,
        {
          method: "POST",
          body: {
            language,
            kind: "OPTIMAL",
            hintsRevealed: hints.length,
            tried: true,
          },
        },
      );
      setSolution(result);
    } catch (requestError) {
      setSolutionError(requestError.message);
    } finally {
      setSolutionLoading(false);
    }
  }

  if (loading) {
    return <main className="catalog-page"><p className="muted-message">Loading problemâ€¦</p></main>;
  }

  if (error || !problem) {
    return (
      <main className="catalog-page">
        <p className="inline-error" role="alert">{error || "Problem not found."}</p>
        <Link className="text-link" to="/problems">â† Back to problems</Link>
      </main>
    );
  }

  return (
    <main className="problem-detail-page">
      <Link className="back-link" to="/problems">â† Problem explorer</Link>
      <header className="problem-detail-header">
        <div className="problem-meta">
          <span className={`difficulty-badge difficulty-${problem.difficulty.toLowerCase()}`}>
            {difficultyLabels[problem.difficulty]}
          </span>
        </div>
        <h1>{problem.title}</h1>
        <div className="problem-detail-topics">
          {problem.topics.map((topic) => (
            <Link className="topic-tag" key={topic.slug} to={`/problems?topic=${topic.slug}`}>{topic.name}</Link>
          ))}
        </div>
        <p>{problem.summary}</p>
      </header>

      <section className="progress-tracker" aria-label="Personal problem progress">
        <div>
          <strong>Your progress</strong>
          {userProgress && <span className="progress-current">{userProgress.status.replace("_", " ").toLowerCase()}</span>}
        </div>
        {user ? (
          <div className="progress-actions">
            {[
              ["ATTEMPTED", "Attempted"],
              ["SOLVED", "Solved"],
              ["REVISIT", "Revisit"],
            ].map(([status, label]) => (
              <button
                aria-pressed={userProgress?.status === status}
                className={userProgress?.status === status ? "progress-button is-selected" : "progress-button"}
                disabled={progressSaving}
                key={status}
                onClick={() => updateProgress(status)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        ) : authLoading ? (
          <span className="progress-current">Checking accountâ€¦</span>
        ) : (
          <Link className="text-link" to="/login">Sign in to track progress</Link>
        )}
        {progressError && <p className="inline-error" role="alert">{progressError}</p>}
      </section>

      <div className="problem-detail-layout">
        <div className="problem-main-column">
          {problem.descriptionMd && (
            <section className="problem-content-section">
              <h2>Overview</h2>
              <p className="content-copy">{problem.descriptionMd}</p>
            </section>
          )}
          {problem.examples && (
            <section className="problem-content-section">
              <h2>Examples</h2>
              {Array.isArray(problem.examples) ? problem.examples.map((example, index) => (
                <pre className="example-block" key={index}><code>{typeof example === "string" ? example : JSON.stringify(example, null, 2)}</code></pre>
              )) : <pre className="example-block"><code>{JSON.stringify(problem.examples, null, 2)}</code></pre>}
            </section>
          )}
          {problem.constraintsMd && (
            <section className="problem-content-section">
              <h2>Constraints</h2>
              <p className="content-copy">{problem.constraintsMd}</p>
            </section>
          )}

          <section className="problem-content-section hint-section">
            <div className="problem-section-heading">
              <div>
                <p className="eyebrow">Think it through</p>
                <h2>Progressive hints</h2>
              </div>
              <span className="hint-progress">{hints.length} / {problem.hintCount} revealed</span>
            </div>
            {hints.map((hint) => (
              <article className="hint-card" key={hint.position}>
                <span>Hint {hint.position}</span>
                <p>{hint.contentMd}</p>
              </article>
            ))}
            {hints.length < problem.hintCount ? (
              <button className="button-secondary" onClick={revealHint} type="button">
                Reveal hint {hints.length + 1} <span aria-hidden="true">â†’</span>
              </button>
            ) : problem.hintCount === 0 ? (
              <p className="muted-message">No hints are available for this problem.</p>
            ) : (
              <p className="hint-complete">Youâ€™ve seen all hints. Give the problem a try before revealing a solution.</p>
            )}
            {hintError && <p className="inline-error" role="alert">{hintError}</p>}
          </section>

          <section className="problem-content-section">
            <h2>Companies that ask this</h2>
            <div className="reported-companies">
              {problem.companies.length ? problem.companies.map((company) => (
                <Link className="company-report-chip" key={company.slug} to={`/companies/${company.slug}`}>
                  {company.name}<span>{company.frequency} reports</span>
                </Link>
              )) : <span className="muted-message">No company mapping yet</span>}
            </div>
          </section>
          <section className="problem-content-section">
            <h2>Practice this problem</h2>
            {problem.resources.length ? <ul className="resource-list">{problem.resources.map((resource) => (
              <li key={resource.url}><a href={resource.url} target="_blank" rel="noopener noreferrer">
                <span>{resource.title}</span><small>{resource.platform || resource.type.toLowerCase()} ↗</small>
              </a></li>
            ))}</ul> : <p className="muted-message">No external links added yet.</p>}
          </section>
          <section className="problem-content-section solution-section">
            <p className="eyebrow">Your call</p>
            <h2>Ready to see a solution?</h2>
            {!tried ? (
              <>
                <p className="content-copy">
                  Open all available hints and take a try on your own first. Solutions are kept out of sight until youâ€™re ready.
                </p>
                <button
                  className="button-primary"
                  disabled={hints.length < problem.hintCount}
                  onClick={() => setTried(true)}
                  type="button"
                >
                  Iâ€™ve tried it
                </button>
              </>
            ) : (
              <div className="solution-controls">
                <label>
                  Language
                  <select value={language} onChange={(event) => {
                    setLanguage(event.target.value);
                    setSolution(null);
                  }}>
                    {languages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <button className="button-primary" disabled={solutionLoading} onClick={revealSolution} type="button">
                  {solutionLoading ? "Loadingâ€¦" : "Reveal optimal solution"}
                </button>
              </div>
            )}
            {solutionError && <p className="inline-error" role="alert">{solutionError}</p>}
            {solution && (
              <div className="solution-result">
                {solution.explanationMd && <p className="content-copy">{solution.explanationMd}</p>}
                <pre className="solution-code"><code>{solution.code}</code></pre>
              </div>
            )}
          </section>
        </div>

        <aside className="problem-sidebar">
          <section className="sidebar-card">
            <h2>Complexity</h2>
            <dl className="complexity-list">
              <div><dt>Time</dt><dd>{problem.timeComplexity || "Not provided"}</dd></div>
              <div><dt>Space</dt><dd>{problem.spaceComplexity || "Not provided"}</dd></div>
            </dl>
          </section>
          <p className="data-note">Company question mappings are reports, not official statements.</p>
        </aside>
      </div>
    </main>
  );
}

