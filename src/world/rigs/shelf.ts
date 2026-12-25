import * as THREE from "three";
import { bar, box as block, enamel, mesh, Spring, steel, V } from "../kit";
import type { Ctx, Rig } from "../types";

/* Four ratings, one shelf, all the same size: a knight for LeetCode, three bars for Codeforces,
   four stars for CodeChef and a king for chess. The ball rolls along the front of the plank and knocks the king over. */

const turned = (pts: [number, number][], s: number) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x * s, y * s))).getPoints(90), 48);
const BASE: [number, number][] = [[0.001, 0], [0.37, 0], [0.385, 0.05], [0.37, 0.1], [0.3, 0.13], [0.31, 0.18], [0.25, 0.23]];

function king(s: number, mat: THREE.Material) {
  const g = new THREE.Group();
  g.add(mesh(turned([...BASE, [0.17, 0.36], [0.13, 0.6], [0.14, 0.78], [0.21, 0.83], [0.215, 0.87], [0.15, 0.9], [0.17, 0.98], [0.245, 1.16], [0.225, 1.22], [0.12, 1.27], [0.001, 1.29]], s), mat));
  for (const [w, h, y] of [[0.075, 0.25, 1.4], [0.21, 0.075, 1.42]] as const) {
    const c = mesh(block(w * s, h * s, 0.075 * s, 0.02 * s), mat);
    c.position.y = y * s;
    g.add(c);
  }
  return g;
}

function knight(s: number, mat: THREE.Material) {
  const g = new THREE.Group();
  g.add(mesh(turned([...BASE, [0.22, 0.27], [0.001, 0.29]], s), mat));
  const h = new THREE.Shape();
  const P = (x: number, y: number) => [x * s, y * s] as [number, number];
  h.moveTo(...P(-0.24, 0.22));
  h.bezierCurveTo(...P(-0.27, 0.5), ...P(-0.02, 0.56), ...P(-0.04, 0.76));
  h.bezierCurveTo(...P(-0.12, 0.7), ...P(-0.22, 0.66), ...P(-0.3, 0.6));
  h.bezierCurveTo(...P(-0.37, 0.56), ...P(-0.44, 0.62), ...P(-0.42, 0.7));
  h.bezierCurveTo(...P(-0.38, 0.82), ...P(-0.26, 0.95), ...P(-0.2, 1.06));
  h.bezierCurveTo(...P(-0.17, 1.13), ...P(-0.13, 1.18), ...P(-0.1, 1.3));
  h.lineTo(...P(-0.01, 1.2));
  h.bezierCurveTo(...P(0.2, 1.16), ...P(0.33, 0.92), ...P(0.31, 0.62));
  h.bezierCurveTo(...P(0.3, 0.45), ...P(0.25, 0.34), ...P(0.25, 0.22));
  h.closePath();
  const eye = new THREE.Path();
  eye.absarc(-0.13 * s, 0.98 * s, 0.032 * s, 0, Math.PI * 2, true);
  h.holes.push(eye);
  const d = 0.27 * s, b = 0.06 * s;
  const geo = new THREE.ExtrudeGeometry(h, { depth: d - b * 2, bevelEnabled: true, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelThickness: b, bevelSegments: 7, curveSegments: 18 });
  geo.translate(0, 0, -(d - b * 2) / 2);
  g.add(mesh(geo, mat));
  return g;
}

function star(r: number) {
  // ten facets folded to a point at the front, so each one takes the light differently
  const rim = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.44 : r;
    return [Math.cos(a) * k, Math.sin(a) * k, 0];
  });
  const at: number[] = [];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 10];
    at.push(...p, ...q, 0, 0, r * 0.42, ...q, ...p, 0, 0, -r * 0.42);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  g.computeVertexNormals();
  return mesh(g, enamel("#ffb01f", 0.3));
}

export type Shelf = Rig & { topple: (down: boolean) => void; spin: (i: number, v: number) => void; hop: (i: number) => void; stars: number[]; bars: number[]; knightX: number; kingX: number; nod: () => void };

/** `y` is the surface everything stands on, `left` where the plank starts; `cols` are the centres of the four text columns, left to right. */
export function shelf(ctx: Ctx, y: number, cols: number[], colW: number, size: number, z: number, left: number): Shelf {
  const g = new THREE.Group(), ivory = enamel("#fff4df", 0.24);
  const s = size / 1.55;

  // The king stands at the end of the line, on the ball's own level, with room to fall
  const lean = colW * 0.16, kx = Math.min(cols[3] - lean, ctx.W / 2 - size * 1.2);
  const right = Math.min(kx + size * 1.17, ctx.W / 2 + 40), thick = Math.max(9, size * 0.085), deep = z + ctx.R * 0.95;
  const plank = mesh(block(right - left, thick, deep, 4), enamel("#e4482a", 0.3));
  plank.position.set((left + right) / 2, y - thick / 2, deep / 2);
  g.add(plank);
  const K = king(s, ivory);
  const foot = new THREE.Group();
  foot.position.set(kx + 0.36 * s, y, z);
  K.position.x = -0.36 * s;
  foot.add(K);
  g.add(foot);
  let ang = 0, vel = 0, down = false;

  const N = knight(s * 1.06, enamel("#ffb01f", 0.22));
  const nx = cols[0] - lean;
  N.position.set(nx, y, z * 0.42);
  N.rotation.y = -0.18;
  g.add(N);
  const nod = new Spring(160, 6);

  const bx = cols[1] - lean, bw = size * 0.2;
  const blocks = ([[0.52, "#ff7d9c"], [0.92, "#fff4df"], [0.7, "#ffb01f"]] as const).map(([k, hex], i) => {
    const m = mesh(block(bw, size * k, bw, bw * 0.16), enamel(hex, 0.3));
    m.position.set(bx + (i - 1) * bw * 1.22, y + (size * k) / 2, z * 0.42);
    g.add(m);
    return { m, y: m.position.y, s: new Spring(300, 9) };
  });

  // the stars take the space between the bars and the king, however little a phone leaves
  const from = bx + bw * 1.95, upto = kx - 0.46 * s, r = Math.min(size * 0.2, (colW * 0.94) / 9.05, (upto - from) / 9.05);
  const mid = Math.max(from + r * 4.53, Math.min(cols[2] - lean, upto - r * 4.53));
  const stars = [0, 1, 2, 3].map((i) => mid + (i - 1.5) * r * 2.35);
  const spinners = stars.map((x) => {
    const o = new THREE.Group(), st = star(r);
    st.position.z = z * 0.5;
    o.add(st, mesh(bar(V(0, 0, 0), V(0, 0, z * 0.5), r * 0.13), steel()));
    o.position.set(x, y + ctx.R * 2 + r * 1.12, 0);
    g.add(o);
    return { st, v: 0 };
  });

  return {
    group: g,
    span: [y + size * 1.5, y - size],
    stars,
    bars: blocks.map((b) => b.m.position.x),
    knightX: nx,
    kingX: kx,
    hop: (i) => blocks[i].s.hit(150),
    topple: (d) => {
      down = d;
      vel += d ? 3.4 : -5;
    },
    spin: (i, v) => (spinners[i].v += v),
    nod: () => nod.hit(1.2),
    step(dt) {
      const flat = Math.PI / 2 - 0.12;
      if (down || ang > 0) {
        vel += (down ? Math.max(0.5, Math.sin(ang + 0.1)) * 13 : -26) * dt;
        ang += vel * dt;
        if (ang > flat) {
          ang = flat;
          vel *= -0.28;
          if (Math.abs(vel) < 0.35) vel = 0;
        }
        if (ang < 0) ang = vel = 0;
        foot.rotation.z = -ang;
      }
      for (const p of spinners) {
        if (Math.abs(p.v) < 0.02) continue;
        p.st.rotation.z += p.v * dt;
        p.v *= Math.exp(-dt * 0.9);
      }
      for (const b of blocks) if (!b.s.still) b.m.position.y = b.y + Math.max(0, b.s.step(dt));
      if (!nod.still) N.rotation.z = nod.step(dt) * 0.12;
    },
    press(o) {
      const b = blocks.findIndex((q) => q.m === o);
      if (b >= 0) {
        blocks[b].s.hit(320);
        ctx.sound.step(b * 2);
        return true;
      }
      let n: THREE.Object3D | null = o;
      while (n && n !== foot && n !== N && !spinners.some((p) => p.st === n)) n = n.parent;
      if (n === foot) {
        down = !down;
        vel += down ? 3 : -5;
        ctx.sound.wood(1);
      } else if (n === N) {
        nod.hit(5);
        ctx.sound.wood(3);
      } else {
        const p = spinners.find((q) => q.st === n);
        if (!p) return false;
        p.v += 14;
        ctx.sound.step(9);
      }
      return true;
    },
  };
}
