// Applies every db/migrations/*.sql in order on a throwaway in-memory Postgres (PGlite), twice: migrations must be
// safe to re-run and the example rows must be seeded once. Run: npm test
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

import { PGlite } from "@electric-sql/pglite";

test("migrations apply twice, examples seeded once", async () => {
  const db = new PGlite();
  const files = (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort();
  const run = async () => {
    for (const f of files) await db.exec(await readFile(`db/migrations/${f}`, "utf8"));
  };
  const examples = async () => {
    const tables = (await db.query("select table_name from information_schema.columns where table_schema = 'public' and column_name = 'is_example'")).rows;
    let n = 0;
    for (const { table_name } of tables) n += (await db.query(`select count(*)::int as n from "${table_name}" where is_example`)).rows[0].n;
    return n;
  };
  await run();
  const first = await examples();
  await run();
  assert.equal(await examples(), first);
});
