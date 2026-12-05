import { headers } from "next/headers";

import { query } from "./db";

export type Viewer = { id: string; email: string };

/**
 * Who is looking at the app. Apiway signs the person in before the request reaches the app and
 * passes who they are in headers. Null on open paths (/webhooks, /public) and in `npm run dev`.
 */
export async function viewer(): Promise<Viewer | null> {
  const h = await headers();
  const id = h.get("x-apiway-user-id");
  return id ? { id, email: h.get("x-apiway-user-email") ?? "" } : null;
}

/**
 * Call first in every server action that changes data. Server actions are public HTTP endpoints:
 * Next lets any page — the open /public/* ones included — call any action by its id. On Apiway
 * (APIWAY_ENV is set) the gate passes who is calling; in a bare `npm run dev` there is no gate and
 * no viewer, so the check steps aside.
 */
export async function requireViewer(): Promise<Viewer | null> {
  const who = await viewer();
  if (!who && process.env.APIWAY_ENV) throw new Error("Sign in to Apiway to change this app.");
  return who;
}

/**
 * Like requireViewer, for what only the app's OWNER may do: links with the owner's other apps,
 * removing data imported from the owner's mail. A published app can be open to a whole team or to
 * anyone with the link, and every one of them is a viewer. Apiway passes the owner in APIWAY_OWNER_ID.
 */
export async function requireOwner(): Promise<Viewer | null> {
  const who = await requireViewer();
  const owner = process.env.APIWAY_OWNER_ID;
  if (owner && who?.id !== owner) throw new Error("Only the owner of this app can change this.");
  return who;
}

/** Remembers the viewer in `app_users` (at most every 10 minutes) — the list of people to assign. */
export async function rememberViewer(v: Viewer | null): Promise<void> {
  if (!v) return;
  try {
    await query(
      `insert into app_users (id, email) values ($1, $2)
       on conflict (id) do update set email = excluded.email, last_seen_at = now()
       where app_users.last_seen_at < now() - interval '10 minutes'`,
      [v.id, v.email],
    );
  } catch {
    // Never block a page on this.
  }
}

/** Everyone who has opened the app, most recent first. */
export async function listPeople(): Promise<Viewer[]> {
  return query<Viewer>("select id, email from app_users order by last_seen_at desc limit 200");
}
