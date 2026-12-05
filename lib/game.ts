// The game's server side: runs, scores, the leaderboard, the owner's knobs and the numbers for the admin page.
import { GAME } from "@/game/config";

import { one, query } from "./db";

export type Tuning = { speed: number; difficulty: number };
const TUNING_KEY = "game.tuning";
const clampKnob = (n: unknown) => Math.min(3, Math.max(0.3, Number(n) || 1));

export async function getTuning(): Promise<Tuning> {
  const row = await one<{ value: Partial<Tuning> }>("select value from app_settings where key = $1", [TUNING_KEY]);
  return { speed: clampKnob(row?.value.speed ?? 1), difficulty: clampKnob(row?.value.difficulty ?? 1) };
}

export async function setTuning(t: Tuning): Promise<void> {
  await query(
    `insert into app_settings (key, value) values ($1, $2::jsonb)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [TUNING_KEY, JSON.stringify({ speed: clampKnob(t.speed), difficulty: clampKnob(t.difficulty) })],
  );
}

const guestOk = (id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9-]{8,64}$/.test(id);

export async function startRun(guestId: unknown): Promise<string | null> {
  if (!guestOk(guestId)) return null;
  await query(
    `insert into game_players (guest_id) values ($1)
     on conflict (guest_id) do update set last_seen_at = now()`,
    [guestId],
  );
  // Runs older than a day are only clutter.
  await query("delete from game_runs where started_at < now() - interval '1 day'");
  return (await one<{ id: string }>("insert into game_runs (guest_id) values ($1) returning id", [guestId]))?.id ?? null;
}

/**
 * A score is kept only for a run this server started, once, and only if it was possible in the time the run
 * lasted (GAME.maxScorePerSecond). The client's clock and the client's numbers are never trusted.
 */
export async function submitScore(input: { runId: unknown; guestId: unknown; nickname: unknown; score: unknown }): Promise<"ok" | "refused"> {
  const score = Math.floor(Number(input.score));
  if (!guestOk(input.guestId) || typeof input.runId !== "string" || !Number.isFinite(score) || score < 0) return "refused";
  const run = await one<{ ms: number }>(
    `update game_runs set finished = true
     where id::text = $1 and guest_id = $2 and not finished and started_at > now() - interval '3 hours'
     returning (extract(epoch from now() - started_at) * 1000)::int as ms`,
    [input.runId, input.guestId],
  );
  if (!run) return "refused";
  if (score > (run.ms / 1000) * GAME.maxScorePerSecond + 50) return "refused";
  const nick = typeof input.nickname === "string" ? input.nickname.trim().slice(0, 20) : "";
  const player = await one<{ blocked: boolean }>(
    `update game_players set games = games + 1, best = greatest(best, $2), last_seen_at = now(),
       nickname = case when $3 <> '' then $3 else nickname end
     where guest_id = $1 returning blocked`,
    [input.guestId, score, nick],
  );
  if (player?.blocked) return "refused";
  await query("insert into game_scores (guest_id, nickname, score, duration_ms) values ($1, $2, $3, $4)", [input.guestId, nick, score, run.ms]);
  return "ok";
}

export type Row = { nickname: string; score: number; me: boolean };

/** The best score of each player, top 50. A player without a nickname shows as «Player 1234». */
export async function leaderboard(me?: string): Promise<Row[]> {
  const rows = await query<{ guest_id: string; nickname: string; score: number }>(
    `select distinct on (s.guest_id) s.guest_id, coalesce(nullif(p.nickname, ''), s.nickname) as nickname, s.score
     from game_scores s join game_players p on p.guest_id = s.guest_id
     where not s.removed and not p.blocked
     order by s.guest_id, s.score desc`,
  );
  return rows
    .sort((a, b) => b.score - a.score)
    .slice(0, 50)
    .map((r) => ({ nickname: r.nickname || `Player ${r.guest_id.replace(/\D/g, "").slice(0, 4) || "?"}`, score: r.score, me: r.guest_id === me }));
}

export type Stats = { players: number; newToday: number; active24h: number; returning: number; games: number; avgSeconds: number };

export async function stats(): Promise<Stats> {
  const s = await one<Stats>(
    `select
       (select count(*) from game_players)::int as players,
       (select count(*) from game_players where created_at > now() - interval '1 day')::int as "newToday",
       (select count(*) from game_players where last_seen_at > now() - interval '1 day')::int as "active24h",
       (select count(*) from (select guest_id from game_scores group by guest_id having count(distinct created_at::date) > 1) r)::int as returning,
       (select count(*) from game_scores)::int as games,
       coalesce((select round(avg(duration_ms) / 1000) from game_scores), 0)::int as "avgSeconds"`,
  );
  return s ?? { players: 0, newToday: 0, active24h: 0, returning: 0, games: 0, avgSeconds: 0 };
}

export type Player = { guest_id: string; nickname: string; games: number; best: number; blocked: boolean; created_at: string; last_seen_at: string };

export async function players(): Promise<Player[]> {
  return query<Player>("select guest_id, nickname, games, best, blocked, created_at::text, last_seen_at::text from game_players order by last_seen_at desc limit 300");
}

export type ScoreRow = { id: number; nickname: string; score: number; duration_ms: number; created_at: string; guest_id: string };

export async function recentScores(): Promise<ScoreRow[]> {
  return query<ScoreRow>("select id, nickname, score, duration_ms, created_at::text, guest_id from game_scores where not removed order by score desc limit 100");
}
