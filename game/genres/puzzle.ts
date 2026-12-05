// Ready base: a merge puzzle in the spirit of 2048. Swipe or arrow keys slide the tiles; equal tiles merge.
// The game ends when no move is left. Rework it freely — grid size, rules, theme.
import * as Phaser from "phaser";

import { GAME, hex, type Platform } from "../config";
import { burst, shake, squash } from "../engine/juice";
import { PlayBase } from "../engine/scenes";
import { sfx } from "../engine/sfx";
import { label } from "../engine/ui";

const N = 4;
const COLORS = ["#ffe7a3", "#ffcf3d", "#ffa83d", "#ff7a3d", "#ff4f7b", "#d94fff", "#7a6bff", "#3db8ff", "#3dffb0", "#4fe39a", "#ffffff"];

type Tile = { v: number; obj: Phaser.GameObjects.Container };

export class PuzzleScene extends PlayBase {
  private grid: (Tile | null)[][] = [];
  private cell = 0;
  private ox = 0;
  private oy = 0;
  private busy = false;

  create(): void {
    this.setupPlay();
    const { width, height } = this.scale;
    const side = Math.min(width, height) * ((GAME.platform as Platform) === "phone" ? 0.9 : 0.7);
    this.cell = side / N;
    this.ox = (width - side) / 2;
    this.oy = (height - side) / 2 + ((GAME.platform as Platform) === "phone" ? 60 : 30);
    this.busy = false;
    const board = this.add.graphics();
    board.fillStyle(hex(GAME.look.panel), 0.9).fillRoundedRect(this.ox - 14, this.oy - 14, side + 28, side + 28, GAME.look.radius);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) board.fillStyle(0xffffff, 0.06).fillRoundedRect(this.ox + c * this.cell + 6, this.oy + r * this.cell + 6, this.cell - 12, this.cell - 12, 14);
    this.grid = Array.from({ length: N }, () => Array<Tile | null>(N).fill(null));
    this.add2();
    this.add2();

    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] } as Record<string, [number, number]>)[e.code];
      if (dir) this.move(dir[0], dir[1]);
    });
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      const dx = p.upX - p.downX;
      const dy = p.upY - p.downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
      if (Math.abs(dx) > Math.abs(dy)) this.move(Math.sign(dx), 0);
      else this.move(0, Math.sign(dy));
    });
  }

  private pos(r: number, c: number) {
    return { x: this.ox + c * this.cell + this.cell / 2, y: this.oy + r * this.cell + this.cell / 2 };
  }

  private makeTile(v: number, r: number, c: number): Tile {
    const { x, y } = this.pos(r, c);
    const step = Math.log2(v) - 1;
    const g = this.add.graphics();
    const s = this.cell - 16;
    g.fillStyle(0x000000, 0.25).fillRoundedRect(-s / 2, -s / 2 + 6, s, s, 16);
    g.fillStyle(hex(COLORS[Math.min(step, COLORS.length - 1)])).fillRoundedRect(-s / 2, -s / 2, s, s, 16);
    const t = label(this, 0, 0, String(v), v >= 1000 ? this.cell * 0.28 : this.cell * 0.36, step < 2 ? "#5a4210" : "#ffffff");
    const obj = this.add.container(x, y, [g, t]).setScale(0);
    this.tweens.add({ targets: obj, scale: 1, duration: 140, ease: "Back.Out" });
    return { v, obj };
  }

  private add2(): void {
    const free: [number, number][] = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!this.grid[r][c]) free.push([r, c]);
    if (!free.length) return;
    const [r, c] = Phaser.Utils.Array.GetRandom(free);
    this.grid[r][c] = this.makeTile(Math.random() < 0.9 * (1 / this.tuning.difficulty) ? 2 : 4, r, c);
  }

  private move(dx: number, dy: number): void {
    if (this.busy || this.over) return;
    let moved = false;
    const order = [0, 1, 2, 3];
    const rows = dy > 0 ? [...order].reverse() : order;
    const cols = dx > 0 ? [...order].reverse() : order;
    const merged = new Set<Tile>();
    for (const r of rows)
      for (const c of cols) {
        const tile = this.grid[r][c];
        if (!tile) continue;
        let nr = r;
        let nc = c;
        while (true) {
          const tr = nr + dy;
          const tc = nc + dx;
          if (tr < 0 || tr >= N || tc < 0 || tc >= N) break;
          const other = this.grid[tr][tc];
          if (!other) {
            nr = tr;
            nc = tc;
            continue;
          }
          if (other.v === tile.v && !merged.has(other)) {
            this.grid[r][c] = null;
            other.v *= 2;
            merged.add(other);
            const { x, y } = this.pos(tr, tc);
            this.tweens.add({ targets: tile.obj, x, y, duration: 90, onComplete: () => tile.obj.destroy() });
            this.time.delayedCall(90, () => this.bump(other, tr, tc));
            this.addScore(other.v);
            moved = true;
            nr = -1;
          }
          break;
        }
        if (nr >= 0 && (nr !== r || nc !== c)) {
          this.grid[r][c] = null;
          this.grid[nr][nc] = tile;
          const { x, y } = this.pos(nr, nc);
          this.tweens.add({ targets: tile.obj, x, y, duration: 90 });
          moved = true;
        }
      }
    if (!moved) {
      shake(this, 0.004, 80);
      return;
    }
    this.busy = true;
    this.time.delayedCall(110, () => {
      this.busy = false;
      this.add2();
      if (!this.canMove()) this.end();
    });
  }

  private bump(tile: Tile, r: number, c: number): void {
    const { x, y } = this.pos(r, c);
    tile.obj.destroy();
    const fresh = this.makeTile(tile.v, r, c);
    tile.obj = fresh.obj;
    tile.obj.setScale(1);
    squash(this, tile.obj, 1.18, 1.18, 80);
    sfx.merge(Math.log2(tile.v));
    if (tile.v >= 64) burst(this, x, y, hex(COLORS[Math.min(Math.log2(tile.v) - 1, COLORS.length - 1)]), 14, 300);
  }

  private canMove(): boolean {
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const t = this.grid[r][c];
        if (!t) return true;
        if (c + 1 < N && this.grid[r][c + 1]?.v === t.v) return true;
        if (r + 1 < N && this.grid[r + 1][c]?.v === t.v) return true;
      }
    return false;
  }
}
