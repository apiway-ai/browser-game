// The dossier on the reference game (SETUP.md, step 1): Apiway finds the game, reads about it on the internet,
// watches a gameplay video and takes pictures of its screens. This script starts it, waits, and writes
// DOSSIER.md and references/screens/*.jpg into this folder. Run: npm run dossier  (again with --force to redo).
import { mkdir, readFile, writeFile } from "node:fs/promises";

const api = process.env.APIWAY_API_URL;
const token = process.env.APIWAY_APP_TOKEN;
if (!api || !token) {
  console.error("APIWAY_API_URL and APIWAY_APP_TOKEN are needed (they are in .env.local after get_code_app).");
  process.exit(1);
}
const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
const url = `${api.replace(/\/$/, "")}/api/app-sdk/v1/game/dossier`;

const parts = [];
for (const f of ["BRIEF.md", "TZ.md", "REFERENCES.md"]) parts.push(await readFile(f, "utf8").catch(() => ""));
const text = parts.join("\n\n").trim();
if (!text) {
  console.error("No BRIEF.md / TZ.md here — nothing to study.");
  process.exit(1);
}

const start = await fetch(url, { method: "POST", headers, body: JSON.stringify({ text, force: process.argv.includes("--force") }) });
const started = await start.json().catch(() => ({}));
if (!start.ok) {
  console.error(started?.error?.message ?? `Apiway answered ${start.status}`);
  process.exit(2);
}

let last = "";
for (let i = 0; i < 120; i++) {
  const r = await (await fetch(url, { headers })).json();
  if (r.step && r.step !== last) console.log(`… ${(last = r.step)}`);
  if (r.status === "done") {
    await writeFile("DOSSIER.md", r.markdown);
    await mkdir("references/screens", { recursive: true });
    for (const img of r.images ?? []) {
      const res = await fetch(img.url);
      if (res.ok) await writeFile(`references/screens/${img.file}`, Buffer.from(await res.arrayBuffer()));
    }
    console.log(`DOSSIER.md written, ${(r.images ?? []).length} screen pictures in references/screens/.`);
    process.exit(0);
  }
  if (r.status === "failed" || r.status === "none") {
    console.error(`No dossier: ${r.error ?? r.step ?? "not started"}. Build the game from the brief alone and say so in your report.`);
    process.exit(3);
  }
  await new Promise((res) => setTimeout(res, 5000));
}
console.error("The dossier takes too long. Start building from the brief and run npm run dossier again later.");
process.exit(4);
