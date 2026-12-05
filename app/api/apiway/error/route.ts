/** A browser error, passed on to Apiway's errors panel (the SDK is server-only, so the browser comes here). */
import { apiway } from "@/apiway-kit/sdk";

/** Anyone on the internet can call this address: only this app's own pages may, and only a few times a minute. */
const sent: number[] = [];

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const own = site ? site === "same-origin" : !origin || new URL(origin).host === host;
  if (!own || !/^application\/json/i.test(request.headers.get("content-type") ?? "")) return Response.json({ ok: false }, { status: 403 });
  const now = Date.now();
  while (sent.length && now - sent[0] > 60_000) sent.shift();
  if (sent.length >= 10) return Response.json({ ok: true });
  sent.push(now);

  const body = (await request.json().catch(() => ({}))) as { message?: unknown; stack?: unknown; path?: unknown };
  const error = new Error(typeof body.message === "string" ? body.message.slice(0, 1000) : "Browser error");
  error.stack = typeof body.stack === "string" ? body.stack.slice(0, 4000) : "";
  await apiway.reportError(error, { path: typeof body.path === "string" ? body.path.slice(0, 300) : "" });
  return Response.json({ ok: true });
}
