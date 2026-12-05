import type { MetadataRoute } from "next";

/**
 * An app is not for search engines: nothing is indexed. A kit that IS for them (the website) ships its
 * own app/robots.ts over this one — a route, not public/robots.txt, so a kit can replace it.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
