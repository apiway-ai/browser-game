/**
 * Apiway SDK — what this app may ask Apiway for. The owner's data (mail, tasks, a message to the owner,
 * connected reports) only when the owner allowed it: call `apiway.ask(scope, why)` where the feature
 * needs it — the owner sees your one-line reason in App Factory with an "Allow" button (a call without
 * permission also asks, just without the reason). Emails, SMS and AI always — each call is paid in the
 * owner's Apiway credits and has a daily ceiling per app. NEVER add your own email / SMS / AI provider
 * keys: send and generate through this SDK.
 * SERVER ONLY: it carries the app's key (APIWAY_APP_TOKEN). Call it from server components,
 * server actions and route handlers — never from a "use client" file.
 *
 *   import { apiway } from "@/apiway-kit/sdk";
 *   if (await apiway.available("tasks")) await apiway.tasks.create({ title: "Call back", contact: { id: "12", name: "Anna" } });
 *
 * Every call fails softly: `available()` says whether Apiway can be reached and the capability is
 * allowed; the others throw `ApiwayError` with a message you can show as a quiet line.
 */

import { createHash, timingSafeEqual } from "node:crypto";

export class ApiwayError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export type EmailCampaignStats = { id: string; subject: string; list: string; status: string; scheduledAt: string | null; sentAt: string | null; recipients: number; delivered: number; opened: number; clicked: number; bounced: number; unsubscribed: number; complaints: number; error: string | null };

export type ApiwayScope = "mail.threads" | "tasks" | "notify" | "connectors.read" | "apps.connect" | "accounts.read" | "email.send" | "email.subscribe" | "email.campaign" | "ads.leads" | "sms.send" | "ai.text" | "ai.image" | "ai.photoshoot" | "ai.reel" | "ai.video" | "ai.carousel" | "ai.restyle" | "files" | "billing.test" | "instagram.dm" | "brand" | "leads" | "trialreels" | "channel" | "maps" | "blender";

export type MailThread = {
  threadId: string;
  subject: string;
  from: string;
  lastMessageAt: string;
  unread: boolean;
  /** Opens the conversation in Apiway Mail. */
  openUrl: string;
};

export type ApiwayTask = {
  id: string;
  title: string;
  notes: string;
  dueAt: string | null;
  done: boolean;
  contactId: string | null;
  contactName: string | null;
  /** Opens the task in the Apiway calendar. */
  openUrl: string;
};

export type ContactRef = { id: string; name: string };

export type ApiwayFile = { id: string; name: string; mime: string; bytes: number; source: "upload" | "image" | "photoshoot" | "reel" | "video" | "carousel" | "restyle" | "blender"; jobId: string | null; label: string | null; createdAt: string; url: string };

export type TrialReelsVariant = {
  n: number; hook: string; style: string; cuts: string; duration: number;
  status: "ready" | "approved" | "published" | "rejected" | "editing";
  day: string | null; pos: number | null; publishedAt: number | null; cover: string | null;
  views24: number | null; views48: number | null;
  stats: Partial<Record<"views" | "reach" | "likes" | "comments" | "shares" | "saved" | "follows", number>>;
  error: string | null;
};
export type TrialReelsReel = { num: number; name: string; topic: string; type: "talking" | "visual"; keyword: string | null; created: number; paused: boolean; source: string | null; variants: TrialReelsVariant[] };
export type TrialReelsAccount = { id: string; username: string | null; connected: boolean; demo: boolean };
export type TrialReelsState = {
  id: string;
  /** Every Instagram account of the app; pass an `id` as `account` to read or change that one. */
  accounts: TrialReelsAccount[];
  instagram: { username: string; connected: boolean } | null;
  metaAppId: string | null;
  webhook: { url: string; verifyToken: string };
  telegram: { bot: "apiway" | "own"; linked: boolean; code: string | null; ownBot: boolean };
  lang: string;
  enabled: boolean;
  /** The Instagram app secret of the Meta app's Instagram login product is saved (Meta may sign webhooks with it). */
  igAppSecret?: boolean;
  /** When Meta last reached the webhook: okAt — accepted; rejectedAt — refused, its signature matched no saved secret. */
  metaEvents?: { okAt?: string; rejectedAt?: string } | null;
  /** The pool holds examples; `trialReels.clearDemo()` removes them. */
  demo: boolean;
  paidPlan: boolean;
  pool: { account?: string; reels?: TrialReelsReel[]; stopped?: boolean; at?: number };
  poolUpdatedAt: string | null;
};
/** A carousel's text: `**word**` is bold on the slide. `palette` — warm, sky, mint, sun, aqua, sand or pearl. */
export type CarouselPlan = { kicker: string; handle: string; headline: string; sub: string; paragraphs: string[]; takeaway: string; sourceLabel: string | null; cta: string; palette: string; withImage: boolean };
export type ChannelPost = { id: string; status: "draft" | "previewing" | "scheduled" | "published" | "cancelled" | "failed"; origin: string | null; title: string; body: string; take: string; link: string | null; image: string | null; scheduledAt: string | null; publishedAt: string | null; createdAt: string; error: string | null };
export type ChannelFeed = { channel: { title: string | null; username: string | null; connected: boolean; feed: boolean }; posts: ChannelPost[]; nextSlots: { at: string; label: string }[]; perDay: number; counts: { ready: number; queue: number; sentWeek: number } };
export type ApiwayJob = { id: string; kind: "photoshoot" | "reel" | "video" | "carousel" | "restyle" | "blender"; status: "running" | "done" | "failed"; stage: string | null; price: number; files: ApiwayFile[]; error: string | null; createdAt: string };

export type ApiwayBrand = {
  id: string;
  name: string;
  facts: Record<string, unknown>;
  sources: Record<string, { source: string; url: string | null; at: string; owner: boolean }>;
  look: { logo: string | null; primaryColor: string | null; accentColor: string | null; headingFont: string | null; bodyFont: string | null };
  pendingProposals: number;
  missing: string[];
};

function config(): { url: string; token: string } | null {
  if (typeof window !== "undefined") throw new Error("apiway-kit/sdk is server-only.");
  const url = process.env.APIWAY_API_URL?.replace(/\/+$/, "");
  const token = process.env.APIWAY_APP_TOKEN;
  return url && token ? { url, token } : null;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const c = config();
  if (!c) throw new ApiwayError("Apiway is not connected here — it works in the preview and the published app.", "not_connected", 0);
  let res: Response;
  try {
    res = await fetch(`${c.url}/api/app-sdk/v1/${path}`, {
      method,
      headers: { Authorization: `Bearer ${c.token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      // A slow Apiway must not hold a visitor's form or a page for minutes: an agent step gets five minutes, AI and another app two, the rest 20 s.
      signal: AbortSignal.timeout(path === "ai/messages" ? 300_000 : /^(ai|apps|files)/.test(path) ? 120_000 : 20_000),
    });
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") throw new ApiwayError("Apiway did not answer in time.", "timeout", 0);
    throw new ApiwayError("Apiway is not reachable right now.", "unreachable", 0);
  }
  const json = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; details?: { reason?: string } }; message?: string; reason?: string } | null;
  // `permission_requested` (the owner was asked) is more useful to the app than a bare UNAUTHORIZED.
  if (!res.ok) throw new ApiwayError(json?.error?.message ?? json?.message ?? "Apiway refused the request.", json?.error?.details?.reason ?? json?.error?.code ?? json?.reason ?? "error", res.status);
  return json as T;
}

let scopesCache: { at: number; scopes: string[] } | null = null;

export const apiway = {
  /**
   * True when this copy runs with Apiway's key (APIWAY_APP_TOKEN + APIWAY_API_URL) — on Apiway, or on a laptop
   * whose .env.local has them. False in a bare `npm run dev` or a copy hosted elsewhere: features that need
   * Apiway then hide or fall back to the app's own tables. No network call.
   */
  connected(): boolean {
    return config() !== null;
  },

  /** True when Apiway can be reached and this capability is allowed for the app. */
  async available(scope?: ApiwayScope): Promise<boolean> {
    if (!config()) return false;
    try {
      if (!scopesCache || Date.now() - scopesCache.at > 60_000) {
        const me = await call<{ scopes: string[] }>("GET", "me");
        scopesCache = { at: Date.now(), scopes: me.scopes };
      }
      return scope ? scopesCache.scopes.includes(scope) : true;
    } catch {
      return false;
    }
  },

  /**
   * Ask the owner for one piece of their data, with one plain line on why ("to show the emails with the
   * client on the deal card"). Returns true when it is already allowed. Never throws.
   */
  async ask(scope: "email.campaign" | "ads.leads" | "mail.threads" | "tasks" | "notify" | "connectors.read" | "apps.connect" | "accounts.read" | "instagram.dm", why: string): Promise<boolean> {
    if (!config()) return false;
    const r = await call<{ granted: boolean }>("POST", "access", { scope, reason: why }).catch(() => ({ granted: false }));
    if (r.granted) scopesCache = null;
    return r.granted;
  },

  mail: {
    /** Conversations with this email in the owner's mailbox: subjects and dates, never the letters. */
    async threadsWith(email: string): Promise<MailThread[]> {
      const r = await call<{ threads: MailThread[] }>("GET", `mail/threads?email=${encodeURIComponent(email)}`);
      return r.threads;
    },
  },

  tasks: {
    /** Tasks this app created, optionally for one contact. They also show in the Apiway calendar. */
    async list(opts: { contactId?: string; includeDone?: boolean } = {}): Promise<ApiwayTask[]> {
      const q = new URLSearchParams();
      if (opts.contactId) q.set("contactId", opts.contactId);
      if (opts.includeDone) q.set("includeDone", "1");
      return (await call<{ tasks: ApiwayTask[] }>("GET", `tasks?${q}`)).tasks;
    },
    async create(input: { title: string; notes?: string; dueAt?: string | null; contact?: ContactRef | null; contactUrl?: string }): Promise<ApiwayTask> {
      return (await call<{ task: ApiwayTask }>("POST", "tasks", input)).task;
    },
    async update(id: string, patch: { title?: string; notes?: string; dueAt?: string | null; done?: boolean }): Promise<ApiwayTask> {
      return (await call<{ task: ApiwayTask }>("PATCH", `tasks/${encodeURIComponent(id)}`, patch)).task;
    },
    async remove(id: string): Promise<void> {
      await call("DELETE", `tasks/${encodeURIComponent(id)}`);
    },
  },

  /** A message to the app's owner in Telegram (a new request, a lead). */
  async notify(input: { title: string; text?: string; url?: string }): Promise<{ delivered: boolean; reason?: string }> {
    return call("POST", "notify", input);
  },

  connectors: {
    /** Services the owner connected to Apiway that this app may read (HubSpot, Pipedrive, Google Analytics…), with their reports. */
    async list(): Promise<{ id: string; title: string; reports: { id: string; summary: string; ranged: boolean }[] }[]> {
      return (await call<{ connectors: { id: string; title: string; reports: { id: string; summary: string; ranged: boolean }[] }[] }>("GET", "connectors")).connectors;
    },
    /** One report: rows and their columns. `from` / `to` as YYYY-MM-DD for ranged reports. */
    async read(input: { connector: string; report: string; from?: string; to?: string; limit?: number; account?: string }): Promise<{ columns: string[]; rows: (string | number)[][] }> {
      const r = await call<{ ok: boolean; columns?: string[]; rows?: (string | number)[][]; error?: string }>("POST", "connectors/read", input);
      if (!r.ok) throw new ApiwayError(r.error ?? "Could not read the report.", "connector", 400);
      return { columns: r.columns ?? [], rows: r.rows ?? [] };
    },
  },

  email: {
    /** One email to one person (a confirmation, a notice) from the owner's sending domain. Not for newsletters. */
    async send(input: { to: string; subject: string; html?: string; text?: string; replyTo?: string; fromName?: string }): Promise<{ messageId: string }> {
      return call("POST", "email/send", input);
    },
    /**
     * A contact into the owner's email marketing, deduped by email. `list` names the list (default "Website requests — <app name>").
     * `marketingConsent: true` (the visitor ticked "news and offers") subscribes it; false stores it
     * without ever mailing it. Free.
     */
    async subscribe(input: { email: string; name?: string; phone?: string; source?: string; list?: string; marketingConsent: boolean }): Promise<{ contactId: string; subscribed: boolean }> {
      return call("POST", "email/subscribe", input);
    },
    /**
     * A newsletter to a list this app filled with `subscribe` (default "Website requests — <app name>"), sent by
     * Apiway's email marketing from the owner's sending address: unsubscribe, bounces and the mailing address
     * are Apiway's. `html` must contain {{unsubscribe_url}}; merge tags like {{first_name|there}} work.
     * `sendAt` (ISO) schedules it; without it the letter starts within a minute. Needs the owner's yes once
     * (`ask("email.campaign", …)`). Also shows in the owner's Email Marketing → Campaigns.
     */
    async campaign(input: { subject: string; html: string; preheader?: string; fromName?: string; list?: string; sendAt?: string }): Promise<{ id: string; status: string; scheduledAt: string }> {
      return (await call<{ campaign: { id: string; status: string; scheduledAt: string } }>("POST", "email/campaigns", input)).campaign;
    },
    /** This app's lists (subscribed counts) and the newsletters sent to them, newest first, with their numbers. */
    async campaigns(): Promise<{ lists: { name: string; subscribed: number }[]; campaigns: EmailCampaignStats[] }> {
      return call("GET", "email/campaigns");
    },
  },

  /**
   * The app's leads in App Factory (⋯ → Leads): the owner sees each one as a card with a status, gets it
   * in Telegram and, when they set it, in a Google Sheet. Send every form a visitor fills in. Free.
   * `fields` — what the person filled in ({ name, phone, email, message, … }); `source` — utm_* and
   * `referrer` / `page` when you have them. `notify: false` when the app already told the owner itself.
   */
  leads: {
    async create(input: { form: string; fields: Record<string, string | number | boolean>; name?: string; source?: Partial<Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_term" | "utm_content" | "referrer" | "page", string>>; notify?: boolean }): Promise<{ id: string }> {
      return call("POST", "leads", input);
    },
  },

  sms: {
    /** One SMS; `to` in +E.164 form ("+14155550123"). */
    async send(input: { to: string; text: string }): Promise<{ segments: number }> {
      return call("POST", "sms/send", input);
    },
  },

  ai: {
    /** A text from AI for a prompt. */
    /**
     * `label` names the part of the app that asks ("reply-bot", "summary") — the owner sees AI spend per
     * label in ⋯ → AI usage. The owner may set a monthly AI limit for this app: over it the call throws
     * ApiwayError with code "app_ai_limit" — show a quiet line, do not retry.
     * `imageFileIds` — up to 4 kept pictures (apiway.files.upload) the model looks at with the prompt, e.g. a
     * screenshot the person marked up.
     * `audio` — one voice message or audio file (base64 + mime, up to 10 MB) the model hears with the prompt, e.g.
     * a Telegram voice note to turn into text.
     */
    async text(input: { prompt: string; maxTokens?: number; label?: string; imageFileIds?: string[]; audio?: { base64: string; mime: string } }): Promise<string> {
      return (await call<{ text: string }>("POST", "ai/text", input)).text;
    },
    /**
     * One step of the app's own agent on Claude: an Anthropic Messages request (`system`, `messages`, `tools`,
     * `max_tokens`, `model` — claude-opus-5-5 / claude-sonnet-5-5 / claude-haiku-5-5) and Anthropic's message back as
     * it is (`content`, `stop_reason`, `usage`). The app runs the tool loop itself and needs no key of its own.
     * Paid in the owner's credits by the tokens used; `credits` — what this step cost.
     */
    async messages<M = { content: unknown[]; stop_reason: string; usage: Record<string, number> }>(input: { messages: unknown[]; system?: unknown; tools?: unknown[]; tool_choice?: unknown; max_tokens?: number; model?: string; thinking?: unknown; output_config?: unknown; cache_control?: unknown; label?: string }): Promise<{ message: M; credits: number }> {
      return call<{ message: M; credits: number }>("POST", "ai/messages", input);
    },
    /**
     * A live voice session for the app's page (speech to speech, like ChatGPT's voice mode): call it on the SERVER and
     * hand the result to the browser. `provider: "openai"` — WebRTC: POST the page's SDP offer to `url?model=<model>`
     * with `Authorization: Bearer <token>`, events on the "oai-events" data channel; `provider: "gemini"` — open
     * `url?access_token=<token>` (a Gemini Live WebSocket) and stream the mic as PCM16 16 kHz. `instructions` — what the agent knows and how it talks; `tools` — function declarations
     * ({ name, description, parameters }) the agent may call, the page carries them out. Flat price per session.
     */
    async voice(input: { instructions: string; tools?: { name: string; description: string; parameters?: object }[]; voice?: string; label?: string }): Promise<{ provider: "openai" | "gemini"; token: string; model: string; url: string; expiresAt: string }> {
      return call<{ provider: "openai" | "gemini"; token: string; model: string; url: string; expiresAt: string }>("POST", "ai/voice", input);
    },
    /**
     * An image from AI (2K), kept for good as the app's file: `fileId` is its key, `url` a link that never expires.
     * `sourceFileId` — a kept picture to change (a product photo); `referenceFileIds` — up to 3 to follow (a style, a scene).
     */
    async image(input: {
      prompt: string;
      label?: string;
      aspectRatio?: "1:1" | "16:9" | "9:16" | "4:3" | "3:4" | "4:5" | "3:2" | "2:3";
      sourceFileId?: string;
      referenceFileIds?: string[];
    }): Promise<{ url: string; fileId: string }> {
      return call("POST", "ai/image", input);
    },
    /**
     * A product photoshoot from ONE kept photo. `style: "auto"` — up to 8 new shots (angles, close-ups, scenes,
     * light); `"white"` — up to 6 catalog shots on a pure white background. Show `price()` on the button before
     * the run; `start()` returns a job — poll `apiway.jobs.get(jobId)` every few seconds; the shots are its `files`.
     */
    photoshoot: {
      async price(input: { shots?: number; style?: "auto" | "white" } = {}): Promise<{ shots: number; style: "auto" | "white"; price: number; maxShots: number }> {
        return call("GET", `ai/photoshoot?shots=${input.shots ?? 6}&style=${input.style ?? "auto"}`);
      },
      async start(input: { fileId: string; shots?: number; style?: "auto" | "white"; aspectRatio?: "1:1" | "4:5" | "3:4" | "9:16" | "16:9"; productDescription?: string; label?: string }): Promise<{ jobId: string; price: number }> {
        return call("POST", "ai/photoshoot", input);
      },
    },
    /** A vertical Reel from 1–10 kept pictures, in order: each becomes a short clip, joined with music. A job, as above. */
    reel: {
      async price(clips: number): Promise<{ clips: number; price: number; maxClips: number }> {
        return call("GET", `ai/reel?clips=${clips}`);
      },
      async start(input: { fileIds: string[]; productDescription?: string; music?: boolean; musicTrack?: string; label?: string }): Promise<{ jobId: string; price: number }> {
        return call("POST", "ai/reel", input);
      },
    },
    /**
     * ONE clip from one kept picture and a prompt (16:9 or 9:16) — e.g. a 360° orbit of a product on a podium.
     * `model`: "kling-3" (default, 720p, 5 or 10 s), "kling-3-pro" (1080p, sharper — for a building flyover), or
     * "seedance" / "seedance-pro" (5, 10 or 15 s) — Seedance also takes `videoFileId`, a kept mp4/mov of 2–15 s whose
     * camera motion the clip follows (animate a camera over a clay model in Blender — `apiway.blender.run` — and pass
     * the render; in the prompt the picture is @image1 and the clip @video1). Ask `price()` with the same model (and the
     * reference's seconds). A job, as above; the clip is its `files[0]` (video/mp4).
     */
    video: {
      async price(seconds: 5 | 10 | 15 = 10, model: "kling-3" | "kling-3-pro" | "seedance" | "seedance-pro" = "kling-3", referenceSeconds = 0): Promise<{ seconds: number; model: string; resolution: string; price: number }> {
        return call("GET", `ai/video?seconds=${seconds}&model=${model}${referenceSeconds ? `&reference=${referenceSeconds}` : ""}`);
      },
      async start(input: { fileId: string; prompt: string; seconds?: 5 | 10 | 15; aspectRatio?: "16:9" | "9:16"; model?: "kling-3" | "kling-3-pro" | "seedance" | "seedance-pro"; videoFileId?: string; label?: string }): Promise<{ jobId: string; price: number }> {
        return call("POST", "ai/video", input);
      },
    },
    /**
     * An Instagram carousel from a news link: `draft()` reads the article and writes the slides' text (one paid call)
     * for the person to edit; `start()` draws one 8-second MP4 (1080×1350, a moving light gradient, black text) per
     * slide. A job, as above; its `files` are the slides in order.
     */
    carousel: {
      async price(slides = 7): Promise<{ draft: number; slides: number; price: number }> {
        return call("GET", `ai/carousel?slides=${slides}`);
      },
      async draft(input: { url?: string; text?: string; handle?: string; cta?: string; palette?: string; label?: string }): Promise<{ plan: CarouselPlan; caption: string; written: boolean; imageUrl: string | null; title: string | null; price: number }> {
        return call("POST", "ai/carousel", { ...input, action: "draft" });
      },
      async start(input: { plan: CarouselPlan; imageUrl?: string | null; handle?: string; cta?: string; palette?: string; label?: string }): Promise<{ jobId: string; price: number; slides: number }> {
        return call("POST", "ai/carousel", input);
      },
    },
    /**
     * Reel try-on: a kept reel (up to 60 s) + 1–10 kept photos of clothes → the same reel with the outfits swapped,
     * the sound and timing kept. The price follows the reel's length — ask `price(videoFileId)`. A job, as above.
     */
    restyle: {
      async price(videoFileId: string): Promise<{ seconds: number; price: number }> {
        return call("GET", `ai/restyle?video=${encodeURIComponent(videoFileId)}`);
      },
      async start(input: { videoFileId: string; garmentFileIds: string[]; productDescription?: string; label?: string }): Promise<{ jobId: string; price: number }> {
        return call("POST", "ai/restyle", input);
      },
    },
  },

  /**
   * The owner's Telegram channel feed: the ready posts Apiway wrote, the queue and the buttons. The owner's data —
   * the first call asks them to «Allow». Nothing goes to the channel unless the person presses a button.
   */
  channel: {
    async get(): Promise<ChannelFeed> {
      return call("GET", "channel");
    },
    async act(postId: string, action: "publish" | "queue" | "unqueue" | "remove"): Promise<{ ok: boolean; message: string }> {
      return call("POST", "channel", { postId, action });
    },
  },

  blender: {
    /**
     * Your own Python script in Blender 5.2 on Apiway's server (no window, no network): Apiway runs
     * `blender -b --factory-startup -P script.py -- <in> <out>`. The script reads `inputs` from the folder
     * `sys.argv[-2]` (by their `name`) and writes each of `outputs` into `sys.argv[-1]` — e.g. a GLB with the
     * native glTF exporter and Draco. One job at a time per app, the next waits in a queue. Billed by the job's
     * seconds (`price()` gives credits per minute); `timeoutMinutes` (default 10, up to 30) is paid up front and
     * the unused time comes back. A job, as above: poll `apiway.jobs.get(jobId)`; `stage` is "queued" or
     * "running"; the outputs are its `files` (kept for good, by `name`); a failed script's traceback is in `error`.
     */
    async run(input: { script: string; inputs?: ({ name: string; url: string } | { name: string; fileId: string })[]; outputs: string[]; timeoutMinutes?: number; label?: string }): Promise<{ jobId: string; price: number }> {
      return call("POST", "blender/jobs", input);
    },
    /**
     * A 3D model in any format → one GLB, by Apiway's own Blender script: FBX, OBJ (a .zip with its .mtl and
     * textures too), glTF, STL, PLY, USD/USDZ, Alembic, .blend, IFC (Revit, ArchiCAD), COLLADA .dae, 3DS and ~30
     * more. `file` is the source's name when the link hides it ("house.ifc"); `name` names the GLB. A job like
     * `run` (billed by its seconds): the GLB is the job's file and shows on the app's 3D models page. Formats only
     * their maker's program reads (Revit .rvt, SketchUp, Rhino, DWG, STEP) are refused with the export to use.
     */
    async convert(input: ({ url: string } | { fileId: string }) & { file?: string; name?: string }): Promise<{ jobId: string; price: number }> {
      return call("POST", "blender/jobs", { convert: input });
    },
    async price(): Promise<{ creditsPerMinute: number; maxMinutes: number; defaultMinutes: number }> {
      return call("GET", "blender/jobs");
    },
  },

  /** Long work (a photoshoot, a Reel, a video clip, a Blender job): `status` running → done | failed; `files` are what it made, kept for good. */
  jobs: {
    async get(id: string): Promise<ApiwayJob> {
      return (await call<{ job: ApiwayJob }>("GET", `jobs/${encodeURIComponent(id)}`)).job;
    },
  },

  /**
   * The app's files, kept for good: a customer's product photo and everything AI made for the app. Keep the `id`
   * (or the `url` — it never expires) in your own table. Free.
   */
  files: {
    /** A JPG / PNG / WebP up to 15 MB, or an MP4 / MOV / WebM video up to 40 MB, as base64 (a `data:` prefix is fine). */
    async upload(input: { name?: string; contentType: "image/jpeg" | "image/png" | "image/webp" | "video/mp4" | "video/quicktime" | "video/webm"; base64: string }): Promise<ApiwayFile> {
      return (await call<{ file: ApiwayFile }>("POST", "files", input)).file;
    },
    async list(opts: { source?: ApiwayFile["source"]; jobId?: string; limit?: number } = {}): Promise<ApiwayFile[]> {
      const q = new URLSearchParams();
      if (opts.source) q.set("source", opts.source);
      if (opts.jobId) q.set("job", opts.jobId);
      if (opts.limit) q.set("limit", String(opts.limit));
      return (await call<{ files: ApiwayFile[] }>("GET", `files?${q}`)).files;
    },
    async get(id: string): Promise<ApiwayFile> {
      return (await call<{ file: ApiwayFile }>("GET", `files/${encodeURIComponent(id)}`)).file;
    },
  },

  /**
   * Apiway's TEST checkout, for a SaaS whose owner has not connected Stripe yet: a payment page on Apiway in test
   * mode — no card is charged, no money moves. app-billing uses it by itself (docs/modules/app-billing.md).
   */
  billing: {
    async testCheckout(input: { accountId: string; planId: string; planName: string; amount: number; currency: string; interval: "month" | "year"; returnUrl: string }): Promise<{ id: string; url: string }> {
      return call("POST", "billing/test-checkout", input);
    },
    async testPayment(id: string): Promise<{ id: string; status: "pending" | "paid"; accountId: string; planId: string; interval: "month" | "year" }> {
      return call("GET", `billing/test-checkout/${encodeURIComponent(id)}`);
    },
  },

  /**
   * The owner's other Apiway apps — only the ones the person asked to connect (scope apps.connect).
   * Nothing goes app → app directly: Apiway checks both apps are the owner's and forwards.
   */
  apps: {
    async list(): Promise<{ slug: string; name: string; url: string; published: boolean }[]> {
      return (await call<{ apps: { slug: string; name: string; url: string; published: boolean }[] }>("GET", "apps")).apps;
    },
    /** Calls the other app's `/public/api<path>` and returns its answer. */
    async call<T = unknown>(app: string, input: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; path: string; body?: unknown }): Promise<{ status: number; data: T }> {
      return call("POST", "apps/call", { app, ...input });
    },
    /** Get the other app's `event` at this app's `/webhooks/apiway`. */
    async subscribe(app: string, event: string): Promise<void> {
      await call("POST", "apps/subscribe", { app, event });
    },
    async unsubscribe(app: string, event: string): Promise<void> {
      await call("DELETE", "apps/subscribe", { app, event });
    },
    /**
     * Who is calling: pass the request that reached `/public/api/*` or `/webhooks/apiway`. Null when the
     * call did not come through Apiway from one of the owner's apps — answer 401 then.
     */
    async caller(request: Request): Promise<{ slug: string; name: string } | null> {
      const token = request.headers.get("x-apiway-caller");
      if (!token) return null;
      const r = await call<{ caller: { slug: string; name: string } }>("POST", "apps/verify", { token }).catch(() => null);
      return r?.caller ?? null;
    },
  },

  /**
   * Instagram Direct through Apiway's gateway — no Meta app of your own. The owner binds one of their
   * Instagram accounts to this app in App Factory; its DMs arrive at `/webhooks/instagram` (check them
   * with `apiway.fromApiway(request, "instagram")`). Meta's rules: you may answer only someone who wrote
   * to the app within the last 24 hours, one person per call — no lists, no broadcasts.
   */
  instagram: {
    /** Which account is bound, if any. */
    async status(): Promise<{ connected: boolean; username: string | null }> {
      return call("GET", "instagram");
    },
    /** A reply to `to` (the `from.id` of a DM). Up to 3 buttons: a link (https) or a payload that comes back as a message. */
    async send(input: { to: string; text: string; buttons?: { title: string; url?: string; payload?: string }[] }): Promise<{ sent: true }> {
      return call("POST", "instagram/send", input);
    },
    /**
     * Answer one comment (event "comment" at /webhooks/instagram, `comment.id`): `text` privately in Direct — once per
     * comment, within 7 days (Meta's rule) — and/or `publicText` under the comment. Up to 3 buttons on the private one.
     * When the person answers the private message, it comes as an ordinary DM event.
     */
    async commentReply(input: { commentId: string; text?: string; publicText?: string; buttons?: { title: string; url?: string; payload?: string }[] }): Promise<{ sent: true; private: boolean; public: boolean }> {
      return call("POST", "instagram/comment-reply", input);
    },
  },

  /**
   * Trial Reels: Apiway's service turns a raw video sent into the owner's Telegram group into up to six edited
   * variants and publishes them as Instagram trial reels on a schedule, each with its Comment → DM automation.
   * Instagram works through the owner's OWN Meta app: the app collects its keys here and shows the webhook to paste
   * into Meta. The work is paid per video from the owner's credits (cost × 2) and needs a paid Apiway plan.
   * `pool.reels[].variants[].cover` and `pool.reels[].source` are links valid for six hours — ask again to refresh.
   */
  trialReels: {
    /** One account's state (`account` — an id from `accounts`; without it, the first account). */
    async get(account?: string): Promise<TrialReelsState> {
      return call("GET", `trial-reels${account ? `?account=${encodeURIComponent(account)}` : ""}`);
    },
    /** Saves what the owner pasted for one account. Only the fields given change; secrets never come back. */
    async connect(input: { account?: string; metaAppId?: string; appSecret?: string; igAppSecret?: string; igToken?: string; bot?: "apiway" | "own"; botToken?: string; lang?: string }): Promise<TrialReelsState> {
      return call("POST", "trial-reels", input);
    },
    /** A new empty account to connect; returns its state (its id, link code and webhook). */
    async addAccount(): Promise<TrialReelsState> {
      return call("POST", "trial-reels", { action: "addAccount" });
    },
    /** Removes the example reels and the example connection; the app then starts empty. */
    async clearDemo(): Promise<TrialReelsState> {
      return call("POST", "trial-reels", { action: "clearDemo" });
    },
  },

  /**
   * True when a request to `/webhooks/instagram`, `/webhooks/telegram` or `/webhooks/leads` came from Apiway (the
   * Instagram gateway, the Apiway test bot, Lead Transfer). Checked locally against a secret derived from this app's key.
   */
  fromApiway(request: Request, channel: "instagram" | "telegram" | "leads"): boolean {
    const token = process.env.APIWAY_APP_TOKEN;
    const header = request.headers.get(channel === "telegram" ? "x-telegram-bot-api-secret-token" : "x-apiway-channel-secret");
    if (!token || !header) return false;
    const want = Buffer.from(createHash("sha256").update(`apiway-channel:${channel}:${token}`).digest("hex").slice(0, 48));
    const got = Buffer.from(header);
    return want.length === got.length && timingSafeEqual(want, got);
  },

  /** Tell Apiway something happened here ("deal.won"); the owner's apps that subscribed receive it. */
  async emit(event: string, data: unknown): Promise<{ delivered: number; failed: number }> {
    if (!config()) return { delivered: 0, failed: 0 };
    return call<{ delivered: number; failed: number }>("POST", "events", { event, data }).catch(() => ({ delivered: 0, failed: 0 }));
  },

  /** Companies and people Apiway found in the owner's mail (Auto-CRM), to start with real clients. */
  async accounts(limit = 50): Promise<{ id: string; name: string; domain: string; lastContactAt: string | null; threads: number; people: { name: string; email: string }[] }[]> {
    return (await call<{ accounts: { id: string; name: string; domain: string; lastContactAt: string | null; threads: number; people: { name: string; email: string }[] }[] }>("GET", `accounts?limit=${limit}`)).accounts;
  },

  /**
   * The company brand this app was made for — the business facts the owner gave Apiway or that were read
   * from their own site, Telegram and maps: `facts` (name, what_we_do, country, city, services, faq, usp,
   * platforms, support_phone, voice, requisites, rating…), `sources` (where each fact came from; `owner:
   * true` = the owner's own words) and `missing`. Build texts from these instead of inventing them.
   * `apiway.brand.suggest(field, value)` queues a new fact for the owner's yes in Company Branding.
   */
  brand: Object.assign(
    async (fields?: string[]): Promise<ApiwayBrand | null> => {
      const r = await call<{ brand: ApiwayBrand | null }>("GET", `brand${fields?.length ? `?fields=${encodeURIComponent(fields.join(","))}` : ""}`);
      return r.brand;
    },
    {
      /** A fact the app learned (a new FAQ from a client's question, a service). Nothing changes until the owner accepts it. */
      async suggest(field: string, value: unknown, sourceUrl?: string): Promise<{ queued: boolean }> {
        return call("POST", "brand/suggest", { field, value, sourceUrl });
      },
    },
  ),

  maps: {
    /**
     * Apiway's Google Maps Platform key for Photorealistic 3D Tiles / Map Tiles API in the browser. Google
     * restricts it to `*.apiway.app` (and localhost), so the server may pass it to the page. Free for now.
     */
    async key(): Promise<string> {
      return (await call<{ key: string }>("GET", "maps")).key;
    },
  },

  /** Sends an error to the owner's "Fix" list in Apiway. Never throws — safe in any catch. */
  async reportError(error: unknown, ctx: { path?: string } = {}): Promise<void> {
    if (!config()) return;
    const e = error instanceof Error ? error : new Error(String(error));
    await call("POST", "errors", {
      message: e.message,
      stack: e.stack ?? "",
      path: ctx.path ?? "",
      slot: process.env.APIWAY_SLOT === "published" ? "published" : "preview",
    }).catch(() => {});
  },
};
