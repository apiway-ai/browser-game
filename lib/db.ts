/**
 * The app's database. On Apiway `DATABASE_URL` points at the app's own Postgres. Without it
 * (`npm run dev` on a laptop) an embedded Postgres (PGlite) in `.data/` is used instead — same SQL,
 * so the app runs locally with no setup.
 */
import { Pool } from "pg";

type Rows = { rows: Record<string, unknown>[] };
type Db = { query: (sql: string, params?: unknown[]) => Promise<Rows> };

const g = globalThis as unknown as { __appDb?: Promise<Db> };

async function open(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    return { query: (sql, params) => pool.query(sql, params as unknown[]) };
  }
  // A running production server without a database: a serverless host, whose files are not kept,
  // would lose every saved row between requests while the app looks fine. Say it loudly instead. The build itself may
  // still use PGlite, so a page read during `next build` keeps working.
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(
      "This app needs a Postgres database: set DATABASE_URL to it, or deploy with `npx -y apiway deploy` (the database comes with the app).",
    );
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdir } = await import("node:fs/promises");
  await mkdir(".data", { recursive: true }); // PGlite does not create parent folders
  const lite = new PGlite(".data/pglite");
  return {
    query: async (sql, params) =>
      params && params.length ? lite.query(sql, params) : { rows: (await lite.exec(sql)).at(-1)?.rows ?? [] },
  } as Db;
}

export function db(): Promise<Db> {
  return (g.__appDb ??= open());
}

/** All rows. Always pass values as params ($1, $2…) — never build SQL from strings. */
export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await db()).query(sql, params)).rows as T[];
}

/** First row or null. */
export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await query<T>(sql, params))[0] ?? null;
}
