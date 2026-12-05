// The 3D world of the FPS base: a level from a GLB file (public/game/, named in MODELS) or, while there is none, an
// arena built from the grid below. Replace the grid with your own map, or drop in a level model made in Blender or
// taken from a CC0 pack (Kenney, Quaternius, Poly Haven) — the game reads colliders and spawn points from it.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

import { MODELS } from "../assets";
import { GAME } from "../config";

/** # wall · B cover (crate) · . floor · P player start · E enemy spawn. One cell = CELL metres. */
export const MAP = [
  "####################",
  "#E......#....#....E#",
  "#..BB...#....#..B..#",
  "#..B..........BB...#",
  "#.......BB.........#",
  "###..##......##..###",
  "#......B....B......#",
  "#E.......P........E#",
  "#......B....B......#",
  "###..##......##..###",
  "#.........BB.......#",
  "#..BB..........B...#",
  "#E.....#....#....BE#",
  "####################",
];
export const CELL = 3;
const WALL_H = 4;

export type Level = { colliders: THREE.Box3[]; solids: THREE.Object3D[]; spawns: THREE.Vector3[]; start: THREE.Vector3 };

const loader = new GLTFLoader();
const cache = new Map<string, Promise<GLTF | null>>();

/** Loads a GLB once; a missing or broken file gives null and the game falls back to shapes. */
export function loadModel(key: string): Promise<GLTF | null> {
  const url = MODELS[key];
  if (!url) return Promise.resolve(null);
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).catch(() => null));
  return cache.get(url)!;
}

export async function buildLevel(scene: THREE.Scene): Promise<Level> {
  const gltf = await loadModel("level");
  return gltf ? fromModel(scene, gltf) : fromGrid(scene);
}

/** A level model: every mesh is solid except the floor; empties named «start» and «spawn…» place the player and enemies. */
function fromModel(scene: THREE.Scene, gltf: GLTF): Level {
  const root = gltf.scene;
  scene.add(root);
  const level: Level = { colliders: [], solids: [], spawns: [], start: new THREE.Vector3() };
  root.traverse((o) => {
    const name = o.name.toLowerCase();
    if (name.startsWith("spawn")) level.spawns.push(o.getWorldPosition(new THREE.Vector3()));
    if (name === "start") o.getWorldPosition(level.start);
    if (!(o as THREE.Mesh).isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const box = new THREE.Box3().setFromObject(o);
    if (box.max.y - box.min.y > 0.3) {
      level.colliders.push(box);
      level.solids.push(o);
    }
  });
  if (!level.spawns.length) level.spawns.push(new THREE.Vector3(10, 0, 10), new THREE.Vector3(-10, 0, -10));
  return level;
}

function fromGrid(scene: THREE.Scene): Level {
  const level: Level = { colliders: [], solids: [], spawns: [], start: new THREE.Vector3() };
  const w = MAP[0].length * CELL;
  const h = MAP.length * CELL;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: panelTexture(), roughness: 0.55, metalness: 0.5 }));
  (floor.material as THREE.MeshStandardMaterial).map!.repeat.set(w / CELL, h / CELL);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: GAME.look.panel, roughness: 0.35, metalness: 0.75 });
  const crateMat = new THREE.MeshStandardMaterial({ color: GAME.look.backgroundTop, roughness: 0.5, metalness: 0.6 });
  const neon = new THREE.MeshStandardMaterial({ color: GAME.look.accent, emissive: GAME.look.accent, emissiveIntensity: 2.2 });
  const at = (col: number, row: number) => new THREE.Vector3(col * CELL - w / 2 + CELL / 2, 0, row * CELL - h / 2 + CELL / 2);

  MAP.forEach((line, row) =>
    [...line].forEach((ch, col) => {
      const p = at(col, row);
      if (ch === "P") level.start.copy(p);
      if (ch === "E") level.spawns.push(p);
      if (ch !== "#" && ch !== "B") return;
      const tall = ch === "#" ? WALL_H : 1.2;
      const size = ch === "#" ? CELL : CELL * 0.6;
      const box = new THREE.Mesh(new THREE.BoxGeometry(size, tall, size), ch === "#" ? wallMat : crateMat);
      box.position.set(p.x, tall / 2, p.z);
      box.castShadow = box.receiveShadow = true;
      scene.add(box);
      if (ch === "#") {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(size + 0.02, 0.08, size + 0.02), neon);
        strip.position.set(p.x, tall - 0.4, p.z);
        scene.add(strip);
      }
      level.colliders.push(new THREE.Box3().setFromObject(box));
      level.solids.push(box);
    }),
  );
  return level;
}

/** Metal floor panels drawn once on a canvas — no image file needed. */
function panelTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = GAME.look.background;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#ffffff22";
  g.lineWidth = 4;
  g.strokeRect(4, 4, 248, 248);
  g.strokeStyle = "#ffffff10";
  g.lineWidth = 2;
  g.strokeRect(64, 64, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
