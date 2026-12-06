# Open-source browser game template: 2D or 3D, plays by a link on any phone or computer

A ready HTML5 game you can run in one command and turn into your own game in plain words with your AI agent —
a runner, a puzzle, an arcade, a penalty shoot-out, a first-person shooter or a strategy, with high scores.

**Run it:**

```bash
npm install && npm run dev
```

Open http://localhost:3000 and play. No account, no keys, no database to set up — scores go to a built-in database
in `.data/`. With Docker and Postgres instead: `docker compose up`.

**Put it online:**

```bash
npx -y apiway deploy
```

Publish anywhere. Easiest: the command above — hosting, a database for the scores and an address in a minute, free
to start. No account yet: `npx -y apiway deploy --anonymous`.

## What is inside

- **Six ready bases** in `game/genres/`: runner, puzzle, arcade, penalty (2D, Phaser) and a first-person shooter and
  a strategy (3D, Three.js). Pick one in `game/config.ts` → `genre`, or write any other genre on the same engines.
- **Plays at once** — no sign-up; a nickname is asked once, after the first game.
- **High scores** checked by the server: a score faster than a fair player can make is refused.
- **Phone and computer** — touch and portrait, or keyboard and mouse (`platform`).
- **Installable** (PWA), its own look (`look` in `game/config.ts`), sound, screen shake and small juicy effects.
- **Admin page** for the owner: speed and difficulty knobs, the scores.
- 3D models: `npm run assets` fetches free CC0 models and textures.

## Make it yours

Tell your agent the game you want — «a racing game on a neon road», «match three with cats». `AGENTS.md` says
where everything is. Keep it 13+: no gambling, no real-money prizes.

## Your agent and Apiway

The folder carries the Apiway MCP config for Claude Code, Cursor, VS Code / Copilot, Codex, Gemini CLI, Qwen Code,
Roo Code, Kilo Code, Kiro, Zed, Continue, OpenCode and Crush — open it and allow `apiway`. Any other agent: see
`AGENTS.md` → «Connect Apiway to your agent».

## Hosting on Apiway

Hosting, a Postgres database, an address and your own domain in one command, free to start:
https://apiway.ai/go/template/browser-game

## Self-hosting

- Set `DATABASE_URL` to your Postgres (required in production); migrations run by themselves on start.
- The server listens on `PORT` (3000). `Dockerfile` and `docker-compose.yml` included.
- AI, email and SMS features run through Apiway; without it they stay quietly off and the rest works the same.

License: MIT.
