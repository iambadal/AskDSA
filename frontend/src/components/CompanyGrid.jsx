import CompanyCard from "./CompanyCard.jsx";

export default function CompanyGrid({ companies }) {
  return (
    <ul className="company-grid">
      {companies.map((company) => (
        <li key={company.slug}>
          <CompanyCard company={company} />
        </li>
      ))}
    </ul>
  );
}
