// A beautiful space around a 3D game, with no image files: a nebula and stars drawn by a shader on a sky sphere, a
// planet with clouds and a glowing atmosphere, and a sun with a glow. Tune the colours to the game's look.
// spaceSky(scene) once; call .update(time) every frame for the slow drift.
import * as THREE from "three";

export type SpaceSkyOptions = {
  nebulaA?: THREE.ColorRepresentation;
  nebulaB?: THREE.ColorRepresentation;
  planet?: { position: THREE.Vector3; radius: number; color: THREE.ColorRepresentation; atmosphere: THREE.ColorRepresentation } | null;
  /** Direction to the sun (from the scene); also returned so a DirectionalLight can match it. */
  sunDirection?: THREE.Vector3;
  sunColor?: THREE.ColorRepresentation;
  radius?: number;
};

export function spaceSky(scene: THREE.Scene, o: SpaceSkyOptions = {}): { update(t: number): void; sunDirection: THREE.Vector3 } {
  const R = o.radius ?? 900;
  const sunDir = (o.sunDirection ?? new THREE.Vector3(0.6, 0.35, -0.7)).clone().normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { a: { value: new THREE.Color(o.nebulaA ?? "#5a2a9e") }, b: { value: new THREE.Color(o.nebulaB ?? "#1b6fb0") }, sun: { value: sunDir }, sunColor: { value: new THREE.Color(o.sunColor ?? "#ffe6c0") } },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform vec3 a; uniform vec3 b; uniform vec3 sun; uniform vec3 sunColor; varying vec3 vDir;
        float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float v = 0.0, s = 0.5; for (int k = 0; k < 6; k++){ v += s * noise(p); p *= 2.03; s *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vDir);
          float n = fbm(d * 2.2 + vec3(3.0)); float m = fbm(d * 4.5 - vec3(7.0));
          float band = smoothstep(0.35, 0.95, n) * (0.55 + 0.45 * m);
          vec3 col = mix(vec3(0.004, 0.006, 0.015), mix(a, b, m), band * 0.55);
          col += pow(band, 3.0) * mix(a, b, n) * 0.6;
          float st = hash(floor(d * 900.0)); col += vec3(smoothstep(0.9965, 1.0, st)) * (0.6 + 0.8 * hash(floor(d * 333.0)));
          float big = hash(floor(d * 260.0)); col += vec3(0.9, 0.95, 1.0) * smoothstep(0.9993, 1.0, big) * 1.5;
          float s = max(dot(d, sun), 0.0);
          col += sunColor * (pow(s, 900.0) * 6.0 + pow(s, 60.0) * 0.35 + pow(s, 8.0) * 0.05);
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  let planet: THREE.Mesh | null = null;
  const p = o.planet === null ? null : (o.planet ?? { position: new THREE.Vector3(-260, 40, -520), radius: 230, color: "#2f6fd6", atmosphere: "#7fc4ff" });
  if (p) {
    planet = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 96, 64), new THREE.MeshStandardMaterial({ map: planetTexture(p.color), roughness: 0.85, metalness: 0, fog: false }));
    planet.position.copy(p.position);
    scene.add(planet);
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(p.radius * 1.06, 96, 64),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        fog: false,
        uniforms: { c: { value: new THREE.Color(p.atmosphere) }, sun: { value: sunDir } },
        vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
        fragmentShader: "uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float r = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(c * r * 1.6, r); }",
      }),
    );
    atmo.position.copy(p.position);
    scene.add(atmo);
  }
  return {
    sunDirection: sunDir,
    update(t: number) {
      sky.rotation.y = t * 0.002;
      if (planet) planet.rotation.y = t * 0.01;
    },
  };
}

/** A planet's surface: oceans, land, ice caps and clouds, painted once on a canvas. */
function planetTexture(base: THREE.ColorRepresentation): THREE.CanvasTexture {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const col = new THREE.Color(base);
  const img = g.createImageData(W, H);
  const rnd = (x: number, y: number) => {
    const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (rnd(xi, yi) * (1 - u) + rnd(xi + 1, yi) * u) * (1 - v) + (rnd(xi, yi + 1) * (1 - u) + rnd(xi + 1, yi + 1) * u) * v;
  };
  const fbm = (x: number, y: number) => {
    let v = 0, s = 0.5;
    for (let k = 0; k < 5; k++) {
      v += s * smooth(x, y);
      x *= 2;
      y *= 2;
      s *= 0.5;
    }
    return v;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const h = fbm(x / 90, y / 90);
      const cl = fbm(x / 40 + 50, y / 25);
      const lat = Math.abs(y / H - 0.5) * 2;
      let r = col.r * 0.35, gg = col.g * 0.45, b = col.b * 0.9;
      if (h > 0.55) [r, gg, b] = [0.32 + h * 0.2, 0.36 + h * 0.15, 0.22];
      if (lat > 0.82) [r, gg, b] = [0.92, 0.95, 1];
      const k = Math.max(0, cl - 0.5) * 2;
      r += (1 - r) * k;
      gg += (1 - gg) * k;
      b += (1 - b) * k;
      const i = (y * W + x) * 4;
      img.data[i] = r * 255;
      img.data[i + 1] = gg * 255;
      img.data[i + 2] = b * 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
