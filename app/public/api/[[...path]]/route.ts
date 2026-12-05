/**
 * /public/api — this app's API for the owner's other Apiway apps (lib/public-api.ts).
 *   GET  /public/api                 → what this app offers (resources, events, actions)
 *   GET  /public/api/<resource>      → list      GET   /public/api/<resource>/<id> → one
 *   POST /public/api/<resource>      → create    PATCH /public/api/<resource>/<id> → update
 * Open at the gate, so every call is checked here: it must come through Apiway from one of the
 * owner's apps (the `x-apiway-caller` header), otherwise 401.
 */
import { NextResponse } from "next/server";

import { apiway } from "@/apiway-kit/sdk";
import { describeApi, resource } from "@/lib/public-api";
import "@/lib/public-api.setup";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path?: string[] }> };

async function guard(request: Request): Promise<Response | null> {
  const caller = await apiway.apps.caller(request).catch(() => null);
  return caller ? null : NextResponse.json({ error: "Only the owner's Apiway apps may call this, through Apiway." }, { status: 401 });
}

function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function GET(request: Request, { params }: Ctx) {
  const denied = await guard(request);
  if (denied) return denied;
  const [name, id] = (await params).path ?? [];
  if (!name) return NextResponse.json(describeApi());
  const r = resource(name);
  if (!r) return notFound();
  if (id) {
    if (!r.get) return notFound();
    const one = await r.get(id);
    return one ? NextResponse.json(one) : notFound();
  }
  if (!r.list) return notFound();
  return NextResponse.json({ items: await r.list(new URL(request.url).searchParams) });
}

export async function POST(request: Request, { params }: Ctx) {
  const denied = await guard(request);
  if (denied) return denied;
  const [name, id] = (await params).path ?? [];
  const r = name ? resource(name) : undefined;
  if (!r?.create || id) return notFound();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return NextResponse.json(await r.create(body), { status: 201 });
}

export async function PATCH(request: Request, { params }: Ctx) {
  const denied = await guard(request);
  if (denied) return denied;
  const [name, id] = (await params).path ?? [];
  const r = name ? resource(name) : undefined;
  if (!r?.update || !id) return notFound();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const updated = await r.update(id, body);
  return updated ? NextResponse.json(updated) : notFound();
}
