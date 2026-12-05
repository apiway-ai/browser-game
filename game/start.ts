// Starts the game inside a page element with the engine the game needs: Phaser for a 2D game (main.ts), Three.js
// for a 3D one (genres/fps.ts, genres/rts.ts or your own). Only the chosen engine is downloaded by the player.
import { GAME, is3D } from "./config";

export async function startGame(parent: HTMLElement): Promise<{ destroy: (removeCanvas: boolean) => void }> {
  if (GAME.genre === "rts") return (await import("./genres/rts")).startRts(parent);
  if (is3D(GAME.genre)) return (await import("./genres/fps")).startFps(parent);
  return (await import("./main")).startGame(parent);
}
