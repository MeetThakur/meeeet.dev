import * as THREE from "three";
import { bar, enamel, label, mesh, plate, Spring, steel, V } from "../kit";
import type { Ctx, Rig } from "../types";

/* ConvoMetrics: a conversation, so the ball goes back and forth. The bubbles say what the app does. */
const LINES: [0 | 1, string][] = [
  [0, "Does it upload\nmy chat?"],
  [1, "No. It runs in\nyour browser."],
  [0, "So what does\nit look for?"],
  [1, "Who texts first."],
  [0, "What else?"],
  [1, "Who takes three\ndays to reply."],
  [0, "Forget I asked."],
];

export function talk(ctx: Ctx, box: { x: number; y: number; w: number; h: number }) {
  const { R } = ctx, group = new THREE.Group(), n = LINES.length;
  const z0 = R * 0.9, depth = R * 2.1, fs = Math.max(15, Math.min(27, box.w * 0.043)), pitch = box.h / n;
  const parts = LINES.map(([side, text], i) => {
    const rows = text.split("\n"), long = Math.max(...rows.map((r) => r.length));
    const w = Math.min(box.w * 0.6, long * fs * 0.57 + fs * 2.2), h = rows.length * fs * 1.12 + fs * 1.25, r = Math.min(fs * 0.95, h / 2.2);
    const s = new THREE.Shape(), x = w / 2, y = h / 2, t = side ? 1 : -1;
    // a rounded slab with its tail on the speaker's side
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    const tail = new THREE.Shape();
    tail.moveTo(t * (x - r * 1.5), -y + 2);
    tail.quadraticCurveTo(t * (x - r * 0.2), -y - r * 0.15, t * (x + r * 0.55), -y - r * 0.55);
    tail.quadraticCurveTo(t * (x - r * 0.05), -y + r * 0.2, t * x, -y + r);
    const hex = side ? "#ffc13d" : "#fff6e6", g = new THREE.Group(), mat = enamel(hex, 0.34);
    g.add(mesh(plate(s, z0, depth, 3, 12), mat), mesh(plate(tail, z0, depth, 2, 10), mat));
    const tex = label(text, { font: ctx.font, color: "#141a3c", w, h, size: fs, weight: 650, scale: 3 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    face.position.z = z0 + depth + 0.6;
    g.add(face);
    for (const k of [-0.32, 0.32]) g.add(mesh(bar(V(k * w, 0, 0), V(k * w, 0, z0), R * 0.2), steel()));
    const lean = (side ? 1 : -1) * 0.1;
    g.position.set(side ? box.x + box.w - w / 2 : box.x + w / 2, box.y - pitch * (i + 0.62), 0);
    g.rotation.z = lean;
    group.add(g);
    return { g, w, h, lean, side, s: new Spring(260, 7), y: g.position.y, tex };
  });
  const rig: Rig & { land: (i: number) => THREE.Vector3; hit: (i: number) => void; count: number } = {
    group,
    count: n,
    span: [box.y + 60, box.y - box.h - 60],
    // the inner end of each bubble, where a ball coming across would land
    land: (i) => {
      const p = parts[i], u = (p.side ? -1 : 1) * p.w * 0.26, c = Math.cos(p.lean), s = Math.sin(p.lean), v = p.h / 2 + R;
      return V(p.g.position.x + u * c - v * s, p.y + u * s + v * c, z0 + depth * 0.52);
    },
    hit: (i) => parts[i].s.hit(1),
    step(dt) {
      for (const p of parts) {
        if (p.s.still) continue;
        const k = p.s.step(dt);
        p.g.rotation.z = p.lean + (p.side ? 1 : -1) * k * 0.9;
        p.g.position.y = p.y - Math.abs(k) * 60;
      }
    },
    press(o) {
      const i = parts.findIndex((p) => o.parent === p.g);
      if (i < 0) return false;
      rig.hit(i);
      ctx.sound.step(i + 2);
      return true;
    },
    dispose: () => parts.forEach((p) => p.tex.dispose()),
  };
  return rig;
}
