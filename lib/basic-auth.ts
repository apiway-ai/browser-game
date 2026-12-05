/**
 * A browser password (HTTP Basic) for a copy that runs WITHOUT Apiway — an open-source copy hosted elsewhere. On
 * Apiway the platform signs people in before a request reaches the app (APIWAY_ENV is set) and none of this runs.
 * Edge-safe: used by proxy.ts as well as by server code.
 */

/** True when the Authorization header carries `user:password`. */
export function basicAuthOk(header: string | null, user: string, password: string): boolean {
  const [scheme, encoded] = (header ?? "").split(" ");
  if (scheme !== "Basic" || !encoded) return false;
  let given = "";
  try {
    given = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
  } catch {
    return false;
  }
  const want = `${user}:${password}`;
  if (given.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= given.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}

/** The 401 that makes the browser ask for the password. */
export function basicAuthChallenge(realm: string, text: string): Response {
  return new Response(text, { status: 401, headers: { "WWW-Authenticate": `Basic realm="${realm}", charset="UTF-8"` } });
}
