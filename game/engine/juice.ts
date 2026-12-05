// "Juice" — the feedback that makes a game feel alive. Every player action and every hit gets at least one of
// these: a shake, a flash, a burst of particles, a squash, a number that floats up. One line each.
import * as Phaser from "phaser";

import { GAME, hex } from "../config";

export function shake(scene: Phaser.Scene, strength = 0.008, ms = 140): void {
  scene.cameras.main.shake(ms, strength);
}

export function flash(scene: Phaser.Scene, color = 0xffffff, ms = 110): void {
  const c = Phaser.Display.Color.IntegerToColor(color);
  scene.cameras.main.flash(ms, c.red, c.green, c.blue);
}

/** Freezes the action for a moment on a big hit — the player feels the impact. */
export function hitStop(scene: Phaser.Scene, ms = 70): void {
  const physics = (scene as Phaser.Scene & { physics?: Phaser.Physics.Arcade.ArcadePhysics }).physics;
  if (!physics?.world || physics.world.isPaused) return;
  physics.pause();
  scene.tweens.pauseAll();
  window.setTimeout(() => {
    if (!scene.sys.isActive()) return;
    physics.resume();
    scene.tweens.resumeAll();
  }, ms);
}

export function burst(scene: Phaser.Scene, x: number, y: number, color = hex(GAME.look.accent), count = 18, speed = 380): void {
  const emitter = scene.add.particles(x, y, "dot", {
    speed: { min: speed * 0.35, max: speed },
    angle: { min: 0, max: 360 },
    lifespan: { min: 260, max: 620 },
    scale: { start: 1.1, end: 0 },
    gravityY: 500,
    tint: color,
    emitting: false,
  });
  emitter.setDepth(50);
  emitter.explode(count);
  scene.time.delayedCall(800, () => emitter.destroy());
}

/** A number or word that floats up from where it happened ("+10", "Perfect!"). */
export function popText(scene: Phaser.Scene, x: number, y: number, text: string, color = GAME.look.accent, size = 44): void {
  const t = scene.add
    .text(x, y, text, { fontFamily: GAME.look.font, fontSize: `${size}px`, color, fontStyle: "bold", stroke: "#000000", strokeThickness: 6 })
    .setOrigin(0.5)
    .setDepth(60)
    .setScale(0.4);
  scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: "Back.Out" });
  scene.tweens.add({ targets: t, y: y - 90, alpha: 0, duration: 700, delay: 160, ease: "Cubic.In", onComplete: () => t.destroy() });
}

/** Squash and stretch on a jump, a landing or a press. */
export function squash(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, sx = 1.25, sy = 0.78, ms = 90): void {
  const base = { x: (target as unknown as { scaleX: number }).scaleX, y: (target as unknown as { scaleY: number }).scaleY };
  scene.tweens.add({ targets: target, scaleX: base.x * sx, scaleY: base.y * sy, duration: ms, yoyo: true, ease: "Quad.Out" });
}

/** A gentle breathing scale — for buttons and things that ask to be tapped. */
export function pulse(scene: Phaser.Scene, target: Phaser.GameObjects.GameObject, amount = 1.06, ms = 650): Phaser.Tweens.Tween {
  return scene.tweens.add({ targets: target, scale: amount, duration: ms, yoyo: true, repeat: -1, ease: "Sine.InOut" });
}

/** Rains confetti from the top — a new best score, a won level. */
export function confetti(scene: Phaser.Scene, count = 60): void {
  const colors = [GAME.look.accent, GAME.look.accent2, GAME.look.good, GAME.look.ink].map(hex);
  const { width } = scene.scale;
  const emitter = scene.add.particles(0, -20, "dot", {
    x: { min: 0, max: width },
    speedY: { min: 220, max: 520 },
    speedX: { min: -120, max: 120 },
    rotate: { min: 0, max: 360 },
    lifespan: 2400,
    scale: { min: 0.6, max: 1.3 },
    tint: colors,
    emitting: false,
  });
  emitter.setDepth(70);
  emitter.explode(count);
  scene.time.delayedCall(2600, () => emitter.destroy());
}
