// The player is a guest from the first second: an invisible id in the browser, no e-mail, no password.
// Best score lives in the browser and on the server; the server checks every score against the time it saw
// the run start (game/config.ts maxScorePerSecond) — a score typed into the console is refused.

const GUEST_KEY = "game.guest";
const NICK_KEY = "game.nickname";
const BEST_KEY = "game.best";

function store(key: string, value?: string): string | null {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function guestId(): string {
  let id = store(GUEST_KEY);
  if (!id) id = store(GUEST_KEY, crypto.randomUUID()) ?? "anon";
  return id;
}

export const nickname = (): string => store(NICK_KEY) ?? "";
export const setNickname = (name: string): void => void store(NICK_KEY, name.trim().slice(0, 20));
export const localBest = (): number => Number(store(BEST_KEY) ?? 0) || 0;

let runId: string | null = null;

/** Called when a run starts: the server notes the time. */
export async function startRun(): Promise<void> {
  runId = null;
  try {
    const r = await fetch("/api/game/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ guestId: guestId() }) });
    if (r.ok) runId = ((await r.json()) as { runId: string }).runId;
  } catch {
    /* offline: the score stays local */
  }
}

/** Called at game over. Returns the best score (local and server, whichever is higher). */
export async function finishRun(score: number): Promise<{ best: number; newBest: boolean }> {
  const prev = localBest();
  const newBest = score > prev;
  if (newBest) store(BEST_KEY, String(score));
  if (runId) {
    const id = runId;
    runId = null;
    try {
      await fetch("/api/game/scores", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ runId: id, guestId: guestId(), nickname: nickname(), score }),
      });
    } catch {
      /* offline */
    }
  }
  return { best: Math.max(prev, score), newBest: newBest && score > 0 };
}

export type Row = { nickname: string; score: number; me: boolean };

export async function topScores(): Promise<Row[]> {
  try {
    const r = await fetch(`/api/game/scores?guestId=${encodeURIComponent(guestId())}`, { cache: "no-store" });
    return r.ok ? ((await r.json()) as { rows: Row[] }).rows : [];
  } catch {
    return [];
  }
}

/** The owner's knobs from the admin page (speed, difficulty), multiplied into the play scene. */
export type Tuning = { speed: number; difficulty: number };
let tuning: Tuning = { speed: 1, difficulty: 1 };
export const getTuning = (): Tuning => tuning;

export async function loadTuning(): Promise<void> {
  try {
    const r = await fetch("/api/game/scores?tuning=1", { cache: "no-store" });
    if (r.ok) tuning = { ...tuning, ...((await r.json()) as { tuning: Partial<Tuning> }).tuning };
  } catch {
    /* defaults */
  }
}
