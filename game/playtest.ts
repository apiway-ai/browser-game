// The robot playtester, for any game (2D or 3D): open the preview with `?playtest=1` (or `?playtest=90` for 90
// seconds) and a bot plays the game by itself — starts it, plays, loses, starts again — while this file watches for
// what a person would call a bug: script errors, a low or falling frame rate, the player or an enemy stuck, falling
// through the floor, a value gone NaN, a first loss in the first seconds, a game that never ends a wave, a score that
// never moves. At the end it shows a report in plain words and puts it on `window.__playtest`.
//
// A game plugs in with three functions (the 3D base does it in genres/fps.ts; a 2D scene does the same):
//   start()   — press «Play» (or «Play again»);
//   bot(dt)   — one frame of the bot's hands: move, aim, shoot, jump — like a new player who tries;
//   state()   — what the game shows now: the screen, the score, the player, the enemies.

export type Vec = { x: number; y: number; z?: number };
export type PlayState = {
  screen: string; // "menu" | "play" | "paused" | "over" | …
  score: number;
  player?: Vec;
  /** The bot asked the player to move this frame (to tell «stuck» from «standing»). */
  tryingToMove?: boolean;
  /** `moving: false` = this enemy is meant to stand (a strategy's swarm waiting for its wave); not reported as stuck. */
  enemies?: { id: string | number; pos: Vec; dist?: number; moving?: boolean }[];
  /** Any progress counter: wave, level, round. */
  stage?: number;
};
export type PlaytestHooks = { start(): void; bot(dt: number): void; state(): PlayState };
export type PlaytestReport = {
  seconds: number;
  fps: { avg: number; min: number };
  runs: number;
  firstLossAt: number | null;
  bestScore: number;
  maxStage: number;
  errors: string[];
  issues: string[];
};

export function wantsPlaytest(): number {
  if (typeof location === "undefined") return 0;
  const v = new URLSearchParams(location.search).get("playtest");
  return v === null ? 0 : Number(v) > 5 ? Number(v) : 75;
}

export function runPlaytest(hooks: PlaytestHooks, seconds = wantsPlaytest() || 75): void {
  const errors: string[] = [];
  const add = (m: string) => errors.length < 20 && !errors.includes(m) && errors.push(m);
  window.addEventListener("error", (e) => add(`${e.message} (${e.filename?.split("/").pop()}:${e.lineno})`));
  window.addEventListener("unhandledrejection", (e) => add(`Unhandled promise: ${String((e as PromiseRejectionEvent).reason).slice(0, 200)}`));
  const origError = console.error.bind(console);
  console.error = (...a: unknown[]) => {
    add(a.map(String).join(" ").slice(0, 200));
    origError(...a);
  };

  const issues = new Set<string>();
  const frameTimes: number[] = [];
  let last = performance.now();
  const t0 = last;
  let runs = 0;
  let runStart = 0;
  let firstLossAt: number | null = null;
  let bestScore = 0;
  let maxStage = 0;
  let lastScreen = "";
  let everPlayed = false;
  let played = 0;
  let restarting = false;
  let stuckFor = 0;
  let lastPos: Vec | null = null;
  let scoreChangedAt = 0;
  let lastScore = 0;
  let stageAt = 0;
  let lastStage = 0;
  const enemySeen = new Map<string | number, { pos: Vec; since: number }>();

  const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
  const bad = (v: Vec) => [v.x, v.y, v.z ?? 0].some((n) => !Number.isFinite(n));

  const frame = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    frameTimes.push(dt);
    const s = hooks.state();

    if (s.screen === "play") everPlayed = true;
    // Restart only after a real end (a game still loading its first round also shows its menu).
    if (everPlayed && !restarting && s.screen !== "play" && s.screen !== lastScreen && (s.screen === "menu" || s.screen === "over")) {
      restarting = true;
      if (s.screen === "over" && lastScreen === "play") {
        const lived = t - runStart;
        if (firstLossAt === null) firstLossAt = lived;
        if (lived < 15) issues.add(`The bot lost after ${lived.toFixed(1)} s — a new player must survive at least ~20 s (slower, fewer or weaker enemies at the start).`);
      }
      window.setTimeout(() => {
        restarting = false;
        runs++;
        runStart = (performance.now() - t0) / 1000;
        scoreChangedAt = runStart;
        stageAt = runStart;
        hooks.start();
      }, 800);
    }
    if (s.screen === "paused") hooks.start();
    lastScreen = s.screen;

    if (s.screen === "play") {
      hooks.bot(dt);
      played += dt;
      bestScore = Math.max(bestScore, s.score);
      if (s.score !== lastScore) scoreChangedAt = t;
      lastScore = s.score;
      if ((s.stage ?? 0) !== lastStage) stageAt = t;
      lastStage = s.stage ?? 0;
      maxStage = Math.max(maxStage, s.stage ?? 0);
      if (t - scoreChangedAt > 45) issues.add("The score did not change for 45 s of play: enemies do not come, cannot be hit, or the goal is unreachable.");
      if (t - stageAt > 120) issues.add("The same wave / level for 2 minutes: the next one does not start (an enemy stuck out of reach, or the end condition never fires).");
      if (s.player) {
        if (bad(s.player)) issues.add("The player's position became NaN — a division by zero or a bad normalise in the movement.");
        if (s.player.y < -2) issues.add("The player fell through the floor.");
        if (s.tryingToMove && lastPos && dist(s.player, lastPos) < 0.002 * 60 * dt) stuckFor += dt;
        else stuckFor = 0;
        if (stuckFor > 4) issues.add("The player stops moving while keys are held (stuck in a wall or a prop) — check the colliders near the spawn and the corridors.");
        lastPos = { ...s.player };
      }
      for (const e of s.enemies ?? []) {
        if (bad(e.pos)) issues.add("An enemy's position became NaN.");
        if (e.pos.y < -2) issues.add("An enemy fell through the floor.");
        const seen = enemySeen.get(e.id);
        if (!seen || dist(seen.pos, e.pos) > 0.3) enemySeen.set(e.id, { pos: { ...e.pos }, since: t });
        else if (e.moving !== false && t - seen.since > 12 && (e.dist ?? 99) > 8) issues.add("An enemy stands still far from the player for 12 s — stuck on a wall or a prop (enemies need a way around cover).");
      }
    }

    if (t < seconds) requestAnimationFrame(frame);
    else finish(t);
  };

  const finish = (t: number) => {
    const sorted = [...frameTimes].sort((a, b) => b - a);
    const avg = Math.round(frameTimes.length / frameTimes.reduce((a, b) => a + b, 0));
    const min = Math.round(1 / (sorted[Math.floor(sorted.length * 0.01)] || 1));
    if (avg < 50) issues.add(`Frame rate ${avg} fps on average — it must hold ~60: fewer lights with shadows, smaller textures, fewer draw calls.`);
    else if (min < 30) issues.add(`Frame rate drops to ${min} fps at moments (explosions, many enemies): look for objects created every frame and never removed.`);
    if (errors.length) issues.add(`${errors.length} script error(s) during play — see «errors».`);
    // 2026-11-20 (factoryaudit): a bare «never scored a point» was reported 21 times on one game and no agent could tell
    // whether the bot never got into a round or played and missed — say which.
    if (!everPlayed) issues.add('The bot never got into a round: after start() the screen never became "play" — start() must press Play, and state().screen must say "play" while a round runs.');
    else if (bestScore === 0) issues.add(`The bot played ${Math.round(played)} s and never scored a point: state().score does not follow the score on screen, or bot(dt) never reaches what scores (aim it at the nearest target).`);
    const report: PlaytestReport = { seconds: Math.round(t), fps: { avg, min }, runs, firstLossAt, bestScore, maxStage, errors, issues: [...issues] };
    (window as unknown as { __playtest: PlaytestReport }).__playtest = report;
    show(report);
  };

  window.setTimeout(() => {
    runs = 1;
    runStart = (performance.now() - t0) / 1000;
    hooks.start();
    requestAnimationFrame(frame);
  }, 2500);
}

function show(r: PlaytestReport): void {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:60;overflow:auto;background:#000d;color:#fff;font:15px/1.5 system-ui;padding:24px";
  const li = (a: string[]) => (a.length ? `<ol>${a.map((x) => `<li>${x.replace(/</g, "&lt;")}</li>`).join("")}</ol>` : "<p>None.</p>");
  box.innerHTML = `<h2 style="margin:0 0 8px">Playtest · ${r.seconds} s · ${r.runs} run(s)</h2>
    <p>FPS ${r.fps.avg} avg / ${r.fps.min} min · best score ${r.bestScore} · max stage ${r.maxStage} · first loss ${r.firstLossAt === null ? "—" : r.firstLossAt.toFixed(1) + " s"}</p>
    <h3>Issues</h3>${li(r.issues)}<h3>Errors</h3>${li(r.errors)}`;
  document.body.appendChild(box);
}
