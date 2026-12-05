/**
 * Apiway design system — class strings.
 *
 * The same values the Apiway Email Marketing app is drawn with. Compose them with plain string
 * concatenation (`card + " mt-4"`). A surface that needs a new look gets a new constant HERE, not a
 * local string in a page — two definitions of "card" is how two screens start looking like two products.
 *
 * The words that start with `app-` and have no Tailwind meaning (`app-btn`, `app-card`, `app-input`,
 * `app-title`…) are HOOKS for themes (themes/base.css): without a theme they do nothing. A button, card or
 * field made from these constants follows the app's theme; one written by hand in a page does not.
 */

// Page ---------------------------------------------------------------------------------------------

/** The one heading of a page. On desktop the breadcrumb already names the page, so it is screen-reader only there. */
export const pageTitle = "app-title text-xl font-semibold text-app-foreground lg:sr-only";
/** The VISIBLE heading of an inner screen (a page opened with «← Back» — one board, one record, an editor): there the breadcrumb is replaced by the back button, so the page names itself. */
export const pageHeading = "app-title mb-4 text-pretty text-xl font-semibold text-app-foreground [overflow-wrap:anywhere]";
/** A heading inside a card. */
export const panelTitle = "app-title-sm text-[16px] font-medium leading-5 text-app-foreground";
/** A heading above a group of fields. */
export const sectionTitle = "app-title-sm mb-2 mt-5 text-[16px] font-medium leading-5 text-app-foreground first:mt-0";
/** Grid for cards on a full-width page: more columns on wider screens, never a centred narrow column. */
export const cardGrid = "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";

// Surfaces -----------------------------------------------------------------------------------------

/** White card, radius 20, no border — the soft shadow lifts it off the grey plane. */
export const card = "app-card rounded-app-card bg-white px-5 py-[18px] shadow-app-card-soft";
/** Same surface without padding — for tables and media that manage their own insets. */
export const cardBare = "app-card rounded-app-card bg-white shadow-app-card-soft";
/** Table card: the one card that keeps a hairline, because its rows are ruled too. */
export const tableWrap = "app-card overflow-hidden rounded-app-card border border-app-edge bg-white shadow-app-card-soft";
/** List row inside a card: 41px, hairline, radius 12. */
export const listRow =
  "flex h-[41px] items-center justify-between gap-2 rounded-app-xl border border-app-edge px-3 transition-colors hover:bg-app-hover";

// Tables -------------------------------------------------------------------------------------------

/** Column header: 12px, secondary ink, sentence case. Use a real <table>, never a flex row faking one. */
export const th = "app-th px-5 py-3 text-left text-[12px] font-normal text-app-ink-muted";
export const td = "px-5 py-4 align-middle text-[12px] text-app-foreground";
/** Row separator for <tr>. */
export const tr = "border-t border-app-rule transition-colors hover:bg-app-hover/60";

// Fields -------------------------------------------------------------------------------------------

export const label = "mb-1.5 block text-[12px] text-app-ink-muted";
/** Field label inside a dialog: one step louder than `label`. */
export const dialogLabel = "mb-1.5 block text-[14px] font-medium text-app-foreground";
/** The fields of a card in the wide Dialog: one column on a phone, two on a tablet, four on a computer. Group them by meaning (who · what · when · money). */
export const dialogGrid = "grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4";
/** A long field (notes, a description) inside `dialogGrid`: the whole row. `dialogHalf` — half of it. */
export const dialogWide = "sm:col-span-2 lg:col-span-4";
export const dialogHalf = "sm:col-span-2";
export const input =
  "app-input h-10 w-full rounded-app-pill border border-app-rule bg-app-bg px-3.5 text-[12px] text-app-foreground outline-none transition-colors placeholder:text-app-ink-soft focus:border-app-foreground focus-visible:ring-2 focus-visible:ring-app-foreground/25";
/** Multi-line field: 16px corners (a pill radius on a tall box turns it into a stadium). */
export const textarea =
  "app-input block min-h-24 w-full resize-y rounded-app-box border border-app-rule bg-app-bg px-3.5 py-2.5 text-[12px] leading-5 text-app-foreground outline-none transition-colors placeholder:text-app-ink-soft focus:border-app-foreground focus-visible:ring-2 focus-visible:ring-app-foreground/25";
/** Search field in a card's header row (put a 14px magnifier at left-3 inside it). */
export const search =
  "app-input h-[34px] w-full rounded-app-pill border border-app-edge bg-app-bg pl-8 pr-3.5 text-[13px] text-app-foreground outline-none transition-colors placeholder:text-app-ink-soft focus:border-app-foreground";

// Buttons ------------------------------------------------------------------------------------------

/** The page's ONE primary action — black pill. */
export const btn =
  "app-btn app-btn-primary inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill bg-app-primary px-5 text-[14px] font-normal text-app-primary-ink transition-opacity hover:opacity-90 disabled:opacity-50";
/** Secondary action next to a primary one. */
export const btnGhost =
  "app-btn app-btn-ghost inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill border border-app-rule bg-app-bg px-5 text-[14px] font-normal leading-none text-app-foreground transition-colors hover:bg-app-hover disabled:opacity-50";
/** White pill in the page's top-right corner (secondary page action): no stroke, soft shadow. */
export const btnHeaderWhite =
  "app-btn app-btn-ghost inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill bg-white px-4 text-[14px] font-normal leading-none text-app-foreground shadow-app-card-soft transition-colors hover:bg-app-hover disabled:opacity-50";
/** Action that belongs to ONE card ("+ Add contact"): shorter than a page action. */
export const btnCard =
  "app-btn app-btn-primary inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill bg-app-primary px-4 text-[13px] font-normal leading-none text-app-primary-ink transition-opacity hover:opacity-90 disabled:opacity-50";
/** Action that belongs to ONE row of a list ("View", "Edit"): quiet grey pill. */
export const btnRow =
  "app-btn app-btn-row inline-flex h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill bg-app-plane px-3 text-[12px] font-normal leading-none text-app-foreground transition-colors hover:bg-app-edge";
/** Destructive confirm inside a dialog. */
export const btnDanger =
  "app-btn app-btn-danger inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill bg-app-danger-soft px-5 text-[14px] font-normal text-app-bg transition-opacity hover:opacity-90 disabled:opacity-50";
/** A destructive action BEFORE its confirmation («Delete account», «Cancel subscription»): a red outline. The confirm dialog's own button is `btnDanger`. */
export const btnDangerGhost =
  "app-btn app-btn-danger-ghost inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-app-pill border border-app-danger-soft px-5 text-[14px] font-normal leading-none text-app-danger-ink transition-colors hover:bg-app-notice-danger disabled:opacity-50";
/** Bare 32px icon control (undo, close, ⋯). */
export const iconButton =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-app-foreground transition-colors hover:bg-app-plane disabled:text-app-rule disabled:hover:bg-transparent";

// Menus & tabs -------------------------------------------------------------------------------------

/** Row ⋯ menu: grows to its longest item, an item never wraps. */
export const menu = "app-menu w-max min-w-[122px] rounded-app-lg bg-white p-1 shadow-app-menu";
export const menuItem =
  "flex w-full items-center gap-2 whitespace-nowrap rounded-app-md px-2.5 py-2 text-left text-[12px] text-app-foreground transition-colors hover:bg-app-hover hover:font-medium";
export const menuItemDanger =
  "flex w-full items-center gap-2 whitespace-nowrap rounded-app-md px-2.5 py-2 text-left text-[12px] text-app-danger-soft transition-colors hover:bg-app-hover hover:font-medium";
/** Tab strip: grey track, black active pill. */
export const tabTrack = "app-tab-track flex w-full items-center gap-1 rounded-app-pill bg-app-plane p-1";
export const tabItem = "flex-1 whitespace-nowrap rounded-app-pill px-3 py-[9px] text-[14px] leading-none transition-colors "; // 32px tall: a finger-sized tab on a phone (factoryaudit 2026-11-19)
export const tabOn = "app-tab-on bg-app-foreground font-medium text-app-bg";
export const tabOff = "text-app-foreground hover:bg-app-hover";
