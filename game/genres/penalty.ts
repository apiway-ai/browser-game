// Ready base: a penalty shoot-out against a bot, in turns. Shooting: swipe from the ball towards the goal — the
// direction aims, the length is the power, a bent swipe curls the ball. Keeping: when the bot shoots, swipe left,
// right or up to dive. Five kicks each; then sudden death. Rework it freely — rules, number of kicks, looks.
import * as Phaser from "phaser";

import { GAME, hex } from "../config";
import { burst, hitStop, popText, shake, squash } from "../engine/juice";
import { PlayBase } from "../engine/scenes";
import { sfx } from "../engine/sfx";
import { art, label } from "../engine/ui";

const KICKS = 5;
type Turn = "shoot" | "keep";
type Mark = "goal" | "miss";

export class PenaltyScene extends PlayBase {
  private ball!: Phaser.GameObjects.Image;
  private keeper!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private board!: Phaser.GameObjects.Text;
  private dots!: Phaser.GameObjects.Graphics;
  private turn: Turn = "shoot";
  private busy = false;
  private you: Mark[] = [];
  private bot: Mark[] = [];
  private swipe: { x: number; y: number; t: number; path: { x: number; y: number }[] } | null = null;
  private dive: { x: number; y: number } | null = null;
  // The goal, in the 720×1280 frame (or the 1280×720 one): the posts, the bar and the line.
  private g = { left: 0, right: 0, bar: 0, line: 0, cx: 0 };
  private spot = { x: 0, y: 0 };

  create(): void {
    this.setupPlay();
    const { width, height } = this.scale;
    this.you = [];
    this.bot = [];
    this.turn = "shoot";
    this.busy = false;
    const goalW = Math.min(width * 0.62, 560);
    this.g = { left: width / 2 - goalW / 2, right: width / 2 + goalW / 2, bar: height * 0.2, line: height * 0.2 + goalW * 0.42, cx: width / 2 };
    this.spot = { x: width / 2, y: height * 0.8 };
    this.drawPitch();

    this.keeper = this.add.image(this.g.cx, this.g.line - 10, art(this, "keeper", { w: 90, h: 140, color: GAME.look.accent2, eye: true })).setOrigin(0.5, 1).setDepth(5);
    this.ball = this.add.image(this.spot.x, this.spot.y, art(this, "ball", { w: 70, h: 76, color: "#ffffff", round: 35 })).setDepth(10);

    this.board = label(this, width / 2, 150, "", 44).setDepth(90);
    this.dots = this.add.graphics().setDepth(90);
    this.hint = label(this, width / 2, height * 0.92, "", 38, GAME.look.ink).setDepth(90);
    this.tweens.add({ targets: this.hint, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    this.refresh();

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => (this.swipe = { x: p.x, y: p.y, t: this.time.now, path: [{ x: p.x, y: p.y }] }));
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => this.swipe && p.isDown && this.swipe.path.push({ x: p.x, y: p.y }));
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => this.release(p.x, p.y));
    this.nextTurn();
  }

  private drawPitch(): void {
    const { width, height } = this.scale;
    const g = this.add.graphics().setDepth(-4);
    for (let i = 0; i < 10; i++) g.fillStyle(i % 2 ? 0x2f9e4f : 0x34ab56).fillRect(0, (height / 10) * i, width, height / 10);
    g.fillStyle(0x1e2a5a).fillRect(0, 0, width, this.g.bar - 40); // the stand
    for (let i = 0; i < 60; i++) g.fillStyle([0xffcf3d, 0xff4f7b, 0xffffff, 0x8fb3ff][i % 4], 0.5).fillCircle((i * 97) % width, 30 + ((i * 53) % (this.g.bar - 80)), 6);
    g.lineStyle(6, 0xffffff, 0.85).strokeRect(this.g.left - 60, this.g.line, this.g.right - this.g.left + 120, height * 0.22);
    g.fillStyle(0xffffff).fillCircle(this.spot.x, this.spot.y + 8, 7);
    // The net and the frame.
    const net = this.add.graphics().setDepth(-3);
    net.fillStyle(0xffffff, 0.08).fillRect(this.g.left, this.g.bar, this.g.right - this.g.left, this.g.line - this.g.bar);
    net.lineStyle(2, 0xffffff, 0.25);
    for (let x = this.g.left; x <= this.g.right; x += 26) net.lineBetween(x, this.g.bar, x, this.g.line);
    for (let y = this.g.bar; y <= this.g.line; y += 26) net.lineBetween(this.g.left, y, this.g.right, y);
    net.lineStyle(12, 0xffffff).lineBetween(this.g.left, this.g.line, this.g.left, this.g.bar).lineBetween(this.g.left, this.g.bar, this.g.right, this.g.bar).lineBetween(this.g.right, this.g.bar, this.g.right, this.g.line);
  }

  private refresh(): void {
    const goals = (m: Mark[]) => m.filter((x) => x === "goal").length;
    this.board.setText(`You ${goals(this.you)} : ${goals(this.bot)} Bot`);
    const { width } = this.scale;
    this.dots.clear();
    const row = (marks: Mark[], y: number) => {
      const n = Math.max(KICKS, marks.length);
      for (let i = 0; i < n; i++) {
        const x = width / 2 + (i - (n - 1) / 2) * 34;
        const m = marks[i];
        this.dots.fillStyle(m === "goal" ? hex(GAME.look.good) : m === "miss" ? hex(GAME.look.accent2) : 0xffffff, m ? 1 : 0.25).fillCircle(x, y, 11);
      }
    };
    row(this.you, 200);
    row(this.bot, 232);
  }

  private nextTurn(): void {
    if (this.decided()) return this.finish();
    this.turn = this.you.length <= this.bot.length ? "shoot" : "keep";
    this.ball.setPosition(this.spot.x, this.spot.y).setScale(1).setAlpha(1).setAngle(0);
    // The keeper wears the player's colour when the player keeps, the bot's when the bot does.
    this.keeper.setPosition(this.g.cx, this.g.line - 10).setAngle(0).setTint(this.turn === "keep" ? hex(GAME.look.accent) : 0xffffff);
    this.dive = null;
    this.busy = false;
    if (this.turn === "shoot") {
      this.hint.setText("Swipe from the ball to shoot");
    } else {
      // A breath to get ready: a count-down over the ball, then the bot shoots (the reaction window is the flight).
      this.hint.setText("Swipe to dive!");
      this.busy = true;
      [3, 2, 1].forEach((n, i) => this.time.delayedCall(i * 500, () => popText(this, this.spot.x, this.spot.y - 90, String(n), GAME.look.ink, 64)));
      this.time.delayedCall(1550, () => this.botShoots());
    }
  }

  /** Over when one side cannot catch up within five kicks, or after an equal pair of sudden-death kicks. */
  private decided(): boolean {
    const a = this.you.filter((m) => m === "goal").length;
    const b = this.bot.filter((m) => m === "goal").length;
    const ka = this.you.length;
    const kb = this.bot.length;
    if (ka <= KICKS && kb <= KICKS) return a + (KICKS - ka) < b || b + (KICKS - kb) < a || (ka === KICKS && kb === KICKS && a !== b);
    return ka === kb && a !== b;
  }

  private release(x: number, y: number): void {
    const s = this.swipe;
    this.swipe = null;
    if (!s || this.over) return;
    const dx = x - s.x;
    const dy = y - s.y;
    if (this.turn === "keep") {
      if (this.dive || Math.hypot(dx, dy) < 30) return;
      this.dive = { x: Phaser.Math.Clamp(this.g.cx + dx * 2, this.g.left + 30, this.g.right - 30), y: Phaser.Math.Clamp(this.g.line - 10 + Math.min(0, dy) * 1.2, this.g.bar + 120, this.g.line - 10) };
      this.tweens.add({ targets: this.keeper, x: this.dive.x, y: this.dive.y, angle: Phaser.Math.Clamp(dx / 4, -70, 70), duration: 260, ease: "Quad.Out" });
      sfx.jump();
      return;
    }
    if (this.busy || dy > -50 || Math.hypot(s.x - this.ball.x, s.y - this.ball.y) > 160) return;
    // Aim: the swipe's direction carried up to the goal; power: its length; curl: how far its middle bends off the line.
    const power = Phaser.Math.Clamp(Math.hypot(dx, dy) / 700, 0.35, 1.25);
    const t = (this.g.line - 40 - this.ball.y) / dy;
    const tx = this.ball.x + dx * t;
    const ty = this.g.line - 40 - (power - 0.35) * (this.g.line - this.g.bar) * 1.05;
    const mid = s.path[Math.floor(s.path.length / 2)] ?? { x: (s.x + x) / 2, y: (s.y + y) / 2 };
    const curl = Phaser.Math.Clamp((mid.x - (s.x + x) / 2) * 2.2, -220, 220);
    this.kick(tx, ty, curl, "you");
  }

  private botShoots(): void {
    const left = this.g.left + 40;
    const right = this.g.right - 40;
    const tx = Phaser.Math.Between(left - 30, right + 30);
    const ty = Phaser.Math.Between(this.g.bar + 30, this.g.line - 50);
    this.kick(tx, ty, Phaser.Math.Between(-120, 120), "bot");
  }

  private kick(tx: number, ty: number, curl: number, who: "you" | "bot"): void {
    this.busy = true;
    this.hint.setText("");
    sfx.shoot();
    squash(this, this.ball, 1.2, 0.8, 60);
    const from = { x: this.ball.x, y: this.ball.y };
    const flight = (who === "bot" ? 950 : 560) / this.tuning.speed;
    // The bot keeper guesses the side: better with difficulty, never perfect.
    if (who === "you") {
      const reads = Math.random() < Math.min(0.75, 0.35 * this.tuning.difficulty);
      const guess = reads ? tx + Phaser.Math.Between(-40, 40) : Phaser.Math.Between(this.g.left + 40, this.g.right - 40);
      const gy = reads ? Math.max(ty + 60, this.g.bar + 120) : this.g.line - 10;
      this.time.delayedCall(flight * 0.25, () => this.tweens.add({ targets: this.keeper, x: Phaser.Math.Clamp(guess, this.g.left + 30, this.g.right - 30), y: gy, angle: Phaser.Math.Clamp((guess - this.g.cx) / 5, -70, 70), duration: 280, ease: "Quad.Out" }));
    }
    const t = { v: 0 };
    this.tweens.add({
      targets: t,
      v: 1,
      duration: flight,
      ease: "Quad.Out",
      onUpdate: () => {
        const k = t.v;
        const cx = (from.x + tx) / 2 + curl;
        const cy = (from.y + ty) / 2;
        this.ball.x = (1 - k) * (1 - k) * from.x + 2 * (1 - k) * k * cx + k * k * tx;
        this.ball.y = (1 - k) * (1 - k) * from.y + 2 * (1 - k) * k * cy + k * k * ty;
        this.ball.setScale(1 - 0.5 * k).setAngle(k * 720);
      },
      onComplete: () => this.result(tx, ty, who),
    });
  }

  private result(x: number, y: number, who: "you" | "bot"): void {
    const inside = x > this.g.left + 12 && x < this.g.right - 12 && y > this.g.bar + 12 && y < this.g.line;
    const saved = inside && Math.abs(this.keeper.x - x) < 75 && Math.abs(this.keeper.y - 70 - y) < 110;
    const goal = inside && !saved;
    if (who === "you") this.you.push(goal ? "goal" : "miss");
    else this.bot.push(goal ? "goal" : "miss");
    if (goal) {
      shake(this, 0.012, 220);
      burst(this, x, y, hex(who === "you" ? GAME.look.good : GAME.look.accent2), 28, 420);
      popText(this, this.g.cx, this.g.line + 90, who === "you" ? "GOAL!" : "Goal…", who === "you" ? GAME.look.good : GAME.look.accent2, 72);
      if (who === "you") {
        sfx.coin();
        this.addScore(100);
      } else sfx.hit();
    } else if (saved) {
      hitStop(this, 90);
      burst(this, x, y, 0xffffff, 16, 300);
      popText(this, this.g.cx, this.g.line + 90, who === "bot" ? "SAVED!" : "Saved", who === "bot" ? GAME.look.good : GAME.look.accent2, 64);
      if (who === "bot") {
        sfx.power();
        this.addScore(50);
      } else sfx.hit();
    } else {
      popText(this, this.g.cx, this.g.line + 90, "Miss", GAME.look.inkMuted, 60);
      if (who === "bot") this.addScore(50);
    }
    this.refresh();
    this.time.delayedCall(1100, () => this.nextTurn());
  }

  private finish(): void {
    const a = this.you.filter((m) => m === "goal").length;
    const b = this.bot.filter((m) => m === "goal").length;
    if (a > b) this.addScore(200);
    popText(this, this.g.cx, this.scale.height / 2, a > b ? "You win!" : "You lose", a > b ? GAME.look.good : GAME.look.accent2, 90);
    this.time.delayedCall(900, () => this.end(a > b));
  }
}
