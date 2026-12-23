import pg from "pg";
import { fileURLToPath } from "node:url";
import { env } from "../config/env.js";

const database = new URL(env.DATABASE_URL);
if (database.hostname !== "localhost" && database.hostname !== "127.0.0.1") {
  throw new Error("Database reset is restricted to a local PostgreSQL server.");
}
if (database.pathname !== "/askdsa" || process.env.CONFIRM_DB_RESET !== "askdsa") {
  throw new Error("Set CONFIRM_DB_RESET=askdsa to drop and rebuild the local askdsa database.");
}

const adminPool = new pg.Pool({
  connectionString: (() => {
    const adminDatabase = new URL(env.DATABASE_URL);
    adminDatabase.pathname = "/postgres";
    return adminDatabase.toString();
  })(),
});
try {
  await adminPool.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'askdsa' AND pid <> pg_backend_pid()");
  await adminPool.query("DROP DATABASE IF EXISTS askdsa");
  await adminPool.query("CREATE DATABASE askdsa");
} finally {
  await adminPool.end();
}

const { execFile } = await import("node:child_process");
const { promisify } = await import("node:util");
const run = promisify(execFile);
const backendDirectory = fileURLToPath(new URL("../..", import.meta.url));
await run(process.execPath, ["src/db/migrate.js"], { cwd: backendDirectory });
await run(process.execPath, ["src/db/seed.js"], { cwd: backendDirectory });
