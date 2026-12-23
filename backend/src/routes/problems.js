import express from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";

const router = express.Router();

const problemListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  company: z.string().trim().min(1).max(100).optional(),
  topic: z.string().trim().min(1).max(100).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  sort: z.enum(["title", "frequency", "recent"]).default("frequency"),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

const problemSorts = {
  title: "p.title ASC, p.slug ASC",
  frequency: "MAX(cp.frequency) DESC NULLS LAST, p.title ASC",
  recent: "MAX(cp.last_reported_at) DESC NULLS LAST, p.title ASC",
};

const solutionRevealSchema = z.object({
  language: z.enum(["CPP", "JAVA", "PYTHON", "JS"]),
  kind: z.enum(["BRUTE", "OPTIMAL"]).default("OPTIMAL"),
  hintsRevealed: z.coerce.number().int().min(0),
  tried: z.literal(true),
});

router.get("/", async (request, response, next) => {
  const parsedQuery = problemListQuerySchema.safeParse(request.query);
  if (!parsedQuery.success) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid problem filters.",
        fields: parsedQuery.error.flatten().fieldErrors,
      },
    });
    return;
  }

  const { q, company, topic, difficulty, sort, limit } = parsedQuery.data;
  const filters = ["p.status = 'PUBLISHED'", "p.deleted_at IS NULL"];
  const values = [];

  if (q) {
    values.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    const searchParam = `$${values.length}`;
    filters.push(`(p.title ILIKE ${searchParam} ESCAPE E'\\\\' OR COALESCE(p.summary, '') ILIKE ${searchParam} ESCAPE E'\\\\')`);
  }

  if (company) {
    values.push(company);
    filters.push(`EXISTS (
      SELECT 1 FROM company_problems cp_filter
      JOIN companies c_filter ON c_filter.id = cp_filter.company_id
      WHERE cp_filter.problem_id = p.id
        AND c_filter.slug = $${values.length}
        AND c_filter.deleted_at IS NULL
    )`);
  }

  if (topic) {
    values.push(topic);
    filters.push(`EXISTS (
      SELECT 1 FROM problem_topics pt_filter
      JOIN topics t_filter ON t_filter.id = pt_filter.topic_id
      WHERE pt_filter.problem_id = p.id AND t_filter.slug = $${values.length}
    )`);
  }

  if (difficulty) {
    values.push(difficulty);
    filters.push(`p.difficulty = $${values.length}`);
  }

  values.push(limit);

  try {
    const { rows } = await pool.query(
      `SELECT p.slug, p.title, p.difficulty, p.summary,
              COALESCE(array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL), ARRAY[]::text[]) AS topics,
              COALESCE(array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), ARRAY[]::text[]) AS companies,
              COALESCE(MAX(cp.frequency), 0)::int AS frequency
       FROM problems p
       LEFT JOIN problem_topics pt ON pt.problem_id = p.id
       LEFT JOIN topics t ON t.id = pt.topic_id
       LEFT JOIN company_problems cp ON cp.problem_id = p.id
       LEFT JOIN companies c ON c.id = cp.company_id AND c.deleted_at IS NULL
       WHERE ${filters.join(" AND ")}
       GROUP BY p.id
       ORDER BY ${problemSorts[sort]}
       LIMIT $${values.length}`,
      values,
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get("/:slug", async (request, response, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.slug, p.title, p.difficulty, p.summary,
              p.description_md AS "descriptionMd",
              p.constraints_md AS "constraintsMd",
              p.examples, p.time_complexity AS "timeComplexity",
              p.space_complexity AS "spaceComplexity",
              (SELECT COUNT(*)::int FROM problem_hints h WHERE h.problem_id = p.id) AS "hintCount"
       FROM problems p
       WHERE p.slug = $1 AND p.status = 'PUBLISHED' AND p.deleted_at IS NULL`,
      [request.params.slug],
    );
    const problem = rows[0];

    if (!problem) {
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Problem not found." },
      });
      return;
    }

    const [topics, companies, resources] = await Promise.all([
      pool.query(
        `SELECT t.slug, t.name, pt.is_primary AS "isPrimary"
         FROM problem_topics pt
         JOIN topics t ON t.id = pt.topic_id
         WHERE pt.problem_id = $1
         ORDER BY pt.is_primary DESC, t.position ASC, t.name ASC`,
        [problem.id],
      ),
      pool.query(
        `SELECT c.slug, c.name, cp.frequency, cp.confidence,
                cp.last_reported_at AS "lastReportedAt"
         FROM company_problems cp
         JOIN companies c ON c.id = cp.company_id
         WHERE cp.problem_id = $1 AND c.deleted_at IS NULL
         ORDER BY cp.frequency DESC, c.name ASC`,
        [problem.id],
      ),
      pool.query(
        `SELECT type, platform, title, url, language, license, attribution
         FROM problem_resources
         WHERE problem_id = $1 AND is_active = true
         ORDER BY title ASC`,
        [problem.id],
      ),
    ]);

    delete problem.id;
    response.json({
      ...problem,
      topics: topics.rows,
      companies: companies.rows,
      resources: resources.rows,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:slug/hints/:position", async (request, response, next) => {
  const position = z.coerce.number().int().positive().safeParse(request.params.position);
  if (!position.success) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Hint position must be a positive integer." },
    });
    return;
  }

  try {
    const { rows } = await pool.query(
      `SELECT h.position, h.content_md AS "contentMd"
       FROM problem_hints h
       JOIN problems p ON p.id = h.problem_id
       WHERE p.slug = $1 AND h.position = $2
         AND p.status = 'PUBLISHED' AND p.deleted_at IS NULL`,
      [request.params.slug, position.data],
    );

    if (rows.length === 0) {
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Hint not found." },
      });
      return;
    }

    response.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.post("/:slug/solutions", async (request, response, next) => {
  const parsedBody = solutionRevealSchema.safeParse(request.body);
  if (!parsedBody.success) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Reveal the hints and confirm you tried the problem first.",
        fields: parsedBody.error.flatten().fieldErrors,
      },
    });
    return;
  }

  try {
    const { rows: problemRows } = await pool.query(
      `SELECT p.id, (SELECT COUNT(*)::int FROM problem_hints h WHERE h.problem_id = p.id) AS hint_count
       FROM problems p
       WHERE p.slug = $1 AND p.status = 'PUBLISHED' AND p.deleted_at IS NULL`,
      [request.params.slug],
    );
    const problem = problemRows[0];

    if (!problem) {
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Problem not found." },
      });
      return;
    }

    if (parsedBody.data.hintsRevealed < problem.hint_count) {
      response.status(403).json({
        error: { code: "HINTS_REQUIRED", message: "Reveal all hints before viewing a solution." },
      });
      return;
    }

    const { rows } = await pool.query(
      `SELECT language, kind, code, explanation_md AS "explanationMd"
       FROM problem_solutions
       WHERE problem_id = $1 AND language = $2 AND kind = $3`,
      [problem.id, parsedBody.data.language, parsedBody.data.kind],
    );

    if (rows.length === 0) {
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Solution not available for this language." },
      });
      return;
    }

    response.json(rows[0]);
  } catch (error) {
    next(error);
  }
});


export { router as problemsRouter };
