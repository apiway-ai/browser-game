// Ready base: an arcade shooter. The ship follows the finger / mouse (or arrows / WASD) and fires by itself;
// enemies come in waves that grow; a star gives a short triple shot; three lives. Rework it freely.
import * as Phaser from "phaser";

import { GAME, hex, type Platform } from "../config";
import { burst, flash, hitStop, popText, shake } from "../engine/juice";
import { PlayBase } from "../engine/scenes";
import { sfx } from "../engine/sfx";
import { art, label } from "../engine/ui";

export class ArcadeScene extends PlayBase {
  private ship!: Phaser.Physics.Arcade.Sprite;
  private bullets!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private stars!: Phaser.Physics.Arcade.Group;
  private lives = 3;
  private livesText!: Phaser.GameObjects.Text;
  private nextShot = 0;
  private nextEnemy = 0;
  private tripleUntil = 0;
  private invulnerableUntil = 0;
  private target = { x: 0, y: 0 };
  private keys?: Record<string, Phaser.Input.Keyboard.Key>;
  /** Up for a phone (the ship sits at the bottom), right for a computer (the ship sits on the left). */
  private vertical = (GAME.platform as Platform) === "phone";

  create(): void {
    this.setupPlay();
    const { width, height } = this.scale;
    this.lives = 3;
    this.tripleUntil = 0;
    this.invulnerableUntil = 0;
    this.livesText = label(this, 90, 70, "♥♥♥", 44, GAME.look.accent2).setDepth(90);

    // Falling star field for speed.
    const field = this.add.particles(0, 0, "dot", {
      x: this.vertical ? { min: 0, max: width } : width + 10,
      y: this.vertical ? -10 : { min: 0, max: height },
      speedY: this.vertical ? { min: 300, max: 700 } : 0,
      speedX: this.vertical ? 0 : { min: -700, max: -300 },
      scale: { min: 0.1, max: 0.3 },
      alpha: 0.5,
      lifespan: 4000,
      frequency: 60,
    });
    field.setDepth(-4);

    const shipKey = art(this, "hero", { w: 90, h: 96, color: GAME.look.accent, eye: true });
    this.ship = this.physics.add.sprite(this.vertical ? width / 2 : width * 0.15, this.vertical ? height * 0.82 : height / 2, shipKey).setDepth(10);
    this.ship.setDisplaySize(90, 96).setCollideWorldBounds(true);
    if (!this.vertical) this.ship.setAngle(90);
    this.target = { x: this.ship.x, y: this.ship.y };

    this.bullets = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group({ allowGravity: false });
    this.stars = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.bullets, this.enemies, (b, e) => this.kill(b as Phaser.Physics.Arcade.Sprite, e as Phaser.Physics.Arcade.Sprite));
    this.physics.add.overlap(this.ship, this.enemies, (_s, e) => this.hurt(e as Phaser.Physics.Arcade.Sprite));
    this.physics.add.overlap(this.ship, this.stars, (_s, st) => this.power(st as Phaser.Physics.Arcade.Sprite));

    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (p.isDown || !p.wasTouch) this.target = { x: p.x, y: this.vertical ? p.y - 90 : p.y };
    });
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => (this.target = { x: p.x, y: this.vertical ? p.y - 90 : p.y }));
    this.keys = this.input.keyboard?.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT") as Record<string, Phaser.Input.Keyboard.Key> | undefined;
  }

  private fire(time: number): void {
    const key = art(this, "bullet", { w: 18, h: 44, color: GAME.look.ink, round: 9 });
    const spread = time < this.tripleUntil ? [-0.25, 0, 0.25] : [0];
    for (const a of spread) {
      const b = this.bullets.create(this.ship.x, this.ship.y, key) as Phaser.Physics.Arcade.Sprite;
      const v = 1300;
      if (this.vertical) b.setVelocity(Math.sin(a) * v, -Math.cos(a) * v);
      else b.setVelocity(Math.cos(a) * v, Math.sin(a) * v).setAngle(90);
    }
    sfx.shoot();
  }

  private spawnEnemy(time: number): void {
    const { width, height } = this.scale;
    const key = art(this, "enemy", { w: 84, h: 80, color: GAME.look.accent2, eye: true });
    const e = this.enemies.create(this.vertical ? Phaser.Math.Between(60, width - 60) : width + 60, this.vertical ? -60 : Phaser.Math.Between(60, height - 60), key) as Phaser.Physics.Arcade.Sprite;
    const level = 1 + (time - this.startedAt) / 20000;
    const v = (220 + Math.random() * 160) * level * this.tuning.speed;
    if (this.vertical) e.setVelocity(Phaser.Math.Between(-80, 80), v).setFlipY(true);
    else e.setVelocity(-v, Phaser.Math.Between(-80, 80)).setAngle(-90);
    e.setData("hp", level > 2 && Math.random() < 0.3 ? 3 : 1);
    if (Math.random() < 0.06) {
      const sk = art(this, "star", { w: 56, h: 56, color: GAME.look.good, round: 28 });
      const st = this.stars.create(e.x, e.y, sk) as Phaser.Physics.Arcade.Sprite;
      st.setVelocity(e.body!.velocity.x * 0.6, e.body!.velocity.y * 0.6);
      this.tweens.add({ targets: st, angle: 360, duration: 1200, repeat: -1 });
    }
  }

  private kill(bullet: Phaser.Physics.Arcade.Sprite, enemy: Phaser.Physics.Arcade.Sprite): void {
    bullet.destroy();
    const hp = (enemy.getData("hp") as number) - 1;
    enemy.setData("hp", hp);
    enemy.setTintFill(0xffffff);
    this.time.delayedCall(50, () => enemy.active && enemy.clearTint());
    sfx.hit();
    if (hp > 0) return;
    burst(this, enemy.x, enemy.y, hex(GAME.look.accent2), 20, 420);
    shake(this, 0.005, 90);
    sfx.explode();
    this.addScore(10, enemy.x, enemy.y);
    enemy.destroy();
  }

  private hurt(enemy: Phaser.Physics.Arcade.Sprite): void {
    if (this.over || this.time.now < this.invulnerableUntil) return;
    enemy.destroy();
    this.lives--;
    this.livesText.setText("♥".repeat(Math.max(0, this.lives)));
    hitStop(this, 100);
    flash(this, hex(GAME.look.accent2), 140);
    shake(this, 0.018, 240);
    burst(this, this.ship.x, this.ship.y, hex(GAME.look.accent), 24, 420);
    if (this.lives <= 0) {
      this.ship.setVisible(false);
      this.end();
      return;
    }
    this.invulnerableUntil = this.time.now + 1500;
    this.tweens.add({ targets: this.ship, alpha: 0.3, duration: 120, yoyo: true, repeat: 5, onComplete: () => this.ship.setAlpha(1) });
  }

  private power(star: Phaser.Physics.Arcade.Sprite): void {
    star.destroy();
    this.tripleUntil = this.time.now + 6000;
    sfx.power();
    popText(this, this.ship.x, this.ship.y - 90, "Triple shot!", GAME.look.good, 46);
  }

  update(time: number, delta: number): void {
    if (this.over) return;
    const k = this.keys;
    const step = 900 * (delta / 1000);
    if (k) {
      if (k.LEFT.isDown || k.A.isDown) this.target.x -= step;
      if (k.RIGHT.isDown || k.D.isDown) this.target.x += step;
      if (k.UP.isDown || k.W.isDown) this.target.y -= step;
      if (k.DOWN.isDown || k.S.isDown) this.target.y += step;
    }
    this.ship.x = Phaser.Math.Linear(this.ship.x, this.target.x, 0.25);
    this.ship.y = Phaser.Math.Linear(this.ship.y, this.target.y, 0.25);
    if (time > this.nextShot) {
      this.fire(time);
      this.nextShot = time + 190;
    }
    if (time > this.nextEnemy) {
      this.spawnEnemy(time);
      const level = 1 + (time - this.startedAt) / 20000;
      this.nextEnemy = time + Math.max(220, 900 / level / this.tuning.difficulty);
    }
    const { width, height } = this.scale;
    for (const g of [this.bullets, this.enemies, this.stars])
      for (const o of g.getChildren() as Phaser.Physics.Arcade.Sprite[]) if (o.x < -150 || o.x > width + 150 || o.y < -150 || o.y > height + 150) o.destroy();
  }
}
