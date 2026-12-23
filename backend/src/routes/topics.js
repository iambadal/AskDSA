import express from "express";
import { pool } from "../db/pool.js";

const router = express.Router();

router.get("/", async (_request, response, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT slug, name FROM topics ORDER BY position ASC, name ASC",
    );
    response.json(rows);
  } catch (error) {
    next(error);
  }
});


export { router as topicsRouter };
