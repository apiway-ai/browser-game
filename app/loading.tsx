/**
 * Painted the moment a link is clicked — and on the first open, while the page's data is still coming. It SAYS that
 * it is loading: an empty screen read as "nothing works" (owner, 2026-10-12: «нужно чтобы пустых страниц не было —
 * а то кажется что всё не работает»).
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-app-plane p-6 text-center">
      <span aria-hidden="true" className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent text-app-ink-muted motion-reduce:animate-none" />
      <p className="text-[15px] text-app-foreground">Loading…</p>
      <p className="text-[13px] text-app-ink-muted">It usually takes a few seconds.</p>
    </div>
  );
}
