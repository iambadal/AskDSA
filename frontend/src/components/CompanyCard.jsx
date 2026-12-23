import { Link } from "react-router-dom";

const companyKinds = {
  PRODUCT: "Product",
  SERVICE: "Service",
  FINTECH: "Fintech",
  STARTUP: "Startup",
};

export default function CompanyCard({ company }) {
  return (
    <Link className="company-card" to={`/companies/${company.slug}`}>
      <span className={`company-mark company-mark-${company.type.toLowerCase()}`}>
        {company.name.slice(0, 1)}
      </span>
      <span className="company-card-main">
        <strong>{company.name}</strong>
        <small>{companyKinds[company.type]}</small>
      </span>
      <span className="company-card-count">
        <strong>{company.problemCount}</strong>
        <small>problems</small>
      </span>
      <span className="arrow" aria-hidden="true">↗</span>
    </Link>
  );
}
