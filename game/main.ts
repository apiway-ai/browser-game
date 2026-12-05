// Starts a 2D game (Phaser) inside a page element. Loaded only in the browser, through start.ts.
import * as Phaser from "phaser";

import { GAME, SIZE } from "./config";
import { BootScene, GameOverScene, MenuScene, PauseScene } from "./engine/scenes";
import { ArcadeScene } from "./genres/arcade";
import { PenaltyScene } from "./genres/penalty";
import { PuzzleScene } from "./genres/puzzle";
import { RunnerScene } from "./genres/runner";

// The play scene of this game. Point it at your own scene when you write one (it extends PlayBase).
const BASES: Partial<Record<typeof GAME.genre, typeof RunnerScene | typeof PuzzleScene | typeof ArcadeScene | typeof PenaltyScene>> = { runner: RunnerScene, puzzle: PuzzleScene, arcade: ArcadeScene, penalty: PenaltyScene };
const PLAY = BASES[GAME.genre] ?? RunnerScene;

export function startGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: SIZE.w,
    height: SIZE.h,
    backgroundColor: GAME.look.background,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: "arcade", arcade: { debug: false } },
    input: { activePointers: 2 },
    render: { antialias: true, roundPixels: false },
    fps: { target: 60 },
    scene: [BootScene, MenuScene, PLAY, PauseScene, GameOverScene],
  });
}
