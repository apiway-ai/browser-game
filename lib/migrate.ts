/**
 * Applies db/migrations/*.sql in name order, each once, on every start (see instrumentation.ts).
 * Never edit a migration that already ran — add the next file.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { Client } from "pg";

import { query } from "./db";

type Run = (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;

/** Any fixed number: the key of the lock the app's copies take before migrating. */
const LOCK = 4_120_926;

export async function migrate(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    // The embedded database of `npm run dev` belongs to one process — nobody to wait for.
    return apply(async (sql, params) => ({ rows: await query(sql, params ?? []) }));
  }
  // The preview and the published app share the database and can start at the same moment: one
  // migrates, the other waits here and then finds everything applied. One connection holds the lock
  // and runs the migrations; closing it releases the lock.
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [LOCK]);
    await apply((sql, params) => client.query(sql, params));
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function apply(run: Run): Promise<void> {
  await run("create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())");
  const dir = path.join(process.cwd(), "db", "migrations");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  const done = new Set((await run("select name from _migrations")).rows.map((r) => String(r.name)));
  for (const file of files) {
    if (done.has(file)) continue;
    // The error names the file: the bare Postgres error («invalid message format») sent agents guessing which one.
    await run(await readFile(path.join(dir, file), "utf8")).catch((e: unknown) => {
      throw new Error(`db/migrations/${file} did not apply: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
    });
    await run("insert into _migrations (name) values ($1)", [file]);
    console.log(`[migrate] applied ${file}`);
  }
}
