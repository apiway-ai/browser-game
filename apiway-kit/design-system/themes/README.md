# Themes — ready looks for the inside screens

The cabinet and the back office of an app are drawn with the Apiway kit. A **theme** redraws them as another
product family — page and card colours, lines instead of shadows, the button's shape, the rail, the admin
bar, the fonts — without touching a single component. One app uses one theme.

| id | reads as | by nature | pairs with the website style |
|---|---|---|---|
| *(none)* | the first Apiway look: grey plane, white cards, black pills, Martian Grotesk — what an app built before 2026-10-12 wears | light (+ dark switch) | any |
| `apiway` (Apiway) | Apiway as it is now: a near-white page with soft pink and peach light, clear white glass with 28px corners, a solid black pill, Onest. **The look of a new app when the person named no other** | light, glass (dark side = `glass-black`) | any |
| `playful-tech` (Cream studio) | warm cream, off-white cards, ink buttons, coral marks, display-serif headings | light (+ dark switch) | `playful-tech` |
| `dark-console` (Dark console) | cool near-black, hairlines, lime button, monospace labels and data | dark (no switch) | `dark-console` |
| `hairline-product` (Hairline product) | warm white and hairlines, near-black button, green marks, a light rail | light (+ dark switch) | `hairline-product` |
| `gradient-productivity` (Gradient productivity) | white panes with big corners, near-black pill, one mint → indigo gradient on the rail | light (+ dark switch) | `gradient-productivity` |
| `light-antiqua` (Light antiqua) | warm paper, green-black button, large old-style serif headings | light (+ dark switch) | `light-antiqua` |
| `fashion-masthead` (Fashion masthead) | pure black and white, hairlines, square, serif titles, small spaced capitals | light (+ dark switch) | `fashion-masthead` |
| `product-billboard` (Product billboard) | warm sand, pale cards with very round corners, navy-black button, indigo accent | light (+ dark switch) | `product-billboard` |
| `liquid-glass` (Liquid glass) | translucent blurred panels over azure and cyan light, blue-glass buttons | dark (no switch), glass | `liquid-glass` |
| `glass-black` (Black glass) | smoked glass over black with a silver light, a solid white button, no colour | dark (no switch), glass | `glass-black` |
| `glass-white` (White glass) | frosted white glass over pastel light, a near-black button | light, glass (dark side = `glass-black`) | `glass-white` |
| `bitmap-grotesk` (Bitmap grotesk) | square, 2px ink frames, grey title bars, coral bands, mono labels | light (+ dark switch) | `bitmap-grotesk` |

**The first versions are kept too**: every look above also exists as `<id>-2` (named «… 2») — the look as it was
before the rework, with its original fonts and shapes, paired with the website style `<id>-2`. Each one's
`README.md` describes it. The dark-switch and glass behaviour are the same as the reworked look's.

`pairs.json` says which website style (`app-kit/kits/website/styles/<id>.json`) goes with each theme, so the
site and the inside of one product look like one family.

## Choosing a theme

One line in `app.config.ts`:

```ts
export const appConfig: AppConfig = {
  theme: "dark-console",   // no `theme` = the Apiway look
  …
};
```

Nothing else. `AppShell` reads it (`themes/current.ts`) and puts `data-app-theme="<id>"` on the frame, so the
cabinet and the back office are drawn in the theme whatever the root layout is; toasts carry it too. In an app
without a public site the starter's root layout puts it on `<html>`; in a Web App the customers' sign-in page
(`app/login`) carries it itself.

Set it in `app.config.ts` (`theme: "<id>"`).
keeps only an id of `THEMES` (anything else is dropped — the Apiway look), and `themeForStyle(styleId)` gives
the theme paired with a ready website style (`pairs.json`).

The stylesheet is already imported by `app/globals.css` (`@import "../apiway-kit/design-system/themes/themes.css";`
right AFTER `tokens.css`). Without a theme none of it applies.

**Fonts.** A theme's fonts come from one stylesheet link (`fontsHref` in `index.ts`, Google Fonts) that
`AppShell` puts on the page. The build needs no network; if the link cannot be reached the page falls back to
system fonts and still reads.

**A product in Russian** (or another Cyrillic language): every family a theme names has Cyrillic letters, so
headings and text are set in ONE face in any language — no companion fonts and no `:lang(…)` rules. A new
theme keeps to that: pick families with Cyrillic and list them in `fontsHref`. (The first-version looks
`playful-tech-2` and `gradient-productivity-2` keep Latin-only heading faces and so carry a `:lang(…)` rule
that sets Cyrillic headings in a companion face.)

| theme | headings | text | data |
|---|---|---|---|
| `playful-tech` | Noto Serif Display 500 | Onest | — |
| `dark-console` | Golos Text 600 | Inter | JetBrains Mono |
| `hairline-product` | Onest 500 | Onest | — |
| `gradient-productivity` | Manrope 800 | Manrope | — |
| `light-antiqua` | Cormorant Garamond 500 | Golos Text | — |
| `fashion-masthead` | Prata 400 | Commissioner | — |
| `product-billboard` | Geologica 500 | Geologica | — |
| `liquid-glass`, `glass-black`, `glass-white` | Wix Madefor Display 600 | Inter | — |
| `bitmap-grotesk` | Onest 600 | Onest | IBM Plex Mono |
| *(none)* | Martian Grotesk | Martian Grotesk | — |

**The «Dark theme» switch** (Account → Interface, `AppShell theme="dark"`): every light theme has its own dark
side in its `tokens.css`. `dark-console`, `liquid-glass` and `glass-black` are dark already — there the switch changes nothing, so do not show it:
`APP_THEME_HAS_DARK_SWITCH` from `themes/current.ts` is `false`.

## What a theme is

```
themes/
  index.ts          the list: id → name, dark by nature?, fonts link
  current.ts        the theme of THIS app (reads app.config.ts)
  themes.css        imports base.css and every theme's tokens.css
  base.css          the rules, written once, that read the `--t-*` values
  pairs.json        theme → website style
  <id>/tokens.css   VALUES ONLY — the theme itself
  <id>/README.md    what makes it recognisable: do / don't
```

`tokens.css` gives two kinds of values under `[data-app-theme="<id>"]`:

1. **The kit's own tokens** (`tokens.css` of the design system): `--color-app-*` (surfaces, ink, lines, status,
   notices, the admin bar), `--color-white` (the card surface — the kit's cards are `bg-white`),
   `--color-app-primary` / `--color-app-primary-ink` (the primary button), `--color-app-accent`,
   `--radius-app-*` (`pill` = buttons and fields, `card`, `box`, `chip`, `md`/`lg`/`xl`), `--font-sans`.
2. **Theme values `--t-*`**, read by `base.css` through hooks the kit's parts carry (`app-btn`, `app-card`,
   `app-input`, `app-title`, `app-rail`, `app-chip`, `app-notice`, `app-tab-*`, `app-admin-bar`…):
   headings (`--t-heading-font/-weight/-tracking`, `--t-title-size`, `--t-title-sm-size`), small text
   (`--t-small-size`), data (`--t-data-font`, class `app-data`), table headers (`--t-label-case/-tracking`),
   depth (`--t-card-edge`, `--t-card-shadow`, `--t-menu-edge`, `--t-menu-shadow`), buttons (`--t-btn-case`,
   `-tracking`, `-weight`, `-shadow`, `-hover`, `--t-ghost-edge/-shadow`, `--t-row-btn`, `--t-danger*`),
   the switch, tabs (`--t-tab-line`, `--t-tab-radius`, `--t-tab-track`, `--t-tab-on*`), status pills
   (`--t-chip-*`), notices (`--t-notice-ring`), the rail (`--t-rail-*`) and the back office
   (`--t-admin-*`). A theme gives ALL of them — a missing one leaves that part unstyled.

Optional values (a theme that does not say them keeps the default): `--t-field-radius` (fields shaped
differently from buttons), `--t-ghost-ink` (the second button as an outline in the action
colour), `--t-btn-image` (a gradient on the primary button).

**Glass.** A theme marked `glass: true` in `index.ts` gets translucent panels, on a dark page or a light
one: `AppShell` sets `data-app-glass`, and `base.css` gives cards, the rail, dialogs, menus and the phone's
tab bar a blurred layer BEHIND their content (never `backdrop-filter` on the panel itself — that would trap
dialogs opened inside it). The light behind the glass is a layer pinned to the window, so it is there along
the whole page. The theme says `--t-backdrop` (two or three soft glows over the page colour, in window
percentages), `--t-glass-fill`, `--t-glass-fill-strong` (dialogs, menus), `--t-glass-filter`,
`--t-glass-rim` (inset lines only; the outer shadow is `--t-card-shadow`) and `--t-glass-solid` (where the
browser cannot blur). Keep the glows soft enough that text on a card passes contrast over the brightest one.
See `liquid-glass/`, `glass-black/` and `glass-white/`.

A theme may end with a few rules of its own for what values cannot say (dark-console: monospace buttons;
gradient-productivity: the gradient line under the admin bar; bitmap-grotesk: the window title bar). Keep them few.

## Adding a theme

1. Copy the closest `themes/<id>/` folder, rename it, change the values in `tokens.css` (keep every name) and
   write its `README.md`.
2. Add it to `THEMES` in `index.ts` (name, `dark`, fonts link) and to `themes.css` (`@import`).
3. Add its website style to `pairs.json`.
4. Look at it: every primitive on one page (buttons, fields, a select opened, cards, a table, tabs, the four
   notices, status pills, a dialog), the Account page with all tabs and the back office, at 1440 and 390, and —
   for a light theme — with the dark switch on. Text must stay readable on every surface; hover, the current
   item, disabled and focus must all be visible.

## Rule for whoever builds screens

Themes only reach what is made of the kit: its constants (`btn`, `card`, `input`, `panelTitle`…), its
components and its token classes (`bg-app-*`, `text-app-*`, `rounded-app-*`, `bg-white`). A hex colour,
`text-white`, `bg-black`, `rounded-[20px]`, `rounded-full` on a button, or a button written by hand with
`bg-app-foreground` stays in the Apiway look inside a themed app. See `rules/design.md` → «Themes».
