import * as THREE from "three";
import type { Rig } from "../types";
import { V } from "../kit";

/* Palm fronds somewhere off to the left of the frame. You never see them, only their shade moving on the wall. */
const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
unseen.shadowSide = THREE.DoubleSide;

function frond(len: number) {
  const g = new THREE.Group();
  const stem = new THREE.QuadraticBezierCurve3(V(0, 0), V(len * 0.45, len * 0.3, 20), V(len, -len * 0.12, 60));
  const pos: number[] = [];
  const n = 30;
  for (let i = 3; i < n; i++) {
    const u = i / n, p = stem.getPoint(u), t = stem.getTangent(u);
    const L = len * 0.42 * Math.sin(Math.PI * Math.pow(u, 0.7)) + len * 0.05;
    for (const s of [1, -1]) {
      const ang = Math.atan2(t.y, t.x) + s * (1.05 - u * 0.55), droop = -0.35 * L;
      const dx = Math.cos(ang), dy = Math.sin(ang), w = len * 0.013;
      const a = p, m = V(p.x + dx * L * 0.45, p.y + dy * L * 0.45 + droop * 0.15, p.z + 12), e = V(p.x + dx * L, p.y + dy * L + droop, p.z + 6);
      const nx = -dy * w, ny = dx * w;
      const q = (A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3) => pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
      const m1 = V(m.x + nx, m.y + ny, m.z), m2 = V(m.x - nx, m.y - ny, m.z);
      q(a, m1, m2);
      q(m1, e, m2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const leaf = new THREE.Mesh(geo, unseen), rib = new THREE.Mesh(new THREE.TubeGeometry(stem, 20, len * 0.008, 5), unseen);
  leaf.castShadow = rib.castShadow = true;
  g.add(leaf, rib);
  return g;
}

export function fronds(at: { p: THREE.Vector3; len: number; rot: number }[], span: [number, number]): Rig {
  const group = new THREE.Group();
  const all = at.map(({ p, len, rot }, i) => {
    const f = frond(len);
    f.position.copy(p);
    f.rotation.z = rot;
    f.userData = { rot, ph: i * 1.7 };
    group.add(f);
    return f;
  });
  return {
    group,
    span,
    step(_, t) {
      for (const f of all) {
        const { rot, ph } = f.userData;
        f.rotation.z = rot + Math.sin(t * 0.7 + ph) * 0.035 + Math.sin(t * 1.9 + ph * 2) * 0.012;
        f.rotation.x = Math.sin(t * 0.9 + ph) * 0.08;
      }
    },
  };
}
