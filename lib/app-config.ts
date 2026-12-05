/**
 * The shape of `app.config.ts` — what Apiway generated from the brief. The ready modules read it
 * instead of hard-coding names, stages and fields, so one module serves a barbershop and a clinic.
 */
export type Noun = { one: string; many: string };

export type FieldType = "text" | "number" | "date" | "phone" | "email" | "url" | "select";

export type ConfigField = { id: string; label: string; type: FieldType; options?: string[] };

export type AppConfig = {
  name: string;
  /** The language of the brief — the app's interface language (see lib/i18n.ts). */
  locale: string;
  /** The first page; `/` shows the starter home. */
  home: string;
  clientNoun: Noun;
  dealNoun: Noun;
  /** ISO 4217 code, e.g. "RUB", "USD". */
  currency: string;
  /** Pipeline stages in order. Ids s1…sN stay stable when a stage is renamed. */
  stages: { id: string; name: string }[];
  fields: ConfigField[];
  /** Feature id → switched on in this version. */
  features: Record<string, boolean>;
  team: "solo" | "team";
  brand: { name: string; logoUrl: string | null; accent: string | null } | null;
  /** A ready look for the inside screens — an id from apiway-kit/design-system/themes; absent = the Apiway look. */
  theme?: string;
};
