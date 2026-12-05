# Design — how an Apiway app looks

The FIRST version looks like Apiway (the Email Marketing app), or like the company when TZ.md gives
its colours and logo. The kit lives in `apiway-kit/design-system/`: tokens in `tokens.css`, class
strings in `ui.ts`, components in `components/`. Build the first version out of those — a polished kit
beats an improvised look, and the first impression decides.

After that the look is the person's: when they ask for something else, give it to them. Override the
kit's CSS variables in your own theme file (e.g. `app/theme.css`, imported after the kit) and add your
own components in your own folders — files inside `apiway-kit/` are replaced by the next kit update.

## The look in one paragraph

A light grey plane (`bg-app-plane`). Content sits on white cards with radius 20 and a very soft
shadow, no border (`card`). Text is black; labels, table headers and captions are the muted grey
(`text-app-ink-muted`, 12px). The ONE primary action is a black pill (`btn`). Everything is flat:
no gradients, no glass, no coloured backgrounds on containers. Colour means status (`StatusPill`)
or a message from the service (`Notice`) and nothing else. Font: Martian Grotesk.

## Page structure

The app looks like the person's other Apiway apps from its first version — same frame, same mark, same
controls. Nobody should be able to tell it was not built by Apiway.

- Every page is inside `AppShell` (`<Shell>` in `components/Shell.tsx`): breadcrumb top-left, icon rail
  on the left (one item per section), the page's ONE primary action top-right (`action` prop), content
  full width.
- **The working area runs from the rail to the window's right edge.** Its right edge and the right edge of
  the action button in the header are one line (16px from the window; past 1600px of content both stop
  together). Never wrap a page in your own `max-w-*` / `mx-auto` container: boards and tables take the whole
  width; only a form or a column of settings cards may be narrower (`max-w-[920px]` on the cards' wrapper,
  left-aligned).
- **The rail never covers the page.** It stays 60px wide; pointing at an icon shows the section's name in a
  small pill beside it. Do not build a rail that opens over the content.
- **Top-left is the Apiway mark**, and it ALWAYS leads to the person's Apiway desktop — as in every Apiway
  app: `homeHref` is `desktopUrl()` from `components/Shell.tsx` (`APIWAY_HOME_URL`), never `/` or a page of
  this app. Do not replace it with your own letter or icon; only a company logo set in the brief (Company
  Branding) takes its place, and it leads to the desktop too.
- **An inner screen gets "← Back", not the mark**: one record, an editor, a wizard, a settings page
  reached from a list. `<Shell active="deals" back={{ href: "/deals", label: t("Deals") }}>` — the
  label is where it goes back to. Do not draw your own back link inside the page.
- **A wizard shows its steps across the top**: `steps={{ labels: [...], current: i }}`, with Back on
  the left and the step's primary action on the right. One step per screen.
- **Full width, never a centred narrow column.** Cards go in a grid (`cardGrid`) that gains columns
  on wider screens. A form may be narrow — as a card inside the page, not as the page.
- One primary action per page (`btn`). Everything else is secondary (`btnGhost`, `btnHeaderWhite`),
  belongs to one card (`btnCard`) or to one row (`btnRow`). Solid red (`btnDanger`) only inside a
  confirm dialog; the button that OPENS that dialog («Delete account», «Cancel subscription») is the red
  outline `btnDangerGhost`.
- A card has a title (`panelTitle`), optionally an action on the right of the title row, then its
  content.
- **Tabs inside a page** (the account page: Profile · Billing · Usage…) are `Tabs` — underlined words, each a
  link with the tab in the address (`?tab=billing`), so a tab can be opened and sent to.

## The owner's back office looks different from the customer's cabinet

When an app has both (a SaaS: `/admin` for the owner, `/app` for customers), nobody must take one for the
other. The back office passes `admin` to `AppShell`:

```tsx
<AppShell … logo={productLogo} admin={{ label: t("Admin"), note: t("Only you and your team see this"), cabinetHref: "/app", cabinetLabel: t("Open the cabinet as a customer") }}>
```

That draws a dark bar across the whole top — the product's own mark and name, the badge «Admin», the note,
and on the right the button to the cabinet — makes the rail dark, and starts the breadcrumb with «Admin».
The customer's cabinet never passes `admin`. The way back is in the cabinet's rail («Admin», shown to the
owner's team only).

## A message from the service is a Notice, never a white card

White cards are the person's data. Anything the SERVICE says — «these are examples», «the trial ends on…»,
«the plan's limit is almost used», «the payment failed» — is a `Notice`: a soft coloured ground, an icon on
the left, a short bold title, one line of text, the action on the right, optionally a cross that hides it.

```tsx
<Notice tone="info" title={t("These are examples")} action={<button className={btnCard}>{t("Delete examples")}</button>} dismissKey="examples" dismissLabel={t("Hide")}>
  {t("These clients and deals are examples. Delete them when you are ready.")}
</Notice>
```

Tones by meaning: `info` — for your information (examples, a hint); `ok` — good news (a trial is on, paid);
`warn` — act soon (a limit is almost used); `danger` — something is broken (a payment failed). One action
at most. A limit's notice always carries «Upgrade». Rows that are examples carry a small «example» label
(`StatusPill tone="neutral" size="compact"`) on its own line or in the corner — never squeezing the name.

## Dialogs: a card opens wide, a question is narrow

- **A card (a deal, a client, a task, any record) opens and is edited in the wide dialog** — `Dialog`'s
  default, `size="card"`: about 1060px on a computer, never wider than the window minus its margins, the
  whole screen on a phone. The title with the cross stays on top, the buttons stay at the bottom, only the
  middle scrolls.
- **Lay the fields out in 3–4 columns by meaning** (who · what · when · money) with `dialogGrid`; a long
  field (notes, a description) takes the whole row — `dialogWide`; a medium one half — `dialogHalf`. The
  goal: the whole card is seen without scrolling on an ordinary screen.
- Buttons go into `footer` (secondary first, primary last); the card's «Delete» goes into `footerStart`
  (the left end).
- **The narrow dialog is for questions only** — `size="question"`: a confirmation («Delete?» —
  `ConfirmDialog` already uses it) or one short field. Never edit a card in it.
- `width="max-w-…"` still works for an odd case, but a card editor narrower than 900px on a computer is
  answered "Not done yet".

```tsx
<Dialog open={open} title={deal.title} onClose={close} footerStart={<DeleteButton />} footer={<><Cancel /><Save /></>}>
  <div className={dialogGrid}>
    <Field label={t("Client")} /> <Field label={t("Phone")} /> <Field label={t("Manager")} /> <Field label={t("Amount")} />
    <div className={dialogWide}><Notes /></div>
  </div>
</Dialog>
```

## Dark theme

`AppShell` takes `theme="dark"`: everything inside turns dark by token values alone (tokens.css,
`[data-theme="dark"]`). So: colours only through the tokens (`bg-app-bg`, `text-app-foreground`, `card`…);
`bg-white` is fine (it follows the theme), but never `text-white` / `bg-black` / a hex colour for text or a
surface — they do not follow. The same rule is what makes the ready themes work — see «Themes».

## Themes

An app may wear a ready theme — `theme: "<id>"` in `app.config.ts` (`playful-tech`, `dark-console`,
`hairline-product`, `gradient-productivity`, `light-antiqua`, `fashion-masthead`, `product-billboard`,
`liquid-glass`, `glass-black`, `glass-white`, `bitmap-grotesk`, `apiway` (Apiway as it looks now — what a new app gets when the person named no other look), and the first version of each as `<id>-2`; none = the Apiway look described above). The theme redraws the
cabinet and the back office through token values and the kit's own parts; it is chosen ONCE for the app and
never mixed. What each one looks like and its do / don't: `apiway-kit/design-system/themes/<id>/README.md`.

So that every theme works on your screen:

- **Build from the kit's constants and components** — `btn`, `btnGhost`, `btnCard`, `btnRow`, `card`,
  `tableWrap`, `input`, `textarea`, `panelTitle`, `sectionTitle`, `th`, `StatusPill`, `Notice`, `Tabs`,
  `Dialog`, `Select`, `Switch`. They carry the hooks a theme styles (shape, capitals, borders, heading font).
  A button or a card written by hand keeps the Apiway shape inside a themed app.
- **Colours only through tokens**: `bg-app-*`, `text-app-*`, `border-app-*`, `bg-white` (the card surface).
  Never a hex colour, `text-white`, `bg-black`, `bg-gray-*`. Something that must be the primary colour (a
  progress bar, a mark) is `bg-app-primary` / `text-app-primary-ink`, an accent is `text-app-accent` — not
  `bg-app-foreground`, which is the INK and in a theme differs from the primary button.
- **Corners only through tokens**: `rounded-app-card` (cards, dialogs), `rounded-app-box` (notices, tall
  fields), `rounded-app-pill` (buttons, fields), `rounded-app-chip` (status), `rounded-app-md/lg/xl`. Not
  `rounded-[20px]`, `rounded-2xl`, or `rounded-full` on anything but an avatar or a dot — a square theme must
  be able to square it.
- **Shadows only `shadow-app-*`** — a theme turns them into hairlines or hard offsets.
- **Data is `app-data`**: an id, an email, an address, a key, an amount in a table — add the class; a theme
  with a monospace sets them in it, the others leave them as they are.
- Never put `backdrop-filter` on a panel yourself (it traps a dialog opened inside it); a glass theme
  (`liquid-glass`, `glass-black`, `glass-white` and their `-2`) blurs behind `card` / `tableWrap` / `Dialog` / menus by itself.
- A dark-by-nature theme (`dark-console`, `liquid-glass`, `glass-black` and their `-2`) has no light side: show «Dark theme» only when
  `APP_THEME_HAS_DARK_SWITCH` is true.
- A screen outside `AppShell` that belongs to the inside (sign-in, a full-screen editor) puts
  `data-app-theme={APP_THEME}` on its root and renders `<ThemeFonts />`.

## Lists and tables

- A list of records is a real `<table>` inside `tableWrap`, with `th` / `td` / `tr`. Never flex rows
  pretending to be a table.
- Give columns widths that add up; on a phone hide secondary columns (`hidden sm:table-cell`)
  instead of squeezing them.
- The row's status is a `StatusPill`; the row's actions: one `btnRow` + a `RowMenu` (⋯) as the last
  column.
- Empty state: one sentence saying what will appear here, and the one action that makes it appear.
  No big illustration box.

## Type scale

12px body, table cells and labels · 13–14px buttons · 14px tabs and notice titles · 16px card titles · 20px dialog titles.
Nothing smaller than 11px. On a phone, inputs use 16px text (`max-sm:text-[16px]`) so iOS does not
zoom in.

## Line breaks with manners

A line never breaks between a first name and a surname ("Anna Smith", "A. Smith"), between a number and what it counts
("10 days", "1 November", "$500"), before a separator ("·", "/", "|", a dash) or after an article or a short preposition.
One word alone on the last line of a heading or a short paragraph is a defect. Glue with a no-break space when the text is
DRAWN (a helper over the text), never typed into the stored text; a short label gets `white-space: nowrap`. A website's
text goes through the core's `typograph` (`lib/site-core/locale.ts`), which already does all of this.

## Icons

`lucide-react` (already installed): 20px in the rail, 16px inline, stroke = `currentColor`.
Never emoji as icons.

## Motion

Only the tokens: `duration-[var(--duration-fast)]`, `ease-[var(--ease-smooth-out)]`. Short and
calm — nothing bounces. Respect reduced motion (tokens.css already does).

## Pop-ups close by clicking past them

Every menu, dropdown, popover and dialog closes when the person clicks anywhere outside it and on
Escape. Listen for `mousedown` outside the element (armed one tick after opening, so the opening click
does not close it) and for `keydown` Escape. If the page shows an iframe, also close when the window
loses focus to it — a click inside an iframe never reaches the page. A pop-up that stays open after a
click past it reads as stuck.

The ready parts already do it — take them instead of writing your own: `Select` (choose one value),
`RowMenu` (the ⋯ menu of actions), `Popover` (a small panel from a button: a link field, a colour choice,
a filter with several controls; `children` may be `(close) => …`), `Dialog` / `ConfirmDialog`. Your own
panel: `useDismiss(ref, open, close)`. `Dialog` is not a portal — never render it inside an element with
`zoom`, a transform or `container-type`. Two-to-four choices side by side («Computer / Phone», «List /
Board») are a `Segmented`, as wide as its words — not `tabTrack`, which is for a full-width row of tabs.

**Side panels (drawers) too.** A panel that slides in from the edge (a cart, filters, a details panel)
closes the same way: a click past it, Escape, a click into an iframe. Two exceptions only: while a file
is being dragged in, and while a pop-up the panel itself opened is up (a click inside that pop-up is
not "past" the panel). A floating button (chat bubble, help) never covers an open panel — move it or
hide it while the panel is open.

## Phone — required, every screen, every change

Build the phone, the tablet and the computer version AT THE SAME TIME — never "desktop now, phone
later". **Screens** — every app and site works at all of these, one list for every kit:

| | width × height |
|---|---|
| phone | 360×800, 390×844 |
| large phone | 430×932 |
| tablet | 768×1024 (portrait), 1024×768 (landscape) |
| laptop | 1280×800, 1366×768 |
| desktop | 1440×900, 1920×1080 |

Before every preview update look at the phone (390), the tablet (768) and the computer (1440) in a
browser if you have one. When you report done, Apiway opens every page at all the sizes above and
answers "Not done yet" when a page scrolls sideways, text or a button is cut by the screen edge or a
picture is broken (a website's home page: also when the first screen does not fit). The kit gives you
the patterns; use them:

- **Navigation:** below 1024 px the shell shows a bottom tab bar with icons and short labels (more than
  five sections → "More"). No horizontal scrolling navigation, no visible scrollbars. A section's name
  that does not fit a tab gets a `short` one in its `NavItem` («Homework» for «Homework to check») — the
  rail and the breadcrumb keep the full `label`. A count on a section (new requests) is `NavItem.badge`.
- **An inner screen** (opened with «← Back»: one board, one record, an editor) has no breadcrumb — give it
  a visible `<h1 className={pageHeading}>`; a section's own page keeps `pageTitle` (the breadcrumb names it).
- **A pipeline / board:** on a phone ONE stage at a time — a row of stage chips with counts on top, the
  stage's cards as a vertical list below, "Move to…" in a card instead of dragging. Never a board that
  scrolls sideways with the next column peeking in.
- **Tables:** hide secondary columns (`hidden sm:table-cell`), never squeeze them. On a computer a table
  takes the whole width and a long value (a name, an email) wraps or is shown whole — no «Sergey Litvi…».
- **A dialog of a card** fills the phone's screen; its fields go one under another.
- Tap targets at least 40 px; inputs 16 px text (`max-sm:text-[16px]`) so iOS does not zoom in.
- No page scrolls sideways at any of the screens above, 360 px included. Nothing is cut off. A long name wraps or truncates with a
  title — it never pushes the layout wider.

## Done means it looks finished

No placeholders or lorem ipsum, no empty screen without a one-line hint and its action, the same
spacing and fonts everywhere, realistic example data (marked `is_example`).
