# Code — how an Apiway app is built and shipped

## Stack

Next.js (App Router, server components + server actions) · TypeScript · Tailwind v4 · Postgres.
Keep it unless the person asks for something else. If you change the stack, keep two things: the
project builds with the `Dockerfile` at its root, and the server listens on `PORT` (3000).

## Layout of the project

```
app/                 pages and routes
  webhooks/…         incoming webhooks (always reachable without login)
  public/…           pages anyone may open without login
components/          your components
lib/db.ts            Postgres pool — the only way to reach the database
lib/viewer.ts        who is looking at the app (from Apiway), requireViewer(), people who opened it
lib/app-url.ts       publishedUrl() — the address to give the outside world
lib/i18n.ts          t() / makeT() — the app speaks the language of appConfig.locale
lib/slot.ts          preview or published — background work only in the published app
app.config.ts        generated from the brief: names, stages, fields, features
BRIEF.md, SETUP.md   the person's brief and the steps to build it
docs/modules/        how each ready module works
db/migrations/       NNN_name.sql, applied in order on every start
apiway-kit/          design system, rules and SDK from Apiway — refreshed on every kit update
instrumentation.ts   runs migrations on start
Dockerfile
```

Migration numbers: 001–009 the starter, 010–099 the kit, 100+ the ready modules, 500+ yours.

Keep files small: new work goes into a new module, not into an ever-growing page. Past ~400 lines,
split.

## Database

- `DATABASE_URL` is provided by Apiway — the app's own Postgres database. Use `lib/db.ts`
  (`query`, `one`). Always parameters (`$1`), never string-built SQL. A parameter Postgres cannot type by
  itself — in `insert … select $2, …`, in a subquery, beside `is not distinct from` — gets a cast
  (`$2::bigint`, `$3::text`), or the statement fails with «could not determine data type».
- Schema changes are new files in `db/migrations/` (`500_add_invoices.sql`, …). Never edit a
  migration that already ran; add the next one. Migrations must be safe to re-run
  (`create table if not exists`, `add column if not exists`).
- **Migrations only add.** The preview and the published app share this database, so a migration
  runs against real data the moment the preview updates. `drop`, `truncate`, `delete from`,
  `rename` and column type changes stop the update until the owner allows it in Apiway — avoid
  them; add a new column instead of renaming, keep the old one.
- **Example rows:** every table you create gets `is_example boolean not null default false`. Rows you
  add so the preview is not empty get `is_example = true`; Apiway offers to delete them when the
  person publishes for the first time.

## Secrets and settings

- Tokens and keys never go into the code or the repo. Read them from `process.env` on the server. The
  person types them in Apiway: `request_code_app_secret` gives the link. A missing key never blocks the
  first version — build that feature on sample data and ask for the key after the first version is on
  the preview.
- A new service you add follows the same: no key → sample data or a mock, a visible "Connect later", never a
  crash at start.
- Never expose a secret to the browser (no `NEXT_PUBLIC_` prefix for secrets).
- Apiway sets these by itself: `DATABASE_URL`, `APP_URL` (this copy's address), `APIWAY_ENV`
  (`local` on a laptop, `production` on the server), `APIWAY_SLOT` (`preview` or `published`),
  `APIWAY_APP_TOKEN` and `APIWAY_API_URL` (for `apiway-kit/sdk`), `APIWAY_HOME_URL` (the owner's
  Apiway desktop), `APIWAY_APP_SETTINGS_URL` (this app's page in Apiway: `/connect-bot`, secrets), `APIWAY_OWNER_ID` (who owns the app — use `requireOwner()` from `lib/viewer` for
  what only the owner may change), `APIWAY_APP_DOMAIN` (the owner's own domain, e.g.
  `www.example.com`, once it opens — empty otherwise; the published copy's `APP_URL` is then that
  domain), `PORT`. Canonical, sitemap, OG and links take the address from `publishedUrl()` — never
  hard-code a host, so connecting a domain switches them by itself.

## Apiway SDK — `apiway-kit/sdk`

Ready-made, server side, nothing to set up. Always there, billed to the owner's credits: one email to
one person (`apiway.email.send`; a newsletter to the app's own subscribers is `apiway.email.campaign`, with the owner's yes), an SMS (`apiway.sms.send`), text and images from AI (`apiway.ai.text`,
`apiway.ai.image`; pass `label: "reply-bot"` so the owner sees spend per function, and treat the error code
`app_ai_limit` — the owner's monthly AI limit for this app — as a quiet line, never a retry), a product
photoshoot from one photo and a Reel from the shots (`apiway.ai.photoshoot`, `apiway.ai.reel`), one 5 or 10 s clip
from one kept picture and a prompt — say, a 360° orbit of a product on a podium (`apiway.ai.video`; `model: "kling-3-pro"`
for 1080p; `model: "seedance-pro"` with `videoFileId` follows a reference clip's camera — a camera flight rendered from a clay
model with `apiway.blender.run` becomes a realistic clip along the same path), an Instagram
carousel from a news link — the text first (`apiway.ai.carousel.draft`), then one MP4 per slide (`.start`) — and a
reel try-on: a kept reel (a video up to 40 MB / 60 s, `apiway.files.upload`) plus photos of clothes → the same reel
in the new clothes (`apiway.ai.restyle`) — show their `price()` on the button, then poll `apiway.jobs.get(jobId)`; and free: the app's files kept for good
(`apiway.files.upload` / `list` / `get` — keep the `id` or the `url`, it never expires; every AI picture is kept
the same way), Apiway's test checkout for a SaaS without Stripe (app-billing uses it by itself),
every lead a visitor sends (`apiway.leads.create({ form, fields, source })` — it lands in the owner's
Leads in App Factory, their Telegram and Google Sheet), the company brand the app was made for (`apiway.brand()` — services, prices,
FAQ, contacts, where to find the business, each fact with its source; `apiway.brand.suggest(field, value)`
queues a fact for the owner's yes), Apiway's Google Maps key (`apiway.maps.key()` — for Google Photorealistic 3D Tiles /
Map Tiles API in the browser; Google restricts it to `*.apiway.app`, so the server may pass it to the page), and
— billed by the job's seconds — your own Python script in Blender 5.2 on Apiway's server (`apiway.blender.run({ script,
inputs, outputs })`: no window and no network, inputs by `url` or `fileId` into `sys.argv[-2]`, the named outputs from
`sys.argv[-1]` become the app's kept files; poll `apiway.jobs.get(jobId)`). With the owner's say-so: their emails with a client (`apiway.mail.threadsWith`),
tasks in their Apiway calendar (`apiway.tasks.*`), a Telegram message to them (`apiway.notify`), the ready posts of
their Telegram channel feed with Publish / Queue buttons (`apiway.channel`), reports
from services they connected to Apiway (`apiway.connectors`), the companies Apiway found in their mail
(`apiway.accounts()`), their other Apiway apps (`apiway.apps.*`). Ask where a feature needs it:
`await apiway.ask("tasks", "to remind you to call a client back")` — one plain line on why; the owner
sees it in App Factory with an "Allow" button. `await apiway.available("tasks")` tells you whether a
capability is on; when it is off, a quiet line in its place reads better than a broken block. In `npm run dev` the SDK works once
`.env.local` has the lines `get_code_app` gives you.

The SDK is the easy path, not the only one: for anything it does not cover — or another provider the
person prefers — use the service's own API with a key stored by `set_code_app_env`.

## Links with the owner's other apps

Build it into the first version, even when nothing is linked yet — so any app of the same person can be
connected later without rebuilding this one:

- `lib/public-api.ts` (the starter) is the app's API for the owner's OTHER Apiway apps, served at
  `/public/api`. In `lib/<module>/public-api.ts` register the main data (`registerResource`), the
  events (`registerEvent`, then `emit("deal.won", data)` where it happens) and the actions another
  app's event may trigger (`registerAction`). Contacts and deals already do. A module YOU built: import its
  `public-api.ts` from `lib/public-api.setup.ts` (`lib/public-api.modules.generated.ts` is written by Apiway
  for the ready modules — do not edit it). In a service sold to clients the cabinet's data belongs to the
  customers: register events only, never their records.
- Calls come through Apiway only: `/public/api/*` and `/webhooks/apiway` verify the caller with
  `apiway.apps.caller(request)` — keep that check in anything you add there.
- Link ONLY with the apps the person named (TZ.md). The `integrations` module is the wizard: app →
  event → action here → fields → turn on. To call another app from code: `apiway.apps.call("crm",
  { path: "/deals?stage=won" })`; to get its events: `apiway.apps.subscribe("crm", "deal.won")` and
  handle them with `onAppEvent` (`lib/app-events.ts`).
- Never put another app's database URL or key into this app.

## Two copies: preview and published

Every update from you goes to the **preview**, which only the owner sees — update it as often as you
like, it is not a release. The published app changes on **Publish**: the person presses it in Apiway,
or asks you and you call `publish_code_app`. A bot, a timer or a queue belongs where
`runsBackgroundWork()` (`lib/slot.ts`) is true — otherwise the preview and the published app both
answer the same bot.

## Language

The app speaks `appConfig.locale`. Write every interface string in English inside `t()` and add its
translation to the module's `makeT({ ru: {…} })` dictionary (and the dictionary of `appConfig.locale`
when it is another language). Never hard-code a translated string without the English key.

## Who can open the app

Apiway guards the app: by default only people signed in to Apiway with access to this app get in,
and your code receives `x-apiway-user-id` / `x-apiway-user-email` headers (read them with
`lib/viewer.ts`). Paths under `/webhooks/` and `/public/` are always open. Apiway's sign-in usually
covers it; build your own accounts when the person wants them for THEIR customers.

Every server action that changes data starts with `await requireViewer()` (`lib/viewer.ts`): an
action is a public endpoint that any page — the open `/public/*` ones included — can call by its id.

Anything you hand to the outside world — a link, an embed code, a link in a notification or a task —
uses `publishedUrl()` (`lib/app-url.ts`), not `APP_URL`: in the preview `APP_URL` is the preview's
address, which only the owner can open.

## Webhooks and bots

- Put them under `app/webhooks/<name>/route.ts`.
- Check a shared secret on every call (Telegram: the `X-Telegram-Bot-Api-Secret-Token` header).
- Answer fast (200) and do slow work after.
- `APIWAY_ENV=local` has no public address — a bot uses long polling there; see the Telegram
  template for the pattern.

## Updating the preview

From a terminal (an open-source template, a folder of your own, any agent with a shell): `npx -y apiway deploy`
does steps 1–3 in one command — it type-checks, uploads, waits for the build and prints the log when it fails.
Without the Apiway tools connected, that command is the whole loop; `report_progress` below is App Factory's.

1. `npm run typecheck` (and `npm run build` when you changed a lot) first. The upload command type-checks too:
   when TypeScript finds errors, nothing is uploaded — fix them and run the same command again.
2. Pack and upload with the command `start_preview_update` gives you, then call `finish_preview_update`.
   A server component never passes a function to a client component (an `onClick`, a formatter, a callback): the
   type check does not see it, and the page answers 500. Pass data; keep the function inside the `"use client"` file.
3. If it fails, read the log it returns (or `get_code_app_logs`), fix the cause and update the preview again —
   until the version is live. Do not stop and do not ask the person: the preview keeps its previous version.
4. Go on with the next step. Only after `report_progress` with `done: true` is accepted, tell the person
   to check the preview in Apiway — and publish when they ask.

## Links people open use APP_URL

A link a person opens — a redirect, a link in an email, a message, a QR code, a webhook's reply — is built from
`process.env.APP_URL`, never from the request. Inside the container the request's own URL is
`http://0.0.0.0:3000/...`; a link built from it opens nothing. Before calling a change done, check that no page,
email or message the app sends contains `0.0.0.0`, `localhost` or `127.0.0.1`.
