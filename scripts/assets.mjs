// Ready 3D models for the game from Sketchfab — thousands of free, downloadable models (sci-fi guns, soldiers,
// robots, vehicles, buildings), only under licences that allow use in a product: CC0 and CC-BY (credit the author).
//
//   npm run assets -- search "sci-fi assault rifle realistic"      (lists free candidates with previews)
//   npm run assets -- get <uid> <name>                              (downloads one into the game)
//   npm run assets -- generate "<description>" <name> [--image <url>] (on Apiway: a NEW model in the owner's credits,
//                                                                    ~2 minutes — only for what no free bank has)
//
// On Apiway (APIWAY_API_URL + APIWAY_APP_TOKEN are set) both go through Apiway's Game Assets: Sketchfab downloads use
// the app owner's own Sketchfab account — if it is not connected, the answer is a ready message for the person with
// the link. A personal SKETCHFAB_TOKEN in .env.local is the fallback for a game built outside Apiway.
//
// `get` saves public/game/models/<name>.glb and adds the author and licence to public/game/CREDITS.md.
// Open each candidate's link and look at it before you take it: it must fit THIS game's world and style.
import { mkdir, writeFile, appendFile } from "node:fs/promises";
import path from "node:path";

const API = "https://api.sketchfab.com/v3";
const LICENCES = ["cc0", "by"]; // CC0 and CC Attribution only — never NC (non-commercial) or ND.
// Fan-made copies of other games' and films' things are someone else's property even under CC-BY: never take them.
const FOREIGN = /halo|spartan|master chief|call of duty|\bcod\b|starcraft|zerg|protoss|terran|warhammer|star wars|at-?te\b|stormtrooper|mandalorian|fortnite|overwatch|valorant|\bdoom\b|fallout|mass effect|destiny|titanfall|apex legends|cyberpunk|marvel|dc comics|pokemon|nintendo|minecraft|\bgta\b|batman|spider-?man|transformers|gundam|warcraft|diablo|counter-?strike|half-?life|resident evil|metal gear|zelda|mario|sonic|disney|pixar|lego|mercedes|ferrari|lamborghini|porsche|\bbmw\b|\baudi\b|tesla|bugatti|\bnike\b|adidas|coca-?cola|\bf1\b/i;
const [cmd, ...rest] = process.argv.slice(2);
const api = process.env.APIWAY_API_URL;
const appToken = process.env.APIWAY_APP_TOKEN;

async function search(q) {
  const out = [];
  for (const license of LICENCES) {
    const url = `${API}/search?type=models&downloadable=true&license=${license}&sort_by=-likeCount&count=12&q=${encodeURIComponent(q)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Sketchfab search: ${r.status}`);
    for (const m of (await r.json()).results ?? [])
      out.push({ uid: m.uid, name: m.name, author: m.user?.displayName, license: m.license?.label ?? license, faces: m.faceCount, likes: m.likeCount, url: m.viewerUrl, thumb: m.thumbnails?.images?.sort((a, b) => b.width - a.width)[0]?.url });
  }
  return out.filter((m) => !FOREIGN.test(m.name)).sort((a, b) => b.likes - a.likes);
}

/** Through Apiway: the owner's Sketchfab connection; the model lands in the app's files (a link for MODELS). */
async function getViaApiway(uid, name) {
  const r = await fetch(`${api}/api/app-sdk/v1/game/assets`, { method: "POST", headers: { Authorization: `Bearer ${appToken}`, "content-type": "application/json" }, body: JSON.stringify({ id: uid, name }) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message ?? `Apiway ${r.status}`);
  if (data.files) {
    // A Poly Haven model is several files: download them next to each other.
    for (const [rel, url] of Object.entries(data.files)) {
      const file = path.resolve("public/game/models", rel);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
    }
    await appendFile(path.resolve("public/game/CREDITS.md"), `\n${data.credit}\n`);
    console.log(`saved public/game/models/${name}/ — add to MODELS: ${name}: "/game/models/${name}/${uid.replace(/^ph:/, "")}.gltf"`);
    return;
  }
  const bytes = Buffer.from(await (await fetch(data.url)).arrayBuffer());
  const dir = path.resolve("public/game/models");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${name}.glb`), bytes);
  await appendFile(path.resolve("public/game/CREDITS.md"), `\n- \`models/${name}.glb\` ${data.credit.replace(/^- /, "— ")}\n`);
  console.log(`saved public/game/models/${name}.glb (${(bytes.length / 1e6).toFixed(1)} MB). Add to MODELS: ${name}: "/game/models/${name}.glb"`);
}

async function get(uid, name) {
  if (api && appToken) return getViaApiway(uid, name);
  const token = process.env.SKETCHFAB_TOKEN;
  if (!token) throw new Error("Not on Apiway and no SKETCHFAB_TOKEN: the person creates a free Sketchfab account and puts their API token into .env.local (Settings → Password & API). Ask them; never type a token yourself.");
  const info = await (await fetch(`${API}/models/${uid}`)).json();
  const lic = info.license?.slug ?? "";
  if (FOREIGN.test(info.name ?? "")) throw new Error(`«${info.name}» is a copy of another game's or film's property — pick an original model.`);
  if (!/cc0|by$|^by/.test(lic) || /nc|nd/.test(lic)) throw new Error(`Licence "${info.license?.label}" does not allow use in a product — pick another model.`);
  const r = await fetch(`${API}/models/${uid}/download`, { headers: { Authorization: `Token ${token}` } });
  if (!r.ok) throw new Error(`Sketchfab download: ${r.status} ${await r.text()}`);
  const d = await r.json();
  const glb = d.glb?.url;
  if (!glb) throw new Error("This model has no GLB download — pick another one (or convert its glTF zip).");
  const bytes = Buffer.from(await (await fetch(glb)).arrayBuffer());
  const dir = path.resolve("public/game/models");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${name}.glb`), bytes);
  await appendFile(path.resolve("public/game/CREDITS.md"), `\n- \`models/${name}.glb\` — «${info.name}» by ${info.user?.displayName}, ${info.license?.label} — ${info.viewerUrl}\n`);
  console.log(`saved public/game/models/${name}.glb (${(bytes.length / 1e6).toFixed(1)} MB). Add it to MODELS in game/assets.ts as "/game/models/${name}.glb".`);
}

async function generate(prompt, name, image) {
  if (!api || !appToken) throw new Error("Generation runs on Apiway only (APIWAY_API_URL + APIWAY_APP_TOKEN). Outside Apiway take a free model (search).");
  const headers = { Authorization: `Bearer ${appToken}`, "content-type": "application/json" };
  const r = await fetch(`${api}/api/app-sdk/v1/game/assets`, { method: "POST", headers, body: JSON.stringify({ generate: { prompt, name, image } }) });
  const g = await r.json();
  if (!r.ok) throw new Error(g.error?.message ?? `Apiway ${r.status}`);
  console.log(`generating «${name}» (${g.credits} credits), job ${g.jobId} — about 2 minutes…`);
  for (let i = 0; i < 60; i++) {
    await new Promise((res) => setTimeout(res, 8000));
    const c = await (await fetch(`${api}/api/app-sdk/v1/game/assets?job=${g.jobId}`, { headers })).json();
    if (c.status === "pending") continue;
    if (c.status !== "done") throw new Error(`generation ${c.status}: ${c.detail ?? ""} (credits refunded)`);
    const bytes = Buffer.from(await (await fetch(c.url)).arrayBuffer());
    const dir = path.resolve("public/game/models");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${name}.glb`), bytes);
    await appendFile(path.resolve("public/game/CREDITS.md"), `\n- \`models/${name}.glb\` — generated in Apiway (Microsoft TRELLIS): «${prompt}»\n`);
    console.log(`saved public/game/models/${name}.glb — add to MODELS: ${name}: "/game/models/${name}.glb"`);
    return;
  }
  throw new Error(`still generating — run it again later: job ${g.jobId}`);
}

if (cmd === "search") {
  const q = rest.join(" ");
  // On Apiway: Sketchfab, Poly Haven (id ph:…) and ambientCG at once, with the same rules as the chat call.
  const viaApiway = api && appToken ? await fetch(`${api}/api/app-sdk/v1/game/assets?q=${encodeURIComponent(q)}`, { headers: { Authorization: `Bearer ${appToken}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  const found = viaApiway?.hits?.map((h) => ({ uid: h.source === "polyhaven" ? `ph:${h.id}` : h.id, name: `${h.name} [${h.source}]`, author: h.author, license: h.license, faces: h.faces ?? "?", likes: h.likes ?? 0, url: h.url, thumb: h.thumb })) ?? (await search(q));
  // The previews go to references/candidates/<words>/<uid>.jpg: look at them next to the moodboard, not at the titles.
  const dir = path.resolve("references/candidates", q.toLowerCase().replace(/[^a-z0-9а-я]+/gi, "-").slice(0, 40));
  await mkdir(dir, { recursive: true });
  for (const m of found) {
    console.log(`${m.uid}  ${m.name}  · ${m.author} · ${m.license} · ${m.faces} faces · ♥${m.likes}\n    ${m.url}`);
    if (m.thumb) await writeFile(path.join(dir, `${m.uid}.jpg`), Buffer.from(await (await fetch(m.thumb)).arrayBuffer())).catch(() => undefined);
  }
  console.log(`previews: ${path.relative(process.cwd(), dir)}/`);
} else if (cmd === "generate") {
  const i = rest.indexOf("--image");
  const image = i >= 0 ? rest.splice(i, 2)[1] : null;
  await generate(rest[0], rest[1] ?? "model", image);
} else if (cmd === "get") {
  await get(rest[0], rest[1] ?? rest[0]);
} else {
  console.log('npm run assets -- search "<words>"   |   npm run assets -- get <uid> <name>');
}
