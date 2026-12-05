// The 3D real-time strategy base (StarCraft-like): a base, workers that mine crystals, a barracks, an army,
// drag-select and right-click orders, an AI swarm that grows and attacks in waves; win by destroying its hive and
// nests, lose when your buildings fall. A starting point for any strategy / tower defense / base builder: change the
// units, the buildings and the rules to the brief. Controls follow rules/game-controls.md (strategy row).
// Models are keys in MODELS (game/assets.ts); a missing one is drawn with a styled shape.
import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

import { emit } from "../bus";
import { GAME } from "../config";
import { finishRun, getTuning, loadTuning, localBest, startRun } from "../engine/scores";
import { sfx, startMusic, stopMusic, unlockAudio } from "../engine/sfx";
import { loadModel } from "../engine3d/level";
import { RtsCamera } from "../engine3d/rts-camera";
import { RtsUi, type Command, type RtsScreen } from "../engine3d/rts-ui";
import { runPlaytest, wantsPlaytest, type PlayState } from "../playtest";

type UnitKind = "worker" | "soldier" | "heavy" | "alien" | "brute";
type BuildingKind = "hq" | "barracks" | "hive" | "nest";
type Team = 0 | 1;

/** The units. Tune to the brief; names shown to the player come from GAME.texts. */
const UNITS: Record<UnitKind, { team: Team; hp: number; speed: number; range: number; damage: number; rate: number; cost: number; time: number; size: number; score: number }> = {
  worker: { team: 0, hp: 40, speed: 6, range: 1.5, damage: 3, rate: 1.2, cost: 50, time: 10, size: 2.1, score: 0 },
  soldier: { team: 0, hp: 60, speed: 5, range: 9, damage: 7, rate: 0.85, cost: 50, time: 13, size: 1.8, score: 0 },
  heavy: { team: 0, hp: 220, speed: 3.6, range: 12, damage: 24, rate: 1.6, cost: 125, time: 22, size: 2.8, score: 0 },
  alien: { team: 1, hp: 45, speed: 6.2, range: 1.7, damage: 6, rate: 0.8, cost: 0, time: 0, size: 1.7, score: 10 },
  brute: { team: 1, hp: 260, speed: 3.8, range: 2.4, damage: 22, rate: 1.4, cost: 0, time: 0, size: 3.4, score: 60 },
};
const BUILDINGS: Record<BuildingKind, { team: Team; hp: number; radius: number; cost: number; time: number; size: number; score: number }> = {
  hq: { team: 0, hp: 1500, radius: 5, cost: 0, time: 0, size: 9, score: 0 },
  barracks: { team: 0, hp: 800, radius: 3.6, cost: 150, time: 22, size: 6.5, score: 0 },
  hive: { team: 1, hp: 2200, radius: 5.5, cost: 0, time: 0, size: 9, score: 1000 },
  nest: { team: 1, hp: 700, radius: 3, cost: 0, time: 0, size: 5, score: 200 },
};
const RTS = { half: 75, startCrystals: 100, crystalAmount: 1500, carry: 5, mineTime: 1.4, maxUnits: 60, aggro: 10 };

type Unit = {
  id: number; kind: UnitKind; team: Team; obj: THREE.Object3D; hp: number; cooldown: number;
  state: "idle" | "move" | "attack" | "gather" | "return" | "build"; dest?: THREE.Vector3; attackMove?: boolean; build?: Building;
  target?: Entity; node?: Crystal; carry: number; mine: number; mixer?: THREE.AnimationMixer; bar: THREE.Group;
};
type Building = { id: number; kind: BuildingKind; team: Team; obj: THREE.Object3D; hp: number; queue: UnitKind[]; progress: number; built: number; bar: THREE.Group; spawnT: number };
type Crystal = { obj: THREE.Object3D; amount: number };
type Entity = Unit | Building;
const isUnit = (e: Entity): e is Unit => "carry" in e;
const radiusOf = (e: Entity) => (isUnit(e) ? UNITS[e.kind].size * 0.35 : BUILDINGS[e.kind].radius);

export function startRts(parent: HTMLElement): { destroy: (b?: boolean) => void } {
  try {
    const g = new RtsGame(parent);
    return { destroy: () => g.destroy() };
  } catch {
    const note = document.createElement("div");
    note.style.cssText = `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:${GAME.look.ink};font-family:${GAME.look.font}`;
    note.textContent = GAME.texts.noWebgl;
    parent.appendChild(note);
    return { destroy: () => note.remove() };
  }
}

class RtsGame {
  private renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.5, 3000);
  private keys = new Set<string>();
  private cam: RtsCamera;
  private ui: RtsUi;
  private units: Unit[] = [];
  private buildings: Building[] = [];
  private crystals: Crystal[] = [];
  private rocks: { pos: THREE.Vector3; r: number }[] = [];
  private selected = new Set<Entity>();
  private rings = new Map<Entity, THREE.Mesh>();
  private fx: { obj: THREE.Object3D; life: number; max: number }[] = [];
  private screen: RtsScreen = "menu";
  private mode: "none" | "attack" | "place" = "none";
  private ghost: THREE.Mesh | null = null;
  private drag: { x: number; y: number } | null = null;
  private crystalsHave = RTS.startCrystals;
  private score = 0;
  private time = 0;
  private wave = 0;
  private nextWave = 0;
  private nextId = 1;
  private tuning = getTuning();
  private raf = 0;
  private clock = new THREE.Clock();
  private off: (() => void)[] = [];
  private botT = 0;

  constructor(private parent: HTMLElement) {
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    parent.appendChild(r.domElement);
    this.cam = new RtsCamera(this.camera, r.domElement, this.keys, { minX: -RTS.half, maxX: RTS.half, minZ: -RTS.half, maxZ: RTS.half }, () => this.screen === "play");
    this.ui = new RtsUi(parent, () => this.play());
    this.world();
    this.listen();
    this.resize();
    this.ui.show("menu", { best: localBest(), help: GAME.texts.rtsHelp });
    void loadTuning();
    if (wantsPlaytest()) {
      // In a test run the game is on window.__game, so a tester can look inside (never in a normal run).
      (window as unknown as { __game: unknown }).__game = this;
      runPlaytest({ start: () => this.play(), bot: (dt) => this.botTick(dt), state: () => this.playState() });
    }
    this.loop();
  }

  // ---------- world ----------
  private world(): void {
    this.scene.background = new THREE.Color(GAME.look.background);
    this.scene.fog = new THREE.Fog(GAME.look.background, 140, 420);
    this.scene.add(new THREE.HemisphereLight("#c9d6ff", "#3a2b44", 0.9));
    const sun = new THREE.DirectionalLight("#fff1d6", 2.2);
    sun.position.set(60, 90, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, far: 300 });
    this.scene.add(sun);
    // The ground: a game sets its own look in groundMaterial() (a PBR set from public/game/), a flat tint otherwise.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(RTS.half * 2 + 60, RTS.half * 2 + 60), this.groundMaterial());
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    void this.decorate();
  }

  /** Overridden by the game (e.g. a PBR material). */
  protected groundMaterial(): THREE.Material {
    return new THREE.MeshStandardMaterial({ color: GAME.look.panel, roughness: 0.95 });
  }

  /** Overridden by the game: sky, rocks, craters. Rocks block movement (add them to this.rocks). */
  protected async decorate(): Promise<void> {
    for (let i = 0; i < 14; i++) {
      const pos = new THREE.Vector3((Math.random() - 0.5) * RTS.half * 1.8, 0, (Math.random() - 0.5) * RTS.half * 1.8);
      if (pos.length() < 20 || pos.distanceTo(new THREE.Vector3(55, 0, -55)) < 20) continue;
      const rock = await this.model("rock", 3 + Math.random() * 4, "#6b6470");
      rock.position.copy(pos);
      this.scene.add(rock);
      this.rocks.push({ pos, r: 2 });
    }
  }

  /** A model by its MODELS key, scaled to `size` (its largest side) and stood on the floor; a shape when missing. */
  protected async model(key: string, size: number, tint?: string, shape: "box" | "unit" | "crystal" = "box"): Promise<THREE.Object3D> {
    const gltf = await loadModel(key);
    let o: THREE.Object3D;
    if (gltf) {
      o = cloneSkinned(gltf.scene);
      (o as THREE.Object3D & { userData: { clips?: THREE.AnimationClip[] } }).userData.clips = gltf.animations;
    } else {
      const m = new THREE.MeshStandardMaterial({ color: tint ?? "#8c96a6", metalness: 0.4, roughness: 0.6 });
      o = new THREE.Mesh(shape === "unit" ? new THREE.CapsuleGeometry(0.4, 1, 4, 10) : shape === "crystal" ? new THREE.OctahedronGeometry(0.8) : new THREE.BoxGeometry(1, 0.8, 1), m);
    }
    const box = new THREE.Box3().setFromObject(o);
    const s = box.getSize(new THREE.Vector3());
    o.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z, 0.01));
    const b2 = new THREE.Box3().setFromObject(o);
    const wrap = new THREE.Group();
    o.position.y -= b2.min.y;
    wrap.add(o);
    o.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      if (tint && gltf) {
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        mat.color.lerp(new THREE.Color(tint), 0.5);
        mesh.material = mat;
      }
    });
    return wrap;
  }

  private bar(width: number, y: number): THREE.Group {
    const g = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.22), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.6, depthTest: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.16), new THREE.MeshBasicMaterial({ color: GAME.look.good, depthTest: false }));
    fill.position.z = 0.01;
    fill.name = "fill";
    g.add(bg, fill);
    g.position.y = y;
    g.renderOrder = 10;
    g.visible = false;
    return g;
  }

  private async addUnit(kind: UnitKind, at: THREE.Vector3): Promise<Unit> {
    const k = UNITS[kind];
    const keyOf: Record<UnitKind, string> = { worker: "worker", soldier: "soldier", heavy: "heavy", alien: "alien", brute: "alien" };
    const obj = await this.model(keyOf[kind], k.size, kind === "brute" ? "#7a2bd6" : undefined, "unit");
    obj.position.copy(at).setY(0);
    const bar = this.bar(Math.max(1.2, k.size * 0.6), k.size * 1.15);
    obj.add(bar);
    this.scene.add(obj);
    const u: Unit = { id: this.nextId++, kind, team: k.team, obj, hp: k.hp * (k.team === 1 ? this.tuning.difficulty : 1), cooldown: 0, state: "idle", carry: 0, mine: 0, bar };
    const clips = (obj.children[0]?.userData as { clips?: THREE.AnimationClip[] }).clips;
    if (clips?.length) {
      u.mixer = new THREE.AnimationMixer(obj.children[0]);
      const walk = clips.find((c) => /walk|run|drive|move/i.test(c.name)) ?? clips[0];
      u.mixer.clipAction(walk).play();
    }
    this.units.push(u);
    return u;
  }

  private async addBuilding(kind: BuildingKind, at: THREE.Vector3, built = 1): Promise<Building> {
    const k = BUILDINGS[kind];
    const obj = await this.model(kind, k.size, kind === "nest" || kind === "hive" ? "#8a3cff" : undefined);
    obj.position.copy(at).setY(0);
    const bar = this.bar(k.radius * 1.4, k.size * 0.9);
    obj.add(bar);
    this.scene.add(obj);
    const b: Building = { id: this.nextId++, kind, team: k.team, obj, hp: k.hp * (built < 1 ? 0.1 : 1), queue: [], progress: 0, built, bar, spawnT: 0 };
    this.buildings.push(b);
    return b;
  }

  // ---------- flow ----------
  private starting = false;

  private async play(): Promise<void> {
    unlockAudio();
    if (this.screen === "paused") return this.setScreen("play");
    if (this.starting) return;
    this.starting = true;
    try {
      await this.newRound();
    } finally {
      this.starting = false;
    }
  }

  private async newRound(): Promise<void> {
    for (const e of [...this.units, ...this.buildings]) this.scene.remove(e.obj);
    for (const c of this.crystals) this.scene.remove(c.obj);
    this.units = [];
    this.buildings = [];
    this.crystals = [];
    this.selected.clear();
    this.rings.forEach((r) => this.scene.remove(r));
    this.rings.clear();
    this.cancelMode();
    Object.assign(this, { crystalsHave: RTS.startCrystals, score: 0, time: 0, wave: 0, nextWave: 150, mode: "none" });
    this.tuning = getTuning();
    const home = new THREE.Vector3(-50, 0, 50);
    const enemy = new THREE.Vector3(52, 0, -52);
    await this.addBuilding("hq", home);
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 4 + (i - 3.5) * 0.16;
      const c = await this.model("crystal", 2.2, "#4fd8ff", "crystal");
      c.position.set(home.x + Math.cos(a) * 13, 0, home.z - Math.sin(a) * 13);
      this.scene.add(c);
      this.crystals.push({ obj: c, amount: RTS.crystalAmount });
    }
    for (let i = 0; i < 5; i++) this.gather(await this.addUnit("worker", home.clone().add(new THREE.Vector3(6 + i, 0, -6))));
    for (let i = 0; i < 2; i++) await this.addUnit("soldier", home.clone().add(new THREE.Vector3(9 + i * 1.5, 0, 2)));
    await this.addBuilding("hive", enemy);
    await this.addBuilding("nest", enemy.clone().add(new THREE.Vector3(-22, 0, 6)));
    await this.addBuilding("nest", enemy.clone().add(new THREE.Vector3(6, 0, 22)));
    for (let i = 0; i < 4; i++) await this.addUnit("alien", enemy.clone().add(new THREE.Vector3(-8 + i * 2, 0, 8)));
    this.cam.jump(home.clone().add(new THREE.Vector3(10, 0, -6)));
    this.setScreen("play");
    startMusic(110);
    this.ui.say(GAME.texts.rtsGoal, 4000);
    void startRun();
  }

  private setScreen(s: RtsScreen, info?: Parameters<RtsUi["show"]>[1]): void {
    this.screen = s;
    this.ui.show(s, info);
  }

  private end(win: boolean): void {
    if (this.screen === "over") return;
    if (win) this.score += Math.max(0, Math.round(3000 - this.time * 3));
    if (win) sfx.win();
    else sfx.lose();
    stopMusic();
    const score = this.score;
    this.setScreen("over", { title: win ? GAME.texts.victory : GAME.texts.defeat, score, best: Math.max(localBest(), score) });
    void finishRun(score).then(({ best, newBest }) => {
      if (this.screen === "over") this.ui.show("over", { title: win ? GAME.texts.victory : GAME.texts.defeat, score, best, newBest });
      emit("game-over", { score, best, newBest });
    });
  }

  // ---------- orders ----------
  private gather(u: Unit, node?: Crystal): void {
    const n = node ?? this.nearestCrystal(u.obj.position);
    if (!n) return;
    u.node = n;
    u.state = u.carry > 0 ? "return" : "gather";
    u.target = undefined;
  }

  private nearestCrystal(p: THREE.Vector3): Crystal | undefined {
    return this.crystals.filter((c) => c.amount > 0).sort((a, b) => a.obj.position.distanceTo(p) - b.obj.position.distanceTo(p))[0];
  }

  private order(point: THREE.Vector3, target?: Entity | Crystal, attackMove = false): void {
    const own = [...this.selected].filter((e): e is Unit => isUnit(e) && e.team === 0);
    own.forEach((u, i) => {
      if (target && "amount" in target) {
        if (u.kind === "worker") return this.gather(u, target);
      }
      // A worker sent to an unfinished building of its own builds it.
      if (target && !("amount" in target) && !isUnit(target) && target.team === 0 && target.built < 1 && u.kind === "worker") {
        Object.assign(u, { state: "build", build: target, node: undefined, dest: undefined });
        return;
      }
      if (target && !("amount" in target) && target.team === 1) {
        u.state = "attack";
        u.target = target;
        return;
      }
      // Spread a group around the point in a small grid, so they do not fight for one spot.
      const off = new THREE.Vector3((i % 4) - 1.5, 0, Math.floor(i / 4) - 1).multiplyScalar(1.8);
      u.dest = point.clone().add(off);
      u.state = "move";
      u.attackMove = attackMove;
      u.target = undefined;
      u.node = undefined;
    });
    if (own.length) {
      sfx.click();
      this.marker(point, attackMove || (target && !("amount" in target)) ? GAME.look.accent2 : GAME.look.good);
    }
  }

  private train(b: Building, kind: UnitKind): void {
    const k = UNITS[kind];
    if (b.built < 1) return this.ui.say(GAME.texts.rtsNotBuilt);
    if (this.units.filter((u) => u.team === 0).length + b.queue.length >= RTS.maxUnits) return this.ui.say(GAME.texts.rtsTooMany);
    if (this.crystalsHave < k.cost) return this.ui.say(GAME.texts.rtsNoCrystals);
    if (b.queue.length >= 5) return;
    this.crystalsHave -= k.cost;
    b.queue.push(kind);
    sfx.click();
  }

  private commandsFor(): Command[] {
    const sel = [...this.selected];
    const T = GAME.texts;
    const hq = sel.find((e): e is Building => !isUnit(e) && e.kind === "hq");
    if (hq) return [{ key: "Q", label: T.rtsWorker, cost: UNITS.worker.cost, disabled: this.crystalsHave < UNITS.worker.cost, run: () => this.train(hq, "worker") }];
    const br = sel.find((e): e is Building => !isUnit(e) && e.kind === "barracks");
    if (br)
      return [
        { key: "W", label: T.rtsSoldier, cost: UNITS.soldier.cost, disabled: this.crystalsHave < UNITS.soldier.cost, run: () => this.train(br, "soldier") },
        { key: "E", label: T.rtsHeavy, cost: UNITS.heavy.cost, disabled: this.crystalsHave < UNITS.heavy.cost, run: () => this.train(br, "heavy") },
      ];
    const own = sel.filter((e): e is Unit => isUnit(e) && e.team === 0);
    if (!own.length) return [];
    const cmds: Command[] = [
      { key: "A", label: T.rtsAttack, run: () => (this.mode = "attack") },
      { key: "S", label: T.rtsStop, run: () => own.forEach((u) => ((u.state = "idle"), (u.dest = u.target = undefined))) },
    ];
    if (own.some((u) => u.kind === "worker")) cmds.push({ key: "B", label: T.rtsBarracks, cost: BUILDINGS.barracks.cost, disabled: this.crystalsHave < BUILDINGS.barracks.cost, run: () => this.startPlace() });
    return cmds;
  }

  private startPlace(): void {
    if (this.crystalsHave < BUILDINGS.barracks.cost) return this.ui.say(GAME.texts.rtsNoCrystals);
    this.mode = "place";
    this.ghost = new THREE.Mesh(new THREE.CylinderGeometry(BUILDINGS.barracks.radius, BUILDINGS.barracks.radius, 0.3, 32), new THREE.MeshBasicMaterial({ color: GAME.look.good, transparent: true, opacity: 0.35 }));
    this.scene.add(this.ghost);
  }

  private canPlace(p: THREE.Vector3): boolean {
    const r = BUILDINGS.barracks.radius;
    if (Math.abs(p.x) > RTS.half - r || Math.abs(p.z) > RTS.half - r) return false;
    if (this.buildings.some((b) => b.obj.position.distanceTo(p) < BUILDINGS[b.kind].radius + r + 1)) return false;
    if (this.crystals.some((c) => c.obj.position.distanceTo(p) < r + 2)) return false;
    return !this.rocks.some((k) => k.pos.distanceTo(p) < k.r + r);
  }

  private async place(p: THREE.Vector3): Promise<void> {
    if (!this.canPlace(p)) return this.ui.say(GAME.texts.rtsCannotPlace);
    if (this.crystalsHave < BUILDINGS.barracks.cost) return this.ui.say(GAME.texts.rtsNoCrystals);
    this.crystalsHave -= BUILDINGS.barracks.cost;
    this.cancelMode();
    const site = await this.addBuilding("barracks", p, 0.01);
    // Like StarCraft: the worker walks to the site and builds until it is done, then goes back to mining.
    const worker = [...this.selected].find((e): e is Unit => isUnit(e) && e.kind === "worker");
    if (worker) Object.assign(worker, { state: "build", build: site, node: undefined, target: undefined, dest: undefined });
    sfx.power();
  }

  private cancelMode(): void {
    this.mode = "none";
    if (this.ghost) this.scene.remove(this.ghost);
    this.ghost = null;
  }

  // ---------- input ----------
  private listen(): void {
    const c = this.renderer.domElement;
    const on = <K extends keyof (WindowEventMap & HTMLElementEventMap)>(t: EventTarget, type: K, fn: (e: (WindowEventMap & HTMLElementEventMap)[K]) => void) => {
      t.addEventListener(type, fn as EventListener);
      this.off.push(() => t.removeEventListener(type, fn as EventListener));
    };
    on(window, "resize", () => this.resize());
    on(window, "keydown", (e) => {
      this.keys.add(e.code);
      if (this.screen !== "play") {
        if (e.code === "Enter") void this.play();
        return;
      }
      if (e.code === "Escape") return this.mode !== "none" ? this.cancelMode() : this.setScreen("paused");
      if (e.code === "KeyP") return this.setScreen("paused");
      if (e.code === "Space") {
        e.preventDefault();
        const hq = this.buildings.find((b) => b.team === 0);
        if (hq) this.cam.jump(hq.obj.position);
        return;
      }
      if (e.code === "Tab" || e.code === "F2") {
        e.preventDefault();
        this.select(this.units.filter((u) => u.team === 0 && u.kind !== "worker"), false);
        return;
      }
      const cmd = this.commandsFor().find((x) => `Key${x.key}` === e.code);
      if (cmd && !cmd.disabled) cmd.run();
    });
    on(window, "keyup", (e) => this.keys.delete(e.code));
    on(window, "blur", () => this.keys.clear());
    on(c, "contextmenu", (e) => e.preventDefault());
    on(c, "mousedown", (e) => {
      if (this.screen !== "play") return void this.play();
      if (e.button === 0) this.drag = { x: e.clientX, y: e.clientY };
      if (e.button === 2) {
        const p = this.cam.groundAt(e.clientX, e.clientY);
        if (!p) return;
        if (this.mode !== "none") return this.cancelMode();
        this.order(p, this.pick(p, true));
      }
    });
    on(c, "mousemove", (e) => {
      if (this.ghost) {
        const p = this.cam.groundAt(e.clientX, e.clientY);
        if (p) {
          this.ghost.position.copy(p).setY(0.15);
          (this.ghost.material as THREE.MeshBasicMaterial).color.set(this.canPlace(p) ? GAME.look.good : GAME.look.accent2);
        }
      }
      const d = this.drag;
      if (!d) return;
      const r = c.getBoundingClientRect();
      const box = this.ui.box;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
        Object.assign(box.style, { display: "block", left: `${Math.min(d.x, e.clientX) - r.left}px`, top: `${Math.min(d.y, e.clientY) - r.top}px`, width: `${Math.abs(e.clientX - d.x)}px`, height: `${Math.abs(e.clientY - d.y)}px` });
      }
    });
    on(window, "mouseup", (e) => {
      if (e.button !== 0 || !this.drag) return;
      const d = this.drag;
      this.drag = null;
      this.ui.box.style.display = "none";
      if (this.screen !== "play") return;
      const p = this.cam.groundAt(e.clientX, e.clientY);
      if (this.mode === "place" && p) return void this.place(p);
      if (this.mode === "attack" && p) {
        this.cancelMode();
        return this.order(p, this.pick(p, true), true);
      }
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return this.boxSelect(d.x, d.y, e.clientX, e.clientY, e.shiftKey);
      const hit = p ? this.pick(p, false) : undefined;
      this.select(hit && !("amount" in hit) ? [hit] : [], e.shiftKey);
    });
  }

  /** What is under a ground point: a unit first, then a building, then (for orders) a crystal. */
  private pick(p: THREE.Vector3, withCrystals: boolean): Entity | Crystal | undefined {
    const u = this.units.filter((x) => x.hp > 0 && x.obj.position.distanceTo(p) < radiusOf(x) + 0.9).sort((a, b) => a.obj.position.distanceTo(p) - b.obj.position.distanceTo(p))[0];
    if (u) return u;
    const b = this.buildings.find((x) => x.obj.position.distanceTo(p) < BUILDINGS[x.kind].radius + 0.5);
    if (b) return b;
    if (withCrystals) return this.crystals.find((c) => c.amount > 0 && c.obj.position.distanceTo(p) < 1.8);
    return undefined;
  }

  private boxSelect(x1: number, y1: number, x2: number, y2: number, add: boolean): void {
    const r = this.renderer.domElement.getBoundingClientRect();
    const [ax, bx, ay, by] = [Math.min(x1, x2) - r.left, Math.max(x1, x2) - r.left, Math.min(y1, y2) - r.top, Math.max(y1, y2) - r.top];
    const inBox = this.units.filter((u) => {
      if (u.team !== 0) return false;
      const v = u.obj.position.clone().setY(0.8).project(this.camera);
      const sx = ((v.x + 1) / 2) * r.width, sy = ((1 - v.y) / 2) * r.height;
      return sx >= ax && sx <= bx && sy >= ay && sy <= by;
    });
    // Like StarCraft: a box over army and workers takes the army only.
    const army = inBox.filter((u) => u.kind !== "worker");
    this.select(army.length ? army : inBox, add);
  }

  private select(list: Entity[], add: boolean): void {
    if (!add) {
      this.selected.clear();
    }
    list.forEach((e) => this.selected.add(e));
    for (const [e, ring] of this.rings) {
      if (this.selected.has(e)) continue;
      this.scene.remove(ring);
      this.rings.delete(e);
    }
    for (const e of this.selected)
      if (!this.rings.has(e)) {
        const rr = radiusOf(e) + 0.4;
        const ring = new THREE.Mesh(new THREE.RingGeometry(rr, rr + 0.18, 40), new THREE.MeshBasicMaterial({ color: e.team === 0 ? GAME.look.good : GAME.look.accent2, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
        ring.rotation.x = -Math.PI / 2;
        this.scene.add(ring);
        this.rings.set(e, ring);
      }
  }

  // ---------- simulation ----------
  private enemiesOf(team: Team): Entity[] {
    return [...this.units.filter((u) => u.team !== team && u.hp > 0), ...this.buildings.filter((b) => b.team !== team && b.hp > 0)];
  }

  private nearestEnemy(u: Unit, range: number): Entity | undefined {
    let best: Entity | undefined, bd = range;
    for (const e of this.enemiesOf(u.team)) {
      const d = e.obj.position.distanceTo(u.obj.position) - radiusOf(e);
      if (d < bd && (isUnit(e) || bd === range)) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  private step(u: Unit, to: THREE.Vector3, dt: number): boolean {
    const p = u.obj.position;
    const dir = to.clone().sub(p).setY(0);
    const d = dir.length();
    if (d < 0.3) return true;
    dir.normalize();
    p.addScaledVector(dir, Math.min(d, UNITS[u.kind].speed * this.tuning.speed * dt));
    u.obj.rotation.y = Math.atan2(dir.x, dir.z);
    return false;
  }

  private separate(dt: number): void {
    for (let i = 0; i < this.units.length; i++) {
      const a = this.units[i];
      const ra = radiusOf(a);
      for (let j = i + 1; j < this.units.length; j++) {
        const b = this.units[j];
        const d = a.obj.position.distanceTo(b.obj.position), min = ra + radiusOf(b);
        if (d > 0.001 && d < min) {
          const push = b.obj.position.clone().sub(a.obj.position).setY(0).normalize().multiplyScalar((min - d) * 0.5 * Math.min(1, dt * 10));
          a.obj.position.sub(push);
          b.obj.position.add(push);
        }
      }
      for (const o of [...this.buildings.map((b) => ({ pos: b.obj.position, r: BUILDINGS[b.kind].radius })), ...this.rocks]) {
        const d = a.obj.position.distanceTo(o.pos), min = ra + o.r;
        if (d < min && d > 0.001) a.obj.position.add(a.obj.position.clone().sub(o.pos).setY(0).normalize().multiplyScalar(min - d));
      }
      a.obj.position.x = THREE.MathUtils.clamp(a.obj.position.x, -RTS.half, RTS.half);
      a.obj.position.z = THREE.MathUtils.clamp(a.obj.position.z, -RTS.half, RTS.half);
    }
  }

  private hit(attacker: Unit, target: Entity): void {
    if (target.hp <= 0) return;
    const k = UNITS[attacker.kind];
    target.hp -= k.damage;
    if (k.range > 3) this.tracer(attacker.obj.position.clone().setY(k.size * 0.6), target.obj.position.clone().setY(isUnit(target) ? UNITS[target.kind].size * 0.5 : 2), attacker.team === 0 ? GAME.look.accent : "#c06bff");
    if (attacker.team === 0 && Math.random() < 0.3) sfx.shoot();
    if (target.hp <= 0) this.kill(target);
  }

  private kill(e: Entity): void {
    if (e.hp > -9999) e.hp = -9999;
    this.score += isUnit(e) ? UNITS[e.kind].score : BUILDINGS[e.kind].score;
    this.boom(e.obj.position, isUnit(e) ? 1 : 3);
    this.scene.remove(e.obj);
    this.selected.delete(e);
    const ring = this.rings.get(e);
    if (ring) {
      this.scene.remove(ring);
      this.rings.delete(e);
    }
    if (isUnit(e)) this.units = this.units.filter((u) => u !== e);
    else this.buildings = this.buildings.filter((b) => b !== e);
    for (const u of this.units) {
      if (u.target !== e) continue;
      u.target = undefined;
      u.state = u.attackMove || u.team === 1 ? u.state : "idle";
    }
  }

  private updateUnit(u: Unit, dt: number): void {
    if (u.hp <= 0) return; // killed earlier this frame
    const k = UNITS[u.kind];
    u.mixer?.update(dt);
    u.cooldown -= dt;
    if (u.target && u.target.hp <= 0) u.target = undefined;
    // Auto-acquire: idle units, attack-move, and the swarm.
    if (!u.target && u.kind !== "worker" && (u.state === "idle" || u.attackMove || u.team === 1)) {
      const t = this.nearestEnemy(u, u.team === 1 ? RTS.aggro + 2 : RTS.aggro);
      if (t) {
        u.target = t;
        u.state = "attack";
      }
    }
    if (u.state === "attack" && u.target) {
      const d = u.target.obj.position.distanceTo(u.obj.position) - radiusOf(u.target);
      if (d > k.range) this.step(u, u.target.obj.position, dt);
      else {
        u.obj.rotation.y = Math.atan2(u.target.obj.position.x - u.obj.position.x, u.target.obj.position.z - u.obj.position.z);
        if (u.cooldown <= 0) {
          u.cooldown = k.rate;
          this.hit(u, u.target);
        }
      }
      return;
    }
    if (u.state === "attack" && !u.target) u.state = u.dest ? "move" : "idle";
    if (u.state === "build") {
      const b = u.build;
      if (!b || b.hp <= 0 || b.built >= 1) return void ((u.build = undefined), this.gather(u));
      if (u.obj.position.distanceTo(b.obj.position) > BUILDINGS[b.kind].radius + 1.5) this.step(u, b.obj.position, dt);
      return;
    }
    if (u.state === "move" && u.dest) {
      if (this.step(u, u.dest, dt)) {
        u.state = "idle";
        u.dest = undefined;
        u.attackMove = false;
      }
      return;
    }
    if (u.state === "gather" && u.node) {
      if (u.node.amount <= 0) return this.gather(u);
      if (u.obj.position.distanceTo(u.node.obj.position) > 2.2) return void this.step(u, u.node.obj.position, dt);
      u.mine += dt;
      if (u.mine >= RTS.mineTime) {
        u.mine = 0;
        const take = Math.min(RTS.carry, u.node.amount);
        u.node.amount -= take;
        u.carry = take;
        if (u.node.amount <= 0) this.scene.remove(u.node.obj);
        u.state = "return";
      }
      return;
    }
    if (u.state === "return") {
      const hq = this.buildings.filter((b) => b.team === 0 && b.kind === "hq").sort((a, b) => a.obj.position.distanceTo(u.obj.position) - b.obj.position.distanceTo(u.obj.position))[0];
      if (!hq) return void (u.state = "idle");
      if (u.obj.position.distanceTo(hq.obj.position) > BUILDINGS.hq.radius + 1.2) return void this.step(u, hq.obj.position, dt);
      this.crystalsHave += u.carry;
      this.score += Math.round(u.carry / 5);
      u.carry = 0;
      u.state = "gather";
    }
  }

  private updateBuildings(dt: number): void {
    for (const b of this.buildings) {
      if (b.built < 1) {
        // Construction needs a worker next to it.
        const builder = this.units.some((u) => u.state === "build" && u.build === b && u.obj.position.distanceTo(b.obj.position) < BUILDINGS[b.kind].radius + 2.5);
        if (builder) {
          b.built = Math.min(1, b.built + dt / BUILDINGS[b.kind].time);
          b.hp = Math.max(b.hp, BUILDINGS[b.kind].hp * b.built);
          b.obj.children[0].scale.setScalar(Math.max(0.3, b.built) * (b.obj.children[0].userData.full ??= b.obj.children[0].scale.x));
          if (b.built >= 1) {
            this.ui.say(GAME.texts.rtsReady);
            sfx.power();
          }
        } else if (!this.units.some((u) => u.state === "build" && u.build === b) && b.team === 0) {
          // A site nobody builds says so once in a while.
          if (Math.random() < dt * 0.1) this.ui.say(GAME.texts.rtsNeedWorker);
        }
        continue;
      }
      if (b.queue.length) {
        b.progress += dt * this.tuning.speed;
        if (b.progress >= UNITS[b.queue[0]].time) {
          const kind = b.queue.shift()!;
          b.progress = 0;
          void this.addUnit(kind, b.obj.position.clone().add(new THREE.Vector3(BUILDINGS[b.kind].radius + 1.5, 0, 1))).then((u) => (kind === "worker" ? this.gather(u) : undefined));
        }
      }
      // The swarm grows by itself: the hive and the nests spawn, faster with time and difficulty.
      if (b.team === 1) {
        b.spawnT -= dt;
        // The swarm's size follows the clock (≈ 6 at the start, +1 every 12 s, at most 40) — like a StarCraft
        // opponent, it is small early and dangerous late; the player has time to build an economy first.
        const cap = Math.min(40, Math.floor((6 + this.time / 12) * this.tuning.difficulty));
        if (b.spawnT <= 0 && this.units.filter((u) => u.team === 1).length < cap) {
          const every = Math.max(4, (b.kind === "hive" ? 14 : 22) - this.time / 30) / this.tuning.difficulty;
          b.spawnT = every;
          const kind: UnitKind = b.kind === "hive" && this.time > 150 && Math.random() < 0.18 ? "brute" : "alien";
          void this.addUnit(kind, b.obj.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 0, BUILDINGS[b.kind].radius + 2)));
        }
      }
    }
    // Waves: the idle swarm attacks the player's base.
    if (this.time >= this.nextWave) {
      this.wave++;
      this.nextWave = this.time + Math.max(45, 80 - this.wave * 4);
      const home = this.buildings.find((b) => b.team === 0);
      // A wave takes part of the swarm: 4 at first, +3 each wave; the rest guards the hive.
      const idle = this.units.filter((u) => u.team === 1 && !u.target).slice(0, 4 + (this.wave - 1) * 3);
      if (home && idle.length) {
        idle.forEach((u, i) => Object.assign(u, { state: "move", attackMove: true, dest: home.obj.position.clone().add(new THREE.Vector3((i % 5) - 2, 0, Math.floor(i / 5))) }));
        this.ui.say(`${GAME.texts.rtsWave} ${this.wave}`, 3000);
        sfx.explode();
      }
    }
    if (!this.buildings.some((b) => b.team === 1)) this.end(true);
    else if (!this.buildings.some((b) => b.team === 0)) this.end(false);
  }

  // ---------- effects ----------
  private tracer(a: THREE.Vector3, b: THREE.Vector3, color: string): void {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color, transparent: true }));
    this.scene.add(l);
    this.fx.push({ obj: l, life: 0.08, max: 0.08 });
  }

  private boom(at: THREE.Vector3, size: number): void {
    const s = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffb347", transparent: true }));
    s.position.copy(at).setY(size * 0.6);
    this.scene.add(s);
    this.fx.push({ obj: s, life: 0.35, max: 0.35 });
    sfx.explode();
  }

  private marker(at: THREE.Vector3, color: string): void {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.8, 24), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true }));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(at).setY(0.1);
    this.scene.add(m);
    this.fx.push({ obj: m, life: 0.5, max: 0.5 });
  }

  private updateFx(dt: number): void {
    this.fx = this.fx.filter((f) => {
      f.life -= dt;
      const k = Math.max(0, f.life / f.max);
      const mesh = f.obj as THREE.Mesh;
      (mesh.material as THREE.Material).opacity = k;
      f.obj.scale.setScalar(1 + (1 - k));
      if (f.life > 0) return true;
      this.scene.remove(f.obj);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      return false;
    });
  }

  private updateBars(): void {
    for (const e of [...this.units, ...this.buildings]) {
      const max = isUnit(e) ? UNITS[e.kind].hp * (e.team === 1 ? this.tuning.difficulty : 1) : BUILDINGS[e.kind].hp;
      const k = Math.max(0, Math.min(1, e.hp / max));
      e.bar.visible = k < 0.999 || this.selected.has(e);
      if (!e.bar.visible) continue;
      e.bar.quaternion.copy(this.camera.quaternion);
      e.bar.quaternion.premultiply(e.obj.quaternion.clone().invert());
      const fill = e.bar.getObjectByName("fill") as THREE.Mesh;
      fill.scale.x = Math.max(0.001, k);
      (fill.material as THREE.MeshBasicMaterial).color.set(k > 0.5 ? GAME.look.good : k > 0.25 ? "#ffcf3d" : GAME.look.accent2);
    }
    for (const [e, ring] of this.rings) ring.position.copy(e.obj.position).setY(0.08);
  }

  private updateUi(): void {
    const T = GAME.texts;
    const mine = this.units.filter((u) => u.team === 0).length;
    const m = Math.floor(this.time / 60), s = Math.floor(this.time % 60);
    this.ui.setTop([`◆ ${this.crystalsHave}`, `👥 ${mine}/${RTS.maxUnits}`, `${T.rtsWave}: ${this.wave}`, `⏱ ${m}:${String(s).padStart(2, "0")}`, `${T.score}: ${this.score}`]);
    const sel = [...this.selected];
    if (!sel.length) return this.ui.setSelection(T.rtsNothing, [T.rtsHint], []);
    const first = sel[0];
    const name = (e: Entity) => (T as Record<string, string>)[`rts_${e.kind}`] ?? e.kind;
    const lines = sel.length === 1 ? [`HP ${Math.max(0, Math.ceil(first.hp))}`, ...(!isUnit(first) && first.queue.length ? [`${T.rtsQueue}: ${first.queue.map((q) => (T as Record<string, string>)[`rts_${q}`] ?? q).join(", ")} · ${Math.round((first.progress / UNITS[first.queue[0]].time) * 100)}%`] : []), ...(!isUnit(first) && first.built < 1 ? [`${T.rtsBuilding} ${Math.round(first.built * 100)}%`] : [])] : [`× ${sel.length}`];
    this.ui.setSelection(sel.length === 1 ? name(first) : `${name(first)} …`, lines, this.commandsFor());
  }

  // ---------- the robot playtester's hands (game/playtest.ts) ----------
  private playState(): PlayState {
    return {
      screen: this.screen,
      score: this.score,
      stage: this.wave,
      enemies: this.units.filter((u) => u.team === 1).map((u) => ({ id: u.id, pos: { x: u.obj.position.x, y: u.obj.position.y, z: u.obj.position.z }, dist: 99, moving: u.state === "move" || u.state === "attack" })),
    };
  }

  /** Plays like a beginner: workers mine, more workers, a barracks, soldiers, then the army attacks the nearest enemy building. */
  private botTick(dt: number): void {
    this.botT -= dt;
    if (this.botT > 0) return;
    this.botT = 1;
    const hq = this.buildings.find((b) => b.team === 0 && b.kind === "hq");
    const workers = this.units.filter((u) => u.team === 0 && u.kind === "worker");
    workers.filter((w) => w.state === "idle").forEach((w) => this.gather(w));
    if (hq && workers.length < 10 && hq.queue.length < 2) this.train(hq, "worker");
    const barracks = this.buildings.filter((b) => b.team === 0 && b.kind === "barracks");
    if (!barracks.length && this.crystalsHave >= BUILDINGS.barracks.cost && hq && workers[0]) {
      this.select([workers[0]], false);
      for (let a = 0; a < 12; a++) {
        const p = hq.obj.position.clone().add(new THREE.Vector3(Math.cos(a) * 14, 0, Math.sin(a) * 14));
        if (this.canPlace(p)) {
          this.startPlace();
          void this.place(p);
          break;
        }
      }
    }
    for (const b of barracks) if (b.built >= 1 && b.queue.length < 2) this.train(b, Math.random() < 0.25 ? "heavy" : "soldier");
    const army = this.units.filter((u) => u.team === 0 && u.kind !== "worker");
    if (army.length >= 8) {
      const target = this.buildings.filter((b) => b.team === 1).sort((a, b) => a.obj.position.length() - b.obj.position.length())[0];
      if (target) {
        this.select(army, false);
        this.order(target.obj.position, undefined, true);
      }
    }
  }

  // ---------- loop ----------
  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.cam.update(dt);
    if (this.screen === "play") {
      this.time += dt;
      for (const u of [...this.units]) this.updateUnit(u, dt);
      this.separate(dt);
      this.updateBuildings(dt);
      this.updateUi();
    }
    this.updateBars();
    this.updateFx(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private resize(): void {
    const w = this.parent.clientWidth || innerWidth, h = this.parent.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.cam.dispose();
    stopMusic();
    this.renderer.forceContextLoss();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.ui.destroy();
  }
}

/** For a game that extends the base (its own ground, sky, models): `export class MyGame extends RtsBase`. */
export { RtsGame as RtsBase };
