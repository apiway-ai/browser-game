/**
 * What this app does when another of the owner's apps sends an event. Two ways, both run:
 *   – `onAppEvent(app, event, handler)` in code — for a link the agent wired by hand;
 *   – the integrations the person set up in the wizard (integrations module) — it registers itself
 *     here through `setIntegrationRunner`.
 */
type AppEventInput = { app: string; appName: string; event: string; data: unknown };
type Handler = (data: unknown, from: { app: string; appName: string; event: string }) => Promise<void>;

const g = globalThis as unknown as { __appEvents?: { handlers: { app: string; event: string; run: Handler }[]; runner: ((e: AppEventInput) => Promise<void>) | null } };
const state = (g.__appEvents ??= { handlers: [], runner: null });

/** `app` / `event` may be "*" — any app, any event (the automations module listens that way). */
export function onAppEvent(app: string, event: string, run: Handler): void {
  state.handlers.push({ app, event, run });
}

export function setIntegrationRunner(runner: (e: AppEventInput) => Promise<void>): void {
  state.runner = runner;
}

export async function handleAppEvent(e: AppEventInput): Promise<void> {
  for (const h of state.handlers.filter((x) => (x.app === e.app || x.app === "*") && (x.event === e.event || x.event === "*"))) {
    await h.run(e.data, { app: e.app, appName: e.appName, event: e.event }).catch((err) => console.error("[app-events]", err));
  }
  if (state.runner) await state.runner(e).catch((err) => console.error("[integrations]", err));
}
