import express from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireVerifiedUser } from "../middleware/requireVerifiedUser.js";

const router = express.Router();
const progressSchema = z.object({
  status: z.enum(["ATTEMPTED", "SOLVED", "REVISIT"]),
});

router.use(requireVerifiedUser);

router.get("/progress", async (request, response, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'ATTEMPTED')::int AS attempted,
         COUNT(*) FILTER (WHERE status = 'SOLVED')::int AS solved,
         COUNT(*) FILTER (WHERE status = 'REVISIT')::int AS revisit
       FROM user_problem_progress
       WHERE user_id = $1`,
      [request.user.id],
    );
    const { rows: streakRows } = await pool.query(
      `WITH user_today AS (
         SELECT (now() AT TIME ZONE timezone)::date AS local_today
         FROM users
         WHERE id = $1
       ),
       streak_anchor AS (
         SELECT CASE
           WHEN EXISTS (
             SELECT 1 FROM daily_activities da
             WHERE da.user_id = $1
               AND da.date = user_today.local_today
               AND da.solved_count > 0
           ) THEN user_today.local_today
           ELSE user_today.local_today - 1
         END AS day
         FROM user_today
       ),
       solved_dates AS (
         SELECT da.date,
                ROW_NUMBER() OVER (ORDER BY da.date DESC) AS ordinal
         FROM daily_activities da
         CROSS JOIN streak_anchor anchor
         WHERE da.user_id = $1
           AND da.solved_count > 0
           AND da.date <= anchor.day
       )
       SELECT COUNT(*)::int AS "streakDays"
       FROM solved_dates
       CROSS JOIN streak_anchor anchor
       WHERE solved_dates.date = anchor.day - (solved_dates.ordinal - 1)::int`,
      [request.user.id],
    );
    response.json({ ...rows[0], ...streakRows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/problems/:slug/progress", async (request, response, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, upp.status, upp.first_attempted_at AS "firstAttemptedAt",
              upp.solved_at AS "solvedAt", upp.attempts
       FROM problems p
       LEFT JOIN user_problem_progress upp
         ON upp.problem_id = p.id AND upp.user_id = $2
       WHERE p.slug = $1 AND p.status = 'PUBLISHED' AND p.deleted_at IS NULL`,
      [request.params.slug, request.user.id],
    );

    if (!rows.length) {
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Problem not found." },
      });
      return;
    }

    const { status, firstAttemptedAt, solvedAt, attempts } = rows[0];
    response.json({
      status: status ?? "NOT_STARTED",
      firstAttemptedAt: firstAttemptedAt ?? null,
      solvedAt: solvedAt ?? null,
      attempts: attempts ?? 0,
    });
  } catch (error) {
    next(error);
  }
});

router.put("/problems/:slug/progress", async (request, response, next) => {
  const parsed = progressSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Choose attempted, solved, or revisit." },
    });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: problemRows } = await client.query(
      "SELECT id FROM problems WHERE slug = $1 AND status = 'PUBLISHED' AND deleted_at IS NULL",
      [request.params.slug],
    );
    if (!problemRows.length) {
      await client.query("ROLLBACK");
      response.status(404).json({
        error: { code: "NOT_FOUND", message: "Problem not found." },
      });
      return;
    }

    const problemId = problemRows[0].id;
    const { rows: existingRows } = await client.query(
      `SELECT status FROM user_problem_progress
       WHERE user_id = $1 AND problem_id = $2
       FOR UPDATE`,
      [request.user.id, problemId],
    );
    const previousStatus = existingRows[0]?.status ?? null;
    const { rows } = await client.query(
      `INSERT INTO user_problem_progress
         (user_id, problem_id, status, first_attempted_at, solved_at, attempts, last_activity_at)
       VALUES (
         $1, $2, $3,
         CASE WHEN $3 IN ('ATTEMPTED', 'SOLVED') THEN now() END,
         CASE WHEN $3 = 'SOLVED' THEN now() END,
         CASE WHEN $3 IN ('ATTEMPTED', 'SOLVED') THEN 1 ELSE 0 END,
         now()
       )
       ON CONFLICT (user_id, problem_id) DO UPDATE SET
         status = EXCLUDED.status,
         first_attempted_at = COALESCE(
           user_problem_progress.first_attempted_at,
           CASE WHEN EXCLUDED.status IN ('ATTEMPTED', 'SOLVED') THEN now() END
         ),
         solved_at = CASE
           WHEN EXCLUDED.status = 'SOLVED' THEN COALESCE(user_problem_progress.solved_at, now())
           ELSE NULL
         END,
         attempts = user_problem_progress.attempts + CASE
           WHEN EXCLUDED.status = 'ATTEMPTED' AND user_problem_progress.status <> 'ATTEMPTED' THEN 1
           ELSE 0
         END,
         last_activity_at = now()
       RETURNING status, first_attempted_at AS "firstAttemptedAt",
                 solved_at AS "solvedAt", attempts`,
      [request.user.id, problemId, parsed.data.status],
    );

    if (previousStatus !== parsed.data.status) {
      await client.query(
        `INSERT INTO activity_events (user_id, problem_id, type, from_status, to_status)
         VALUES ($1, $2, 'PROGRESS_UPDATED', $3, $4)`,
        [request.user.id, problemId, previousStatus, parsed.data.status],
      );

      const attemptedIncrement = ["ATTEMPTED", "SOLVED"].includes(parsed.data.status)
        && !["ATTEMPTED", "SOLVED"].includes(previousStatus) ? 1 : 0;
      const solvedIncrement = parsed.data.status === "SOLVED" && previousStatus !== "SOLVED" ? 1 : 0;
      if (attemptedIncrement || solvedIncrement) {
        await client.query(
          `INSERT INTO daily_activities (user_id, date, solved_count, attempted_count, minutes)
           SELECT $1, (now() AT TIME ZONE u.timezone)::date, $2, $3, 0
           FROM users u
           WHERE u.id = $1
           ON CONFLICT (user_id, date) DO UPDATE SET
             solved_count = daily_activities.solved_count + EXCLUDED.solved_count,
             attempted_count = daily_activities.attempted_count + EXCLUDED.attempted_count`,
          [request.user.id, solvedIncrement, attemptedIncrement],
        );
      }
    }

    await client.query("COMMIT");
    response.json(rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

export { router as progressRouter };
