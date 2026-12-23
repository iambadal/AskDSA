import assert from "node:assert/strict";
import { createHash, scryptSync } from "node:crypto";
import { after, before, test } from "node:test";

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:5432/askdsa_test";
process.env.NODE_ENV ??= "test";
process.env.WEB_ORIGIN ??= "http://localhost:5173";
process.env.SMTP_HOST ??= "smtp.test";
process.env.SMTP_FROM ??= "noreply@test.example";

const [{ app }, { pool }] = await Promise.all([
  import("./app.js"),
  import("./db/pool.js"),
]);

const server = app.listen(0, "127.0.0.1");
let baseUrl;
let queryHandler;

async function apiFetch(input, init = {}) {
  const headers = new Headers(init.headers);
  if (init.method && init.method !== "GET" && !headers.has("Origin")) {
    headers.set("Origin", process.env.WEB_ORIGIN);
  }
  return fetch(input, { ...init, headers });
}

pool.query = (...args) => queryHandler(...args);

before(async () => {
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  await pool.end();
});

test("company list applies validated filters with parameterized values", async () => {
  let capturedQuery;
  queryHandler = async (sql, values) => {
    capturedQuery = { sql, values };
    return {
      rows: [{
        slug: "acme",
        name: "Acme",
        type: "PRODUCT",
        logoUrl: null,
        problemCount: 12,
        easyCount: 3,
        mediumCount: 7,
        hardCount: 2,
        dataAsOf: null,
      }],
    };
  };

  const response = await apiFetch(
    `${baseUrl}/api/v1/companies?q=Acme&type=PRODUCT&sort=problems&limit=5`,
  );

  assert.equal(response.status, 200);
  assert.equal((await response.json())[0].slug, "acme");
  assert.deepEqual(capturedQuery.values, ["%Acme%", "PRODUCT", 5]);
  assert.match(capturedQuery.sql, /ORDER BY problem_count DESC, name ASC/);
});

test("company list rejects invalid sort values without querying the database", async () => {
  let queried = false;
  queryHandler = async () => {
    queried = true;
    return { rows: [] };
  };

  const response = await apiFetch(`${baseUrl}/api/v1/companies?sort=name%20DESC`);

  assert.equal(response.status, 400);
  assert.equal(queried, false);
});

test("unknown company details return a not-found response", async () => {
  queryHandler = async (_sql, values) => {
    assert.deepEqual(values, ["missing-company"]);
    return { rows: [] };
  };

  const response = await apiFetch(`${baseUrl}/api/v1/companies/missing-company`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: { code: "NOT_FOUND", message: "Company not found." },
  });
});

test("problem search validates filters and parameterizes query values", async () => {
  let capturedQuery;
  queryHandler = async (sql, values) => {
    capturedQuery = { sql, values };
    return { rows: [] };
  };

  const response = await apiFetch(
    `${baseUrl}/api/v1/problems?q=two%20sum&company=amazon&topic=arrays&difficulty=EASY&limit=10`,
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
  assert.deepEqual(capturedQuery.values, ["%two sum%", "amazon", "arrays", "EASY", 10]);
  assert.match(capturedQuery.sql, /ORDER BY MAX\(cp\.frequency\) DESC NULLS LAST/);
});

test("problem search rejects unsupported difficulty values", async () => {
  let queried = false;
  queryHandler = async () => {
    queried = true;
    return { rows: [] };
  };

  const response = await apiFetch(`${baseUrl}/api/v1/problems?difficulty=IMPOSSIBLE`);

  assert.equal(response.status, 400);
  assert.equal(queried, false);
});

test("unknown problems and hints return not-found responses", async () => {
  queryHandler = async () => ({ rows: [] });

  const problemResponse = await apiFetch(`${baseUrl}/api/v1/problems/missing-problem`);
  const hintResponse = await apiFetch(`${baseUrl}/api/v1/problems/missing-problem/hints/1`);

  assert.equal(problemResponse.status, 404);
  assert.equal((await problemResponse.json()).error.code, "NOT_FOUND");
  assert.equal(hintResponse.status, 404);
  assert.equal((await hintResponse.json()).error.code, "NOT_FOUND");
});

test("unauthenticated requests cannot read problem progress", async () => {
  const response = await apiFetch(`${baseUrl}/api/v1/me/progress`);

  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, "AUTHENTICATION_REQUIRED");
});

test("verified session responses include the user's role", async () => {
  const token = "admin-session-role";
  const tokenHash = createHash("sha256").update(token).digest("hex");
  queryHandler = async (sql, values) => {
    if (sql.includes("FROM auth_sessions s")) {
      assert.deepEqual(values, [tokenHash]);
      return {
        rows: [{
          id: "admin-1",
          email: "admin@example.test",
          name: "Admin",
          role: "ADMIN",
        }],
      };
    }
    if (sql.startsWith("UPDATE auth_sessions")) return { rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  };

  const response = await apiFetch(`${baseUrl}/api/v1/auth/session`, {
    headers: { Cookie: `askdsa_session=${token}` },
  });

  assert.equal(response.status, 200);
  assert.equal((await response.json()).user.role, "ADMIN");
});

test("admin problem creation rejects unauthenticated and non-admin requests", async () => {
  let connectCalled = false;
  const originalConnect = pool.connect;
  const token = "student-admin-denial";
  const tokenHash = createHash("sha256").update(token).digest("hex");
  queryHandler = async (sql, values) => {
    if (sql.includes("FROM auth_sessions s")) {
      assert.deepEqual(values, [tokenHash]);
      return {
        rows: [{
          id: "student-1",
          email: "student@example.test",
          name: "Student",
          role: "STUDENT",
        }],
      };
    }
    if (sql.startsWith("UPDATE auth_sessions")) return { rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  };
  pool.connect = async () => {
    connectCalled = true;
    throw new Error("Non-admin requests must not open a write transaction.");
  };

  try {
    const anonymousResponse = await apiFetch(`${baseUrl}/api/v1/admin/problems`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const studentResponse = await apiFetch(`${baseUrl}/api/v1/admin/problems`, {
      method: "POST",
      headers: {
        Cookie: `askdsa_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    assert.equal(anonymousResponse.status, 401);
    assert.equal(studentResponse.status, 403);
    assert.equal((await studentResponse.json()).error.code, "ADMIN_REQUIRED");
    assert.equal(connectCalled, false);
  } finally {
    pool.connect = originalConnect;
  }
});

test("admins can create a published problem with topics, hints, and solutions", async () => {
  const token = "admin-problem-create";
  const tokenHash = createHash("sha256").update(token).digest("hex");
  queryHandler = async (sql, values) => {
    if (sql.includes("FROM auth_sessions s")) {
      assert.deepEqual(values, [tokenHash]);
      return {
        rows: [{
          id: "admin-1",
          email: "admin@example.test",
          name: "Admin",
          role: "ADMIN",
        }],
      };
    }
    if (sql.startsWith("UPDATE auth_sessions")) return { rows: [] };
    throw new Error(`Unexpected pool query: ${sql}`);
  };

  const originalConnect = pool.connect;
  const statements = [];
  pool.connect = async () => ({
    query: async (sql, values = []) => {
      statements.push({ sql, values });
      if (sql === "SELECT slug FROM topics WHERE slug = ANY($1::text[])") {
        assert.deepEqual(values, [["arrays"]]);
        return { rows: [{ slug: "arrays" }] };
      }
      if (sql.startsWith("INSERT INTO problems")) {
        assert.equal(values[1], "sample-array-scan");
        assert.equal(values[11], "PUBLISHED");
        return {
          rows: [{
            id: "problem-1",
            slug: "sample-array-scan",
            title: "Sample Array Scan",
            status: "PUBLISHED",
          }],
        };
      }
      return { rows: [] };
    },
    release() {},
  });

  try {
    const response = await apiFetch(`${baseUrl}/api/v1/admin/problems`, {
      method: "POST",
      headers: {
        Cookie: `askdsa_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        canonicalKey: "askdsa:sample-array-scan",
        slug: "sample-array-scan",
        title: "Sample Array Scan",
        difficulty: "EASY",
        summary: "Find a target in an array.",
        descriptionMd: "Given an array, find the target value.",
        constraintsMd: "The array is non-empty.",
        examples: [{ input: "values = [1, 2]", output: "2" }],
        timeComplexity: "O(n)",
        spaceComplexity: "O(1)",
        isFeatured: false,
        status: "PUBLISHED",
        topics: [{ slug: "arrays", isPrimary: true }],
        companies: [],
        hints: ["Scan values from left to right."],
        solutions: [{
          language: "PYTHON",
          kind: "OPTIMAL",
          code: "def find_value(values): return values[-1]",
          explanationMd: "",
        }],
      }),
    });

    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), {
      problem: {
        slug: "sample-array-scan",
        title: "Sample Array Scan",
        status: "PUBLISHED",
      },
    });
    assert.ok(statements.some(({ sql }) => sql.startsWith("INSERT INTO problem_topics")));
    assert.ok(statements.some(({ sql }) => sql.startsWith("INSERT INTO problem_hints")));
    assert.ok(statements.some(({ sql }) => sql.startsWith("INSERT INTO problem_solutions")));
    assert.ok(statements.some(({ sql }) => sql === "COMMIT"));
  } finally {
    pool.connect = originalConnect;
  }
});

test("login blocks users who have not verified their email", async () => {
  const password = "test password with enough length";
  const salt = Buffer.from("fixed test salt");
  const passwordHash = `scrypt$${salt.toString("base64url")}$${scryptSync(password, salt, 64).toString("base64url")}`;
  queryHandler = async () => ({
    rows: [{
      id: "user-1",
      email: "student@example.test",
      password_hash: passwordHash,
      email_verified: null,
      name: "Student",
    }],
  });

  const response = await apiFetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "student@example.test", password }),
  });

  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, "EMAIL_NOT_VERIFIED");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("verified sessions can read the user's progress summary", async () => {
  const token = "test-session-token";
  const tokenHash = createHash("sha256").update(token).digest("hex");
  let streakSql;
  queryHandler = async (sql, values) => {
    if (sql.includes("FROM auth_sessions s")) {
      assert.deepEqual(values, [tokenHash]);
      return { rows: [{ id: "user-1", email: "student@example.test", name: "Student" }] };
    }
    if (sql.startsWith("UPDATE auth_sessions")) return { rowCount: 1, rows: [] };
    if (sql.includes("COUNT(*) FILTER")) {
      assert.deepEqual(values, ["user-1"]);
      return { rows: [{ attempted: 2, solved: 5, revisit: 1 }] };
    }
    if (sql.includes("WITH user_today")) {
      streakSql = sql;
      assert.deepEqual(values, ["user-1"]);
      return { rows: [{ streakDays: 3 }] };
    }
    throw new Error(`Unexpected query: ${sql}`);
  };

  const response = await apiFetch(`${baseUrl}/api/v1/me/progress`, {
    headers: { Cookie: `askdsa_session=${token}` },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { attempted: 2, solved: 5, revisit: 1, streakDays: 3 });
  assert.match(streakSql, /da\.solved_count > 0/);
  assert.doesNotMatch(streakSql, /attempted_count/);
});

test("verified users can update progress for a published problem", async () => {
  const token = "progress-write-session";
  const tokenHash = createHash("sha256").update(token).digest("hex");
  queryHandler = async (sql, values) => {
    if (sql.includes("FROM auth_sessions s")) {
      assert.deepEqual(values, [tokenHash]);
      return { rows: [{ id: "user-1", email: "student@example.test", name: "Student" }] };
    }
    if (sql.startsWith("UPDATE auth_sessions")) return { rowCount: 1, rows: [] };
    throw new Error(`Unexpected pool query: ${sql}`);
  };

  const originalConnect = pool.connect;
  const connectionQueries = [];
  pool.connect = async () => ({
    query: async (sql) => {
      connectionQueries.push(sql);
      if (sql.startsWith("SELECT id FROM problems")) return { rows: [{ id: "problem-1" }] };
      if (sql.startsWith("SELECT status FROM user_problem_progress")) return { rows: [] };
      if (sql.startsWith("INSERT INTO user_problem_progress")) {
        return {
          rows: [{
            status: "SOLVED",
            firstAttemptedAt: "2026-12-20T10:00:00.000Z",
            solvedAt: "2026-12-20T10:00:00.000Z",
            attempts: 1,
          }],
        };
      }
      if (sql.startsWith("INSERT INTO daily_activities")) return { rows: [], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
    release() {},
  });

  try {
    const response = await apiFetch(`${baseUrl}/api/v1/me/problems/two-sum/progress`, {
      method: "PUT",
      headers: {
        Cookie: `askdsa_session=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "SOLVED" }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "SOLVED",
      firstAttemptedAt: "2026-12-20T10:00:00.000Z",
      solvedAt: "2026-12-20T10:00:00.000Z",
      attempts: 1,
    });
    assert.ok(connectionQueries.some((sql) => sql.includes("INSERT INTO activity_events")));
    assert.ok(connectionQueries.some((sql) => sql.includes("INSERT INTO daily_activities")));
  } finally {
    pool.connect = originalConnect;
  }
});

test("solution reveal requires all hints to be opened first", async () => {
  let queryCount = 0;
  queryHandler = async () => {
    queryCount += 1;
    return { rows: [{ id: "problem-1", hint_count: 3 }] };
  };

  const response = await apiFetch(`${baseUrl}/api/v1/problems/two-sum/solutions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: "PYTHON",
      kind: "OPTIMAL",
      hintsRevealed: 2,
      tried: true,
    }),
  });

  assert.equal(response.status, 403);
  assert.equal(queryCount, 1);
  assert.equal((await response.json()).error.code, "HINTS_REQUIRED");
});

test("solution is returned when all hints are revealed and an attempt is confirmed", async () => {
  const queries = [];
  queryHandler = async (sql, values) => {
    queries.push({ sql, values });
    if (queries.length === 1) {
      return { rows: [{ id: "problem-1", hint_count: 2 }] };
    }
    return {
      rows: [{
        language: "PYTHON",
        kind: "OPTIMAL",
        code: "return result",
        explanationMd: null,
      }],
    };
  };

  const response = await apiFetch(`${baseUrl}/api/v1/problems/two-sum/solutions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: "PYTHON",
      kind: "OPTIMAL",
      hintsRevealed: 2,
      tried: true,
    }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    language: "PYTHON",
    kind: "OPTIMAL",
    code: "return result",
    explanationMd: null,
  });
  assert.deepEqual(queries[1].values, ["problem-1", "PYTHON", "OPTIMAL"]);
});

test("mutating requests from an untrusted Origin are rejected", async () => {
  const response = await apiFetch(`${baseUrl}/api/v1/auth/logout`, {
    method: "POST",
    headers: { Origin: "https://attacker.example" },
  });

  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, "BAD_ORIGIN");
});

test("login allows five requests per IP and email before returning 429", async () => {
  queryHandler = async () => ({ rows: [] });
  const statuses = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await apiFetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "rate-limit@example.test", password: "not-a-match" }),
    });
    statuses.push(response.status);
  }

  assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
});

test("registration rejects a nine-character password", async () => {
  const response = await apiFetch(`${baseUrl}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test", email: "short-password@example.test", password: "123456789" }),
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
});
