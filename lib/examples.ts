/**
 * Example rows — what a new app is filled with so its screens are not empty. Every table that can hold them has
 * `is_example boolean`; the frame (components/Shell.tsx) counts them and shows «These are examples» with the button
 * that removes them (lib/examples-actions.ts). Nothing to wire: a table with the column is found by itself.
 *
 * An app with customers of its own (the app-auth module: `auth_users`) keeps its examples per customer account and
 * removes them through its own notice — here it counts nothing, so the owner cannot wipe every customer's examples.
 */
import { one, query } from "@/lib/db";

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;

/** The tables that can hold example rows; none in an app whose customers have their own accounts. */
export async function exampleTables(): Promise<string[]> {
  const own = await one<{ t: string | null }>("select to_regclass('public.auth_users')::text as t").catch(() => null);
  if (own?.t) return [];
  const rows = await query<{ table_name: string }>("select table_name from information_schema.columns where table_schema = 'public' and column_name = 'is_example'").catch(() => []);
  return rows.map((r) => r.table_name);
}

/** How many example rows the app holds now. Never throws: a count that fails is zero. */
export async function exampleRows(): Promise<number> {
  let total = 0;
  for (const table of await exampleTables()) {
    const r = await one<{ n: string }>(`select count(*)::text as n from ${ident(table)} where is_example`).catch(() => null);
    total += Number(r?.n ?? 0);
  }
  return total;
}

/** Removes every example row and nothing else. A table held by another's rows is tried again after it. */
export async function deleteExampleRows(): Promise<void> {
  const tables = await exampleTables();
  for (let pass = 0; pass < 6; pass++) {
    let blocked = 0;
    for (const table of tables) await query(`delete from ${ident(table)} where is_example`).catch(() => void blocked++);
    if (!blocked) return;
  }
}
