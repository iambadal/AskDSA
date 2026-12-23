import { Link } from "react-router-dom";

const difficultyLabels = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };

export default function ProblemCard({ problem }) {
  return (
    <Link className="problem-card" to={`/problems/${problem.slug}`}>
      <span className={`difficulty-badge difficulty-${problem.difficulty.toLowerCase()}`}>
        {difficultyLabels[problem.difficulty]}
      </span>
      <div className="problem-row-main">
        <h3>{problem.title}</h3>
        <div className="problem-tags">
          {problem.topics.slice(0, 3).map((topic) => <span className="topic-tag" key={topic}>{topic}</span>)}
        </div>
        {problem.summary && <p className="problem-summary">{problem.summary}</p>}
      </div>
      <span className="frequency-badge">{problem.frequency} reports</span>
      <span className="problem-row-arrow" aria-hidden="true">↗</span>
    </Link>
  );
}
