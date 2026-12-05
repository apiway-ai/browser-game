"use client";

/**
 * Popover — a small panel that opens from a button (a link field, a colour choice, a filter with several
 * controls) — and Segmented — two-to-four choices side by side («Computer / Phone», «List / Board»).
 * A menu of actions is `RowMenu`, a list to choose one value from is `Select`; use these for the rest.
 */
import { useCallback, useRef, useState, type ReactNode } from "react";

import { tabOff, tabOn } from "../ui";
import { useDismiss } from "./useDismiss";

/**
 * Closes on a click past it and on Escape (`useDismiss`); the opening click is stopped so the panel cannot
 * close itself on the same click. `children` may be a function — it gets `close` for a «Done» button.
 * The panel is positioned under the button, not in a portal: do not put it inside an element that clips
 * (`overflow-hidden`) — the dialog's body scrolls, so inside a Dialog keep it short.
 */
export function Popover({
  button,
  buttonClassName,
  ariaLabel,
  align = "left",
  panelClassName,
  children,
}: {
  /** What the opening button shows (words, an icon). */
  button: ReactNode;
  /** The button's look — one of the kit's (`btnCard`, `btnHeaderWhite`, `iconButton`). */
  buttonClassName?: string;
  /** Needed when the button is an icon. */
  ariaLabel?: string;
  /** Which edge of the button the panel hangs from. */
  align?: "left" | "right";
  /** Width and padding of the panel when the default (min 220px, 12px) does not fit. */
  panelClassName?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={buttonClassName}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        {button}
      </button>
      {open ? (
        <div role="dialog" aria-label={ariaLabel} className={"app-menu absolute top-full z-40 mt-1 rounded-app-lg border border-app-edge bg-white shadow-app-menu " + (align === "right" ? "right-0 " : "left-0 ") + (panelClassName ?? "w-max min-w-[220px] max-w-[min(360px,90vw)] p-3")}>
          {typeof children === "function" ? children(close) : children}
        </div>
      ) : null}
    </div>
  );
}

export type SegmentedOption<T extends string = string> = { value: T; label: string; icon?: ReactNode };

/** A few choices side by side, one of them on. As wide as its words — it never stretches across the page. */
export function Segmented<T extends string>({ value, onChange, options, ariaLabel, className }: { value: T; onChange: (value: T) => void; options: SegmentedOption<T>[]; ariaLabel: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={"app-tab-track inline-flex max-w-full flex-wrap items-center gap-1 rounded-app-pill bg-app-plane p-1 " + (className ?? "")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={"inline-flex items-center gap-1.5 whitespace-nowrap rounded-app-pill px-3 py-2 text-[14px] leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-app-foreground/25 " + (o.value === value ? tabOn : tabOff)}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}
