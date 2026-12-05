import { startRun } from "@/lib/game";

/** A run starts: the server notes the time (anti-cheat). Open to every player — no sign-in. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { guestId?: unknown };
  const runId = await startRun(body.guestId);
  return runId ? Response.json({ runId }) : Response.json({ error: "bad guest" }, { status: 400 });
}
