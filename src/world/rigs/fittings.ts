import * as THREE from "three";
import { bar, enamel, matte, mesh, plate, rounded, Spring, steel, V } from "../kit";
import type { Ctx, Rig } from "../types";

/** The step where one paint meets the next: the upper wall juts out over the lower one. */
export function ledge(ctx: Ctx, y: number, paint: string): Rig {
  const g = new THREE.Group();
  const h = Math.max(16, ctx.H * 0.024), d = Math.max(20, ctx.R * 1.5);
  const own = matte(new THREE.Color(paint).multiplyScalar(0.8).getStyle());
  own.toneMapped = false;
  const m = mesh(new THREE.BoxGeometry(ctx.W + 500, h, d), own);
  m.position.set(0, y + h / 2, d / 2);
  g.add(m);
  return { group: g, span: [y + 60, y - 160] };
}

/** A curved enamel lip that catches a falling ball and sends it on its way. */
export function scoop(ctx: Ctx, c: THREE.Vector3, r: number, from: number, to: number, hex: string): Rig {
  const R = ctx.R, a = r + R, b = a + Math.max(4, R * 0.36), n = 26, s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n;
    s[i ? "lineTo" : "moveTo"](Math.cos(t) * b, Math.sin(t) * b);
  }
  for (let i = n; i >= 0; i--) {
    const t = from + ((to - from) * i) / n;
    s.lineTo(Math.cos(t) * a, Math.sin(t) * a);
  }
  s.closePath();
  const g = new THREE.Group();
  g.add(mesh(plate(s, c.z - R * 1.05, R * 2.1, 2, 4), enamel(hex)));
  const mid = (from + to) / 2, k = (a + b) / 2;
  for (const t of [mid - 0.4, mid + 0.4]) g.add(mesh(bar(V(Math.cos(t) * k, Math.sin(t) * k, 0), V(Math.cos(t) * k, Math.sin(t) * k, c.z - R), R * 0.16), steel()));
  g.position.set(c.x, c.y, 0);
  return { group: g, span: [c.y + b, c.y - b] };
}

/** A sprung stop at the end of a rail. */
export function bumper(ctx: Ctx, p: THREE.Vector3, dir: 1 | -1, hex: string): Rig & { hit: () => void } {
  const R = ctx.R, g = new THREE.Group(), s = new Spring(420, 10);
  const pad = mesh(plate(rounded([[-R * 0.3, -R * 1.25], [R * 0.3, -R * 1.25], [R * 0.3, R * 1.25], [-R * 0.3, R * 1.25]], R * 0.28), p.z - R, R * 2, 2), enamel(hex));
  g.add(pad, mesh(bar(V(0, 0, 0), V(0, 0, p.z - R), R * 0.2), steel()));
  g.position.set(p.x + dir * R * 1.32, p.y, 0);
  const x = g.position.x;
  return {
    group: g,
    span: [p.y + 60, p.y - 60],
    hit: () => s.hit(dir * 190),
    step(dt) {
      if (!s.still) g.position.x = x + s.step(dt);
    },
  };
}

/** A short peg the ball glances off. */
export function peg(ctx: Ctx, p: THREE.Vector3, hex: string, r = ctx.R * 0.5): Rig & { hit: () => void } {
  const g = new THREE.Group(), s = new Spring(500, 9);
  const c = new THREE.CylinderGeometry(r, r, ctx.R * 2.2, 28);
  c.rotateX(Math.PI / 2);
  c.translate(0, 0, p.z - ctx.R * 0.1);
  g.add(mesh(c, enamel(hex)), mesh(bar(V(0, 0, 0), V(0, 0, p.z), r * 0.4), steel()));
  g.position.set(p.x, p.y, 0);
  return {
    group: g,
    span: [p.y + 50, p.y - 50],
    hit: () => s.hit(-120),
    step(dt) {
      if (!s.still) g.position.y = p.y + s.step(dt);
    },
  };
}
