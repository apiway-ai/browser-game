/**
 * Addresses of this app. Apiway runs it twice: the preview at `<slug>--preview.<domain>` (only the
 * owner can open it) and the published app at `<slug>.<domain>`; `APP_URL` is the address of the
 * copy that is running. With the owner's own domain connected, the published app's `APP_URL` is
 * `https://www.<their domain>` and `APIWAY_APP_DOMAIN` names it in both copies. Server only.
 */

/** This copy's own address, without a trailing slash ("" in a bare `npm run dev`). */
export function appUrl(): string {
  return (process.env.APP_URL ?? "").trim().replace(/\/+$/, "");
}

/**
 * The published app's address — for everything handed to the outside world: a form's link and embed
 * code, a link in a notification or in a task. Copied from the preview it still points at the app
 * people use, never at the preview.
 */
export function publishedUrl(): string {
  const raw = appUrl();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    // The owner's own domain wins: canonical, sitemap and OG then point at it even from the preview.
    const own = (process.env.APIWAY_APP_DOMAIN ?? "").trim();
    if (own) {
      url.hostname = own;
      return url.origin;
    }
    const [first, ...rest] = url.hostname.split(".");
    url.hostname = [first.replace(/--preview$/, ""), ...rest].join(".");
    return url.origin;
  } catch {
    return raw;
  }
}
