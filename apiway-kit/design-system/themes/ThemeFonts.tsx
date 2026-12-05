import { APP_THEME_FONTS } from "./current";

/**
 * The link to the app theme's fonts — nothing when the app has no theme. `AppShell` renders it itself; a
 * screen OUTSIDE the shell that wears the theme (a sign-in page with `data-app-theme={APP_THEME}`) adds it too.
 * Offline or blocked, the page simply falls back to system fonts.
 */
export function ThemeFonts() {
  return APP_THEME_FONTS ? <link rel="stylesheet" href={APP_THEME_FONTS} /> : null;
}
