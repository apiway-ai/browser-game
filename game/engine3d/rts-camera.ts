// The camera of a strategy / builder / tower defense game, with the bindings players' hands know: the arrows (and WASD
// when the letters are not commands — `wasd: true`) and
// the screen edges pan, the wheel zooms toward the cursor, the middle button drags to rotate, Space jumps home.
// Pan speed grows with the height, so it feels the same zoomed in and out; everything is smoothed per second, not
// per frame. Ground picking (`groundAt`) turns a screen point into a point on the floor.
import * as THREE from "three";

export const RTS_CAMERA = { minHeight: 14, maxHeight: 70, pitch: 0.95, panSpeed: 1.1, edge: 18, zoomStep: 0.12, smooth: 10 };

export class RtsCamera {
  target = new THREE.Vector3();
  height = 30;
  yaw = 0;
  private want = { target: new THREE.Vector3(), height: 30, yaw: 0 };
  private mouse = { x: -1, y: -1, inside: false };
  private rotating = false;
  private off: (() => void)[] = [];
  private ray = new THREE.Raycaster();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(
    private camera: THREE.PerspectiveCamera,
    private el: HTMLElement,
    private keys: Set<string>,
    private bounds = { minX: -80, maxX: 80, minZ: -80, maxZ: 80 },
    private active: () => boolean = () => true,
    /** StarCraft-like games keep letters for commands and pan with the arrows; a builder may pan with WASD too. */
    private wasd = false,
  ) {
    const on = <K extends keyof HTMLElementEventMap>(t: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void, opt?: AddEventListenerOptions) => {
      t.addEventListener(type, fn as EventListener, opt);
      this.off.push(() => t.removeEventListener(type, fn as EventListener));
    };
    on(el, "mousemove", (e) => {
      const r = el.getBoundingClientRect();
      this.mouse = { x: e.clientX - r.left, y: e.clientY - r.top, inside: true };
      if (this.rotating) this.want.yaw -= e.movementX * 0.006;
    });
    on(el, "mouseleave", () => (this.mouse.inside = false));
    on(el, "mousedown", (e) => {
      if (e.button === 1) {
        this.rotating = true;
        e.preventDefault();
      }
    });
    on(window, "mouseup", (e) => e.button === 1 && (this.rotating = false));
    on(
      el,
      "wheel",
      (e) => {
        if (!this.active()) return;
        e.preventDefault();
        const before = this.want.height;
        this.want.height = THREE.MathUtils.clamp(before * (1 + Math.sign(e.deltaY) * RTS_CAMERA.zoomStep), RTS_CAMERA.minHeight, RTS_CAMERA.maxHeight);
        // Zoom toward the point under the cursor, like map apps.
        const p = this.groundAt(e.clientX, e.clientY);
        if (p) this.want.target.lerp(p, (1 - this.want.height / before) * 0.9);
      },
      { passive: false },
    );
  }

  /** Puts the camera over a point at once. */
  jump(p: THREE.Vector3): void {
    this.want.target.copy(p).setY(0);
    this.target.copy(this.want.target);
  }

  /** The point on the floor under a screen point (client coordinates). */
  groundAt(clientX: number, clientY: number): THREE.Vector3 | null {
    const r = this.el.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const out = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.ground, out);
  }

  update(dt: number): void {
    if (this.active()) {
      const k = this.keys;
      const w = this.wasd;
      let x = ((w && k.has("KeyD")) || k.has("ArrowRight") ? 1 : 0) - ((w && k.has("KeyA")) || k.has("ArrowLeft") ? 1 : 0);
      let z = ((w && k.has("KeyS")) || k.has("ArrowDown") ? 1 : 0) - ((w && k.has("KeyW")) || k.has("ArrowUp") ? 1 : 0);
      const m = this.mouse;
      if (m.inside && !this.rotating) {
        const r = this.el.getBoundingClientRect();
        if (m.x < RTS_CAMERA.edge) x -= 1;
        if (m.x > r.width - RTS_CAMERA.edge) x += 1;
        if (m.y < RTS_CAMERA.edge) z -= 1;
        if (m.y > r.height - RTS_CAMERA.edge) z += 1;
      }
      const speed = this.want.height * RTS_CAMERA.panSpeed * dt;
      const move = new THREE.Vector3(Math.sign(x), 0, Math.sign(z)).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.want.yaw).multiplyScalar(speed);
      this.want.target.add(move);
    }
    const b = this.bounds;
    this.want.target.x = THREE.MathUtils.clamp(this.want.target.x, b.minX, b.maxX);
    this.want.target.z = THREE.MathUtils.clamp(this.want.target.z, b.minZ, b.maxZ);
    const k = 1 - Math.exp(-RTS_CAMERA.smooth * dt);
    this.target.lerp(this.want.target, k);
    this.height += (this.want.height - this.height) * k;
    this.yaw += (this.want.yaw - this.yaw) * k;
    const back = this.height / Math.tan(RTS_CAMERA.pitch);
    const offset = new THREE.Vector3(0, this.height, back).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);
  }

  dispose(): void {
    this.off.forEach((f) => f());
  }
}
