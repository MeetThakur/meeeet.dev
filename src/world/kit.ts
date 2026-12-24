import * as THREE from "three";
import { dress } from "./shade";

/* Shop floor: paint, metal and the few shapes everything on the wall is cut from. */

export const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

export const PAINT = {
  cobalt: "#1b3fd6",
  ivory: "#fff4df",
  marigold: "#ffb01f",
  pink: "#f0487f",
  blush: "#ffc3cf",
  vermilion: "#f0401c",
  leaf: "#1f9a58",
  sky: "#58b9e6",
  ink: "#141a3c",
  bottle: "#0d4a3c",
};

const cache = new Map<string, THREE.Material>();
const once = <T extends THREE.Material>(key: string, make: () => T) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

export const enamel = (hex: string, rough = 0.32) =>
  once(`enamel${hex}${rough}`, () =>
    dress(new THREE.MeshPhysicalMaterial({ color: hex, roughness: rough, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.12, envMapIntensity: 0.9 })),
  );
export const matte = (hex: string) => once(`matte${hex}`, () => dress(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.82, metalness: 0, envMapIntensity: 0.8 })));
export const steel = () => once("steel", () => dress(new THREE.MeshStandardMaterial({ color: "#e9ecf0", roughness: 0.2, metalness: 1, envMapIntensity: 1.15 })));
export const brass = () => once("brass", () => dress(new THREE.MeshStandardMaterial({ color: "#e8b04a", roughness: 0.24, metalness: 1, envMapIntensity: 1.2 })));
export const disposeKit = () => {
  cache.forEach((m) => m.dispose());
  cache.clear();
};

/** A closed polygon with every corner rounded by r, as a Shape. Points run counter-clockwise. */
export function rounded(pts: [number, number][], r: number): THREE.Shape {
  const s = new THREE.Shape();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const k = Math.min(r, la * 0.48, lb * 0.48);
    const p1: [number, number] = [p[0] + ((a[0] - p[0]) / la) * k, p[1] + ((a[1] - p[1]) / la) * k];
    const p2: [number, number] = [p[0] + ((b[0] - p[0]) / lb) * k, p[1] + ((b[1] - p[1]) / lb) * k];
    if (i === 0) s.moveTo(...p1);
    else s.lineTo(...p1);
    s.quadraticCurveTo(p[0], p[1], p2[0], p2[1]);
  }
  s.closePath();
  return s;
}

/** Extrudes a shape from z to z + depth with a soft machined edge. */
export function plate(shape: THREE.Shape | THREE.Shape[], z: number, depth: number, bevel = 3, curve = 10) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: curve });
  g.translate(0, 0, z + bevel);
  return g;
}

export const box = (w: number, h: number, d: number, r = 4, seg = 4) => {
  const x = w / 2, y = h / 2;
  const g = plate(rounded([[-x, -y], [x, -y], [x, y], [-x, y]], r), -d / 2, d, Math.min(3, r), seg);
  return g;
};

/** A round bar between two points. */
export function bar(a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 12) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), seg);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], cast = true, receive = true) {
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = receive;
  return o;
}

/** A damped spring, the thing every struck part hangs from. */
export class Spring {
  x = 0;
  v = 0;
  constructor(public k = 240, public c = 11) {}
  hit(v: number) {
    this.v += v;
  }
  step(dt: number) {
    const h = Math.min(dt, 1 / 30) / 2;
    for (let i = 0; i < 2; i++) {
      this.v += (-this.k * this.x - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get still() {
    return Math.abs(this.x) < 1e-4 && Math.abs(this.v) < 1e-3;
  }
}

/** Text painted on a canvas, for labels that live on 3D parts. */
export function label(text: string, opts: { font: string; color: string; bg?: string; w: number; h: number; scale?: number; weight?: number; size: number; stretch?: string }) {
  const s = opts.scale ?? 2;
  const c = document.createElement("canvas");
  c.width = opts.w * s;
  c.height = opts.h * s;
  const x = c.getContext("2d")!;
  x.scale(s, s);
  if (opts.bg) {
    x.fillStyle = opts.bg;
    x.fillRect(0, 0, opts.w, opts.h);
  }
  x.fillStyle = opts.color;
  x.font = `${opts.weight ?? 700} ${opts.size}px ${opts.font}`;
  if ("fontStretch" in x && opts.stretch) (x as unknown as { fontStretch: string }).fontStretch = opts.stretch;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const lines = text.split("\n");
  lines.forEach((l, i) => x.fillText(l, opts.w / 2, opts.h / 2 + (i - (lines.length - 1) / 2) * opts.size * 1.12 + opts.size * 0.06));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
