/**
 * This app's API for the owner's OTHER Apiway apps — and the events it sends them.
 *
 * Every app has it from its first version, so any other app of the same person can be connected
 * later without rebuilding this one. Calls come through Apiway only (`/public/api/*` checks the
 * `x-apiway-caller` header with Apiway), so no key ever leaves this app.
 *
 *   Resources — what another app may read or create here:
 *     registerResource({ name: "deals", label: "Deals", list, get, create, update, fields: [...] })
 *   Events — what happens here that another app may want to know:
 *     registerEvent({ name: "deal.won", label: "A deal is won", fields: [...] });  await emit("deal.won", deal)
 *   Actions — what this app can DO when an event comes from another app (the integrations wizard):
 *     registerAction({ name: "create-contact", label: "Create a client", fields: [...], run })
 *
 * Register in `lib/public-api.setup.ts` (imported once by the routes). GET /public/api describes all
 * of it, so another app's agent can connect without reading this code.
 */
import { apiway } from "@/apiway-kit/sdk";

export type ApiField = { name: string; label: string; type?: "text" | "number" | "date" | "email" | "phone" | "boolean" };

export type Resource = {
  name: string;
  label: string;
  fields: ApiField[];
  list?: (q: URLSearchParams) => Promise<unknown[]>;
  get?: (id: string) => Promise<unknown | null>;
  create?: (body: Record<string, unknown>) => Promise<unknown>;
  update?: (id: string, body: Record<string, unknown>) => Promise<unknown | null>;
};

export type AppEvent = { name: string; label: string; fields: ApiField[] };

export type Action = {
  name: string;
  label: string;
  fields: ApiField[];
  run: (input: Record<string, unknown>, from: { app: string; event: string }) => Promise<void>;
};

const g = globalThis as unknown as { __publicApi?: { resources: Map<string, Resource>; events: Map<string, AppEvent>; actions: Map<string, Action> } };
const registry = (g.__publicApi ??= { resources: new Map(), events: new Map(), actions: new Map() });

export function registerResource(r: Resource): void {
  registry.resources.set(r.name, r);
}
export function registerEvent(e: AppEvent): void {
  registry.events.set(e.name, e);
}
export function registerAction(a: Action): void {
  registry.actions.set(a.name, a);
}

export function resource(name: string): Resource | undefined {
  return registry.resources.get(name);
}
export function action(name: string): Action | undefined {
  return registry.actions.get(name);
}

/** What GET /public/api answers: this app's resources, events and actions. */
export function describeApi() {
  return {
    resources: [...registry.resources.values()].map((r) => ({
      name: r.name,
      label: r.label,
      fields: r.fields,
      can: { list: !!r.list, get: !!r.get, create: !!r.create, update: !!r.update },
    })),
    events: [...registry.events.values()],
    actions: [...registry.actions.values()].map((a) => ({ name: a.name, label: a.label, fields: a.fields })),
  };
}

/** Tell the owner's other apps that something happened here. Never throws. */
export async function emit(event: string, data: unknown): Promise<void> {
  await apiway.emit(event, data).catch(() => {});
}
