import ProblemCard from "./ProblemCard.jsx";

export default function ProblemGrid({ problems }) {
  return (
    <ul className="problem-grid">
      {problems.map((problem) => (
        <li key={problem.slug}>
          <ProblemCard problem={problem} />
        </li>
      ))}
    </ul>
  );
}
