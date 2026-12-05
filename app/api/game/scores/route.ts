import { getTuning, leaderboard, submitScore } from "@/lib/game";

/** The leaderboard (or, with ?tuning=1, the owner's knobs). Open to every player. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("tuning")) return Response.json({ tuning: await getTuning() });
  return Response.json({ rows: await leaderboard(url.searchParams.get("guestId") ?? undefined) });
}

/** A finished run's score. Refused silently when it could not be real — the player's game goes on. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await submitScore({ runId: body.runId, guestId: body.guestId, nickname: body.nickname, score: body.score });
  return Response.json({ result });
}
