// First-person controls that feel like a real shooter out of the box: raw mouse (no OS acceleration), no jumps when
// the mouse is captured, a sensitivity the player sets in the pause menu (kept in the browser), smooth acceleration
// and braking, sprint, jump, crouch, and keys by their place on the keyboard (any layout). Tune CONTROLS to the
// reference; keep the feel: the camera never lags behind the mouse, the body speeds up and stops within ~0.1 s.
import * as THREE from "three";

export const CONTROLS = {
  /**
   * Radians per mouse pixel at sensitivity 1 ≈ 0.07° — the middle of what PC shooters ship (CS/Valorant players sit
   * around 0.04–0.1° per count). 0.0022 felt twitchy on a high-DPI mouse with raw input; the player tunes the rest.
   */
  radPerPixel: 0.0012,
  /** Radians per touch pixel (dragging on the right half of a phone screen). */
  radPerTouchPixel: 0.004,
  fov: 78,
  walk: 4.6,
  sprint: 7.2,
  crouch: 2.3,
  /** Aiming down sights slows the walk to this share. */
  aimSlow: 0.55,
  /** How fast the body reaches the wanted speed, and how fast it stops (per second). */
  accel: 14,
  friction: 12,
  airControl: 0.3,
  jump: 5.2,
  gravity: 16,
  eye: 1.6,
  crouchEye: 1.05,
};

const SENS_KEY = "game.sensitivity";
const INVERT_KEY = "game.invertY";

export type MoveInput = { fwd: number; side: number; sprint: boolean; crouch: boolean; jump: boolean; aim: boolean };

export class FpsControls {
  yaw = 0;
  pitch = 0;
  readonly vel = new THREE.Vector3();
  /** Height of the feet above the floor (0 on the floor). */
  feet = 0;
  onGround = true;
  crouching = false;
  sprinting = false;
  private eye: number = CONTROLS.eye;
  private hadLock = false;
  private off: (() => void)[] = [];
  sensitivity = Number(read(SENS_KEY)) || 1;
  invertY = read(INVERT_KEY) === "1";

  constructor(
    private canvas: HTMLCanvasElement,
    private camera: THREE.PerspectiveCamera,
    private opts: { active: () => boolean; onLockLost: () => void; aimScale: () => number },
  ) {
    const on = <K extends keyof DocumentEventMap>(type: K, fn: (e: DocumentEventMap[K]) => void) => {
      document.addEventListener(type, fn);
      this.off.push(() => document.removeEventListener(type, fn));
    };
    on("mousemove", (e) => {
      if (!opts.active()) return;
      // Captured: every move turns. Not captured (refused, e.g. inside a frame): turn while a button is held.
      if (this.locked || e.buttons) this.look(e.movementX, e.movementY, CONTROLS.radPerPixel);
    });
    on("pointerlockchange", () => {
      if (this.locked) this.hadLock = true;
      else if (this.hadLock && opts.active()) opts.onLockLost();
    });
  }

  get locked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** True once the mouse was captured at least once: clicks then only shoot after it is captured again. */
  get canLock(): boolean {
    return this.hadLock;
  }

  /** Captures the mouse with raw input; falls back to normal capture; a refusal is fine (drag to look). */
  lock(): void {
    const el = this.canvas as HTMLCanvasElement & { requestPointerLock(o?: { unadjustedMovement?: boolean }): Promise<void> | void };
    try {
      const p = el.requestPointerLock({ unadjustedMovement: true });
      if (p && "catch" in p) p.catch(() => Promise.resolve(el.requestPointerLock()).catch(() => undefined));
    } catch {
      try {
        void Promise.resolve(el.requestPointerLock()).catch(() => undefined);
      } catch {
        /* blocked: drag to look */
      }
    }
  }

  unlock(): void {
    if (this.locked) document.exitPointerLock();
  }

  look(dx: number, dy: number, radPerPixel: number): void {
    // Chrome sometimes reports a huge jump right after capture: drop it instead of spinning the player around.
    if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return;
    const k = radPerPixel * this.sensitivity * this.opts.aimScale();
    this.yaw -= dx * k;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * k * (this.invertY ? -1 : 1), -1.5, 1.5);
  }

  setSensitivity(v: number): void {
    this.sensitivity = THREE.MathUtils.clamp(v, 0.1, 5);
    write(SENS_KEY, String(this.sensitivity));
  }

  setInvertY(v: boolean): void {
    this.invertY = v;
    write(INVERT_KEY, v ? "1" : "0");
  }

  /** Moves the camera for one frame. `collide` slides the position along walls (it gets the wanted change). */
  update(dt: number, input: MoveInput, collide: (pos: THREE.Vector3, delta: THREE.Vector3) => void): { moving: boolean; speed: number } {
    this.crouching = input.crouch;
    this.sprinting = input.sprint && input.fwd > 0 && !input.aim && !input.crouch && this.onGround;
    const max = this.crouching ? CONTROLS.crouch : this.sprinting ? CONTROLS.sprint : CONTROLS.walk * (input.aim ? CONTROLS.aimSlow : 1);
    const wish = new THREE.Vector3(input.side, 0, -input.fwd);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).multiplyScalar(max);

    const rate = (wish.lengthSq() > 0 ? CONTROLS.accel : CONTROLS.friction) * (this.onGround ? 1 : CONTROLS.airControl);
    const k = 1 - Math.exp(-rate * dt);
    this.vel.x += (wish.x - this.vel.x) * k;
    this.vel.z += (wish.z - this.vel.z) * k;

    if (input.jump && this.onGround && !this.crouching) {
      this.vel.y = CONTROLS.jump;
      this.onGround = false;
    }
    this.vel.y -= CONTROLS.gravity * dt;
    this.feet += this.vel.y * dt;
    if (this.feet <= 0) {
      this.feet = 0;
      this.vel.y = 0;
      this.onGround = true;
    }

    collide(this.camera.position, new THREE.Vector3(this.vel.x * dt, 0, this.vel.z * dt));
    this.eye += ((this.crouching ? CONTROLS.crouchEye : CONTROLS.eye) - this.eye) * (1 - Math.exp(-14 * dt));
    const speed = Math.hypot(this.vel.x, this.vel.z);
    return { moving: speed > 0.3, speed };
  }

  /** The camera height and look for this frame; `bob` and `shake` are added on top. */
  apply(bob: number, shakeX: number, shakeY: number): void {
    this.camera.position.y = this.feet + this.eye + bob;
    this.camera.rotation.set(this.pitch + shakeX, this.yaw + shakeY, 0, "YXZ");
  }

  dispose(): void {
    this.off.forEach((f) => f());
    this.unlock();
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}
