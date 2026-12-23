import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import CompanyGrid from "../components/CompanyGrid.jsx";
import { fetchApi } from "../lib/api.js";
import { companyListSchema } from "../lib/companySchema.js";

export default function CompaniesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const searchTerm = searchParams.get("q") ?? "";
  const type = searchParams.get("type") ?? "";
  const sort = searchParams.get("sort") ?? "name";
  const [searchInput, setSearchInput] = useState(searchTerm);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => setSearchInput(searchTerm), [searchTerm]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetchApi(`/api/v1/companies?${queryString}`, companyListSchema, {
      signal: controller.signal,
    })
      .then(setCompanies)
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
  }, [queryString]);

  function updateFilters(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    setSearchParams(next);
  }

  function handleSearch(event) {
    event.preventDefault();
    updateFilters({ q: searchInput.trim() });
  }

  return (
    <main className="catalog-page">
      <section className="catalog-intro">
        <p className="eyebrow">Company directory</p>
        <h1>Choose where<br />you’re headed.</h1>
        <p>Explore company question sets and find a focused place to start.</p>
      </section>

      <section className="catalog-section" aria-labelledby="catalog-heading">
        <div className="catalog-title-row">
          <div>
            <h2 id="catalog-heading">All companies</h2>
            <p>{loading ? "Finding companies…" : `${companies.length} matching companies`}</p>
          </div>
          <form className="catalog-search" onSubmit={handleSearch}>
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search companies"
              placeholder="Search companies"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </div>

        <div className="filter-row">
          <div className="filter-pills" aria-label="Filter by company type">
            {[
              ["", "All"],
              ["PRODUCT", "Product"],
              ["SERVICE", "Service"],
              ["FINTECH", "Fintech"],
              ["STARTUP", "Startup"],
            ].map(([value, label]) => (
              <button
                className={type === value ? "filter-pill selected" : "filter-pill"}
                key={value || "all"}
                onClick={() => updateFilters({ type: value })}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
          <label className="sort-control">
            Sort
            <select value={sort} onChange={(event) => updateFilters({ sort: event.target.value })}>
              <option value="name">A to Z</option>
              <option value="problems">Most problems</option>
              <option value="recent">Recently reported</option>
            </select>
          </label>
        </div>

        {error ? (
          <p className="inline-error" role="alert">{error}</p>
        ) : loading ? (
          <div className="loading-grid" aria-label="Loading companies">
            {Array.from({ length: 8 }, (_, index) => <div className="skeleton-card" key={index} />)}
          </div>
        ) : companies.length > 0 ? (
          <CompanyGrid companies={companies} />
        ) : (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">⌕</span>
            <h3>No matching companies</h3>
            <p>Try another search or clear the selected filters.</p>
            <button className="button-secondary" onClick={() => setSearchParams({})} type="button">
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
