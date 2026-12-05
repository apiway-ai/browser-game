import type { NextConfig } from "next";

const config: NextConfig = {
  // The Dockerfile ships the standalone server — a small image that starts fast.
  output: "standalone",
  // PGlite (the embedded Postgres used by `npm run dev` without DATABASE_URL) loads its own wasm.
  serverExternalPackages: ["@electric-sql/pglite"],
  // No developer badge in the corner: it gets into every screenshot taken of the running app.
  devIndicators: false,
  // No "X-Powered-By: Next.js": it only tells an attacker what to try.
  poweredByHeader: false,
  // A picture asked for with a version (`?v=`, written by the published site) never changes under that address:
  // the CDN and the browser keep it instead of asking the app again on every visit.
  async headers() {
    return [
      // Security headers on every answer. No X-Frame-Options / frame-ancestors: Apiway's editor shows the preview in
      // a frame, and an owner may embed a form on their own site.
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
      { source: "/content/:path*", has: [{ type: "query", key: "v" }], headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default config;
