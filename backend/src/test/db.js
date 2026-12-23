import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../db/pool.js";

const migrationsDirectory = join(dirname(fileURLToPath(import.meta.url)), "../db/migrations");

export async function resetTestDatabase() {
  if (!process.env.TEST_DATABASE_URL || process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL) {
    throw new Error("Refusing to reset a database unless DATABASE_URL exactly matches TEST_DATABASE_URL.");
  }

  const client = await pool.connect();
  try {
    await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
    const migrations = (await readdir(migrationsDirectory))
      .filter((filename) => /^\d+_[\w-]+\.sql$/.test(filename)).sort();
    for (const filename of migrations) {
      await client.query(await readFile(join(migrationsDirectory, filename), "utf8"));
    }
  } finally {
    client.release();
  }
}

export async function truncateTestTables() {
  if (!process.env.TEST_DATABASE_URL || process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL) {
    throw new Error("Refusing to truncate a database unless DATABASE_URL exactly matches TEST_DATABASE_URL.");
  }
  const { rows } = await pool.query(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_migrations'`,
  );
  if (rows.length) {
    const tables = rows.map(({ tablename }) => `"${tablename.replaceAll('"', '""')}"`).join(", ");
    await pool.query(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`);
  }
}
