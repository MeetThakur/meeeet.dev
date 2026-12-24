import * as THREE from "three";
import { bar, box as block, enamel, mesh, plate, steel, V } from "../kit";
import type { Ctx, Rig } from "../types";

/* Krono: a wall clock on Bengaluru time whose rim is a paddle wheel. The ball drops into a gap,
   its weight turns the wheel, and it is tipped out on the other side. */
const FINS = 12;

export function wheel(ctx: Ctx, c: THREE.Vector3, r: number) {
  const { R } = ctx, g = new THREE.Group(), rim = new THREE.Group();
  const depth = R * 2.5, ink = enamel("#141a3c", 0.3), red = enamel("#f0401c", 0.3);
  const ring = new THREE.Shape();
  ring.absarc(0, 0, r, 0, Math.PI * 2);
  const hole = new THREE.Path();
  hole.absarc(0, 0, r * 0.86, 0, Math.PI * 2, true);
  ring.holes.push(hole);
  rim.add(mesh(plate(ring, R * 0.5, depth, 3, 72), red));
  for (let i = 0; i < FINS; i++) {
    const f = mesh(block(R * 2.15, R * 0.34, depth * 0.94, R * 0.16), red), a = ((i + 0.5) / FINS) * Math.PI * 2;
    f.position.set(Math.cos(a) * (r + R * 1.0), Math.sin(a) * (r + R * 1.0), R * 0.5 + depth / 2);
    f.rotation.z = a;
    rim.add(f);
  }
  const face = new THREE.Shape();
  face.absarc(0, 0, r * 0.855, 0, Math.PI * 2);
  g.add(rim, mesh(plate(face, R * 0.5, depth * 0.62, 2, 72), enamel("#fffaf0", 0.3)));
  const top = R * 0.5 + depth * 0.62;
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, a = (i / 60) * Math.PI * 2;
    const t = mesh(block(big ? r * 0.13 : r * 0.05, big ? r * 0.036 : r * 0.014, 3, 1), ink, false);
    const k = r * 0.8 - (big ? r * 0.065 : r * 0.025);
    t.position.set(Math.cos(a) * k, Math.sin(a) * k, top + 1);
    t.rotation.z = a;
    g.add(t);
  }
  const hand = (len: number, w: number, z: number, mat: THREE.Material) => {
    const h = mesh(block(w, len, 4, Math.min(w / 2, 4)), mat), p = new THREE.Group();
    h.position.set(0, len * 0.38, 0);
    p.position.z = top + z;
    p.add(h);
    g.add(p);
    return p;
  };
  const hh = hand(r * 0.6, r * 0.066, 8, ink), mh = hand(r * 0.86, r * 0.046, 14, ink), sh = hand(r * 0.92, r * 0.014, 20, red);
  const cap = new THREE.CylinderGeometry(r * 0.05, r * 0.05, 26, 28);
  cap.rotateX(Math.PI / 2);
  cap.translate(0, 0, top + 12);
  g.add(mesh(cap, red), mesh(bar(V(0, 0, 0), V(0, 0, R), r * 0.16, 28), steel()));
  g.position.set(c.x, c.y, 0);

  const from = THREE.MathUtils.degToRad(120), to = 0;
  const ride = r + R * 1.02;
  const rig: Rig & { enter: THREE.Vector3; at: (u: number, out: THREE.Vector3) => void; exit: THREE.Vector3; turn: number } = {
    group: g,
    span: [c.y + r + R * 3, c.y - r - R * 3],
    turn: 0,
    enter: V(c.x + Math.cos(from) * ride, c.y + Math.sin(from) * ride, R * 0.5 + depth / 2),
    exit: V(c.x + Math.cos(to) * ride, c.y + Math.sin(to) * ride, R * 0.5 + depth / 2),
    at: (u, o) => {
      const e = u * u * (1.6 - 0.6 * u), a = from + (to - from) * e;
      rig.turn = a - from;
      o.set(c.x + Math.cos(a) * ride, c.y + Math.sin(a) * ride, R * 0.5 + depth / 2);
    },
    step() {
      rim.rotation.z = rig.turn;
      const d = new Date(Date.now() + 5.5 * 3600e3), ms = d.getUTCSeconds() + d.getUTCMilliseconds() / 1000;
      const tick = Math.floor(ms) + THREE.MathUtils.smoothstep(ms % 1, 0, 0.14) - 1;
      const m = d.getUTCMinutes() + ms / 60, h = (d.getUTCHours() % 12) + m / 60;
      sh.rotation.z = (-tick / 60) * Math.PI * 2;
      mh.rotation.z = (-m / 60) * Math.PI * 2;
      hh.rotation.z = (-h / 12) * Math.PI * 2;
    },
  };
  return rig;
}
