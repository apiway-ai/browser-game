// The game's own interface pieces, drawn in GAME.look: buttons, labels, the background, round icon buttons.
// Change the look in config.ts and every screen follows.
import * as Phaser from "phaser";

import { GAME, hex } from "../config";
import { sfx, unlockAudio } from "./sfx";
import { squash } from "./juice";

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size = 40, color = GAME.look.ink): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, { fontFamily: GAME.look.font, fontSize: `${size}px`, color, fontStyle: "bold", align: "center", stroke: "#00000055", strokeThickness: size / 8 })
    .setOrigin(0.5);
}

/** A big rounded button with a shadow; it squashes and clicks when pressed. */
export function button(scene: Phaser.Scene, x: number, y: number, text: string, onClick: () => void, opts: { w?: number; h?: number; color?: string; ink?: string; size?: number } = {}): Phaser.GameObjects.Container {
  const w = opts.w ?? 360;
  const h = opts.h ?? 104;
  const r = Math.min(GAME.look.radius, h / 2);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.28).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, r);
  g.fillStyle(hex(opts.color ?? GAME.look.accent)).fillRoundedRect(-w / 2, -h / 2, w, h, r);
  g.fillStyle(0xffffff, 0.18).fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h * 0.38, r * 0.7);
  const t = scene.add
    .text(0, 0, text, { fontFamily: GAME.look.font, fontSize: `${opts.size ?? 44}px`, color: opts.ink ?? "#1a1a2e", fontStyle: "bold" })
    .setOrigin(0.5);
  const c = scene.add.container(x, y, [g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
  c.on("pointerover", () => scene.tweens.add({ targets: c, scale: 1.05, duration: 90 }));
  c.on("pointerout", () => scene.tweens.add({ targets: c, scale: 1, duration: 90 }));
  c.on("pointerdown", () => {
    unlockAudio();
    sfx.click();
    squash(scene, c, 0.94, 0.94, 70);
  });
  c.on("pointerup", () => onClick());
  return c;
}

/** A round icon button (pause, sound, back) — `glyph` is drawn as text so no icon files are needed. */
export function roundButton(scene: Phaser.Scene, x: number, y: number, glyph: string, onClick: () => void, size = 84): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillCircle(0, 5, size / 2);
  g.fillStyle(hex(GAME.look.panel), 0.92).fillCircle(0, 0, size / 2);
  g.lineStyle(4, hex(GAME.look.ink), 0.25).strokeCircle(0, 0, size / 2 - 2);
  const t = scene.add.text(0, 0, glyph, { fontFamily: GAME.look.font, fontSize: `${size * 0.46}px`, color: GAME.look.ink, fontStyle: "bold" }).setOrigin(0.5);
  const c = scene.add.container(x, y, [g, t]).setSize(size, size).setInteractive({ useHandCursor: true }).setDepth(80);
  c.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
    e.stopPropagation();
    unlockAudio();
    sfx.click();
    squash(scene, c, 0.9, 0.9, 60);
  });
  c.on("pointerup", (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
    e.stopPropagation();
    onClick();
  });
  return c;
}

/** The backdrop: a vertical gradient and a few soft shapes, or the `background` picture when there is one. */
export function backdrop(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  if (scene.textures.exists("background")) {
    const img = scene.add.image(width / 2, height / 2, "background");
    img.setScale(Math.max(width / img.width, height / img.height)).setDepth(-10);
    return;
  }
  const g = scene.add.graphics().setDepth(-10);
  g.fillGradientStyle(hex(GAME.look.backgroundTop), hex(GAME.look.backgroundTop), hex(GAME.look.background), hex(GAME.look.background), 1);
  g.fillRect(0, 0, width, height);
  for (let i = 0; i < 7; i++) {
    g.fillStyle(0xffffff, 0.03 + (i % 3) * 0.015);
    g.fillCircle(((i * 397) % width) + 40, ((i * 263) % height) + 60, 60 + ((i * 53) % 140));
  }
}

/** A picture by key when its file was loaded, else a styled shape texture made once under the same key. */
export function art(scene: Phaser.Scene, key: string, shape: { w: number; h: number; color: string; round?: number; eye?: boolean }): string {
  if (scene.textures.exists(key)) return key;
  const { w, h, color } = shape;
  const r = shape.round ?? Math.min(w, h) * 0.22;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x000000, 0.22).fillRoundedRect(0, 6, w, h - 6, r);
  g.fillStyle(hex(color)).fillRoundedRect(0, 0, w, h - 6, r);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(4, 4, w - 8, (h - 6) * 0.35, r * 0.7);
  if (shape.eye) {
    g.fillStyle(0xffffff).fillCircle(w * 0.68, h * 0.34, Math.max(4, w * 0.13));
    g.fillStyle(0x111111).fillCircle(w * 0.72, h * 0.34, Math.max(2, w * 0.06));
  }
  g.generateTexture(key, w, h);
  g.destroy();
  return key;
}
