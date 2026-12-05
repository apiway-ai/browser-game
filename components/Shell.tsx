import type { ReactNode } from "react";

import { AppShell, type BackLink } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import type { AppConfig } from "@/lib/app-config";
import { ExamplesBar } from "@/components/ExamplesBar";
import { APP_NAME } from "@/lib/app";
import { exampleRows } from "@/lib/examples";
import { t } from "@/lib/i18n";
import { NAV } from "@/lib/nav";
import { rememberViewer, viewer } from "@/lib/viewer";

/**
 * The app's frame. Every page renders inside it: `<Shell active="home">…</Shell>`.
 * An inner screen (a wizard, an editor, one record): `<Shell active="deals" back={{ href: "/deals", label: t("Back") }}>`.
 * A wizard: `steps={{ labels: [t("Details"), t("Recipients"), t("Review")], current: 1 }}`.
 */
export async function Shell({
  active,
  action,
  back,
  steps,
  children,
}: {
  active: string;
  action?: ReactNode;
  back?: BackLink;
  steps?: { labels: string[]; current: number };
  children: ReactNode;
}) {
  const who = await viewer();
  await rememberViewer(who);
  // The app opens filled with examples; its owner removes them with one button, on any screen (lib/examples.ts).
  const owner = !process.env.APIWAY_OWNER_ID || who?.id === process.env.APIWAY_OWNER_ID;
  const examples = owner ? await exampleRows() : 0;
  return (
    <AppShell appName={APP_NAME} nav={NAV} active={active} action={action} back={back} steps={steps} logo={brandLogo()} homeHref={desktopUrl()} moreLabel={t("More")}>
      {examples > 0 ? (
        <ExamplesBar
          words={{
            title: t("These are examples"),
            text: t("They show how the app looks when it is filled in. Remove them when you are ready — your own data stays."),
            remove: t("Remove examples"),
            removed: t("Examples removed"),
            failed: t("Something went wrong — try again."),
          }}
        />
      ) : null}
      {children}
    </AppShell>
  );
}

/**
 * The mark leads to the person's Apiway desktop — the app is one of their Apiway apps. Never to the app's
 * own "/": that reads as "the logo opens this same page" (task QMqSM4eq).
 */
function desktopUrl(): string {
  // A copy that is not on Apiway (a bare `npm run dev`, self-hosted) has no Apiway desktop: the app's own home.
  return process.env.APIWAY_HOME_URL?.trim() || (process.env.APIWAY_APP_TOKEN ? "https://apiway.ai/app/desktop" : appConfig.home || "/");
}

/** The Apiway mark by default; the company's logo only when the brief set Company Branding. */
function brandLogo(): ReactNode | undefined {
  const brand = (appConfig as AppConfig).brand;
  if (brand?.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logoUrl} alt={brand.name || APP_NAME} className="h-[27px] w-auto max-w-[96px] rounded-app-md object-contain" />;
  }
  return undefined;
}
