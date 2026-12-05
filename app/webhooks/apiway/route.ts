/**
 * /webhooks/apiway — events from the owner's other Apiway apps this app subscribed to. Apiway signs
 * each delivery; anything that does not check out is refused. What happens on an event is decided by
 * the integrations the person set up (the integrations module), or by `onAppEvent` handlers.
 */
import { NextResponse } from "next/server";

import { apiway } from "@/apiway-kit/sdk";
import { handleAppEvent } from "@/lib/app-events";
import "@/lib/public-api.setup";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const caller = await apiway.apps.caller(request).catch(() => null);
  if (!caller) return NextResponse.json({ error: "Not from one of the owner's apps." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { event?: unknown; data?: unknown } | null;
  if (!body || typeof body.event !== "string") return NextResponse.json({ error: "No event" }, { status: 400 });
  await handleAppEvent({ app: caller.slug, appName: caller.name, event: body.event, data: body.data });
  return NextResponse.json({ ok: true });
}
