/**
 * An Apiway app runs twice: the PREVIEW (what the agent just built, only the owner sees it) and the
 * PUBLISHED app (what people use). They share one database. Anything that runs by itself — a bot,
 * a timer, a queue — must run only in the published one, or two copies fight over the same work.
 */
export function isPreview(): boolean {
  return process.env.APIWAY_SLOT === "preview";
}

/** True in the published app and in `npm run dev` on a laptop. */
export function runsBackgroundWork(): boolean {
  return process.env.APIWAY_SLOT !== "preview";
}
