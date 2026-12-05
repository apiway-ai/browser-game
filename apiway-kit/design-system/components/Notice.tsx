"use client";

/**
 * Notice — the ONE look of a message from the service: «these are examples», «the trial ends on…»,
 * «the plan's limit is almost used», «the payment failed». A soft coloured ground (never a white card —
 * white cards are the person's data), an icon on the left, a short bold title, one line of text, the
 * action on the right, and optionally a cross that hides it.
 */

import { useEffect, useState, type ReactNode } from "react";

export type NoticeTone = "info" | "warn" | "danger" | "ok";

const GROUND: Record<NoticeTone, string> = {
  info: "bg-app-notice-info",
  warn: "bg-app-notice-warn",
  danger: "bg-app-notice-danger",
  ok: "bg-app-notice-ok",
};
const INK: Record<NoticeTone, string> = {
  info: "text-app-navy",
  warn: "text-app-warn-ink",
  danger: "text-app-danger-ink",
  ok: "text-app-ok-ink",
};
const GLYPH: Record<NoticeTone, ReactNode> = {
  info: <path d="M12 11v5m0-8.5v.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  warn: <path d="M12 9v4m0 3.5v.5M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" />,
  danger: <path d="M12 8v5m0 3v.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  ok: <path d="m8 12.5 2.7 2.7L16 9.8M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
};

export function Notice({
  tone = "info",
  title,
  children,
  action,
  dismissKey,
  dismissLabel = "Hide",
  className,
}: {
  tone?: NoticeTone;
  /** Two or three words, bold: «These are examples». */
  title: string;
  /** One line that says what it means and what to do. */
  children?: ReactNode;
  /** The one thing to do about it — a `btnCard` button or link («Upgrade», «Delete examples»). */
  action?: ReactNode;
  /** Give it a name and the notice gets a cross; hidden once, it stays hidden in this browser. */
  dismissKey?: string;
  /** The cross's name for screen readers (pass it translated). */
  dismissLabel?: string;
  className?: string;
}) {
  const [hidden, setHidden] = useState(false);
  const storageKey = dismissKey ? `notice:${dismissKey}` : null;
  // ponytail: remembered in this browser only, so a hidden notice shows for a blink on the next load and comes back
  // on another device — keep it in the database if that ever matters.
  useEffect(() => {
    try {
      if (storageKey && localStorage.getItem(storageKey)) setHidden(true);
    } catch {
      // Private mode: the notice simply stays.
    }
  }, [storageKey]);
  if (hidden) return null;
  return (
    <div role={tone === "danger" ? "alert" : "status"} data-tone={tone} className={"app-notice flex flex-wrap items-center gap-x-4 gap-y-3 rounded-app-box px-4 py-3 " + GROUND[tone] + " " + (className ?? "")}>
      <div className="flex min-w-[220px] flex-1 items-start gap-3">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={"mt-0.5 shrink-0 " + INK[tone]}>
          {GLYPH[tone]}
        </svg>
        <div className="min-w-0">
          <p className="text-pretty text-[14px] font-semibold leading-5 text-app-foreground">{title}</p>
          {children ? <div className="mt-0.5 text-pretty text-[13px] leading-5 text-app-ink-muted">{children}</div> : null}
        </div>
      </div>
      {action || storageKey ? (
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {storageKey ? (
            <button
              type="button"
              aria-label={dismissLabel}
              title={dismissLabel}
              onClick={() => {
                setHidden(true);
                try {
                  localStorage.setItem(storageKey, "1");
                } catch {
                  // Hidden until the page is loaded again.
                }
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-app-ink-muted transition-colors hover:bg-black/5 hover:text-app-foreground"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
