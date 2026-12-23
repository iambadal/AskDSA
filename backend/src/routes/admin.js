import express from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { requireVerifiedUser } from "../middleware/requireVerifiedUser.js";

const router = express.Router();
const problemSchema = z.object({
  canonicalKey: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(200),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  summary: z.string().trim().max(1000).default(""),
  descriptionMd: z.string().trim().min(1).max(20000),
  constraintsMd: z.string().trim().max(20000).default(""),
  examples: z.array(z.object({
    input: z.string().trim().min(1).max(10000),
    output: z.string().trim().min(1).max(10000),
  })).min(1).max(20),
  timeComplexity: z.string().trim().max(100).default(""),
  spaceComplexity: z.string().trim().max(100).default(""),
  isFeatured: z.boolean().default(false),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED"]).default("DRAFT"),
  topics: z.array(z.object({
    slug: z.string().trim().min(1).max(100),
    isPrimary: z.boolean(),
  })).min(1).max(20).refine(
    (topics) => new Set(topics.map(({ slug }) => slug)).size === topics.length
      && topics.filter(({ isPrimary }) => isPrimary).length === 1,
  ),
  companies: z.array(z.object({
    slug: z.string().trim().min(1).max(100),
    frequency: z.number().int().min(1).max(1000),
  })).max(50).refine(
    (companies) => new Set(companies.map(({ slug }) => slug)).size === companies.length,
  ),
  hints: z.array(z.string().trim().min(1).max(2000)).max(20),
  solutions: z.array(z.object({
    language: z.enum(["CPP", "JAVA", "PYTHON", "JS"]),
    kind: z.enum(["BRUTE", "OPTIMAL"]),
    code: z.string().trim().min(1).max(20000),
    explanationMd: z.string().trim().max(10000).default(""),
  })).max(8).refine(
    (solutions) => new Set(solutions.map(({ language, kind }) => `${language}:${kind}`)).size === solutions.length,
  ),
});

router.use(requireVerifiedUser, requireAdmin);

router.post("/problems", async (request, response, next) => {
  const parsed = problemSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Check the problem details and try again.",
        fields: parsed.error.flatten().fieldErrors,
      },
    });
    return;
  }

  const problem = parsed.data;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const topicSlugs = problem.topics.map(({ slug }) => slug);
    const { rows: topics } = await client.query(
      "SELECT slug FROM topics WHERE slug = ANY($1::text[])",
      [topicSlugs],
    );
    if (topics.length !== topicSlugs.length) {
      await client.query("ROLLBACK");
      response.status(400).json({
        error: { code: "INVALID_TOPIC", message: "Choose existing topics for this problem." },
      });
      return;
    }

    const companySlugs = problem.companies.map(({ slug }) => slug);
    const { rows: companies } = companySlugs.length
      ? await client.query(
        "SELECT id, slug FROM companies WHERE slug = ANY($1::text[]) AND deleted_at IS NULL",
        [companySlugs],
      )
      : { rows: [] };
    if (companies.length !== companySlugs.length) {
      await client.query("ROLLBACK");
      response.status(400).json({
        error: { code: "INVALID_COMPANY", message: "Choose existing companies for this problem." },
      });
      return;
    }

    const { rows: problemRows } = await client.query(
      `INSERT INTO problems (
         canonical_key, slug, title, difficulty, summary, description_md,
         constraints_md, examples, time_complexity, space_complexity,
         is_featured, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12)
       RETURNING id, slug, title, status`,
      [
        problem.canonicalKey,
        problem.slug,
        problem.title,
        problem.difficulty,
        problem.summary || null,
        problem.descriptionMd,
        problem.constraintsMd || null,
        JSON.stringify(problem.examples),
        problem.timeComplexity || null,
        problem.spaceComplexity || null,
        problem.isFeatured,
        problem.status,
      ],
    );
    const problemId = problemRows[0].id;

    for (const topic of problem.topics) {
      await client.query(
        `INSERT INTO problem_topics (problem_id, topic_id, is_primary)
         SELECT $1, id, $3 FROM topics WHERE slug = $2`,
        [problemId, topic.slug, topic.isPrimary],
      );
    }

    const companyIds = new Map(companies.map(({ id, slug }) => [slug, id]));
    for (const company of problem.companies) {
      await client.query(
        `INSERT INTO company_problems (
           company_id, problem_id, frequency, source_type,
           source_name, confidence, verification_status
         )
         VALUES ($1, $2, $3, 'CURATED', 'Admin curated', 'LOW', 'COMMUNITY')`,
        [companyIds.get(company.slug), problemId, company.frequency],
      );
    }

    for (const [index, content] of problem.hints.entries()) {
      await client.query(
        "INSERT INTO problem_hints (problem_id, position, content_md) VALUES ($1, $2, $3)",
        [problemId, index + 1, content],
      );
    }

    for (const solution of problem.solutions) {
      await client.query(
        `INSERT INTO problem_solutions (problem_id, language, kind, code, explanation_md)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          problemId,
          solution.language,
          solution.kind,
          solution.code,
          solution.explanationMd || null,
        ],
      );
    }

    if (companyIds.size > 0) {
      await client.query(
        `WITH company_counts AS (
           SELECT c.id,
                  COUNT(p.id)::int AS problem_count,
                  COUNT(p.id) FILTER (WHERE p.difficulty = 'EASY')::int AS easy_count,
                  COUNT(p.id) FILTER (WHERE p.difficulty = 'MEDIUM')::int AS medium_count,
                  COUNT(p.id) FILTER (WHERE p.difficulty = 'HARD')::int AS hard_count
           FROM companies c
           LEFT JOIN company_problems cp ON cp.company_id = c.id
           LEFT JOIN problems p
             ON p.id = cp.problem_id AND p.status = 'PUBLISHED' AND p.deleted_at IS NULL
           WHERE c.id = ANY($1::text[])
           GROUP BY c.id
         )
         UPDATE companies c
         SET problem_count = company_counts.problem_count,
             easy_count = company_counts.easy_count,
             medium_count = company_counts.medium_count,
             hard_count = company_counts.hard_count,
             data_as_of = now()
         FROM company_counts
         WHERE c.id = company_counts.id`,
        [[...companyIds.values()]],
      );
    }

    await client.query("COMMIT");
    response.status(201).json({
      problem: {
        slug: problemRows[0].slug,
        title: problemRows[0].title,
        status: problemRows[0].status,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      response.status(409).json({
        error: { code: "PROBLEM_EXISTS", message: "A problem with that slug or canonical key already exists." },
      });
      return;
    }
    next(error);
  } finally {
    client.release();
  }
});

export { router as adminRouter };
