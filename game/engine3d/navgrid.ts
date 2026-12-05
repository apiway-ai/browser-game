// Pathfinding for enemies and bots on a grid level (engine3d/level.ts MAP): a flow field from the target cell, so
// every enemy walks around walls and cover instead of pushing into them. Rebuild it a few times a second toward the
// player (`toward(pos)`), then ask each enemy `dir(from)` for the way to go. Cheap: one breadth-first pass per rebuild.
import * as THREE from "three";

export class NavGrid {
  private rows: number;
  private cols: number;
  private dist: Int32Array;
  private lastCell = -1;

  /** `blocked(ch)` says which map letters cannot be walked (walls, windows, cover). */
  constructor(
    private map: string[],
    private cell: number,
    private blocked: (ch: string) => boolean = (ch) => ch === "#" || ch === "W" || ch === "B",
  ) {
    this.rows = map.length;
    this.cols = map[0].length;
    this.dist = new Int32Array(this.rows * this.cols).fill(-1);
  }

  private index(p: THREE.Vector3): number {
    const c = Math.floor((p.x + (this.cols * this.cell) / 2) / this.cell);
    const r = Math.floor((p.z + (this.rows * this.cell) / 2) / this.cell);
    if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) return -1;
    return r * this.cols + c;
  }

  private center(i: number): THREE.Vector3 {
    const r = Math.floor(i / this.cols), c = i % this.cols;
    return new THREE.Vector3(c * this.cell - (this.cols * this.cell) / 2 + this.cell / 2, 0, r * this.cell - (this.rows * this.cell) / 2 + this.cell / 2);
  }

  private free(r: number, c: number): boolean {
    return r >= 0 && c >= 0 && r < this.rows && c < this.cols && !this.blocked(this.map[r][c]);
  }

  /** Rebuilds the field toward a point (skipped when the point stays in the same cell). */
  toward(target: THREE.Vector3): void {
    const start = this.index(target);
    if (start < 0 || start === this.lastCell) return;
    this.lastCell = start;
    this.dist.fill(-1);
    const queue = [start];
    this.dist[start] = 0;
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], r = Math.floor(i / this.cols), c = i % this.cols;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc, n = nr * this.cols + nc;
        if (this.free(nr, nc) && this.dist[n] < 0) {
          this.dist[n] = this.dist[i] + 1;
          queue.push(n);
        }
      }
    }
  }

  /** The unit direction to walk from a point toward the target; null when already in its cell or no way exists. */
  dir(from: THREE.Vector3): THREE.Vector3 | null {
    const i = this.index(from);
    if (i < 0 || this.dist[i] <= 0) return null;
    const r = Math.floor(i / this.cols), c = i % this.cols;
    let best = -1, bestD = this.dist[i];
    // Eight neighbours; a diagonal only when both sides are free, so nobody cuts a corner into a wall.
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (!this.free(nr, nc)) continue;
      if (dr && dc && (!this.free(r + dr, c) || !this.free(r, c + dc))) continue;
      const d = this.dist[nr * this.cols + nc];
      if (d >= 0 && d < bestD) {
        bestD = d;
        best = nr * this.cols + nc;
      }
    }
    if (best < 0) return null;
    return this.center(best).sub(from).setY(0).normalize();
  }
}
