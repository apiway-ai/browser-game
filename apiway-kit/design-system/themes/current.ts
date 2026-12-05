/** The theme of THIS app — what `app.config.ts` says. The kit's frame (AppShell) and toasts read it here. */
import { appConfig } from "@/app.config";

import { THEMES, themeHasDarkSwitch, themeId, themeIsGlass, type ThemeInfo } from "./index";

/** undefined = the Apiway look. Goes into `data-app-theme` on whatever should be drawn in the theme. */
export const APP_THEME = themeId(appConfig.theme);
/** The link to the theme's fonts (null when it has none) — the root layout or AppShell puts it on the page. */
export const APP_THEME_FONTS: string | null = APP_THEME ? (THEMES[APP_THEME] as ThemeInfo).fontsHref : null;
/** false when the theme is dark by nature — then do not show the «Dark theme» switch. */
export const APP_THEME_HAS_DARK_SWITCH = themeHasDarkSwitch(APP_THEME);
/** "" when the theme's panels are glass — goes into `data-app-glass` next to `data-app-theme`; undefined otherwise. */
export const APP_THEME_GLASS: "" | undefined = themeIsGlass(APP_THEME) ? "" : undefined;
