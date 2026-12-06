---
name: apiway-deploy
description: Deploy, host or put online a project from the current folder on Apiway — a web address, its own Postgres database, secrets, logs, a preview, then publishing and an own domain. Use when the person asks to deploy, host, publish, ship or "put this online", when a project is finished and needs a place to run, or when a cloned template says to deploy it to Apiway.
---

# Deploy to Apiway

Apiway hosts the code in this folder: Next.js, Vite or any static build, a Node server, Go, Python (a `Procfile` web
line) or any project with a Dockerfile; monorepos too. The app gets its own Postgres (`DATABASE_URL`), secrets and logs.

## With a terminal — one command

```bash
npx -y apiway deploy
```

- Not signed in: `npx -y apiway login` (opens the person's browser once). No browser in this shell:
  `login --no-browser`, then `login --finish <code>` with the code the Apiway page shows after approving.
- No Apiway account and no wish to make one now: `npx -y apiway deploy --anonymous` — it goes online at once and
  prints a link to claim it. Give the person that link: whoever opens it and signs in owns the app. Unclaimed apps are
  deleted after 7 days.
- `--json` prints `{ slug, status, preview_url, url, claim_url }`. `--publish` publishes once the person asked for it.
- A monorepo: `--app apps/web`. The slug is kept in `apiway.json` — commit it; later deploys update the same app.
- Keys: never in code. `npx -y apiway env push .env` saves a `.env` file as secrets (the file is never uploaded).

Exit codes: `0` done · `1` failed — the build log is printed, fix the code and run it again · `2` a paid plan is needed:
send the printed message to the person as it is (it has the price and the link) · `3` the person confirms a version
that deletes data, in Apiway.

## Without a terminal — the MCP tools

`create_code_app` with `own_code: true` and the project's name → `start_preview_update` (run its command from the
project's root, or send files with `edit_app_files`) → `finish_preview_update` → `get_preview_update_status`.
`publish_code_app` only when the person asks.

## What makes a first deploy fail

- The server listens on a fixed port: use `process.env.PORT` (3000 as the fallback).
- The build reads the database: `DATABASE_URL` exists only while the app runs. Render those pages on request
  (Next.js: `export const dynamic = "force-dynamic"`).
- Tables: create them at start — put the migration in the start command (`prisma migrate deploy && next start`).
- Files on the app's disk are wiped by every version: keep them in the database or object storage.
- The preview is private to its owner; a plain request gets the sign-in page. See a page: `npx -y apiway screenshot /`.

Docs: https://apiway.ai/go/template/browser-game?to=/docs/app-factory/deploy-with-cli
