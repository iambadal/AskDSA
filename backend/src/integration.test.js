import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import supertest from "supertest";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.NODE_ENV = "test";
} else process.env.DATABASE_URL ??= "postgresql://askdsa:askdsa_test@127.0.0.1:5433/askdsa_test";
process.env.WEB_ORIGIN ??= "http://localhost:5173";

const [{ app }, { pool }, { resetTestDatabase, truncateTestTables }] = await Promise.all([
  import("./app.js"),
  import("./db/pool.js"),
  import("./test/db.js"),
]);

const http = supertest(app);
let verificationLink;
const originalInfo = console.info;

before(async () => {
  if (testDatabaseUrl) await resetTestDatabase();
  console.info = (message) => { verificationLink = message; };
});

after(async () => {
  if (testDatabaseUrl) await truncateTestTables();
  console.info = originalInfo;
  await pool.end();
});

test("registration, email verification, and login use the real PostgreSQL schema", {
  skip: !testDatabaseUrl,
}, async () => {
  const email = `integration-${Date.now()}@example.test`;
  const password = "AskDSA-integration-2026";

  const registration = await http.post("/api/v1/auth/register")
    .set("Origin", process.env.WEB_ORIGIN)
    .send({ name: "Integration Student", email, password });
  assert.equal(registration.status, 201);
  assert.match(verificationLink, /^Development email verification link:/);

  const verificationUrl = new URL(verificationLink.slice("Development email verification link: ".length));
  const token = new URLSearchParams(verificationUrl.hash.slice(1)).get("token");
  const verification = await http.post("/api/v1/auth/verify-email")
    .set("Origin", process.env.WEB_ORIGIN)
    .send({ token });
  assert.equal(verification.status, 200);

  const login = await http.post("/api/v1/auth/login")
    .set("Origin", process.env.WEB_ORIGIN)
    .send({ email, password });
  assert.equal(login.status, 200);
  assert.match(login.headers["set-cookie"][0], /askdsa_session=/);
});
