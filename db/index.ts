import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { Pool } from "pg";
import * as schema from "./schema";

let _db: ReturnType<typeof createDb> | null = null;
let _pool: Pool | null = null;

function getConnectionString(): string {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Link Neon Postgres or set DATABASE_URL in environment variables.",
    );
  }
  return url;
}

function createDb() {
  const sql = neon(getConnectionString());
  return drizzle(sql, { schema });
}

export function getDb() {
  if (!_db) {
    _db = createDb();
  }
  return _db;
}

export function getPgPool(): Pool {
  if (!_pool) {
    const connectionString = getConnectionString();
    _pool = new Pool({
      connectionString,
      max: 5,
      ssl: connectionString.includes("localhost")
        ? undefined
        : { rejectUnauthorized: false },
    });
  }
  return _pool;
}

export { schema };
