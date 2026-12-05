"use client";

/**
 * Apiway overlays — Dialog, ConfirmDialog, toasts.
 *
 * Editing a card happens in a Dialog (pop-up), never in an inline composer squeezed into a list —
 * in the WIDE one (`size="card"`, the default); the narrow `size="question"` is for confirmations only.
 * Destructive actions confirm in ConfirmDialog, never with window.confirm. One-off events
 * ("Saved", "Could not send") are toasts that come and go — the layout never grows an error box.
 */

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { APP_THEME, APP_THEME_GLASS } from "../themes/current";
import { btn, btnDanger, btnGhost, iconButton } from "../ui";
import { useDismiss } from "./useDismiss";

// Dialog -------------------------------------------------------------------------------------------

/**
 * Two sizes:
 *  - `card` (the default) — opening and editing a card: wide (about 1060px on a computer, never wider than
 *    the window minus its margins), the whole screen on a phone. Lay the fields out with `dialogGrid`
 *    (3–4 columns by meaning, long fields `dialogWide`) so the card fits without scrolling.
 *  - `question` — narrow, for a confirmation or one short field («Delete?», «Why was it lost?»).
 * The title with the cross stays on top and the buttons stay at the bottom; only the middle scrolls.
 * `width` (a max-w-* class) is the older way to size it and still wins when given.
 */
export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
  footerStart,
  size = "card",
  width,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Buttons, right-aligned: secondary first, primary last. */
  footer?: ReactNode;
  /** The left end of the footer — where a card's «Delete» goes. */
  footerStart?: ReactNode;
  size?: "card" | "question";
  width?: string;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useDismiss(panelRef, open, onClose);
  if (!open) return null;
  // A card editor takes the whole screen of a phone; a question (or an explicit width) stays a small window.
  const fills = size === "card" && !width;
  const frame = fills ? "h-full sm:h-auto sm:max-h-[90vh] sm:rounded-app-card " : "max-h-[90vh] rounded-app-card ";
  return (
    <div className={"fixed inset-0 z-[100] flex items-center justify-center bg-black/40 " + (fills ? "sm:p-6" : "p-4")} role="dialog" aria-modal="true" aria-label={title}>
      <div ref={panelRef} data-dialog-size={width ? "custom" : size} className={"app-dialog relative flex w-full flex-col overflow-hidden bg-white shadow-app-menu " + frame + (width ?? (size === "question" ? "max-w-md" : "max-w-[1060px]"))}>
        <div className="flex shrink-0 items-start justify-between gap-3 px-6 pb-3 pt-5">
          <h2 className="app-title min-w-0 text-pretty text-xl font-medium text-app-foreground">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className={iconButton + " -mr-2 -mt-1 text-app-ink-soft"}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {children ? <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-1">{children}</div> : null}
        {footer || footerStart ? (
          <div className={"flex shrink-0 flex-wrap items-center justify-end gap-2 px-6 py-4 " + (children ? "border-t border-app-edge" : "")}>
            {footerStart ? <div className="mr-auto flex items-center gap-2">{footerStart}</div> : null}
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  danger = true,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      size="question"
      footer={
        <>
          <button type="button" className={btnGhost} onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? btnDanger : btn}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {description ? <p className="text-[14px] leading-relaxed text-app-ink-muted">{description}</p> : null}
    </Dialog>
  );
}

// Toasts -------------------------------------------------------------------------------------------

type Toast = { id: number; title: string; tone: "success" | "error" };
type ToastApi = (title: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<ToastApi>(() => {});

/** Show a toast: `const toast = useToast(); toast("Saved")` or `toast("Could not save", "error")`. */
export function useToast(): ToastApi {
  return useContext(ToastContext);
}

/** Wrap the app once (in the root layout). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const show = useCallback<ToastApi>((title, tone = "success") => {
    const id = nextId.current++;
    setToasts((all) => [...all, { id, title, tone }]);
    window.setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), 3000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Toasts sit outside the shell, so they carry the app's theme themselves. */}
      <div aria-live="polite" data-app-theme={APP_THEME} data-app-glass={APP_THEME_GLASS} className="pointer-events-none fixed bottom-6 left-1/2 z-[110] flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="app-toast flex animate-[apiway-toast-in_var(--duration-fast)_var(--ease-smooth-out)] items-center gap-2.5 rounded-app-pill bg-app-foreground py-2.5 pl-3 pr-4 text-[13px] text-app-bg shadow-app-menu"
          >
            <span className={"flex h-5 w-5 items-center justify-center rounded-full " + (t.tone === "success" ? "bg-app-ok" : "bg-app-danger-soft")} aria-hidden="true">
              {t.tone === "success" ? (
                <svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 10l4 4 8-8" />
                </svg>
              ) : (
                <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              )}
            </span>
            {t.title}
          </div>
        ))}
      </div>
      <style>{`@keyframes apiway-toast-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }`}</style>
    </ToastContext.Provider>
  );
}
