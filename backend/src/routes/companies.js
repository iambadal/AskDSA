import express from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";

const router = express.Router();

const companyListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.enum(["PRODUCT", "SERVICE", "FINTECH", "STARTUP"]).optional(),
  sort: z.enum(["name", "problems", "recent"]).default("name"),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

const companySorts = {
  name: "name ASC",
  problems: "problem_count DESC, name ASC",
  recent: "data_as_of DESC NULLS LAST, name ASC",
};

router.get("/", async (request, response, next) => {
  const parsedQuery = companyListQuerySchema.safeParse(request.query);
  if (!parsedQuery.success) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid company filters.",
        fields: parsedQuery.error.flatten().fieldErrors,
      },
    });
    return;
  }

  const { q, type, sort, limit } = parsedQuery.data;
  const filters = ["deleted_at IS NULL"];
  const values = [];

  if (q) {
    values.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    const searchParam = `$${values.length}`;
    filters.push(`(name ILIKE ${searchParam} ESCAPE E'\\\\' OR slug ILIKE ${searchParam} ESCAPE E'\\\\')`);
  }

  if (type) {
    values.push(type);
    filters.push(`type = $${values.length}`);
  }

  values.push(limit);

  try {
    const { rows } = await pool.query(
      `SELECT slug, name, type, logo_url AS "logoUrl",
              problem_count AS "problemCount", easy_count AS "easyCount",
              medium_count AS "mediumCount", hard_count AS "hardCount",
              data_as_of AS "dataAsOf"
       FROM companies
       WHERE ${filters.join(" AND ")}
       ORDER BY ${companySorts[sort]}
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
      `SELECT slug, name, type, logo_url AS "logoUrl", description,
              problem_count AS "problemCount", easy_count AS "easyCount",
              medium_count AS "mediumCount", hard_count AS "hardCount",
              data_as_of AS "dataAsOf"
       FROM companies
       WHERE slug = $1 AND deleted_at IS NULL`,
      [request.params.slug],
    );

    if (rows.length === 0) {
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Company not found." },
      });
      return;
    }

    response.json(rows[0]);
  } catch (error) {
    next(error);
  }
});


export { router as companiesRouter };
