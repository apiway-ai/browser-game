"use client";

/**
 * Apiway controls — Select, Switch, StatusPill, RowMenu. Styled like the Email Marketing app.
 * No native <select>, no checkbox for on/off, no browser confirm/alert anywhere.
 */

import { useCallback, useRef, useState, type ReactNode } from "react";

import { menu, menuItem, menuItemDanger } from "../ui";
import { useDismiss } from "./useDismiss";

// Select -------------------------------------------------------------------------------------------

export type SelectOption = { value: string; label: string; glyph?: ReactNode };

export function Select({
  value,
  onChange,
  options,
  ariaLabel,
  searchable,
  searchPlaceholder = "Search",
  emptyText = "Nothing matches that",
  variant = "field",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  /** A search box above the list — use it past ~10 options. */
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  /** `field` = 40px form field, `pill` = 34px filter pill in a card header. */
  variant?: "field" | "pill";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);
  useDismiss(rootRef, open, close);

  const current = options.find((o) => o.value === value);
  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  const shape =
    variant === "pill" ? "h-[34px] border-app-edge px-3.5 text-[13px]" : "h-10 border-app-rule px-3.5 text-[12px]";

  return (
    <div ref={rootRef} className={"relative " + (className ?? "")}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={
          "app-input flex w-full items-center justify-between gap-2 rounded-app-pill border bg-app-bg text-left text-app-foreground outline-none transition-colors hover:bg-app-hover focus-visible:ring-2 focus-visible:ring-app-foreground/25 " +
          shape
        }
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {current?.glyph}
          <span className="truncate">{current?.label ?? "—"}</span>
        </span>
        <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={"shrink-0 transition-transform " + (open ? "rotate-180" : "")}>
          <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div role="listbox" aria-label={ariaLabel} className="app-menu absolute left-0 right-0 z-40 mt-1 max-h-64 overflow-y-auto rounded-app-lg border border-app-edge bg-white py-1 shadow-app-menu">
          {searchable && (
            <div className="sticky top-0 z-10 border-b border-app-rule bg-white px-2 pb-1.5 pt-1">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full rounded-app-md border border-app-input-edge bg-app-bg px-2.5 py-1.5 text-[12px] outline-none placeholder:text-app-ink-soft"
              />
            </div>
          )}
          {shown.length === 0 && <p className="px-3 py-2 text-[12px] text-app-ink-muted">{emptyText}</p>}
          {shown.map((o) => (
            <button
              key={o.value || "__empty"}
              type="button"
              role="option"
              aria-selected={o.value === value}
              onClick={() => {
                onChange(o.value);
                close();
              }}
              className={
                "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-app-hover " +
                (o.value === value ? "font-medium text-app-foreground" : "text-app-foreground/80")
              }
            >
              {/* In the open list an option is never cut: a long one wraps (rules/design.md — no ellipsis). */}
              <span className="flex min-w-0 items-center gap-2">
                {o.glyph}
                <span className="min-w-0 text-pretty [overflow-wrap:anywhere]">{o.label}</span>
              </span>
              {o.value === value && <CheckGlyph />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Switch -------------------------------------------------------------------------------------------

/** On/off for anything that is enabled or disabled. Black when on (or green with tone="ok"). */
export function Switch({
  on,
  onToggle,
  ariaLabel,
  size,
  tone,
  disabled,
}: {
  on: boolean;
  onToggle: (next: boolean) => void;
  ariaLabel: string;
  /** `lg` = 74×40, the row state of a list you read from across the table. */
  size?: "lg";
  tone?: "ok";
  disabled?: boolean;
}) {
  const lg = size === "lg";
  const track = lg ? "h-10 w-[74px]" : "h-5 w-9";
  const knob = lg ? "top-[3px] h-[34px] w-[34px]" : "top-0.5 h-4 w-4";
  const left = lg ? (on ? "left-[37px]" : "left-[3px]") : on ? "left-[18px]" : "left-0.5";
  // The track is 36×20, too small for a finger on a phone (factoryaudit 2026-11-19: the layout check flagged it in 3
  // apps); the button around it is 48×32 to tap, and its negative margin keeps the row's layout as it was.
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onToggle(!on)}
      className={"app-switch group relative shrink-0 rounded-full outline-none disabled:opacity-50 " + (lg ? "" : "-m-1.5 p-1.5")}
    >
      <span
        className={
          "app-switch-track relative block rounded-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-app-foreground/25 " +
          track +
          " " +
          (on ? (tone === "ok" ? "bg-app-ok" : "bg-app-foreground") : "bg-app-edge")
        }
      >
        <span className={"absolute rounded-full bg-app-bg shadow transition-[left] duration-[var(--duration-quick)] " + knob + " " + left} />
      </span>
    </button>
  );
}

// StatusPill ---------------------------------------------------------------------------------------

export type StatusTone = "ok" | "warn" | "danger" | "info" | "scheduled" | "neutral" | "solid";

const TONE: Record<StatusTone, string> = {
  ok: "bg-app-ok text-app-bg",
  warn: "bg-app-warn text-app-bg",
  danger: "bg-app-danger-soft text-app-bg",
  info: "bg-app-info text-app-navy",
  scheduled: "bg-app-tab-active text-app-foreground",
  neutral: "bg-app-button text-app-foreground",
  solid: "bg-app-foreground text-app-bg",
};

/**
 * Status of a row: a solid pill, no dot. Pick tones by meaning — done (ok), needs attention (warn),
 * broken (danger), in flight right now (info), waiting for a time (scheduled), nothing yet (neutral),
 * published / live (solid).
 */
export function StatusPill({ tone, children, size }: { tone: StatusTone; children: ReactNode; size?: "row" | "compact" }) {
  const s = size === "row" ? "h-[22px] px-2 text-[12px] leading-none" : size === "compact" ? "px-2 py-0.5 text-[11px]" : "px-2 py-1 text-[11px]";
  return <span data-tone={tone} className={"app-chip inline-flex items-center whitespace-nowrap rounded-app-chip font-medium " + s + " " + TONE[tone]}>{children}</span>;
}

// RowMenu ------------------------------------------------------------------------------------------

export type RowMenuItem = { label: string; onSelect: () => void; danger?: boolean };

/**
 * The ⋯ menu of a row or card. Holds only what is NOT already on the screen; the destructive item
 * goes last. The opening click is stopped so the menu cannot close itself on the same click.
 */
export function RowMenu({ items, ariaLabel = "More actions" }: { items: RowMenuItem[]; ariaLabel?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen((v) => !v);
        }}
        className="flex h-8 w-8 items-center justify-center rounded-full text-app-foreground transition-colors hover:bg-app-plane"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="4.5" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="15.5" r="1.5" />
        </svg>
      </button>
      {open && (
        <div role="menu" className={"absolute right-0 top-full z-40 mt-1 " + menu}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                close();
                item.onSelect();
              }}
              className={item.danger ? menuItemDanger : menuItem}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={"shrink-0 " + (className ?? "")}>
      <path d="M4 10l4 4 8-8" />
    </svg>
  );
}
