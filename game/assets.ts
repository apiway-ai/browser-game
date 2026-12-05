// The game's pictures. Put the files in public/game/ and name them here; a key that is missing (or whose file is
// not there yet) is drawn as a styled shape instead, so the game always runs. Pictures are generated in the
// game's style or taken from free CC0 packs — never cut out of the original game or its videos.

export const ASSETS: Record<string, string> = {
  // hero: "/game/hero.png",
  // enemy: "/game/enemy.png",
  // coin: "/game/coin.png",
  // background: "/game/background.png",
};

/**
 * Sprites generated on a flat magenta background (#ff00ff): name them here and the loader cuts the magenta out,
 * so they stand on the game's own background. Ask the image model for «on a plain flat #ff00ff background, no shadow».
 */
export const CUTOUT = new Set<string>([
  // "hero", "enemy", "coin",
]);

/**
 * 3D models (GLB) for a 3D game: the level, the enemy, the weapon in hand. Made in Blender or taken from CC0 packs
 * (Kenney, Quaternius, Poly Haven) — write the source of each in public/game/CREDITS.md. A missing one is drawn with
 * shapes. The level file may hold empties named «start» and «spawn…» (engine3d/level.ts).
 */
export const MODELS: Record<string, string> = {
  // level: "/game/level.glb",
  // enemy: "/game/enemy.glb",
  // gun: "/game/gun.glb",
};
