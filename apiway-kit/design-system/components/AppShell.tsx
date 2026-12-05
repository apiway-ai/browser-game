"use client";

/**
 * AppShell — the frame every Apiway app page sits in (the Email Marketing app's shell).
 *
 * Desktop (≥1024px):
 *  - top-left: the mark + "App / Page" breadcrumb; the words hide once the page scrolls, so they never
 *    sit on top of moving content. On an inner screen (a wizard, an editor, one record) pass `back`:
 *    "← Back" takes the mark's place, and `steps` draws the wizard's steps across the top;
 *  - left: a 60px floating rail of icons. It never grows over the page: pointing at an icon (or
 *    focusing it from the keyboard) shows that section's name in a small pill beside it;
 *  - top-right: ONE slot for the page's primary action (`action`);
 *  - content: from the rail to the window's right edge, with the same right inset as the action button —
 *    their right edges are on one line. Boards and tables use all of it. On very wide screens the content
 *    stops at 1600px and the action button stops with it.
 * Below 1024px: a header row (app name + action) and a bottom tab bar of the same sections (a phone
 * app's navigation — never a strip that scrolls sideways).
 *
 * The owner's back office passes `admin`: a dark bar across the top («Admin», «Only you and your team see
 * this», a button to the customer's cabinet) and a dark rail — so nobody takes it for the cabinet.
 *
 * The app's theme (`theme` in app.config.ts → themes/) is applied HERE: everything inside the shell is drawn
 * in it, whatever the root layout is. The `app-…` class names are the hooks themes/base.css styles.
 */

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { APP_THEME, APP_THEME_GLASS } from "../themes/current";
import { ThemeFonts } from "../themes/ThemeFonts";

export type NavItem = {
  /** Stable key — compared with `active`. */
  key: string;
  label: string;
  href: string;
  /** 20px glyph drawn on currentColor (e.g. a lucide-react icon with size={20}). */
  icon: ReactNode;
  /** Draw a divider above this item. */
  dividerBefore?: boolean;
  /** A count on the item (new requests, unread): drawn on the icon in the rail and in the phone's tab bar. 0 / undefined = nothing. */
  badge?: number;
  /** A shorter name for the phone's tab bar («Homework» for «Homework to check») — the rail and the breadcrumb keep `label`. */
  short?: string;
};

/** The count on a rail item or a tab: «99+» past two digits. */
function NavBadge({ count, dark }: { count?: number; dark?: boolean }) {
  if (!count || count <= 0) return null;
  return (
    <span
      data-nav-badge=""
      className={
        "app-nav-badge pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[11px] font-medium leading-none tabular-nums " +
        (dark ? "bg-app-admin-ink text-app-admin" : "bg-app-danger-soft text-app-bg")
      }
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function useScrolled(threshold = 12): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const read = () => setScrolled(window.scrollY > threshold);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [threshold]);
  return scrolled;
}

export type BackLink = { href: string; label: string };

/** The owner's back office (never the customer's cabinet): what the dark bar across the top says. */
export type AdminChrome = {
  /** The badge next to the product's name and the first word of the breadcrumb: «Admin». */
  label: string;
  /** «Only you and your team see this». */
  note: string;
  /** Where «Open the cabinet as a customer» leads. */
  cabinetHref: string;
  /** That button's words (pass them translated). */
  cabinetLabel?: string;
};

/** Everything pinned to the top sits below the admin bar when there is one (`--shell-top` is its height). */
const TOP = "top-[calc(16px+var(--shell-top))]";
const RAIL_TOP = "top-[calc(127px+var(--shell-top))]";

/** The Apiway mark — the default logo of every app (owner, 2026-09-27). */
export function ApiwayMark({ className = "h-[27px] w-[30px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 29.9183 27" className={className} fill="currentColor" aria-hidden="true">
      <path d="M15.2891 17.1162L19.9664 25.1182H4.03893C2.9694 25.1194 1.94315 24.6982 1.18578 23.9472C0.428411 23.1962 0.00191798 22.1768 5.86399e-05 21.1131C-0.002819 20.5889 0.100242 20.0695 0.303122 19.5856C0.506001 19.1018 0.804564 18.6634 1.18108 18.2966C1.93923 17.5427 2.96683 17.1183 4.03893 17.1162H15.2891Z" />
      <path d="M15.2985 14.9753H5.96375L13.5118 2.00772C14.0302 1.11444 14.8744 0.453865 15.8694 0.162976C16.8644 -0.127912 17.9337 -0.0267909 18.8558 0.44537C19.7778 0.917531 20.4817 1.7245 20.8215 2.69894C21.1614 3.67337 21.111 4.7405 20.681 5.67902L15.4739 14.6648L15.2985 14.9753Z" />
      <path d="M29.7818 24.032C29.7299 24.2229 29.6642 24.4098 29.5853 24.5914C28.7853 25.7295 27.626 26.5694 26.2913 26.9777C25.448 27.0666 24.598 26.8884 23.8626 26.4683L23.8533 26.4625C23.2777 26.1384 22.7948 25.6737 22.4501 25.1124C22.4279 25.0775 22.4068 25.0414 22.3858 25.0054L17.7739 17.1162L17.1565 16.0568L17.5482 15.38L21.8104 8.05717L28.1564 18.9164L28.2254 19.0327L29.3725 20.9992C29.6391 21.4526 29.8126 21.9542 29.8829 22.4748C29.9531 22.9954 29.9188 23.5247 29.7818 24.032Z" />
    </svg>
  );
}

/** The mark links OUT of the app (to the Apiway desktop) — a plain <a>, and `_top` so it also leaves the editor's preview frame.
 *  Inside Apiway the app runs in a sandboxed frame that may not navigate the top window, so the mark also
 *  asks the Apiway page to go home; that page only ever goes to its own desktop, never to an address we send. */
function HomeMark({ homeHref, appName, logo }: { homeHref: string; appName: string; logo: ReactNode }) {
  const external = /^https?:\/\//.test(homeHref);
  return external ? (
    <a
      href={homeHref}
      target="_top"
      aria-label={appName}
      onClick={() => {
        if (window.parent !== window) window.parent.postMessage({ type: "apiway:go-home" }, "*");
      }}
      className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center text-app-foreground"
    >
      {logo}
    </a>
  ) : (
    <Link href={homeHref} aria-label={appName} className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center text-app-foreground">
      {logo}
    </Link>
  );
}

function BackPill({ back }: { back: BackLink }) {
  return (
    <Link href={back.href} className="app-btn app-btn-ghost inline-flex h-10 shrink-0 items-center gap-1.5 rounded-app-pill bg-white px-4 text-[14px] text-app-foreground shadow-app-card-soft hover:bg-app-hover">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m15 18-6-6 6-6" />
      </svg>
      {back.label}
    </Link>
  );
}

/** A wizard's steps across the top: done and current in black, the rest muted. */
export function WizardSteps({ steps }: { steps: { labels: string[]; current: number } }) {
  return (
    <ol className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px]">
      {steps.labels.map((label, i) => (
        <li key={i} className="flex items-center gap-3 whitespace-nowrap">
          <span className={i === steps.current ? "font-medium text-app-foreground" : i < steps.current ? "text-app-foreground" : "text-app-ink-muted"}>{label}</span>
          {i < steps.labels.length - 1 ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-app-ink-muted" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function Breadcrumb({ appName, pageLabel, logo, homeHref, back, admin }: { appName: string; pageLabel?: string; logo: ReactNode; homeHref: string; back?: BackLink; admin?: AdminChrome }) {
  const scrolled = useScrolled();
  const frame = "pointer-events-none absolute bottom-4 left-4 z-[32] hidden lg:block " + TOP;
  if (back) {
    return (
      <div className={frame}>
        <div className={"pointer-events-auto sticky " + TOP}>
          <BackPill back={back} />
        </div>
      </div>
    );
  }
  // In the back office the mark and the name are in the bar above; the breadcrumb starts with «Admin».
  const first = admin ? admin.label : appName;
  return (
    <div className={frame}>
      <div className={"app-crumb pointer-events-auto sticky flex w-fit items-center gap-2 rounded-app-pill bg-app-plane/85 px-2 py-1 backdrop-blur-[3px] " + TOP + (admin ? " h-[35px]" : "")}>
        {admin ? null : <HomeMark homeHref={homeHref} appName={appName} logo={logo} />}
        {scrolled && !admin ? null : (
          <>
            <span className="whitespace-nowrap text-[14px] font-medium leading-none text-app-foreground">{first}</span>
            {pageLabel ? (
              <>
                <span className="text-[14px] leading-none text-app-ink-muted">/</span>
                <span className="whitespace-nowrap text-[14px] leading-none text-app-ink-muted">{pageLabel}</span>
              </>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

/** The dark bar of the owner's back office: the product's own mark and name, «Admin», who sees it, the way to the cabinet. */
function AdminBar({ admin, appName, logo }: { admin: AdminChrome; appName: string; logo: ReactNode }) {
  const cabinet = admin.cabinetLabel ?? "Open the cabinet as a customer";
  return (
    <div data-admin-bar="" className="app-admin-bar sticky top-0 z-[35] flex h-[52px] items-center gap-3 bg-app-admin px-4 text-app-admin-ink">
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex shrink-0 items-center">{logo}</span>
        <span className="truncate text-[14px] font-medium">{appName}</span>
        <span className="app-admin-badge shrink-0 whitespace-nowrap rounded-app-pill bg-app-admin-ink/15 px-2.5 py-1 text-[12px] font-medium leading-none">{admin.label}</span>
      </span>
      <span className="hidden min-w-0 truncate text-[12px] text-app-admin-ink/70 md:block">{admin.note}</span>
      <a
        href={admin.cabinetHref}
        aria-label={cabinet}
        className="app-btn app-admin-out ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-app-pill bg-app-admin-ink px-3 text-[13px] leading-none text-app-admin transition-opacity hover:opacity-90"
      >
        <span className="hidden sm:inline">{cabinet}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 17 17 7M9 7h8v8" />
        </svg>
      </a>
    </div>
  );
}

function RailLink({ item, active, dark }: { item: NavItem; active: boolean; dark: boolean }) {
  const tone = dark
    ? active
      ? " bg-app-admin-ink text-app-admin"
      : " text-app-admin-ink/80 hover:bg-app-admin-ink/10 hover:text-app-admin-ink"
    : active
      ? " bg-app-foreground text-app-bg shadow-app-menu"
      : " text-app-foreground hover:bg-app-edge";
  return (
    <Link
      href={item.href}
      aria-label={item.badge ? `${item.label} (${item.badge})` : item.label}
      aria-current={active ? "page" : undefined}
      data-rail={dark ? "admin" : undefined}
      className={"app-rail-item group/rail relative flex aspect-square w-full max-w-11 shrink-0 items-center justify-center self-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-app-foreground/25" + tone}
    >
      <span className="relative flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
        {item.icon}
        <NavBadge count={item.badge} dark={dark} />
      </span>
      {/* The section's name, beside the icon — the rail itself never widens over the page. */}
      <span
        aria-hidden="true"
        className="app-rail-tip pointer-events-none absolute left-[calc(100%+14px)] top-1/2 z-10 -translate-y-1/2 whitespace-nowrap rounded-app-pill bg-app-foreground px-3 py-1.5 text-[12px] font-normal leading-4 text-app-bg opacity-0 shadow-app-menu transition-opacity duration-[var(--duration-quick)] group-hover/rail:opacity-100 group-focus-visible/rail:opacity-100"
      >
        {item.label}
      </span>
    </Link>
  );
}

function Rail({ nav, active, label, dark }: { nav: NavItem[]; active: string; label: string; dark: boolean }) {
  return (
    <div className={"pointer-events-none absolute bottom-4 left-4 z-[32] hidden w-[60px] lg:block " + RAIL_TOP}>
      <nav
        aria-label={label}
        data-rail={dark ? "admin" : undefined}
        className={"app-rail pointer-events-auto sticky flex w-[60px] flex-col gap-1 rounded-app-pill p-2 shadow-app-rail " + RAIL_TOP + (dark ? " bg-app-admin" : " border border-app-edge bg-app-hover")}
      >
        {nav.map((item) => (
          <div key={item.key} className="contents">
            {item.dividerBefore ? <span aria-hidden="true" className={"app-rail-rule my-[2px] ml-[11px] block h-px w-[22px] " + (dark ? "bg-app-admin-ink/30" : "bg-app-ink-soft")} /> : null}
            <RailLink item={item} active={item.key === active} dark={dark} />
          </div>
        ))}
      </nav>
    </div>
  );
}

/** More than this many sections on a phone: the last slot becomes "More". */
const TABS_ON_PHONE = 5;

function TabLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={"flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] leading-4 " + (active ? "font-medium text-app-foreground" : "text-app-ink-muted")}
    >
      <span className={"relative flex h-8 w-12 items-center justify-center rounded-app-pill [&>svg]:h-5 [&>svg]:w-5 " + (active ? "app-nav-on bg-app-foreground text-app-bg" : "")} aria-hidden="true">
        {item.icon}
        <NavBadge count={item.badge} />
      </span>
      <span className="w-full truncate px-1 text-center">{item.short ?? item.label}</span>
    </Link>
  );
}

/**
 * Below 1024px: a bottom tab bar, like a phone app — icons with short labels, never a strip that
 * scrolls sideways. More than five sections: four tabs and "More", which lists the rest.
 */
function MobileNav({ nav, active, moreLabel }: { nav: NavItem[]; active: string; moreLabel: string }) {
  const [open, setOpen] = useState(false);
  const overflow = nav.length > TABS_ON_PHONE;
  const tabs = overflow ? nav.slice(0, TABS_ON_PHONE - 1) : nav;
  const rest = overflow ? nav.slice(TABS_ON_PHONE - 1) : [];
  const restActive = rest.some((i) => i.key === active);
  // The backdrop closes on a click past the list; Escape closes it too (rules/design.md).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-[40] lg:hidden" onClick={() => setOpen(false)}>
          <div
            className="app-menu absolute bottom-[calc(64px+env(safe-area-inset-bottom))] right-3 w-56 rounded-app-box bg-white p-1.5 shadow-app-menu"
            onClick={(e) => e.stopPropagation()}
          >
            {rest.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={item.key === active ? "page" : undefined}
                className={"flex h-11 items-center gap-3 rounded-app-xl px-3 text-[14px] " + (item.key === active ? "bg-app-plane font-medium" : "hover:bg-app-hover")}
              >
                <span className="flex h-5 w-5 items-center justify-center [&>svg]:h-5 [&>svg]:w-5" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <nav className="app-tabbar fixed inset-x-0 bottom-0 z-[41] flex border-t border-app-edge bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((item) => (
          <TabLink key={item.key} item={item} active={item.key === active} />
        ))}
        {overflow ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={"flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] leading-4 " + (restActive || open ? "font-medium text-app-foreground" : "text-app-ink-muted")}
          >
            <span className={"flex h-8 w-12 items-center justify-center rounded-app-pill " + (restActive ? "app-nav-on bg-app-foreground text-app-bg" : "")} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="19" cy="12" r="1.8" />
              </svg>
            </span>
            <span className="w-full truncate px-1 text-center">{moreLabel}</span>
          </button>
        ) : null}
      </nav>
    </>
  );
}

export function AppShell({
  appName,
  nav,
  active,
  action,
  logo,
  homeHref = "/",
  moreLabel = "More",
  back,
  steps,
  admin,
  theme,
  children,
}: {
  appName: string;
  nav: NavItem[];
  /** Key of the current section. */
  active: string;
  /** The page's ONE primary action (a `btn`), shown top-right. Secondary actions live in the page. */
  action?: ReactNode;
  /** The mark top-left, ~30×27. Default: the Apiway mark. */
  logo?: ReactNode;
  /** Where the mark leads: the person's Apiway desktop (an absolute URL) or a page of the app. */
  homeHref?: string;
  /** The phone tab bar's "More" (pass it translated). */
  moreLabel?: string;
  /** An inner screen: "← Back" to the list it came from, instead of the mark. */
  back?: BackLink;
  /** A wizard: its steps across the top and the index of the current one. */
  steps?: { labels: string[]; current: number };
  /** The owner's back office: the dark bar across the top and the dark rail. Never pass it in the customer's cabinet. */
  admin?: AdminChrome;
  /** "dark" turns the whole frame dark (tokens.css); anything else is the light look. */
  theme?: string;
  children: ReactNode;
}) {
  const page = nav.find((n) => n.key === active);
  const mark = logo ?? <ApiwayMark />;
  return (
    // data-app-shell: an app screen (the owner's area), not a page of a public website — Apiway's site checks skip it.
    <div
      className="relative min-h-screen bg-app-plane"
      data-app-shell=""
      data-theme={theme === "dark" ? "dark" : undefined}
      data-app-theme={APP_THEME}
      data-app-glass={APP_THEME_GLASS}
      style={{ "--shell-top": admin ? "52px" : "0px" } as CSSProperties}
    >
      {/* The theme's fonts (themes/index.ts). Offline or blocked, the page falls back to system fonts. */}
      <ThemeFonts />
      {admin ? <AdminBar admin={admin} appName={appName} logo={mark} /> : null}
      <Breadcrumb appName={appName} pageLabel={page?.label} logo={mark} homeHref={homeHref} back={back} admin={admin} />
      {steps ? <div className="absolute inset-x-[200px] top-[calc(24px+var(--shell-top))] z-30 hidden lg:block"><WizardSteps steps={steps} /></div> : null}
      <Rail nav={nav} active={active} label={appName} dark={!!admin} />
      {/* The action's right edge and the content's right edge are one line: 16px from the window, or the 1600px ceiling. */}
      {action ? <div className={"absolute right-[max(16px,calc(100%-1700px))] z-30 hidden items-center gap-2 lg:flex " + TOP}>{action}</div> : null}
      <main className="min-w-0 px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:max-w-[1716px] lg:pb-16 lg:pl-[100px] lg:pr-4 lg:pt-[94px]">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          {back ? (
            <BackPill back={back} />
          ) : admin ? (
            <span className="truncate text-[16px] font-medium text-app-foreground">{page?.label ?? admin.label}</span>
          ) : (
            <span className="flex min-w-0 items-center gap-2">
              <HomeMark homeHref={homeHref} appName={appName} logo={mark} />
              <span className="truncate text-[16px] font-medium text-app-foreground">{appName}</span>
            </span>
          )}
          {action}
        </div>
        {steps ? (
          <div className="mb-4 lg:hidden">
            <WizardSteps steps={steps} />
          </div>
        ) : null}
        {children}
        <MobileNav nav={nav} active={active} moreLabel={moreLabel} />
      </main>
    </div>
  );
}
