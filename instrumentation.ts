/** Runs once when the server starts: bring the database schema up to date. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { migrate } = await import("./lib/migrate");
  await migrate();
}

/**
 * Every server error (a page, a route, a server action) goes to Apiway: the owner sees it with a "Fix"
 * button that hands it to their agent. Never throws and never slows the answer down.
 */
export async function onRequestError(error: unknown, request: { path: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { apiway } = await import("./apiway-kit/sdk");
  await apiway.reportError(error, { path: request.path });
}
