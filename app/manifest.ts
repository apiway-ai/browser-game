import type { MetadataRoute } from "next";

import { GAME, type Platform } from "@/game/config";

/** "Add to Home Screen": the game opens full-screen with its own icon, like an app — no store, no review. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: GAME.title,
    short_name: GAME.title.slice(0, 12),
    start_url: "/",
    display: "fullscreen",
    orientation: (GAME.platform as Platform) === "phone" ? "portrait" : "landscape",
    background_color: GAME.look.background,
    theme_color: GAME.look.background,
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
