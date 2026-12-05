// The look check of a 3D game: open the preview with `?inspect=1` and the game photographs the level from several
// points in every direction (front, right, back, left, up, down), puts the photos on one sheet, measures the frame
// rate and shows the sheet over the page. Look at it before «done»: holes, flicker, objects floating or sunk in the
// floor, giant or tiny models, black corners, a ceiling with gaps, a sky where there should be a wall.
// The numbers are also on `window.__inspect` for a script.
import * as THREE from "three";

const W = 360;
const H = 220;
const VIEWS: { name: string; yaw: number; pitch: number }[] = [
  { name: "front", yaw: 0, pitch: 0 },
  { name: "right", yaw: -Math.PI / 2, pitch: 0 },
  { name: "back", yaw: Math.PI, pitch: 0 },
  { name: "left", yaw: Math.PI / 2, pitch: 0 },
  { name: "up", yaw: 0, pitch: 1.3 },
  { name: "down", yaw: 0, pitch: -1.3 },
];

export const wantsInspect = (): boolean => typeof location !== "undefined" && new URLSearchParams(location.search).has("inspect");

export async function inspectSheet(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, points: THREE.Vector3[], eye = 1.6): Promise<void> {
  // Let textures and models arrive first.
  await new Promise((r) => setTimeout(r, 2500));
  const saved = { size: renderer.getSize(new THREE.Vector2()), pos: camera.position.clone(), rot: camera.rotation.clone(), aspect: camera.aspect };
  const sheet = document.createElement("canvas");
  sheet.width = W * VIEWS.length;
  sheet.height = H * points.length;
  const g = sheet.getContext("2d")!;
  g.font = "bold 14px system-ui";
  // The weapon in hand and other things on the camera would cover the photos.
  const held = camera.children.filter((c) => c.visible);
  held.forEach((c) => (c.visible = false));
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  points.forEach((p, row) =>
    VIEWS.forEach((v, col) => {
      camera.position.set(p.x, eye, p.z);
      camera.rotation.set(v.pitch, v.yaw, 0, "YXZ");
      renderer.render(scene, camera);
      g.drawImage(renderer.domElement, col * W, row * H, W, H);
      g.fillStyle = "#000a";
      g.fillRect(col * W, row * H, 120, 22);
      g.fillStyle = "#fff";
      g.fillText(`point ${row + 1} · ${v.name}`, col * W + 6, row * H + 16);
    }),
  );
  // Frame rate at the real size, from the first point looking forward.
  renderer.setSize(saved.size.x, saved.size.y, false);
  camera.aspect = saved.aspect;
  camera.updateProjectionMatrix();
  camera.position.set(points[0].x, eye, points[0].z);
  camera.rotation.set(0, 0, 0, "YXZ");
  renderer.render(scene, camera);
  const drawCalls = renderer.info.render.calls;
  const triangles = renderer.info.render.triangles;
  // Pure render time of one frame at the real size (the game loop and the browser's frame pacing left out).
  const t0 = performance.now();
  for (let i = 0; i < 30; i++) renderer.render(scene, camera);
  renderer.getContext().finish();
  const fps = Math.round(1000 / ((performance.now() - t0) / 30));
  held.forEach((c) => (c.visible = true));
  const info = { fps, drawCalls, triangles, points: points.length };
  (window as unknown as { __inspect: typeof info }).__inspect = info;
  camera.position.copy(saved.pos);
  camera.rotation.copy(saved.rot);

  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:50;overflow:auto;background:#111;color:#fff;font:14px system-ui;padding:12px";
  box.innerHTML = `<div style="margin-bottom:8px">Inspect · render ${fps} fps (one frame alone) · ${info.drawCalls} draw calls · ${info.triangles} triangles</div>`;
  const img = new Image();
  img.src = sheet.toDataURL("image/jpeg", 0.85);
  img.style.cssText = "width:100%;max-width:2160px;display:block";
  box.appendChild(img);
  document.body.appendChild(box);
}
