import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CompanyGrid from "../components/CompanyGrid.jsx";
import { fetchApi } from "../lib/api.js";
import { companyListSchema } from "../lib/companySchema.js";

const prepSteps = [
  { number: "01", title: "Choose your target", copy: "Build a plan around the teams you care about." },
  { number: "02", title: "Learn the pattern", copy: "Work through hints before opening a solution." },
  { number: "03", title: "Track your progress", copy: "Know what is solid and what needs another pass." },
];

export default function HomePage() {
  const [companies, setCompanies] = useState([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    fetchApi("/api/v1/companies?sort=problems&limit=8", companyListSchema, {
      signal: controller.signal,
    })
      .then(setCompanies)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      });

    return () => controller.abort();
  }, []);

  function handleSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/companies?q=${encodeURIComponent(query)}` : "/companies");
  }

  return (
    <main className="home-page">
      <section className="hero">
        <div className="hero-content">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> The interview prep workspace</p>
            <h1>Make the next<br />problem <span>click.</span></h1>
            <p className="hero-description">
              Less random grinding. More deliberate practice. Find the patterns behind
              company-reported questions and build confidence one solve at a time.
            </p>
            <div className="hero-actions">
              <Link className="button-primary hero-primary" to="/problems">Explore problems <span aria-hidden="true">↗</span></Link>
              <Link className="hero-secondary" to="/companies">Browse companies <span aria-hidden="true">→</span></Link>
            </div>
            <form className="hero-search" onSubmit={handleSearch}>
              <span className="search-glyph" aria-hidden="true">⌕</span>
              <input
                aria-label="Search companies"
                placeholder="Search a company, e.g. Stripe"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <kbd>ENTER</kbd>
            </form>
            <p className="hero-footnote"><span className="online-dot" /> Independent practice tools. No affiliation with listed companies.</p>
          </div>

          <div className="hero-visual" aria-label="AskDSA practice workspace preview">
            <div className="visual-glow" />
            <div className="workspace-window">
              <div className="window-topline">
                <div className="window-lights"><i /><i /><i /></div>
                <span>YOUR PRACTICE SPACE</span>
                <span className="window-menu">•••</span>
              </div>
              <div className="window-body">
                <div className="workspace-greeting">
                  <div><span className="mini-label">TODAY'S FOCUS</span><h2>Build the instinct.</h2></div>
                  <span className="focus-icon" aria-hidden="true">↗</span>
                </div>
                <div className="focus-problem">
                  <div className="focus-problem-icon" aria-hidden="true">⌘</div>
                  <div className="focus-problem-copy"><span>ARRAYS & HASHING</span><strong>Two Sum</strong><small>Pattern practice · Easy</small></div>
                  <span className="focus-arrow" aria-hidden="true">→</span>
                </div>
                <div className="workspace-divider" />
                <div className="workspace-bottom">
                  <div className="signal-chart" aria-hidden="true">
                    {[29, 44, 36, 57, 49, 72, 61, 84, 73, 94, 79, 100].map((height, index) => (
                      <i key={index} style={{ "--bar-height": `${height}%` }} />
                    ))}
                  </div>
                  <div className="workspace-note"><span className="mini-label">THE MOMENT IT CLICKS</span><strong>One pattern at a time.</strong><span>Keep your momentum visible.</span></div>
                </div>
              </div>
              <div className="window-footer"><span><i /> READY WHEN YOU ARE</span><span>ASKDSA / 001</span></div>
            </div>
            <div className="float-chip float-chip-top"><span className="float-chip-mark">↗</span><span><small>YOUR NEXT MOVE</small><strong>Pick a pattern</strong></span></div>
            <div className="float-chip float-chip-bottom"><span className="float-chip-check">✓</span><span><small>PROGRESS THAT STICKS</small><strong>Attempted · Solved · Revisit</strong></span></div>
            <span className="visual-cross cross-one">+</span><span className="visual-cross cross-two">+</span>
          </div>
        </div>
        <div className="hero-bottom">
          <span className="hero-bottom-label">A BETTER PRACTICE LOOP</span>
          <div className="hero-proof"><strong>01</strong><span>Explore reported questions</span></div>
          <div className="hero-proof"><strong>02</strong><span>Understand the pattern</span></div>
          <div className="hero-proof"><strong>03</strong><span>Build your own progress</span></div>
          <Link className="hero-bottom-link" to="/problems">Start exploring <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="section companies-preview" id="companies">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Pick your direction</p>
            <h2>Practice with a destination.</h2>
            <p className="section-copy">Start with the companies on your shortlist. Keep your focus on the work.</p>
          </div>
          <Link className="text-link" to="/companies">Explore all companies <span aria-hidden="true">↗</span></Link>
        </div>
        {error ? (
          <p className="inline-error" role="status">{error}</p>
        ) : companies.length === 0 ? (
          <p className="muted-message">Company sets are loading...</p>
        ) : (
          <CompanyGrid companies={companies} />
        )}
      </section>

      <section className="how-section" id="how-it-works">
        <div className="section how-section-inner">
          <div className="how-heading">
            <div><p className="eyebrow">Built for the long game</p><h2>Turn practice into progress.</h2></div>
            <p>Make each session count, then come back knowing exactly where to pick up.</p>
          </div>
          <div className="steps-grid">
            {prepSteps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <span className="step-corner" aria-hidden="true">↗</span>
                <h3>{step.title}</h3><p>{step.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
