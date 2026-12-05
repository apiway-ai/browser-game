/**
 * Themes — ready looks for the INSIDE screens of an app (the cabinet and the back office). One app uses
 * one theme, named in `app.config.ts` (`theme: "dark-console"`); no `theme` = the Apiway look.
 *
 * A theme is `themes/<id>/tokens.css` (values only — colours, radii, shadows, fonts, the tones of the rail
 * and of the admin bar, the button's shape) plus a line here. See README.md for how to add one.
 */
export type ThemeInfo = {
  /** What the person sees when choosing. */
  name: string;
  /** Dark by nature: the «Dark theme» switch has nothing to switch — hide it (`themeHasDarkSwitch`). */
  dark: boolean;
  /**
   * The stylesheet with the theme's fonts, or null when it needs none.
   * Every family of the reworked looks has Cyrillic; the `-2` looks keep their first faces.
   * ponytail: a plain link to Google Fonts — the build needs no network and a page without it still reads
   * (system fonts), but the visitor's browser asks Google. Self-host through next/font if that ever matters.
   */
  fontsHref: string | null;
  /** Translucent panels over a backdrop (themes/base.css → «Glass»): AppShell sets data-app-glass. */
  glass?: boolean;
};

const gf = (families: string) => `https://fonts.googleapis.com/css2?${families}&display=swap`;

export const THEMES = {
  /** «Apiway»: the look of Apiway itself — a near-white page with soft pink and peach light, clear white glass with 28px corners, a solid black pill, Onest. What a new app wears when no other look was named (`DEFAULT_THEME`). */
  apiway: {
    name: "Apiway",
    dark: false,
    glass: true,
    fontsHref: gf("family=Onest:wght@400;500;600"),
  },
  /** «Cream studio»: warm cream, off-white cards, ink buttons with 8px corners, coral marks, display-serif headings. */
  "playful-tech": {
    name: "Cream studio",
    dark: false,
    fontsHref: gf("family=Noto+Serif+Display:wght@400;500&family=Onest:wght@400;500;600"),
  },
  /** «Dark console»: cool near-black, hairlines, a lime button, monospace for data, labels and buttons. */
  "dark-console": {
    name: "Dark console",
    dark: true,
    fontsHref: gf("family=Golos+Text:wght@500;600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500"),
  },
  /** «Hairline product»: warm white and hairlines, a near-black button with 6px corners, green on small marks. */
  "hairline-product": {
    name: "Hairline product",
    dark: false,
    fontsHref: gf("family=Onest:wght@400;500;600"),
  },
  /** «Gradient productivity»: white panes with big corners, a near-black pill, one mint → sky → indigo gradient. */
  "gradient-productivity": {
    name: "Gradient productivity",
    dark: false,
    fontsHref: gf("family=Manrope:wght@500;600;700;800"),
  },
  /** «Light antiqua»: warm paper, a green-black button, large old-style serif headings, deep green marks. */
  "light-antiqua": {
    name: "Light antiqua",
    dark: false,
    fontsHref: gf("family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Golos+Text:wght@400;500;600"),
  },
  /** «Fashion masthead»: pure black and white, hairlines, no corners, serif titles, small spaced capitals. */
  "fashion-masthead": {
    name: "Fashion masthead",
    dark: false,
    fontsHref: gf("family=Prata&family=Commissioner:wght@300;400;500"),
  },
  /** «Product billboard»: warm sand, pale cards with very round corners, a navy-black button, indigo accent. */
  "product-billboard": {
    name: "Product billboard",
    dark: false,
    fontsHref: gf("family=Geologica:wght@300;400;500;600"),
  },
  /** «Liquid glass»: near-black blue page with azure and cyan light, translucent blurred panels, blue-glass buttons. */
  "liquid-glass": {
    name: "Liquid glass",
    dark: true,
    glass: true,
    fontsHref: gf("family=Wix+Madefor+Display:wght@500;600&family=Inter:wght@400;500;600"),
  },
  /** «Black glass»: neutral smoked glass over black with a silver light, a solid white button — no colour at all. */
  "glass-black": {
    name: "Black glass",
    dark: true,
    glass: true,
    fontsHref: gf("family=Wix+Madefor+Display:wght@500;600&family=Inter:wght@400;500;600"),
  },
  /** «White glass»: frosted white panels over pastel light, a near-black button; its dark side is Black glass. */
  "glass-white": {
    name: "White glass",
    dark: false,
    glass: true,
    fontsHref: gf("family=Wix+Madefor+Display:wght@500;600&family=Inter:wght@400;500;600"),
  },
  /** «Bitmap grotesk»: loud retro square — 2px ink frames, grey title bars, coral bands, mono labels. */
  "bitmap-grotesk": {
    name: "Bitmap grotesk",
    dark: false,
    fontsHref: gf("family=Onest:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500"),
  },

  // The FIRST versions of the eleven looks, kept beside the reworked ones (owner, 2026-10-03): same ids + "-2".
  // Their heading faces are the original ones; two are Latin-only and carry a :lang(…) companion in tokens.css.
  /** The first version. warm cream, near-black hairlines, a pink square button with a hard shadow, serif headings. */
  "playful-tech-2": {
    name: "Cream studio 2",
    dark: false,
    fontsHref: gf("family=Instrument+Serif:ital@0;1&family=Playfair+Display:wght@400;500&family=Inter:wght@400;500;600"),
  },
  /** The first version. Three dark greys split by hairlines, a deep-green button, a mint accent, monospace for data. */
  "dark-console-2": {
    name: "Dark console 2",
    dark: true,
    fontsHref: gf("family=Manrope:wght@500;600&family=Inter:wght@400;500;600&family=Source+Code+Pro:wght@400;500"),
  },
  /** The first version. white and hairlines, a near-black button, blue only on small marks, a light rail. */
  "hairline-product-2": {
    name: "Hairline product 2",
    dark: false,
    fontsHref: gf("family=Inter:wght@400;500;600"),
  },
  /** The first version. white with hairlines, a near-black icon rail whose active item is a gradient, bold headings. */
  "gradient-productivity-2": {
    name: "Gradient productivity 2",
    dark: false,
    fontsHref: gf("family=Plus+Jakarta+Sans:wght@600;700&family=Manrope:wght@700&family=Inter:wght@400;500;600"),
  },
  /** The first version. warm off-white, white cards with a soft low shadow, a brown-black pill, light serif headings. */
  "light-antiqua-2": {
    name: "Light antiqua 2",
    dark: false,
    fontsHref: gf("family=Noto+Serif+Display:ital,wght@0,300;0,400;1,300&family=Onest:wght@400;500;600"),
  },
  /** The first version. black and white, hairlines, no corners, serif titles, small spaced capitals, a black block button. */
  "fashion-masthead-2": {
    name: "Fashion masthead 2",
    dark: false,
    fontsHref: gf("family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Jost:wght@300;400;500"),
  },
  /** The first version. white cards on light grey with no lines, a blue pill — the only colour that acts, a dark segmented control. */
  "product-billboard-2": {
    name: "Product billboard 2",
    dark: false,
    fontsHref: gf("family=Inter:wght@400;500;600"),
  },
  /** The first version. «Liquid glass»: near-black violet page with a glow, translucent blurred panels, small violet-glass buttons. */
  "liquid-glass-2": {
    name: "Liquid glass 2",
    dark: true,
    glass: true,
    fontsHref: gf("family=Geist:wght@500;600&family=Inter:wght@400;500;600"),
  },
  /** The first version. «Black glass»: neutral smoked glass over black with a silver light, a solid white button — no colour at all. */
  "glass-black-2": {
    name: "Black glass 2",
    dark: true,
    glass: true,
    fontsHref: gf("family=Geist:wght@500;600&family=Inter:wght@400;500;600"),
  },
  /** The first version. «White glass»: frosted white panels over pastel light, a near-black button; its dark side is Black glass. */
  "glass-white-2": {
    name: "White glass 2",
    dark: false,
    glass: true,
    fontsHref: gf("family=Geist:wght@500;600&family=Inter:wght@400;500;600"),
  },
  /** The first version. loud retro square — ink hairlines with a double frame, black title bars, pink bands, mono labels. */
  "bitmap-grotesk-2": {
    name: "Bitmap grotesk 2",
    dark: false,
    fontsHref: gf("family=Inter+Tight:wght@400;500;600&family=JetBrains+Mono:wght@400;500"),
  },
} satisfies Record<string, ThemeInfo>;

export type ThemeId = keyof typeof THEMES;

/** The look of a NEW app whose brief names no reference and no ready look. An app whose config names no theme keeps the first Apiway look (tokens.css), so nothing built before changes. */
export const DEFAULT_THEME: ThemeId = "apiway";

/** The theme a config names, or undefined (the Apiway look) when it names none or one that does not exist. */
export function themeId(value: unknown): ThemeId | undefined {
  // Own keys only: `in` would also accept "constructor" or "__proto__".
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(THEMES, value) ? (value as ThemeId) : undefined;
}

/** Whether the theme's panels are translucent glass (data-app-glass). */
export function themeIsGlass(id: ThemeId | undefined): boolean {
  return !!id && (THEMES[id] as ThemeInfo).glass === true;
}

/** Whether Account → Interface should offer «Dark theme»: not when the theme is dark already. */
export function themeHasDarkSwitch(id: ThemeId | undefined): boolean {
  return !id || !THEMES[id].dark;
}
