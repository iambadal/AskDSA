# AskDSA

Company-wise DSA preparation platform with independently manageable frontend
and backend folders.

## Project structure

- `frontend/` - React + Vite frontend (JavaScript)
- `backend/` - Node.js + Express REST API (JavaScript); connects to PostgreSQL
  with `pg` and manages schema through SQL migrations
- Each app's code and database resources are kept under its `src/` directory.
- Package manifests, Vite configuration, and repository-level configuration stay
  at the project roots because the tools expect them there.

## Local development

1. Copy `.env.example` to `backend/.env` and set `DATABASE_URL`. Configure
   `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` to
   enable account registration and email verification.
2. Start PostgreSQL with `docker compose up -d`.
3. Install each app's dependencies: `npm install --prefix backend` and
   `npm install --prefix frontend`.
4. Run `npm run db:migrate` to create/update the schema, then `npm run db:seed`
   to load the initial company and topic lists.
5. Run `npm run dev` from the repository root to start the API at
   `http://localhost:4000` and frontend at `http://localhost:5173`.

The seed is idempotent and can be run with `npm run db:seed`. The problem
explorer displays published problems. The initial seed includes eight curated
starter problems with topic and company mappings, hints, and Python/JavaScript
solutions where available. Accounts use email verification before sign-in;
verified sessions can track attempted, solved, and revisit statuses, with
streaks counting solved days only. The solution hint/attempt gate remains a
client-side learning flow, not an authentication or access-control boundary.

Frontend production assets are built with `npm run build`. To work on one side
at a time, run `npm run dev:frontend` or `npm run dev:backend` from the root, or
run the corresponding `dev` script from inside its folder.

Run all tests with `npm test`, or just the API tests with `npm run test:backend`.
The backend integration test uses the isolated `postgres-test` service when
`TEST_DATABASE_URL` is set; start it with `docker compose up -d postgres-test`.
Without that setting, the real-database test is skipped and the mocked route
tests still run. Run `npm run test:frontend` for the frontend smoke test.

To rebuild the local development database, set `CONFIRM_DB_RESET=askdsa` and
run `npm run db:reset`. The reset script only accepts a local PostgreSQL server
and the database named `askdsa`. In PowerShell, use
`$env:CONFIRM_DB_RESET = 'askdsa'; npm run db:reset`.

## Admin problem management

Register and verify the account that should manage problems, then promote it
from PostgreSQL:

```sh
docker compose exec postgres psql -U askdsa -d askdsa -c "UPDATE users SET role = 'ADMIN' WHERE email = lower('admin@example.com');"
```

Sign out and back in (or refresh the app) to load the updated role. Admins can
open `/admin/problems` to add a problem, its topics, company reports, hints, and
solutions. Choose `Published` to make it visible in the problem explorer.
Problem creation is also restricted by the API to verified admin accounts;
public registration always creates student accounts.
