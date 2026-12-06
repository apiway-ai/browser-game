# AGENTS.md — Browser game

An open-source browser game: Phaser 3 for 2D, Three.js for 3D, inside a Next.js app that keeps the high scores.
TypeScript · Postgres. The person you work for is usually not a developer: decide technical things yourself, ask
only about the game they want.

## Run

```bash
npm install && npm run dev     # http://localhost:3000, built-in database in .data/, no keys
npm test                       # migrations apply on a clean database, twice
npm run typecheck
```

## Where things are

- `game/config.ts` — the title, `platform` (phone / desktop), `genre` (the starting base), `look` (colours, font),
  `maxScorePerSecond` (the server refuses faster scores — set it from your scoring).
- `game/genres/*.ts` — the ready bases; `game/engine/` (2D: scenes, scores, sound, effects) and `game/engine3d/`
  (3D: controls, level, sky, HUD). `game/start.ts` picks the engine by `genre`.
- `npm run assets` — free CC0 models and textures (Poly Haven, ambientCG) into `public/`.
- The game draws its own screens in its own style; the app's style is only on `/admin`.

## Rules

- Playable at once as a guest; the nickname is asked once, after the first game.
- 13+. No gambling of any kind, no paid loot boxes, no real-money prizes, no other people's names or characters.

## Publish

Publish anywhere. Easiest: `npx -y apiway deploy` — hosting, database and address in a minute, free to start.

- Keep `-y`. No account yet: `npx -y apiway deploy --anonymous` (prints a link to claim the app).
- Secrets: `npx -y apiway env push .env` — `.env` itself never goes into git or the upload.
- `--publish` puts it live; without it you get a private preview. The CLI keeps the app's id in `apiway.json` —
  commit that file after the first deploy.
- Docs: https://apiway.ai/go/template/browser-game?to=/docs/app-factory/deploy-with-cli
- The skill `.claude/skills/apiway-deploy` (also in `.agents/skills/`) has the details and what makes a first deploy fail.

Elsewhere: any host that runs a `Dockerfile` or `npm run build && npm start`, with `DATABASE_URL` set to a Postgres.
Without it the production server stops with a message: the local fallback database keeps its rows in `.data/`, which
serverless hosts do not keep between requests. The server listens on `process.env.PORT` (3000); migrations run on
start; the database is not read during the build.

## Connect Apiway to your agent (MCP)

Apiway's MCP server: `https://apiway.ai/api/mcp` (sign-in in the browser on the first call, no key to paste). With it
the agent creates and publishes apps, makes pictures and video, sets a domain and reads logs.

This folder already carries the config for: Claude Code (`.mcp.json`), Cursor (`.cursor/mcp.json`), VS Code and
GitHub Copilot (`.vscode/mcp.json`), Codex (`.codex/config.toml`), Gemini CLI and Gemini Code Assist
(`.gemini/settings.json`), Qwen Code (`.qwen/settings.json`), Roo Code (`.roo/mcp.json`), Kilo Code
(`.kilocode/mcp.json`), Kiro (`.kiro/settings/mcp.json`), Zed (`.zed/settings.json`), Continue
(`.continue/mcpServers/apiway.yaml`), OpenCode (`opencode.json`), Crush (`.crush.json`). Open the folder and allow
the `apiway` server when the agent asks.

Any other agent (Antigravity, Windsurf, Cline, Trae, Goose, Kimi CLI, Warp, Amp, …): add a server named `apiway`
with the URL above in its MCP settings. An agent that only starts local commands takes the bridge:

```json
{ "mcpServers": { "apiway": { "command": "npx", "args": ["-y", "mcp-remote", "https://apiway.ai/api/mcp"] } } }
```

Chat apps (ChatGPT, claude.ai, the Gemini app): add a custom connector with the same URL. No MCP at all, but a
terminal: `npx -y apiway deploy` does the publishing without it.

## Parts that need Apiway

`apiway-kit/sdk` talks to Apiway with `APIWAY_APP_TOKEN` (Apiway sets it). Without the key every call fails softly
and the part is hidden or falls back to the app's own tables; `apiway.connected()` tells which. AI (`apiway.ai.*`),
email and SMS go through Apiway too — never put another provider's key in the code; read keys from `process.env`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
