// Real materials from free CC0 texture sets, ready for Three.js: point it at a folder in public/game/ and it finds the
// maps by their usual names — ambientCG (`<id>_1K-JPG_Color.jpg`, `_NormalGL`, `_Roughness`, `_Metalness`,
// `_AmbientOcclusion`) or Poly Haven (`diff`, `nor` / `nor_gl`, `arm` or `rough`). A missing map is skipped, a
// missing set gives a plain material of the tint, so the game always runs.
import * as THREE from "three";

const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();

function tex(url: string, repeat: [number, number], color: boolean): THREE.Texture {
  const key = `${url}|${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const t = loader.load(url, undefined, undefined, () => undefined);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

export type PbrOptions = {
  /** How many times the texture repeats over a 0..1 UV range. */
  repeat?: [number, number];
  tint?: THREE.ColorRepresentation;
  /** «ambientcg» (default when the id has no slash and looks like `MetalPlates017A`) or «polyhaven». */
  kind?: "ambientcg" | "polyhaven";
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  /** false for ground, rock, wood, fabric — sets without a metalness map (ambientCG ships none for them). */
  metal?: boolean;
};

/** `pbr("/game/acg/MetalPlates017A")` or `pbr("/game/ph/tex/metal_plate", { kind: "polyhaven" })`. */
export function pbr(folder: string, o: PbrOptions = {}): THREE.MeshStandardMaterial {
  const r = o.repeat ?? [1, 1];
  const id = folder.split("/").pop()!;
  const kind = o.kind ?? (/^[A-Z][A-Za-z]+\d+[A-Z]?$/.test(id) ? "ambientcg" : "polyhaven");
  const m = new THREE.MeshStandardMaterial({ color: o.tint ?? "#ffffff", metalness: 1, roughness: 1 });
  if (kind === "ambientcg") {
    const f = (map: string) => `${folder}/${id}_1K-JPG_${map}.jpg`;
    m.map = tex(f("Color"), r, true);
    m.normalMap = tex(f("NormalGL"), r, false);
    m.roughnessMap = tex(f("Roughness"), r, false);
    if (o.metal === false) m.metalness = 0;
    else m.metalnessMap = tex(f("Metalness"), r, false);
    m.aoMap = tex(f("AmbientOcclusion"), r, false);
  } else {
    m.map = tex(`${folder}/diff.jpg`, r, true);
    m.normalMap = tex(`${folder}/nor.jpg`, r, false);
    const arm = tex(`${folder}/arm.jpg`, r, false);
    m.aoMap = m.roughnessMap = m.metalnessMap = arm;
  }
  if (o.emissive) {
    m.emissive = new THREE.Color(o.emissive);
    m.emissiveIntensity = o.emissiveIntensity ?? 1;
  }
  return m;
}

/** Repaints a stylised model (a Kenney / Quaternius pack) with real materials: every mesh gets `material`, keeping
 * the parts that were bright (screens, lamps) glowing. Turns a toy look into a realistic one with the same shapes. */
export function repaint(root: THREE.Object3D, material: THREE.MeshStandardMaterial, glow?: THREE.ColorRepresentation): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const old = mesh.material as THREE.MeshStandardMaterial;
    const bright = old?.color && old.color.getHSL({ h: 0, s: 0, l: 0 }).l > 0.75 && old.color.getHSL({ h: 0, s: 0, l: 0 }).s > 0.3;
    mesh.material = bright && glow ? new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 2 }) : material;
    mesh.castShadow = mesh.receiveShadow = true;
  });
}
