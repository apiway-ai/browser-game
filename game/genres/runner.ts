// Ready base: an endless runner. Tap / click / Space to jump (double jump in the air), jump over obstacles,
// collect coins; the speed grows. Rename, restyle and rework it freely — it is a start, not a rule.
import * as Phaser from "phaser";

import { GAME, type Platform } from "../config";
import { burst, hitStop, popText, shake, squash } from "../engine/juice";
import { PlayBase } from "../engine/scenes";
import { sfx } from "../engine/sfx";
import { art, label } from "../engine/ui";

export class RunnerScene extends PlayBase {
  private hero!: Phaser.Physics.Arcade.Sprite;
  private obstacles!: Phaser.Physics.Arcade.Group;
  private coins!: Phaser.Physics.Arcade.Group;
  private ground!: Phaser.GameObjects.Rectangle;
  private groundY = 0;
  private speed = 0;
  private jumps = 0;
  private nextSpawn = 0;
  private hills: Phaser.GameObjects.TileSprite[] = [];
  private hint?: Phaser.GameObjects.Text;
  private spawned = 0;

  create(): void {
    this.setupPlay();
    const { width, height } = this.scale;
    this.groundY = height * ((GAME.platform as Platform) === "phone" ? 0.78 : 0.82);
    this.speed = 520 * this.tuning.speed;
    this.jumps = 0;
    // A new player first sees the hero run and the hint; the first obstacle comes after a breath, and the first few
    // come far apart (the kit's rule: the first loss no sooner than ~20 seconds for a new player).
    this.nextSpawn = this.time.now + 2600;
    this.spawned = 0;

    // Parallax: two layers of hills moving slower than the ground.
    this.hills = [0.25, 0.5].map((f, i) => {
      const key = `hill${i}`;
      if (!this.textures.exists(key)) {
        const g = this.make.graphics({ x: 0, y: 0 }, false);
        g.fillStyle(0xffffff, 0.07 + i * 0.05);
        for (let k = 0; k < 4; k++) g.fillEllipse(128 + k * 256, 260, 340, 300 - i * 80);
        g.generateTexture(key, 1024, 260);
        g.destroy();
      }
      const t = this.add.tileSprite(0, this.groundY - 240 + i * 40, width, 260, key).setOrigin(0).setDepth(-5 + i);
      t.setData("f", f);
      return t;
    });

    this.ground = this.add.rectangle(0, this.groundY, width, this.scale.height - this.groundY, Phaser.Display.Color.HexStringToColor(GAME.look.panel).color).setOrigin(0);
    this.physics.add.existing(this.ground, true);

    const heroKey = art(this, "hero", { w: 88, h: 100, color: GAME.look.accent, eye: true });
    this.hero = this.physics.add.sprite(width * ((GAME.platform as Platform) === "phone" ? 0.25 : 0.18), this.groundY - 120, heroKey);
    this.hero.setGravityY(2600).setDepth(10);
    this.hero.setDisplaySize(88, 100);
    // A forgiving hitbox: a graze that looks like a miss is a miss.
    (this.hero.body as Phaser.Physics.Arcade.Body).setSize(this.hero.width * 0.7, this.hero.height * 0.8);
    this.hint = label(this, width / 2, this.groundY - 330, GAME.texts.tapToJump, 46, GAME.look.ink);
    this.tweens.add({ targets: this.hint, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
    this.physics.add.collider(this.hero, this.ground, () => {
      if (this.jumps > 0) squash(this, this.hero, 1.2, 0.8, 80);
      this.jumps = 0;
    });

    this.obstacles = this.physics.add.group({ allowGravity: false, immovable: true });
    this.coins = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.hero, this.obstacles, () => this.crash());
    this.physics.add.overlap(this.hero, this.coins, (_h, c) => this.collect(c as Phaser.Physics.Arcade.Sprite));

    this.input.on("pointerdown", () => this.jump());
    this.input.keyboard?.on("keydown-SPACE", () => this.jump());
    this.input.keyboard?.on("keydown-UP", () => this.jump());
    this.input.keyboard?.on("keydown-W", () => this.jump());
  }

  private jump(): void {
    if (this.over || this.jumps >= 2) return;
    if (this.hint) {
      this.hint.destroy();
      this.hint = undefined;
    }
    this.hero.setVelocityY(this.jumps === 0 ? -1180 : -1000);
    this.jumps++;
    sfx.jump();
    squash(this, this.hero, 0.8, 1.25, 90);
    if (this.jumps === 2) burst(this, this.hero.x, this.hero.y + 40, 0xffffff, 8, 200);
  }

  private spawn(): void {
    const { width } = this.scale;
    const tall = this.spawned > 3 && Phaser.Math.Between(0, 3) === 0;
    const key = art(this, tall ? "obstacleTall" : "obstacle", { w: 70, h: tall ? 150 : 90, color: GAME.look.accent2 });
    const o = this.obstacles.create(width + 60, this.groundY, key) as Phaser.Physics.Arcade.Sprite;
    o.setOrigin(0.5, 1).setVelocityX(-this.speed);
    (o.body as Phaser.Physics.Arcade.Body).setSize(o.width * 0.8, o.height * 0.9);
    // Coins in an arc over the obstacle — the player is pulled into the jump.
    const coinKey = art(this, "coin", { w: 44, h: 50, color: GAME.look.good, round: 22 });
    const n = Phaser.Math.Between(2, 4);
    for (let i = 0; i < n; i++) {
      const c = this.coins.create(width + 60 + (i - (n - 1) / 2) * 70, this.groundY - (tall ? 260 : 200) - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 60, coinKey) as Phaser.Physics.Arcade.Sprite;
      c.setVelocityX(-this.speed);
      this.tweens.add({ targets: c, scaleX: 0.3, duration: 400, yoyo: true, repeat: -1 });
    }
  }

  private collect(coin: Phaser.Physics.Arcade.Sprite): void {
    burst(this, coin.x, coin.y, Phaser.Display.Color.HexStringToColor(GAME.look.good).color, 10, 260);
    coin.destroy();
    sfx.coin();
    this.addScore(5, coin.x, coin.y - 30);
  }

  private crash(): void {
    if (this.over) return;
    hitStop(this, 90);
    burst(this, this.hero.x, this.hero.y, Phaser.Display.Color.HexStringToColor(GAME.look.accent2).color, 26, 480);
    sfx.explode();
    shake(this, 0.02, 300);
    this.hero.setTint(0xff6666);
    popText(this, this.hero.x, this.hero.y - 80, "Ouch!", GAME.look.accent2, 52);
    this.end();
  }

  update(time: number, delta: number): void {
    if (this.over) return;
    const dt = delta / 1000;
    // The speed grows with time; difficulty from the admin page makes it grow faster.
    this.speed += 9 * dt * this.tuning.difficulty;
    for (const h of this.hills) h.tilePositionX += this.speed * dt * (h.getData("f") as number);
    if (time > this.nextSpawn) {
      this.spawn();
      this.spawned++;
      const warmup = this.spawned < 4 ? 900 : 0;
      const gap = Phaser.Math.Between(900, 1600) / (this.speed / 520) / this.tuning.difficulty;
      this.nextSpawn = time + Math.max(520, gap) + warmup;
    }
    for (const o of [...this.obstacles.getChildren(), ...this.coins.getChildren()] as Phaser.Physics.Arcade.Sprite[]) {
      o.setVelocityX(-this.speed);
      if (o.x < -120) {
        if (this.obstacles.contains(o)) this.addScore(1);
        o.destroy();
      }
    }
    this.hero.angle = Phaser.Math.Clamp((this.hero.body?.velocity.y ?? 0) / 40, -12, 18);
  }
}
