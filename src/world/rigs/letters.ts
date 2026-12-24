import * as THREE from "three";
import glyphs from "../glyphs.json";
import { bar, enamel, mesh, plate, rounded, Spring, steel, V } from "../kit";
import type { Rig, Ctx } from "../types";

/* MEET, cut from the same typeface that is painted on the wall, bolted on as the first four steps. */

type P = [number, number][];
type Cut = { M: P; E: P; T: P; gap: number; valley: { l: [P[0], P[0]]; r: [P[0], P[0]] } };
const CAP = 1278;
// Outlines from Anek Latin at weight 800, width 125 for desktops and 78 for phones. Overlapping strokes are merged.
const WIDE: Cut = {
  M: (glyphs.M.cmd as [string, number[][]][]).filter((c) => c[1].length).map((c) => c[1][0] as [number, number]),
  E: [[134, 0], [1384, 0], [1384, 310], [531, 310], [531, 499], [1345, 499], [1345, 792], [531, 792], [531, 968], [1366, 968], [1366, 1278], [134, 1278]],
  T: [[556, 0], [962, 0], [962, 961], [1454, 961], [1454, 1278], [64, 1278], [64, 961], [556, 961]],
  gap: 96,
  valley: { l: [[746, 1278], [997, 544]], r: [[1273, 1278], [1019, 544]] },
};
const NARROW: Cut = {
  M: [[75, 0], [87, 1278], [512, 1278], [637, 573], [647, 573], [768, 1278], [1193, 1278], [1206, 0], [908, 0], [907, 300], [913, 874], [902, 874], [767, 147], [513, 147], [378, 874], [367, 874], [373, 300], [373, 0]],
  E: [[78, 0], [721, 0], [721, 283], [392, 283], [392, 513], [709, 513], [709, 784], [392, 784], [392, 999], [720, 999], [720, 1278], [78, 1278]],
  T: [[243, 0], [568, 0], [568, 991], [779, 991], [779, 1278], [32, 1278], [32, 991], [243, 991]],
  gap: 74,
  valley: { l: [[512, 1278], [637, 573]], r: [[768, 1278], [647, 573]] },
};

export type Letters = Rig & {
  /** Top surface the ball lands on, per letter, in world space. */
  land: (i: number, u: number) => THREE.Vector3;
  valley: THREE.Vector3;
  hit: (i: number, v?: number) => void;
  readonly landed: boolean;
};

export function letters(ctx: Ctx, rect: { x: number; y: number; w: number; h: number }): Letters {
  const cut = ctx.mobile ? NARROW : WIDE, GAP = cut.gap, R = ctx.R;
  const word = [cut.M, cut.E, cut.E, cut.T].map((pts) => ({ pts, x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])) }));
  const s = rect.w / (word.reduce((a, l) => a + l.x1 - l.x0, 0) + GAP * 3);
  rect = { ...rect, h: CAP * s };
  const depth = Math.max(34, rect.h * 0.3), z = Math.max(12, depth * 0.24);
  const group = new THREE.Group();
  const face = enamel("#1b3fd6", 0.26), side = enamel("#ff5a8a", 0.4);
  const parts: { g: THREE.Group; x: number; w: number; dip: Spring; tilt: Spring }[] = [];
  let x = 0;
  for (const l of word) {
    const w = (l.x1 - l.x0) * s;
    const bevel = Math.max(1.5, Math.min(5, s * 14)); // must stay under the corner radius, or the outline folds over itself
    const shape = rounded(l.pts.map(([px, py]) => [(px - l.x0) * s - w / 2, py * s]), bevel * 1.5);
    // y runs down in the font's winding, so make sure the outline is counter-clockwise
    const geo = plate(shape, z, depth, bevel, 6);
    const g = new THREE.Group();
    g.add(mesh(geo, [face, side]));
    const foot = l.pts === cut.T ? 0.07 : l.pts === cut.M ? 0.4 : 0.3;
    for (const [px, py] of [[-foot, 0.16], [foot, 0.16], [l.pts === cut.M ? -0.36 : -0.3, 0.88], [l.pts === cut.M ? 0.36 : 0.3, 0.88]])
      g.add(mesh(bar(V(px * w, py * rect.h, 0), V(px * w, py * rect.h, z + 4), Math.max(2, s * 22), 10), steel()));
    g.position.set(rect.x + (x + (l.x1 - l.x0) / 2) * s, rect.y - rect.h, 0);
    g.userData.letter = parts.length;
    group.add(g);
    parts.push({ g, x: g.position.x, w, dip: new Spring(320, 9), tilt: new Spring(260, 8) });
    x += l.x1 - l.x0 + GAP;
  }
  const baseY = rect.y - rect.h, midZ = z + depth * 0.5;

  // Where a ball of radius R wedges in the V of the M: its walls converge, and it stops where they are 2R apart.
  const { l, r } = cut.valley, wide0 = r[0][0] - l[0][0], wide1 = r[1][0] - l[1][0], fall = l[0][1] - l[1][1];
  const half = Math.atan((wide0 - wide1) / 2 / fall), apex = l[1][1] - wide1 / 2 / Math.tan(half);
  const mid = (l[0][0] + r[0][0]) / 2 - (word[0].x0 + word[0].x1) / 2;
  const valley = V(parts[0].x + mid * s, baseY + apex * s + R / Math.sin(half), midZ);

  const hit = (i: number, v = 1) => {
    parts[i].dip.hit(-150 * v);
    parts[i].tilt.hit((i % 2 ? 1 : -1) * 0.5 * v);
  };

  let age = 0;
  const T_IN = 0.62, GAP_IN = 0.11;
  return {
    group,
    get landed() {
      return age > T_IN + GAP_IN * 3 + 0.1;
    },
    span: [rect.y + 60, rect.y - rect.h - 60],
    valley,
    land: (i, u) => V(parts[i].x + (u - 0.5) * parts[i].w, rect.y + R, midZ),
    hit,
    step(dt) {
      if (age < 3) {
        const was = age;
        age += dt;
        parts.forEach((p, i) => {
          const u = THREE.MathUtils.clamp((age - i * GAP_IN) / T_IN, 0, 1);
          p.g.position.z = (1 - u * u * u) * 1100;
          p.g.rotation.y = (1 - u) * (i % 2 ? -0.7 : 0.7);
          p.g.visible = u > 0.02;
          const land = i * GAP_IN + T_IN;
          if (was < land && age >= land) {
            hit(i, 0.8);
            ctx.sound.letter(i);
          }
        });
      }
      for (const p of parts) {
        if (p.dip.still && p.tilt.still) continue;
        p.g.position.y = baseY + p.dip.step(dt);
        p.g.rotation.x = p.tilt.step(dt) * 0.12;
        p.g.rotation.z = p.tilt.x * 0.05;
      }
    },
    press(o) {
      let n: THREE.Object3D | null = o;
      while (n && n.userData.letter === undefined) n = n.parent;
      if (!n) return false;
      const i = n.userData.letter as number;
      hit(i, 1.4);
      ctx.sound.letter(i);
      return true;
    },
  };
}
