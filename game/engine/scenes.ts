// The frame every game shares: loading → menu → play → game over, and a pause on top. The play scene itself is
// one of game/genres/ (or the agent's own) and extends PlayBase.
import * as Phaser from "phaser";

import { ASSETS, CUTOUT } from "../assets";
import { emit } from "../bus";
import { GAME, hex } from "../config";
import { confetti, flash, popText, pulse, shake } from "./juice";
import { finishRun, getTuning, loadTuning, localBest, startRun } from "./scores";
import { isMuted, setMuted, sfx, startMusic, unlockAudio } from "./sfx";
import { backdrop, button, label, roundButton } from "./ui";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload(): void {
    const { width, height } = this.scale;
    const bar = this.add.graphics();
    this.load.on("progress", (p: number) => {
      bar.clear().fillStyle(hex(GAME.look.panel)).fillRoundedRect(width * 0.2, height / 2, width * 0.6, 24, 12);
      bar.fillStyle(hex(GAME.look.accent)).fillRoundedRect(width * 0.2, height / 2, Math.max(24, width * 0.6 * p), 24, 12);
    });
    // A file that fails to load is skipped: the play scene falls back to a shape (ui.ts art()).
    this.load.on("loaderror", () => undefined);
    for (const [key, url] of Object.entries(ASSETS)) this.load.image(key, url);
  }

  create(): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff).fillCircle(8, 8, 8).generateTexture("dot", 16, 16);
    g.destroy();
    for (const key of CUTOUT) if (this.textures.exists(key)) cutMagenta(this, key);
    void loadTuning();
    this.scene.start("menu");
  }
}

/** Replaces a sprite's magenta background (#ff00ff and its near shades) with transparency, once at load. */
function cutMagenta(scene: Phaser.Scene, key: string): void {
  const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const canvas = document.createElement("canvas");
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, gr, b] = [d[i], d[i + 1], d[i + 2]];
    if (r > 180 && b > 180 && gr < 110) d[i + 3] = 0;
    else if (r > 150 && b > 150 && gr < 140) d[i + 3] = 120; // soften the edge
  }
  ctx.putImageData(img, 0, 0);
  scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
}

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
  }

  create(): void {
    const { width, height } = this.scale;
    backdrop(this);
    const title = label(this, width / 2, height * 0.3, GAME.title, Math.min(110, (width * 1.6) / Math.max(6, GAME.title.length)), GAME.look.ink);
    title.setWordWrapWidth(width * 0.86);
    this.tweens.add({ targets: title, y: title.y - 14, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.InOut" });

    const best = localBest();
    if (best > 0) label(this, width / 2, height * 0.42, `${GAME.texts.best}: ${best}`, 38, GAME.look.inkMuted);

    const play = button(this, width / 2, height * 0.58, GAME.texts.play, () => this.scene.start("play"), { w: 420, h: 120, size: 54 });
    pulse(this, play, 1.05);
    button(this, width / 2, height * 0.58 + 150, GAME.texts.leaderboard, () => emit("open-leaderboard"), { w: 420, h: 92, size: 36, color: GAME.look.panel, ink: GAME.look.ink });
    soundButton(this);

    this.input.keyboard?.once("keydown-SPACE", () => {
      unlockAudio();
      this.scene.start("play");
    });
    this.input.keyboard?.once("keydown-ENTER", () => {
      unlockAudio();
      this.scene.start("play");
    });
  }
}

function soundButton(scene: Phaser.Scene): void {
  const { width } = scene.scale;
  const b = roundButton(scene, width - 70, 70, isMuted() ? "✕" : "♪", () => {
    setMuted(!isMuted());
    (b.list[1] as Phaser.GameObjects.Text).setText(isMuted() ? "✕" : "♪");
  });
}

/**
 * The base of every play scene: score, the pause button, the run's start and end. A genre (or the agent's own
 * game) extends it and calls `addScore` and `end()`; everything around — sound, juice, saving, the game-over
 * screen — is already here.
 */
export abstract class PlayBase extends Phaser.Scene {
  protected score = 0;
  protected scoreText!: Phaser.GameObjects.Text;
  protected startedAt = 0;
  protected over = false;
  /** The owner's knobs from the admin page: multiply your speeds and spawn rates by these. */
  protected tuning = getTuning();

  constructor() {
    super("play");
  }

  /** Call first in your create(). */
  protected setupPlay(): void {
    const { width } = this.scale;
    this.score = 0;
    this.over = false;
    this.tuning = getTuning();
    this.startedAt = this.time.now;
    unlockAudio();
    startMusic();
    void startRun();
    backdrop(this);
    this.scoreText = label(this, width / 2, 80, "0", 64).setDepth(90);
    roundButton(this, width - 70, 70, "II", () => this.pauseGame());
    this.input.keyboard?.on("keydown-ESC", () => this.pauseGame());
    this.input.keyboard?.on("keydown-P", () => this.pauseGame());
    this.game.events.on(Phaser.Core.Events.BLUR, this.autoPause, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.BLUR, this.autoPause, this));
  }

  private autoPause(): void {
    if (!this.over && this.sys.isActive()) this.pauseGame();
  }

  protected addScore(points: number, x?: number, y?: number): void {
    if (this.over) return;
    this.score += points;
    this.scoreText.setText(String(this.score));
    this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 70, yoyo: true });
    if (x !== undefined && y !== undefined) popText(this, x, y, `+${points}`);
  }

  protected pauseGame(): void {
    if (this.over) return;
    this.scene.pause();
    this.scene.launch("pause");
  }

  /** The run is over: a loss shakes and sounds sad, a win sounds happy; then the game-over screen. */
  protected end(won = false): void {
    if (this.over) return;
    this.over = true;
    if (won) {
      sfx.win();
      confetti(this);
    } else {
      sfx.lose();
      shake(this, 0.014, 260);
      flash(this, hex(GAME.look.accent2), 160);
    }
    const score = this.score;
    this.time.delayedCall(700, () => this.scene.start("over", { score }));
  }
}

export class PauseScene extends Phaser.Scene {
  constructor() {
    super("pause");
  }

  create(): void {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.55).setOrigin(0).setInteractive();
    label(this, width / 2, height * 0.36, GAME.texts.paused, 72);
    const resume = () => {
      this.scene.stop();
      this.scene.resume("play");
    };
    button(this, width / 2, height * 0.52, GAME.texts.resume, resume, { w: 400 });
    button(this, width / 2, height * 0.52 + 140, GAME.texts.menu, () => {
      this.scene.stop("play");
      this.scene.start("menu");
    }, { w: 400, color: GAME.look.panel, ink: GAME.look.ink });
    this.input.keyboard?.once("keydown-ESC", resume);
    this.input.keyboard?.once("keydown-SPACE", resume);
  }
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("over");
  }

  create(data: { score: number }): void {
    const { width, height } = this.scale;
    backdrop(this);
    const score = data.score ?? 0;
    label(this, width / 2, height * 0.2, GAME.texts.score, 44, GAME.look.inkMuted);
    const big = label(this, width / 2, height * 0.3, "0", 140, GAME.look.accent);
    const counter = { v: 0 };
    this.tweens.add({ targets: counter, v: score, duration: Math.min(1200, 300 + score * 6), ease: "Cubic.Out", onUpdate: () => big.setText(String(Math.round(counter.v))) });
    const bestText = label(this, width / 2, height * 0.41, `${GAME.texts.best}: ${Math.max(localBest(), score)}`, 40, GAME.look.inkMuted);

    void finishRun(score).then(({ best, newBest }) => {
      if (!this.sys.isActive()) return;
      bestText.setText(`${GAME.texts.best}: ${best}`);
      if (newBest) {
        label(this, width / 2, height * 0.12, GAME.texts.newBest, 56, GAME.look.good);
        confetti(this);
        sfx.win();
      }
      emit("game-over", { score, best, newBest });
    });

    const again = button(this, width / 2, height * 0.56, GAME.texts.again, () => this.scene.start("play"), { w: 440, h: 116, size: 50 });
    pulse(this, again, 1.04);
    button(this, width / 2, height * 0.56 + 140, GAME.texts.leaderboard, () => emit("open-leaderboard"), { w: 440, h: 92, size: 36, color: GAME.look.panel, ink: GAME.look.ink });
    button(this, width / 2, height * 0.56 + 250, GAME.texts.share, () => emit("share"), { w: 440, h: 92, size: 36, color: GAME.look.panel, ink: GAME.look.ink });
    this.input.keyboard?.once("keydown-SPACE", () => this.scene.start("play"));
    this.input.keyboard?.once("keydown-ENTER", () => this.scene.start("play"));
  }
}
