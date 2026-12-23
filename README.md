<div align="center">

# AskDSA

### Practice with a destination. Learn the pattern. Track the progress.

**A focused DSA interview-preparation workspace built around company-reported coding problems, progressive hints, and deliberate practice.**

[![CI](https://github.com/iambadal/AskDSA/actions/workflows/ci.yml/badge.svg)](https://github.com/iambadal/AskDSA/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111827)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/License-TBD-lightgrey)

[Explore the code](https://github.com/iambadal/AskDSA) · [Report a bug](https://github.com/iambadal/AskDSA/issues) · [Request a feature](https://github.com/iambadal/AskDSA/issues)

</div>

---

## Contents

- [About](#about)
- [What AskDSA offers](#what-askdsa-offers)
- [Product flow](#product-flow)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Database commands](#database-commands)
- [Available scripts](#available-scripts)
- [API overview](#api-overview)
- [Security and engineering practices](#security-and-engineering-practices)
- [Testing and CI](#testing-and-ci)
- [Current scope and roadmap](#current-scope-and-roadmap)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)

## About

Preparing for coding interviews can become a cycle of solving random questions without understanding which concepts need more attention. AskDSA is designed to make that practice more structured.

The platform brings together coding problems, topic classifications, and company associations in one place. A learner can explore problems, open a problem workspace, reveal hints progressively, and record whether a problem was attempted, solved, or should be revisited.

The goal is simple: **replace random grinding with focused, trackable practice.**

> AskDSA is an independent learning and interview-preparation project. Company names and reported-question associations are informational and do not imply endorsement, partnership, or affiliation.

## What AskDSA offers

### Problem discovery

- Browse a central problem catalogue.
- Filter and explore problems by difficulty and topic.
- Open an individual problem page with its description, examples, constraints, and related topics.
- View company associations and reported frequency where that information is available.
- Access linked learning and practice resources attached to a problem.

### Company-focused preparation

- Browse company profiles and their associated problem sets.
- Explore company information and problem counts.
- Search the company catalogue.
- Use company-reported questions as one signal for deciding what to practise next.

### Guided problem-solving

- Reveal problem hints one at a time instead of exposing every hint immediately.
- Keep the solution hidden until the learner indicates that they have tried the problem.
- Request an available optimal solution in Python or JavaScript.
- View the supplied explanation and code when a solution is available.

### Account and progress

- Register and sign in with an email address and password.
- Verify an email address using a verification link.
- Maintain a server-backed session.
- Record a problem as **Attempted**, **Solved**, or **Revisit**.
- View and update personal problem progress from the problem workspace.
- Access an account page.

### Administration

- Includes an admin-protected problem creation API.
- Problem records support publication states such as draft, review, and published.
- The database includes structures for company mappings, topics, hints, solutions, resources, and audit history.

Feature availability depends on the data configured in the database. A problem will only show hints, solutions, resources, or company associations when corresponding records exist.

## Product flow

```mermaid
flowchart TD
    A[Open AskDSA] --> B{What do you want to practise?}
    B --> C[Browse problems]
    B --> D[Browse companies]
    D --> E[Choose a company]
    E --> F[Explore associated problems]
    C --> G[Open a problem]
    F --> G
    G --> H[Understand description and examples]
    H --> I[Reveal hints progressively]
    I --> J[Try the problem independently]
    J --> K[Confirm that you tried it]
    K --> L[Reveal an available solution]
    L --> M[Update personal progress]
```

## Technology stack

| Layer | Technologies | Responsibility |
|---|---|---|
| Frontend | React 19, Vite 7, React Router 7 | Application UI, routing, and user interactions |
| API | Node.js, Express 5 | REST API and application logic |
| Database | PostgreSQL 16, `pg` | Users, profiles, problems, topics, companies, and progress |
| Validation | Zod | Environment, request, and response validation |
| Client data validation | Zod | Validate API payloads in the frontend |
| Security | Helmet, CORS, express-rate-limit | HTTP security headers, origin policy, and request limiting |
| Authentication | Server-side sessions, token hashing, email verification | Account access and session management |
| Email | Nodemailer | Email verification delivery through SMTP |
| Logging | Pino, pino-http | Structured application and HTTP logging |
| Testing | Node.js test runner, Supertest, Vitest, Testing Library | Backend and frontend tests |
| Local services | Docker Compose | Local PostgreSQL databases |
| CI | GitHub Actions | Lint, test, and production build checks |

## Architecture

AskDSA is organised as a small monorepo with an independently developed frontend and backend.

```mermaid
flowchart LR
    U[Browser] --> FE[React + Vite frontend]
    FE -->|HTTP / JSON| API[Express REST API]
    API --> AUTH[Authentication and sessions]
    API --> PROB[Problems, hints and solutions]
    API --> COMP[Companies and topics]
    API --> PROG[User progress]
    API --> DB[(PostgreSQL)]
    API --> SMTP[SMTP provider]
```

### Frontend

The React application uses React Router for page navigation. API requests are centralised through `frontend/src/lib/api.js`, which sends requests to the backend, includes credentials for session-based authentication, handles API errors, and validates successful responses with Zod schemas.

### Backend

The Express application is assembled in `backend/src/app.js`. Routes are separated by domain, keeping authentication, problem discovery, company discovery, topics, progress, and admin operations in their own modules.

The backend connects to PostgreSQL through the `pg` package. SQL migrations define the database schema and are applied through the database migration scripts.

### Authentication and sessions

Authentication uses server-managed sessions rather than storing an authentication token in frontend local storage. Session and email-verification token values are stored as hashes in the database. The frontend sends requests with credentials enabled so the browser can include the session cookie.

### Database domains

The SQL schema currently covers:

- **Users and profiles** — account identity, role, profile information, and preferences.
- **Companies** — company records and classification.
- **Problems** — descriptions, difficulty, publication state, and complexity information.
- **Topics and tags** — problem classification and topic relationships.
- **Company problem mappings** — reported frequency, source details, confidence, and verification status.
- **Hints and solutions** — progressive hints and language-specific solution records.
- **Resources** — external practice, article, video, editorial, and repository links.
- **User progress** — status, attempts, time spent, and activity timestamps.
- **Sessions and verification** — session records and email-verification tokens.
- **Operational records** — activity events, audit logs, and import batch metadata.

## Project structure

```text
AskDSA/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── db/
│   │   │   ├── migrations/  # SQL schema migrations
│   │   │   ├── migrate.js
│   │   │   ├── seed.js
│   │   │   └── ...
│   │   ├── lib/             # Shared errors, validation and utilities
│   │   ├── middleware/      # Authentication and role guards
│   │   ├── routes/          # REST API route modules
│   │   ├── services/        # Supporting services such as email
│   │   ├── app.js           # Express application
│   │   └── server.js        # HTTP server entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Shared UI and authentication context
│   │   ├── lib/             # API client and Zod schemas
│   │   ├── pages/           # Application pages
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
├── .env.example
├── docker-compose.yml
├── eslint.config.mjs
├── package.json
└── README.md
```

## Getting started

Follow these steps to run AskDSA locally.

### Prerequisites

Install the following before starting:

- [Node.js 22 or later](https://nodejs.org/)
- npm (comes with Node.js)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) for the local PostgreSQL setup, or a compatible PostgreSQL 16 instance
- Git

### 1. Clone the repository

```bash
git clone https://github.com/iambadal/AskDSA.git
cd AskDSA
```

### 2. Install dependencies

Install dependencies for the root tooling, backend, and frontend:

```bash
npm ci
npm ci --prefix backend
npm ci --prefix frontend
```

### 3. Configure environment variables

Create a backend environment file from the example:

**Windows PowerShell**
```powershell
Copy-Item .env.example backend/.env
```

**macOS / Linux**
```bash
cp .env.example backend/.env
```

Open `backend/.env` and adjust values if required. The example values are intended for local development only.

### 4. Start PostgreSQL

Start the database services using Docker Compose:

```bash
docker compose up -d postgres postgres-test
```

The development database is exposed on port `5432`. The test database is exposed on port `5433`.

The Compose file contains local development credentials. Do not reuse these credentials in a production environment.

### 5. Run database migrations

```bash
npm run db:migrate
```

### 6. Seed the database

```bash
npm run db:seed
```

The seed command loads the project's configured initial data. Check `backend/src/db/seed.js` if you want to inspect or customise the seed process.

### 7. Start the application

Run both frontend and backend together:

```bash
npm run dev
```

Or start them separately in two terminals:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

### 8. Open AskDSA

| Service | Local URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health check | http://localhost:4000/health |
| API base path | http://localhost:4000/api/v1 |

The frontend uses `http://localhost:4000` as its default API URL. If your backend runs elsewhere, set `VITE_API_URL` in the frontend environment configuration.

## Environment configuration

The root `.env.example` documents the backend configuration. Copy it to `backend/.env` for local backend execution.

| Variable | Purpose | Example / default |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://askdsa:askdsa@localhost:5432/askdsa` |
| `TEST_DATABASE_URL` | Test database connection string | `postgresql://askdsa:askdsa@localhost:5433/askdsa_test` |
| `API_PORT` | Backend HTTP port | `4000` |
| `WEB_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `TRUST_PROXY` | Enable Express proxy trust when deployed behind a trusted proxy | `false` |
| `SMTP_HOST` | SMTP server hostname | Empty for local development |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_SECURE` | Use secure SMTP transport | `false` |
| `SMTP_USER` | SMTP username | Optional |
| `SMTP_PASSWORD` | SMTP password | Optional |
| `SMTP_FROM` | Sender address | Optional |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account name | Optional |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Optional |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Optional |
| `SENTRY_DSN` | Sentry project DSN | Optional |

**Frontend API URL:** the frontend reads `VITE_API_URL` and falls back to `http://localhost:4000` when it is not set.

### Email verification in development

When SMTP is not configured, the backend logs a development verification URL instead of sending an email. Check the backend terminal after registration and use the generated link to verify the account.

For production, configure valid SMTP settings. Do not expose SMTP credentials or other secrets in frontend variables.

> Never commit `.env` files, API keys, database passwords, SMTP credentials, or other secrets. Keep real credentials out of `.env.example`.

## Database commands

Run these from the repository root:

| Command | Description |
|---|---|
| `npm run db:migrate` | Apply database migrations |
| `npm run db:deploy` | Run the backend migration deploy script |
| `npm run db:seed` | Insert configured seed data |
| `npm run db:reset` | Reset the development database using the backend reset script |

**Warning:** `db:reset` is destructive. Use it only when you intentionally want to reset local development data. Never run it against a database containing data you need.

## Available scripts

### Root scripts

| Command | Description |
|---|---|
| `npm run dev` | Start backend and frontend together |
| `npm run dev:backend` | Start only the backend in watch mode |
| `npm run dev:frontend` | Start only the Vite frontend |
| `npm run build` | Create a production frontend build |
| `npm run lint` | Run ESLint across frontend and backend |
| `npm test` | Run backend and frontend test suites |
| `npm run test:backend` | Run backend tests |
| `npm run test:frontend` | Run frontend tests |

### Backend scripts

Run with `npm --prefix backend run <script>`:

| Script | Description |
|---|---|
| `dev` | Start the API with Node watch mode |
| `start` | Start the API server |
| `test` | Run backend unit and integration tests |
| `db:migrate` | Apply SQL migrations |
| `db:deploy` | Apply SQL migrations |
| `db:seed` | Seed the database |
| `db:reset` | Reset the development database |

### Frontend scripts

Run with `npm --prefix frontend run <script>`:

| Script | Description |
|---|---|
| `dev` | Start the Vite development server |
| `build` | Build the frontend for production |
| `test` | Run frontend tests with Vitest |

## API overview

The API is versioned under `/api/v1`.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `POST` | `/auth/register` | Register an account | Public |
| `POST` | `/auth/verify-email` | Verify an email address | Public |
| `POST` | `/auth/verification-email` | Request another verification email | Public |
| `POST` | `/auth/login` | Sign in | Public |
| `GET` | `/auth/session` | Get the current session | Session |
| `POST` | `/auth/logout` | End the current session | Session |
| `GET` | `/problems` | Browse the problem catalogue | Public |
| `GET` | `/problems/:slug` | Get problem details | Public |
| `GET` | `/problems/:slug/hints/:position` | Reveal a hint | Public |
| `POST` | `/problems/:slug/solutions` | Request an available solution | Public |
| `GET` | `/companies` | Browse companies | Public |
| `GET` | `/companies/:slug` | Get company details | Public |
| `GET` | `/topics` | Browse topics | Public |
| `GET` | `/me/progress` | Get the current user's progress | Session |
| `GET` | `/me/problems/:slug/progress` | Get progress for a problem | Session |
| `PUT` | `/me/problems/:slug/progress` | Update progress for a problem | Session |
| `POST` | `/admin/problems` | Create a problem | Admin |

All endpoints are mounted beneath `http://localhost:4000/api/v1` during local development. The health endpoint is `GET /health`.

Request and response details are validated in the backend route modules and frontend Zod schemas. Refer to those source files for the exact payload shapes and validation rules.

## Security and engineering practices

The backend includes several baseline safeguards:

- **HTTP security headers:** Helmet is enabled.
- **Origin policy:** CORS is configured with the allowed web origin, and state-changing requests are checked against that origin.
- **Rate limiting:** API requests are rate-limited; authentication endpoints apply additional limits.
- **Credential handling:** logs redact selected sensitive request fields such as passwords, tokens, cookies, and authorization headers.
- **Session handling:** session tokens are stored as hashes in the database.
- **Email verification:** verification tokens are stored as hashes and have expiry information.
- **Role checks:** protected routes use middleware for verified-user and admin access where required.
- **Input validation:** Zod is used to validate configuration and application data.
- **Database constraints:** the schema uses foreign keys, uniqueness rules, and check constraints to protect data integrity.

These controls are a development baseline, not a substitute for a production security review. Configure HTTPS, secure deployment secrets, database access restrictions, trusted proxy settings, backups, and production SMTP before deploying.

## Testing and CI

Run all checks locally:

```bash
npm run lint
npm test
npm run build
```

The GitHub Actions workflow in `.github/workflows/ci.yml` runs on pushes and pull requests. It provisions PostgreSQL, installs dependencies, and runs:

1. ESLint
2. Backend and frontend tests
3. Frontend production build

A successful CI run helps catch regressions before changes are merged.

## Current scope and roadmap

AskDSA is actively evolving. The current repository includes the core problem-discovery, company-browsing, guided-hint, solution-display, authentication, and progress workflows described above.

Potential next improvements:

- [ ] Add richer progress analytics and learning streak visualisations.
- [ ] Expand problem and company datasets with clear source attribution and verification.
- [ ] Add more language-specific solution content.
- [ ] Improve problem search and filtering.
- [ ] Add richer admin workflows for reviewing and maintaining problem data.
- [ ] Add deployment documentation and production infrastructure configuration.

This roadmap is a direction for future development, not a claim that these items are already implemented.

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

1. Fork the repository.
2. Create a branch for your change:
   ```bash
   git checkout -b feature/your-feature
   ```
3. Make focused changes and add or update tests.
4. Run the checks:
   ```bash
   npm run lint
   npm test
   npm run build
   ```
5. Commit your changes:
   ```bash
   git commit -m "feat: describe your change"
   ```
6. Push your branch and open a pull request.

For bug reports, include steps to reproduce, expected behaviour, actual behaviour, and relevant logs. Remove personal information and secrets before sharing logs.

## Acknowledgements

AskDSA is built with the open-source JavaScript and PostgreSQL ecosystem. Thanks to the maintainers of React, Vite, Express, PostgreSQL, Zod, and the other tools used in this project.

---

<div align="center">

**Built to make every practice session count.**

[Back to top](#askdsa)

</div>
