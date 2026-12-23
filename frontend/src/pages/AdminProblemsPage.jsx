import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../components/AuthProvider.jsx";
import { fetchApi } from "../lib/api.js";
import { createdProblemSchema } from "../lib/adminSchema.js";
import { companyListSchema } from "../lib/companySchema.js";
import { topicListSchema } from "../lib/problemSchema.js";

function AdminProblemForm() {
  const [topics, setTopics] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [metadataError, setMetadataError] = useState("");
  const [error, setError] = useState("");
  const [createdProblem, setCreatedProblem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [primaryTopic, setPrimaryTopic] = useState("");
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [companyFrequency, setCompanyFrequency] = useState("1");
  const [hintsText, setHintsText] = useState("");
  const [pythonSolution, setPythonSolution] = useState("");
  const [javascriptSolution, setJavascriptSolution] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchApi("/api/v1/topics", topicListSchema, { signal: controller.signal }),
      fetchApi("/api/v1/companies?limit=100", companyListSchema, { signal: controller.signal }),
    ])
      .then(([topicRows, companyRows]) => {
        setTopics(topicRows);
        setCompanies(companyRows);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setMetadataError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setMetadataLoading(false);
      });

    return () => controller.abort();
  }, []);

  function toggleTopic(slug, checked) {
    if (checked) {
      setSelectedTopics((current) => [...current, slug]);
      setPrimaryTopic((current) => current || slug);
      return;
    }

    setSelectedTopics((current) => current.filter((value) => value !== slug));
    setPrimaryTopic((current) => current === slug
      ? selectedTopics.find((value) => value !== slug) ?? ""
      : current);
  }

  function toggleCompany(slug, checked) {
    setSelectedCompanies((current) => checked
      ? [...current, slug]
      : current.filter((value) => value !== slug));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setCreatedProblem(null);
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const solutionRows = [
      ["PYTHON", pythonSolution],
      ["JS", javascriptSolution],
    ].filter(([, code]) => code.trim())
      .map(([language, code]) => ({ language, kind: "OPTIMAL", code }));

    try {
      const result = await fetchApi("/api/v1/admin/problems", createdProblemSchema, {
        method: "POST",
        body: {
          canonicalKey: formData.get("canonicalKey"),
          slug: formData.get("slug"),
          title: formData.get("title"),
          difficulty: formData.get("difficulty"),
          summary: formData.get("summary"),
          descriptionMd: formData.get("descriptionMd"),
          constraintsMd: formData.get("constraintsMd"),
          examples: [{
            input: formData.get("exampleInput"),
            output: formData.get("exampleOutput"),
          }],
          timeComplexity: formData.get("timeComplexity"),
          spaceComplexity: formData.get("spaceComplexity"),
          isFeatured: formData.get("isFeatured") === "on",
          status: formData.get("status"),
          topics: selectedTopics.map((slug) => ({
            slug,
            isPrimary: slug === primaryTopic,
          })),
          companies: selectedCompanies.map((slug) => ({
            slug,
            frequency: Number(companyFrequency),
          })),
          hints: hintsText.split(/\r?\n/).map((hint) => hint.trim()).filter(Boolean),
          solutions: solutionRows,
        },
      });
      setCreatedProblem(result.problem);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <p className="eyebrow">Admin tools</p>
          <h1>Add a problem</h1>
          <p>Create a problem and choose whether it is a draft or visible in the explorer.</p>
        </div>
        <Link className="text-link" to="/problems">View problem explorer</Link>
      </header>

      {metadataError && <p className="inline-error" role="alert">{metadataError}</p>}
      {metadataLoading ? (
        <p className="muted-message">Loading topics and companies…</p>
      ) : (
        <form className="admin-form" onSubmit={handleSubmit}>
          <section className="admin-form-section">
            <h2>Problem details</h2>
            <div className="admin-fields">
              <label>
                Title
                <input name="title" maxLength="200" required />
              </label>
              <label>
                URL slug
                <input name="slug" maxLength="160" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="two-sum" required />
                <small>Lowercase letters, numbers, and hyphens.</small>
              </label>
              <label>
                Canonical key
                <input name="canonicalKey" maxLength="200" placeholder="leetcode:1" required />
              </label>
              <label>
                Difficulty
                <select name="difficulty" defaultValue="EASY">
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </label>
              <label className="admin-field-wide">
                Short summary
                <textarea name="summary" maxLength="1000" rows="2" />
              </label>
              <label className="admin-field-wide">
                Problem statement
                <textarea name="descriptionMd" maxLength="20000" required rows="5" />
              </label>
              <label className="admin-field-wide">
                Constraints
                <textarea name="constraintsMd" maxLength="20000" rows="3" />
              </label>
              <label>
                Example input
                <textarea name="exampleInput" maxLength="10000" required rows="3" />
              </label>
              <label>
                Example output
                <textarea name="exampleOutput" maxLength="10000" required rows="3" />
              </label>
              <label>
                Time complexity
                <input name="timeComplexity" maxLength="100" placeholder="O(n)" />
              </label>
              <label>
                Space complexity
                <input name="spaceComplexity" maxLength="100" placeholder="O(n)" />
              </label>
            </div>
          </section>

          <section className="admin-form-section">
            <h2>Topics <span>(choose at least one)</span></h2>
            <div className="admin-option-grid">
              {topics.map((topic) => (
                <label className="admin-option" key={topic.slug}>
                  <input
                    checked={selectedTopics.includes(topic.slug)}
                    onChange={(event) => toggleTopic(topic.slug, event.target.checked)}
                    type="checkbox"
                  />
                  {topic.name}
                </label>
              ))}
            </div>
            <label className="admin-primary-topic">
              Primary topic
              <select
                disabled={!selectedTopics.length}
                onChange={(event) => setPrimaryTopic(event.target.value)}
                required
                value={primaryTopic}
              >
                {selectedTopics.map((slug) => (
                  <option key={slug} value={slug}>
                    {topics.find((topic) => topic.slug === slug)?.name ?? slug}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="admin-form-section">
            <h2>Companies <span>(optional)</span></h2>
            <div className="admin-option-grid">
              {companies.map((company) => (
                <label className="admin-option" key={company.slug}>
                  <input
                    checked={selectedCompanies.includes(company.slug)}
                    onChange={(event) => toggleCompany(company.slug, event.target.checked)}
                    type="checkbox"
                  />
                  {company.name}
                </label>
              ))}
            </div>
            {selectedCompanies.length > 0 && (
              <label className="admin-frequency">
                Report frequency for selected companies
                <input
                  max="1000"
                  min="1"
                  onChange={(event) => setCompanyFrequency(event.target.value)}
                  required
                  type="number"
                  value={companyFrequency}
                />
              </label>
            )}
          </section>

          <section className="admin-form-section">
            <h2>Hints and solutions <span>(optional)</span></h2>
            <label>
              Hints
              <textarea
                onChange={(event) => setHintsText(event.target.value)}
                placeholder="One hint per line"
                rows="4"
                value={hintsText}
              />
              <small>Each non-empty line becomes a separate hint.</small>
            </label>
            <div className="admin-fields admin-solution-fields">
              <label>
                Python solution
                <textarea onChange={(event) => setPythonSolution(event.target.value)} rows="6" value={pythonSolution} />
              </label>
              <label>
                JavaScript solution
                <textarea onChange={(event) => setJavascriptSolution(event.target.value)} rows="6" value={javascriptSolution} />
              </label>
            </div>
          </section>

          <section className="admin-form-section admin-publish-section">
            <label>
              Publication status
              <select name="status" defaultValue="DRAFT">
                <option value="DRAFT">Draft (not public)</option>
                <option value="REVIEW">Review (not public)</option>
                <option value="PUBLISHED">Published (visible to everyone)</option>
              </select>
            </label>
            <label className="admin-option">
              <input name="isFeatured" type="checkbox" />
              Feature this problem
            </label>
          </section>

          {error && <p className="inline-error" role="alert">{error}</p>}
          {createdProblem && (
            <p className="auth-success" role="status">
              {createdProblem.title} saved as {createdProblem.status.toLowerCase()}.
              {createdProblem.status === "PUBLISHED" && (
                <> <Link to={`/problems/${createdProblem.slug}`}>View problem</Link></>
              )}
            </p>
          )}
          <button className="button-primary" disabled={submitting || !selectedTopics.length} type="submit">
            {submitting ? "Saving problem…" : "Save problem"}
          </button>
        </form>
      )}
    </main>
  );
}

export default function AdminProblemsPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return <main className="admin-page"><p className="muted-message">Checking administrator access…</p></main>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "ADMIN") return <Navigate to="/" replace />;

  return <AdminProblemForm />;
}
