// The 3D base: a first-person shooter on Three.js — waves of enemies in an arena, two weapons, aim down sights,
// headshots, cover, health that comes back out of combat. Mouse + WASD on a computer, a stick and buttons on a
// phone. It is a starting point for ANY 3D game: keep what fits the brief, rewrite the rest (a third-person camera,
// a strategy camera from above, cars, space ships…). The level and the models come from engine3d/level.ts.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

import { emit } from "../bus";
import { GAME } from "../config";
import { finishRun, getTuning, loadTuning, localBest, startRun } from "../engine/scores";
import { sfx, startMusic, stopMusic, unlockAudio } from "../engine/sfx";
import { CONTROLS, FpsControls } from "../engine3d/controls";
import { Hud, type Screen } from "../engine3d/hud";
import { inspectSheet, wantsInspect } from "../engine3d/inspect";
import { runPlaytest, wantsPlaytest, type PlayState } from "../playtest";
import { buildLevel, CELL, loadModel, MAP, type Level } from "../engine3d/level";
import { NavGrid } from "../engine3d/navgrid";

/** The weapons. Numbers are per shot; rpm = rounds per minute. Add, remove and retune them from the dossier. */
export const WEAPONS = [
  { name: "Rifle", auto: true, rpm: 600, mag: 30, reload: 1.6, damage: 28, pellets: 1, spread: 0.014, aimSpread: 0.003, recoil: 0.012, range: 120 },
  { name: "Shotgun", auto: false, rpm: 75, mag: 6, reload: 2.2, damage: 16, pellets: 8, spread: 0.07, aimSpread: 0.045, recoil: 0.05, range: 30 },
];
// Movement and mouse feel live in engine3d/controls.ts (CONTROLS); this is the rest of the player.
const PLAYER = { radius: 0.45, health: 100, regenAfter: 4, regenPerSec: 25, aimFov: 50 };
const ENEMY = { health: 100, speed: 2.6, range: 22, fireEvery: 1.3, damage: 8, accuracy: 0.5, headY: 1.62 };
const SCORE = { kill: 100, headshot: 50, wave: 300 };

type Enemy = { root: THREE.Object3D; body: THREE.Mesh; head: THREE.Mesh; hp: number; cooldown: number; mixer?: THREE.AnimationMixer; dying: number };
type Fx = { obj: THREE.Object3D; life: number; max: number };

export function startFps(parent: HTMLElement): { destroy: (b?: boolean) => void } {
  try {
    const game = new FpsGame(parent);
    return { destroy: () => game.destroy() };
  } catch {
    // No WebGL (graphics acceleration is off, or the GPU is blocked): say so instead of a black screen.
    const note = document.createElement("div");
    note.style.cssText = `position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:24px;font-family:${GAME.look.font};color:${GAME.look.ink}`;
    note.innerHTML = `<div style="font-size:32px;font-weight:800">${GAME.title}</div><div style="color:${GAME.look.inkMuted};max-width:460px">${GAME.texts.noWebgl}</div>`;
    parent.appendChild(note);
    return { destroy: () => note.remove() };
  }
}

class FpsGame {
  private renderer = new THREE.WebGLRenderer({ antialias: true });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(CONTROLS.fov, 1, 0.05, 400);
  private hud: Hud;
  private level: Level | null = null;
  private enemies: Enemy[] = [];
  /** Bumped on every new run: a model still loading for the old run is dropped. */
  private runNo = 0;
  private fx: Fx[] = [];
  private gun = new THREE.Group();
  private flash = new THREE.PointLight(GAME.look.accent, 0, 6);
  private ray = new THREE.Raycaster();
  /** Enemies walk around walls and cover by the level grid (engine3d/navgrid.ts). */
  private nav = new NavGrid(MAP, CELL);
  private keys = new Set<string>();
  private touchMode = matchMedia("(pointer: coarse)").matches;
  private screen: Screen = "menu";
  private ctl: FpsControls;
  private raf = 0;
  private clock = new THREE.Clock();
  private off: (() => void)[] = [];
  private tuning = getTuning();
  // Run state.
  private kick = 0;
  private shake = 0;
  private health = PLAYER.health;
  private lastHurt = 0;
  private score = 0;
  private waveNo = 0;
  private toSpawn = 0;
  private spawnTimer = 0;
  private nextWaveAt = 0;
  private weapon = 0;
  private ammo = WEAPONS.map((w) => w.mag);
  private reloadingUntil = 0;
  private lastShot = 0;
  private mouseDown = false;
  private aiming = false;
  private time = 0;

  constructor(private parent: HTMLElement) {
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    parent.appendChild(r.domElement);
    this.ctl = new FpsControls(r.domElement, this.camera, {
      active: () => this.screen === "play",
      onLockLost: () => this.pause(),
      aimScale: () => (this.aiming ? this.camera.fov / CONTROLS.fov : 1),
    });
    this.hud = new Hud(parent, () => this.play(), this.ctl);
    if (this.touchMode) this.hud.enableTouch();

    this.scene.background = new THREE.Color(GAME.look.background);
    // Reflections for metal and glass: without an environment map a metal surface renders black.
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.7;
    this.scene.fog = new THREE.Fog(GAME.look.background, 25, 90);
    this.scene.add(new THREE.HemisphereLight(GAME.look.backgroundTop, "#000000", 1.1));
    const sun = new THREE.DirectionalLight("#ffffff", 1.6);
    sun.position.set(20, 40, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 });
    this.scene.add(sun);
    this.scene.add(this.camera);
    this.camera.add(this.gun, this.flash);
    this.flash.position.set(0.25, -0.2, -0.9);
    void this.buildGun();
    void buildLevel(this.scene).then((l) => {
      this.level = l;
      this.respawnPlayer();
      // ?inspect=1 — the look check (engine3d/inspect.ts): the start and the enemy spawn points, every direction.
      // ?playtest=1 — the robot playtester (game/playtest.ts) plays with botTick and reports bugs in plain words.
      if (wantsPlaytest()) runPlaytest({ start: () => this.play(), bot: (dt) => this.botTick(dt), state: () => this.playState() });
      if (wantsInspect()) void inspectSheet(this.renderer, this.scene, this.camera, [l.start, ...l.spawns.slice(0, 4)], CONTROLS.eye);
    });
    void loadTuning().then(() => (this.tuning = getTuning()));

    this.listen();
    this.resize();
    this.hud.show("menu", { best: localBest() });
    this.loop();
  }

  // ---------- input ----------
  private listen(): void {
    const on = <K extends keyof (WindowEventMap & DocumentEventMap)>(t: EventTarget, type: K, fn: (e: (WindowEventMap & DocumentEventMap)[K]) => void) => {
      t.addEventListener(type, fn as EventListener);
      this.off.push(() => t.removeEventListener(type, fn as EventListener));
    };
    const canvas = this.renderer.domElement;
    on(window, "resize", () => this.resize());
    on(window, "keydown", (e) => {
      this.keys.add(e.code);
      if (this.screen !== "play") {
        if (e.code === "Space" || e.code === "Enter") this.play();
        return;
      }
      if (e.code === "KeyR") this.reload();
      if (e.code === "Digit1" || e.code === "Digit2") this.swap(Number(e.code.slice(-1)) - 1);
      if (e.code === "KeyQ") this.swap((this.weapon + 1) % WEAPONS.length);
      if (e.code === "Space") e.preventDefault();
      if (e.code === "KeyP") this.pause();
    });
    on(window, "keyup", (e) => this.keys.delete(e.code));
    // A key released while the window is not focused never sends keyup: forget held keys.
    on(window, "blur", () => this.keys.clear());
    on(canvas, "pointerdown", (e) => {
      if (this.screen !== "play") return this.play();
      if (this.touchMode) return;
      // No mouse capture (it was refused, e.g. inside a preview frame): the game still plays — click shoots, drag looks.
      if (!this.ctl.locked) {
        this.ctl.lock();
        if (this.ctl.canLock) return;
      }
      if (e.button === 0) {
        this.mouseDown = true;
        this.tryShoot(true);
      }
      if (e.button === 2) this.aiming = true;
    });
    on(window, "pointerup", (e) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.aiming = false;
    });
    on(canvas, "contextmenu", (e) => e.preventDefault());
    on(document, "visibilitychange", () => document.hidden && this.screen === "play" && this.pause());
  }

  private lock(): void {
    if (!this.touchMode) this.ctl.lock();
  }

  // ---------- flow ----------
  private play(): void {
    unlockAudio();
    if (this.screen === "paused") {
      this.setScreen("play");
      this.lock();
      return;
    }
    this.enemies.forEach((e) => this.scene.remove(e.root));
    this.enemies = [];
    this.runNo++;
    this.health = PLAYER.health;
    this.score = 0;
    this.waveNo = 0;
    this.toSpawn = 0;
    this.nextWaveAt = this.time + 1.5;
    this.ammo = WEAPONS.map((w) => w.mag);
    this.reloadingUntil = 0;
    this.tuning = getTuning();
    this.respawnPlayer();
    this.setScreen("play");
    this.lock();
    startMusic(128);
    void startRun();
  }

  private pause(): void {
    this.mouseDown = false;
    this.setScreen("paused");
  }

  private setScreen(s: Screen, info?: { score?: number; best?: number; newBest?: boolean }): void {
    this.screen = s;
    this.hud.show(s, info);
    if (s !== "play") this.ctl.unlock();
  }

  private gameOver(): void {
    this.setScreen("over", { score: this.score, best: Math.max(localBest(), this.score) });
    sfx.lose();
    stopMusic();
    const score = this.score;
    void finishRun(score).then(({ best, newBest }) => {
      if (this.screen === "over") this.hud.show("over", { score, best, newBest });
      emit("game-over", { score, best, newBest });
    });
  }

  private respawnPlayer(): void {
    const s = this.level?.start ?? new THREE.Vector3();
    this.camera.position.set(s.x, CONTROLS.eye, s.z);
    this.ctl.yaw = 0;
    this.ctl.pitch = 0;
    this.ctl.vel.set(0, 0, 0);
  }

  // ---------- weapons ----------
  private async buildGun(): Promise<void> {
    const model = await loadModel("gun");
    if (model) {
      this.gun.add(model.scene);
    } else {
      const metal = new THREE.MeshStandardMaterial({ color: "#2a2d36", metalness: 0.8, roughness: 0.35 });
      const glow = new THREE.MeshStandardMaterial({ color: GAME.look.accent, emissive: GAME.look.accent, emissiveIntensity: 1.5 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.6), metal);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.4, 12), metal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.45);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.015, 0.4), glow);
      strip.position.set(0, 0.05, -0.05);
      this.gun.add(body, barrel, strip);
    }
    this.gun.position.set(0.25, -0.22, -0.55);
  }

  private swap(i: number): void {
    if (i === this.weapon || !WEAPONS[i]) return;
    this.weapon = i;
    this.reloadingUntil = 0;
    sfx.click();
  }

  private reload(): void {
    const w = WEAPONS[this.weapon];
    if (this.reloadingUntil || this.ammo[this.weapon] === w.mag) return;
    this.reloadingUntil = this.time + w.reload;
    sfx.click();
  }

  private tryShoot(pressed: boolean): void {
    const w = WEAPONS[this.weapon];
    if (!pressed && !w.auto) return;
    if (this.reloadingUntil || this.time - this.lastShot < 60 / w.rpm) return;
    if (this.ammo[this.weapon] <= 0) return this.reload();
    this.lastShot = this.time;
    this.ammo[this.weapon]--;
    sfx.shoot();
    this.kick += w.recoil;
    this.ctl.pitch = Math.min(1.45, this.ctl.pitch + w.recoil * 0.6);
    this.flash.intensity = 6;
    const moving = this.keys.has("KeyW") || this.keys.has("KeyS") || Math.hypot(this.hud.touch.move.x, this.hud.touch.move.y) > 0.2;
    const spread = (this.aiming ? w.aimSpread : w.spread) * (moving ? 1.6 : 1);
    const muzzle = new THREE.Vector3(0.25, -0.18, -1).applyMatrix4(this.camera.matrixWorld);
    for (let p = 0; p < w.pellets; p++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * spread * 2, (Math.random() - 0.5) * spread * 2, -1).normalize().transformDirection(this.camera.matrixWorld);
      this.fireRay(this.camera.position, dir, w.range, w.damage, muzzle);
    }
    if (this.ammo[this.weapon] === 0) this.reload();
  }

  private fireRay(from: THREE.Vector3, dir: THREE.Vector3, range: number, damage: number, muzzle: THREE.Vector3): void {
    this.ray.set(from, dir);
    this.ray.far = range;
    const targets: THREE.Object3D[] = [...(this.level?.solids ?? []), ...this.enemies.filter((e) => !e.dying).flatMap((e) => [e.body, e.head])];
    const hit = this.ray.intersectObjects(targets, false)[0];
    const end = hit ? hit.point : from.clone().addScaledVector(dir, range);
    this.tracer(muzzle, end, GAME.look.accent);
    if (!hit) return;
    const enemy = this.enemies.find((e) => e.body === hit.object || e.head === hit.object);
    this.spark(end, enemy ? GAME.look.accent2 : GAME.look.ink);
    if (!enemy) return;
    const head = hit.object === enemy.head;
    enemy.hp -= damage * (head ? 2.2 : 1);
    this.hud.hit(head);
    sfx.hit();
    if (enemy.hp <= 0) this.kill(enemy, head);
  }

  private kill(e: Enemy, head: boolean): void {
    e.dying = 0.6;
    this.score += SCORE.kill + (head ? SCORE.headshot : 0);
    this.hud.kill(head ? `+${SCORE.kill + SCORE.headshot} ${GAME.texts.headshot}` : `+${SCORE.kill}`);
    sfx.explode();
  }

  // ---------- enemies ----------
  private async spawn(): Promise<void> {
    const spawns = this.level?.spawns ?? [];
    if (!spawns.length) return;
    const far = spawns.filter((p) => p.distanceTo(this.camera.position) > 12);
    const at = (far.length ? far : spawns)[Math.floor(Math.random() * (far.length || spawns.length))];
    const root = new THREE.Group();
    root.position.set(at.x, 0, at.z);
    const run = this.runNo;
    const model = await loadModel("enemy");
    if (run !== this.runNo) return;
    let mixer: THREE.AnimationMixer | undefined;
    if (model) {
      const m = cloneSkinned(model.scene);
      m.traverse((o) => (o.castShadow = true));
      root.add(m);
      if (model.animations.length) {
        mixer = new THREE.AnimationMixer(m);
        const clip = model.animations.find((a) => /run|walk/i.test(a.name)) ?? model.animations[0];
        mixer.clipAction(clip).play();
      }
    } else {
      const armor = new THREE.MeshStandardMaterial({ color: GAME.look.panel, metalness: 0.7, roughness: 0.35 });
      const eye = new THREE.MeshStandardMaterial({ color: GAME.look.accent2, emissive: GAME.look.accent2, emissiveIntensity: 3 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 6, 12), armor);
      torso.position.y = 0.95;
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), armor);
      skull.position.y = ENEMY.headY;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.05), eye);
      visor.position.set(0, ENEMY.headY + 0.02, -0.2);
      [torso, skull].forEach((m) => (m.castShadow = true));
      root.add(torso, skull, visor);
    }
    // Invisible hit boxes: the same for a model and for shapes.
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.45, 8), hitMat);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), hitMat);
    head.position.y = ENEMY.headY;
    root.add(body, head);
    this.scene.add(root);
    this.enemies.push({ root, body, head, hp: ENEMY.health * this.tuning.difficulty, cooldown: 1 + Math.random(), mixer, dying: 0 });
  }

  private updateEnemies(dt: number): void {
    const me = this.camera.position;
    this.nav.toward(me);
    const speed = ENEMY.speed * this.tuning.speed;
    for (const e of this.enemies) {
      e.mixer?.update(dt);
      if (e.dying) {
        e.dying -= dt;
        e.root.rotation.x = Math.min(Math.PI / 2, e.root.rotation.x + dt * 5);
        e.root.position.y -= dt * 0.6;
        continue;
      }
      const to = new THREE.Vector3(me.x - e.root.position.x, 0, me.z - e.root.position.z);
      const dist = to.length();
      e.root.rotation.y = Math.atan2(-to.x, -to.z);
      const eye = e.root.position.clone().setY(ENEMY.headY);
      const sees = this.lineOfSight(eye, me);
      if (!sees || dist > ENEMY.range) this.move(e.root.position, (this.nav.dir(e.root.position) ?? to.clone().normalize()).multiplyScalar(speed * dt), 0.4);
      else if (dist > 6) this.move(e.root.position, new THREE.Vector3(-to.z, 0, to.x).normalize().multiplyScalar(Math.sin(this.time + e.cooldown) * speed * 0.5 * dt), 0.4);
      e.cooldown -= dt;
      if (sees && dist < ENEMY.range && e.cooldown <= 0) {
        e.cooldown = (ENEMY.fireEvery / this.tuning.difficulty) * (0.7 + Math.random() * 0.6);
        const hitChance = ENEMY.accuracy * this.tuning.difficulty * (1 - dist / (ENEMY.range * 1.6)) * (this.keys.has("ShiftLeft") ? 0.6 : 1);
        const miss = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() - 0.5, (Math.random() - 0.5) * 2);
        const hits = Math.random() < hitChance;
        this.tracer(eye, hits ? me.clone().add(new THREE.Vector3(0, -0.3, 0)) : me.clone().add(miss), GAME.look.accent2);
        if (hits) this.hurt(ENEMY.damage * this.tuning.difficulty);
      }
    }
    this.enemies = this.enemies.filter((e) => {
      if (e.dying < 0) this.scene.remove(e.root);
      return !(e.dying < 0);
    });
  }

  private lineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const dir = to.clone().sub(from);
    const len = dir.length();
    this.ray.set(from, dir.normalize());
    this.ray.far = len;
    return this.ray.intersectObjects(this.level?.solids ?? [], false).length === 0;
  }

  private hurt(amount: number): void {
    // Several enemies can fire in the frame the player dies: end the run once.
    if (this.screen !== "play") return;
    this.health -= amount;
    this.lastHurt = this.time;
    this.shake = 0.25;
    this.hud.hurt();
    if (this.health <= 0) this.gameOver();
  }

  private updateWaves(dt: number): void {
    const alive = this.enemies.filter((e) => !e.dying).length;
    if (this.toSpawn === 0 && alive === 0 && this.time >= this.nextWaveAt) {
      if (this.waveNo > 0) this.score += SCORE.wave * this.waveNo;
      this.waveNo++;
      this.toSpawn = 3 + this.waveNo * 2;
      this.hud.say(`${GAME.texts.wave} ${this.waveNo}`);
      if (this.waveNo > 1) sfx.power();
    }
    this.spawnTimer -= dt;
    if (this.toSpawn > 0 && this.spawnTimer <= 0 && alive < 5 + this.waveNo) {
      this.toSpawn--;
      this.spawnTimer = 1.2;
      void this.spawn();
      if (this.toSpawn === 0) this.nextWaveAt = this.time + 3;
    }
  }

  // ---------- movement & world ----------
  /** Moves a point by delta, sliding along the level's boxes (a circle of the given radius on the floor). */
  private move(p: THREE.Vector3, delta: THREE.Vector3, radius: number): void {
    for (const axis of ["x", "z"] as const) {
      p[axis] += delta[axis];
      for (const b of this.level?.colliders ?? []) {
        if (b.max.y < 0.4) continue;
        if (p.x > b.min.x - radius && p.x < b.max.x + radius && p.z > b.min.z - radius && p.z < b.max.z + radius) {
          p[axis] = delta[axis] > 0 ? (axis === "x" ? b.min.x : b.min.z) - radius : (axis === "x" ? b.max.x : b.max.z) + radius;
        }
      }
    }
  }

  private updatePlayer(dt: number): void {
    const t = this.hud.touch;
    if (t.look.x || t.look.y) {
      this.ctl.look(t.look.x, t.look.y, CONTROLS.radPerTouchPixel);
      t.look = { x: 0, y: 0 };
    }
    if (t.reload) this.reload();
    if (t.swap) this.swap((this.weapon + 1) % WEAPONS.length);
    t.reload = t.swap = false;
    if (this.touchMode) this.aiming = t.aim;
    if (this.mouseDown || t.fire) this.tryShoot(false);
    if (this.reloadingUntil && this.time >= this.reloadingUntil) {
      this.ammo[this.weapon] = WEAPONS[this.weapon].mag;
      this.reloadingUntil = 0;
    }

    const k = this.keys;
    const fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + t.move.y;
    const side = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + t.move.x;
    const { moving } = this.ctl.update(
      dt,
      { fwd, side, sprint: k.has("ShiftLeft") || k.has("ShiftRight"), crouch: k.has("KeyC") || k.has("ControlLeft"), jump: k.has("Space"), aim: this.aiming },
      (pos, delta) => this.move(pos, delta, PLAYER.radius),
    );
    const sprint = this.ctl.sprinting;

    if (this.time - this.lastHurt > PLAYER.regenAfter) this.health = Math.min(PLAYER.health, this.health + PLAYER.regenPerSec * dt);

    // Camera: look, recoil, shake, head bob; the gun follows with sway and aims to the middle on ADS.
    this.kick = Math.max(0, this.kick - dt * 0.4);
    this.shake = Math.max(0, this.shake - dt);
    const bob = moving && this.ctl.onGround ? Math.sin(this.time * (sprint ? 14 : 9)) * (sprint ? 0.045 : 0.025) : 0;
    this.ctl.apply(bob, (Math.random() - 0.5) * this.shake * 0.06, (Math.random() - 0.5) * this.shake * 0.06);
    const fov = this.aiming ? PLAYER.aimFov : CONTROLS.fov + (sprint ? 6 : 0);
    if (Math.abs(this.camera.fov - fov) > 0.1) {
      this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 12);
      this.camera.updateProjectionMatrix();
    }
    const aimPos = this.aiming ? new THREE.Vector3(0, -0.16, -0.45) : new THREE.Vector3(0.25, -0.22 + bob * 0.5, -0.55);
    aimPos.z += this.kick * 2;
    this.gun.position.lerp(aimPos, Math.min(1, dt * 14));
    this.gun.rotation.x = this.kick * 3 + (this.reloadingUntil ? -0.6 : 0);
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * 80);
    this.hud.aim(this.aiming, WEAPONS[this.weapon].spread);
  }

  private tracer(from: THREE.Vector3, to: THREE.Vector3, color: string): void {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color, transparent: true }));
    this.scene.add(line);
    this.fx.push({ obj: line, life: 0.06, max: 0.06 });
  }

  private spark(at: THREE.Vector3, color: string): void {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color, transparent: true }));
    s.position.copy(at);
    this.scene.add(s);
    this.fx.push({ obj: s, life: 0.2, max: 0.2 });
  }

  private updateFx(dt: number): void {
    this.fx = this.fx.filter((f) => {
      f.life -= dt;
      const mat = (f.obj as THREE.Mesh).material as THREE.Material;
      mat.opacity = Math.max(0, f.life / f.max);
      f.obj.scale.setScalar(1 + (1 - f.life / f.max));
      if (f.life > 0) return true;
      this.scene.remove(f.obj);
      (f.obj as THREE.Mesh).geometry.dispose();
      mat.dispose();
      return false;
    });
  }

  // ---------- the robot playtester's hands (game/playtest.ts) ----------
  private botTarget: THREE.Vector3 | null = null;
  private botNav = new NavGrid(MAP, CELL);
  private botStuck = 0;
  private botLast = new THREE.Vector3();
  private botMoving = false;

  private playState(): PlayState {
    const p = this.camera.position;
    return {
      screen: this.screen,
      score: this.score,
      player: { x: p.x, y: p.y, z: p.z },
      tryingToMove: this.botMoving,
      stage: this.waveNo,
      enemies: this.enemies.filter((e) => !e.dying).map((e) => ({ id: e.root.uuid, pos: { x: e.root.position.x, y: e.root.position.y, z: e.root.position.z }, dist: e.root.position.distanceTo(p) })),
    };
  }

  /** Plays like a new player who tries: turns to the nearest enemy it can see and shoots; otherwise walks the level. */
  private botTick(dt: number): void {
    const me = this.camera.position;
    const seen = this.enemies
      .filter((e) => !e.dying && this.lineOfSight(me.clone(), e.root.position.clone().setY(1.2)))
      .sort((a, b) => a.root.position.distanceTo(me) - b.root.position.distanceTo(me))[0];
    const k = this.keys;
    ["KeyW", "KeyA", "KeyD", "ShiftLeft"].forEach((c) => k.delete(c));
    let goal: THREE.Vector3 | null = null;
    if (seen) {
      const aim = seen.root.position.clone().setY(1.25).sub(me);
      const yaw = Math.atan2(-aim.x, -aim.z);
      const pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
      const dy = Math.atan2(Math.sin(yaw - this.ctl.yaw), Math.cos(yaw - this.ctl.yaw));
      this.ctl.yaw += dy * Math.min(1, dt * 6);
      this.ctl.pitch += (pitch - this.ctl.pitch) * Math.min(1, dt * 6);
      this.mouseDown = Math.abs(dy) < 0.08;
      if (this.mouseDown && Math.random() < dt * 2) this.tryShoot(true);
      if (seen.root.position.distanceTo(me) > 12) goal = seen.root.position;
    } else {
      this.mouseDown = false;
      const spawns = this.level?.spawns ?? [];
      if (!this.botTarget || this.botTarget.distanceTo(me) < 2 || this.botStuck > 1.2) {
        this.botTarget = spawns[Math.floor(Math.random() * spawns.length)]?.clone() ?? null;
        this.botStuck = 0;
      }
      goal = this.botTarget;
      if (goal) {
        this.botNav.toward(goal);
        const to = this.botNav.dir(me) ?? goal.clone().sub(me).setY(0).normalize();
        const yaw = Math.atan2(-to.x, -to.z);
        this.ctl.yaw += Math.atan2(Math.sin(yaw - this.ctl.yaw), Math.cos(yaw - this.ctl.yaw)) * Math.min(1, dt * 4);
        this.ctl.pitch *= 0.9;
      }
    }
    this.botMoving = !!goal;
    if (goal) k.add("KeyW");
    if (goal && !seen) k.add("ShiftLeft");
    const moved = this.botLast.distanceTo(me);
    this.botStuck = this.botMoving && moved < 0.01 ? this.botStuck + dt : 0;
    if (this.botStuck > 0.6) k.add(Math.random() < 0.5 ? "KeyA" : "KeyD");
    this.botLast.copy(me);
  }

  // ---------- loop ----------
  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.screen === "play") {
      this.time += dt;
      this.updatePlayer(dt);
      this.updateWaves(dt);
      this.updateEnemies(dt);
      this.hud.set({ health: this.health, maxHealth: PLAYER.health, ammo: this.ammo[this.weapon], mag: WEAPONS[this.weapon].mag, reloading: !!this.reloadingUntil, weapon: WEAPONS[this.weapon].name, score: this.score, wave: this.waveNo });
    } else if (this.screen === "menu") {
      this.ctl.yaw += dt * 0.08; // a slow look around behind the menu
      this.camera.rotation.set(-0.05, this.ctl.yaw, 0, "YXZ");
    }
    this.updateFx(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private resize(): void {
    const w = this.parent.clientWidth || innerWidth;
    const h = this.parent.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    stopMusic();
    this.ctl.dispose();
    // Free the WebGL context now: browsers keep only ~16, and a remount (React dev) would leak one each time.
    this.renderer.forceContextLoss();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.hud.destroy();
  }
}
