import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProblemGrid from "../components/ProblemGrid.jsx";
import { fetchApi } from "../lib/api.js";
import { companyListSchema } from "../lib/companySchema.js";
import { problemListSchema, topicListSchema } from "../lib/problemSchema.js";

export default function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const searchTerm = searchParams.get("q") ?? "";
  const [searchInput, setSearchInput] = useState(searchTerm);
  const [problems, setProblems] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => setSearchInput(searchTerm), [searchTerm]);

  useEffect(() => {
    const controller = new AbortController();
    fetchApi("/api/v1/companies?limit=100", companyListSchema, { signal: controller.signal })
      .then(setCompanies)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      });
    fetchApi("/api/v1/topics", topicListSchema, { signal: controller.signal })
      .then(setTopics)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetchApi(`/api/v1/problems?${queryString}`, problemListSchema, {
      signal: controller.signal,
    })
      .then(setProblems)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [queryString]);

  function updateFilters(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  }

  function handleSearch(event) {
    event.preventDefault();
    updateFilters({ q: searchInput.trim() });
  }

  return (
    <main className="catalog-page problems-page">
      <section className="catalog-intro">
        <p className="eyebrow">Practice library</p>
        <h1>Find your next<br />problem to solve.</h1>
        <p>Search company-reported questions by topic, difficulty, and the pattern you want to practice.</p>
      </section>

      <section className="catalog-section" aria-labelledby="problems-heading">
        <div className="catalog-title-row">
          <div>
            <h2 id="problems-heading">Problem explorer</h2>
            <p>{loading ? "Finding problems…" : `${problems.length} matching problems`}</p>
          </div>
          <form className="catalog-search" onSubmit={handleSearch}>
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search problems"
              placeholder="Search problems"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </div>

        <div className="problem-filters">
          <label>
            Company
            <select
              aria-label="Filter by company"
              value={searchParams.get("company") ?? ""}
              onChange={(event) => updateFilters({ company: event.target.value })}
            >
              <option value="">All companies</option>
              {companies.map((company) => <option key={company.slug} value={company.slug}>{company.name}</option>)}
            </select>
          </label>
          <label>
            Topic
            <select
              aria-label="Filter by topic"
              value={searchParams.get("topic") ?? ""}
              onChange={(event) => updateFilters({ topic: event.target.value })}
            >
              <option value="">All topics</option>
              {topics.map((topic) => <option key={topic.slug} value={topic.slug}>{topic.name}</option>)}
            </select>
          </label>
          <label>
            Difficulty
            <select
              aria-label="Filter by difficulty"
              value={searchParams.get("difficulty") ?? ""}
              onChange={(event) => updateFilters({ difficulty: event.target.value })}
            >
              <option value="">All levels</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </label>
          <label>
            Sort
            <select
              aria-label="Sort problems"
              value={searchParams.get("sort") ?? "frequency"}
              onChange={(event) => updateFilters({ sort: event.target.value })}
            >
              <option value="frequency">Most reported</option>
              <option value="recent">Recently reported</option>
              <option value="title">A to Z</option>
            </select>
          </label>
        </div>

        {error ? (
          <p className="inline-error" role="alert">{error}</p>
        ) : loading ? (
          <div className="loading-grid" aria-label="Loading problems">
            {Array.from({ length: 6 }, (_, index) => <div className="skeleton-card" key={index} />)}
          </div>
        ) : problems.length ? (
          <ProblemGrid problems={problems} />
        ) : (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">⌕</span>
            <h3>No matching problems yet</h3>
            <p>Try changing your filters, or check back as the curated library grows.</p>
            {queryString && (
              <button className="button-secondary" onClick={() => setSearchParams({})} type="button">
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
