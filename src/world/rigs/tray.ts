import * as THREE from "three";
import { bar, box as block, enamel, mesh, steel, V } from "../kit";
import { dress } from "../shade";
import type { Ctx, Rig } from "../types";

/* Every tool as a ball in a tray. Position-based physics in the plane of the wall:
   gravity, walls, and pairwise push-apart, a few passes a frame. The cursor is one more ball. */
const HUES: Record<string, [string, string]> = {
  Languages: ["#1b3fd6", "#fff4df"],
  "Backend & Databases": ["#117a4b", "#fff4df"],
  "Frameworks & Libraries": ["#d42f63", "#fff4df"],
  "Tools & Practices": ["#fff4df", "#141a3c"],
};
const SKIP = new Set(["REST APIs"]);
const SHORT: Record<string, string> = { "Apache Airflow": "Airflow", "Salesforce APIs": "Salesforce", "Scikit-learn": "scikit\nlearn", "React Native": "React\nNative", PostgreSQL: "Postgres" };

type B = { x: number; y: number; px: number; py: number; r: number; a: number; m: THREE.Mesh; in: boolean };

export function tray(ctx: Ctx, box: { x: number; y: number; w: number; h: number }, roof: number) {
  const { R } = ctx, group = new THREE.Group(), z = 8;
  const names = ctx.skills.flatMap((s) => s.items.filter((i) => !SKIP.has(i)).map((n) => [n, s.category] as const));
  const area = box.w * box.h * (ctx.mobile ? 0.6 : 0.56), weight = names.map((_, i) => 0.94 + ((i * 7) % 5) * 0.03);
  const unit = Math.min(ctx.mobile ? 36 : 74, Math.sqrt(area / (Math.PI * weight.reduce((a, w) => a + w * w, 0))));
  const deep = unit * 1.7;

  // the tray: a floor, two walls, and rounded corners you can see the thickness of
  const t = Math.max(9, R * 0.55), wood = enamel("#141a3c", 0.32);
  const floor = mesh(block(box.w + t * 2, t, deep, 4), wood);
  floor.position.set(box.x + box.w / 2, box.y - box.h - t / 2, z + deep / 2);
  group.add(floor);
  for (const s of [0, 1]) {
    const side = mesh(block(t, box.h * 0.72, deep, 4), wood);
    side.position.set(box.x + (s ? box.w + t / 2 : -t / 2), box.y - box.h + box.h * 0.36 - t, z + deep / 2);
    group.add(side);
  }
  for (let i = 0; i <= 5; i++) {
    const x = box.x + (box.w * i) / 5;
    group.add(mesh(bar(V(x, box.y - box.h - t / 2, 0), V(x, box.y - box.h - t / 2, z + 2), t * 0.3), steel()));
  }

  // the pipe they pour out of
  const pr = unit * 1.5, pipe = V(box.x + box.w * (ctx.mobile ? 0.8 : 0.66), box.y + box.h * (ctx.mobile ? 0.1 : 0.2), z + deep / 2);
  const tube = new THREE.LatheGeometry([[0.93, 0], [1.13, 0], [1.13, 0.24], [1, 0.27], [1, (roof - pipe.y) / pr]].map(([x, y]) => new THREE.Vector2(x * pr, y * pr)), 56);
  const pipeM = mesh(tube, enamel("#ffb01f", 0.28));
  pipeM.position.copy(pipe);
  group.add(pipeM);
  const throat = new THREE.Mesh(new THREE.CircleGeometry(pr * 0.94, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1a0f08", side: THREE.DoubleSide }));
  throat.position.copy(pipe).add(V(0, pr * 0.16, 0));
  group.add(throat);

  const rnd = (() => { let s = 5; return () => ((s = (s * 48271) % 2147483647) / 2147483647); })();
  const texes: THREE.Texture[] = [], mats: THREE.Material[] = [];
  const balls: B[] = names.map(([n, c], i) => {
    const r = unit * weight[i], [bg, fg] = HUES[c] ?? HUES["Tools & Practices"], text = SHORT[n] ?? n;
    const cv = document.createElement("canvas"), px = 256;
    cv.width = cv.height = px;
    const g = cv.getContext("2d")!;
    g.fillStyle = bg;
    g.fillRect(0, 0, px, px);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const rows = text.split("\n"), long = Math.max(...rows.map((q) => q.length));
    const fs = Math.min(rows.length > 1 ? 54 : 78, (px * 0.76) / (long * 0.53));
    g.font = `700 ${fs}px ${ctx.font}`;
    rows.forEach((q, k) => g.fillText(q, px / 2, px / 2 + (k - (rows.length - 1) / 2) * fs * 0.96 + fs * 0.06));
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    texes.push(tex);
    const mat = dress(new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.06 }));
    mats.push(mat);
    // flatten the map onto the front of the sphere, so the word faces you like the number on a pool ball
    const geo = new THREE.SphereGeometry(r, 40, 28), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, 0.5 + (p.getX(k) / r) * 0.5, 0.5 + (p.getY(k) / r) * 0.5);
    const m = mesh(geo, mat);
    group.add(m);
    m.visible = false;
    m.rotation.order = "YXZ";
    const x = pipe.x + (rnd() - 0.5) * unit * 0.3, y = pipe.y + unit * 1.3;
    return { x, y, px: x + (rnd() - 0.62) * 1.5, py: y + 10, r, a: (rnd() - 0.5) * 0.8, m, in: false };
  });

  const left = box.x, right = box.x + box.w, bottom = box.y - box.h;
  let awake = false, calm = 0, pour = 0, out = 0;
  const cur = new THREE.Vector2(1e5, 1e5), was = new THREE.Vector2(1e5, 1e5);
  const extra = { x: 0, y: 1e6, r: R, on: false };

  const sub = (h: number, cx: number, cy: number) => {
    const g = -2300 * h * h;
    for (const b of balls) {
      if (!b.in) continue;
      const vx = Math.max(-26, Math.min(26, (b.x - b.px) * 0.994)), vy = Math.max(-26, Math.min(26, (b.y - b.py) * 0.994));
      b.px = b.x;
      b.py = b.y;
      b.x += vx;
      b.y += vy + g;
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        if (!a.in) continue;
        // still inside the pipe: it guides them down
        if (a.y > pipe.y && a.py < a.y) a.py = a.y; // and never back up
        if (a.y > pipe.y && Math.abs(a.x - pipe.x) < pr * 1.6) a.x = Math.max(pipe.x - pr + a.r, Math.min(pipe.x + pr - a.r, a.x));
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j];
          if (!b.in) continue;
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 === 0) continue;
          const d = Math.sqrt(d2), o = (rr - d) / d, ma = b.r * b.r, mb = a.r * a.r, s = o / (ma + mb);
          a.x -= dx * s * ma;
          a.y -= dy * s * ma;
          b.x += dx * s * mb;
          b.y += dy * s * mb;
          // a little rub, so piles settle instead of sliding for ever
          const nx = dx / d, ny = dy / d, tx = -ny, ty = nx;
          const rel = (b.x - b.px - (a.x - a.px)) * tx + (b.y - b.py - (a.y - a.py)) * ty;
          a.px -= tx * rel * 0.02;
          a.py -= ty * rel * 0.02;
          b.px += tx * rel * 0.02;
          b.py += ty * rel * 0.02;
        }
        const shove = (x: number, y: number, r: number, k2: number) => {
          const dx = a.x - x, dy = a.y - y, rr = a.r + r, d = Math.hypot(dx, dy);
          if (d < rr && d > 0) {
            a.x += (dx / d) * (rr - d) * k2;
            a.y += (dy / d) * (rr - d) * k2;
          }
        };
        // nothing may block the pipe's mouth
        if (a.y < pipe.y - unit) shove(cx, cy, unit * 0.62, 0.55);
        if (extra.on && a.y < box.y - box.h * 0.3) shove(extra.x, extra.y, extra.r, 0.8);
        if (a.x < left + a.r) a.x = left + a.r;
        if (a.x > right - a.r) a.x = right - a.r;
        if (a.y < bottom + a.r) {
          a.y = bottom + a.r;
          a.px += (a.x - a.px) * 0.05;
        }
      }
    }
  };

  const rig: Rig & { cursor: THREE.Vector2; guest: typeof extra; wake: () => void } = {
    group,
    cursor: cur,
    guest: extra,
    span: [box.y + box.h * 0.2 + unit * 9, box.y - box.h - 60],
    wake: () => {
      awake = true;
      calm = 0;
    },
    step(dt) {
      if (!awake) return;
      // each word turns to face you, wherever the ball sits
      for (const b of balls) {
        const dz = ctx.eye.z - b.m.position.z;
        b.m.rotation.y = Math.atan2(ctx.eye.x - b.x, dz);
        b.m.rotation.x = -Math.atan2(ctx.eye.y - b.y, dz);
      }
      if (was.x > 9e4) was.copy(cur);
      if (was.distanceTo(cur) > 0.5 || extra.on || out < balls.length) calm = 0;
      if (calm > 90) {
        was.copy(cur);
        return;
      }
      pour += dt;
      const last = balls[out - 1];
      while (out < balls.length && pour > 0.03 && (!last || last.y < balls[out].y - last.r - balls[out].r - 3)) {
        pour = 0;
        balls[out].in = balls[out].m.visible = true;
        out++;
        calm = 0;
      }
      const n = 4, h = Math.min(dt, 1 / 40) / n;
      let move = 0;
      const jump = was.distanceTo(cur) > 500;
      for (let i = 1; i <= n; i++) sub(h, jump ? cur.x : was.x + ((cur.x - was.x) * i) / n, jump ? cur.y : was.y + ((cur.y - was.y) * i) / n);
      was.copy(cur);
      for (const b of balls) {
        const dx = b.x - b.px;
        move = Math.max(move, Math.abs(dx) + Math.abs(b.y - b.py));
        b.a -= (dx * n * 0.5) / b.r;
        b.a *= 1 - dt * (Math.abs(dx) < 1.2 ? 3.4 : 0.6); // the weight is low in each ball, so words settle upright
        b.m.position.set(b.x, b.y, z + deep * 0.5);
        b.m.rotation.z = b.a;
      }
      calm = move < 0.03 ? calm + 1 : 0;
    },
    dispose: () => {
      texes.forEach((q) => q.dispose());
      mats.forEach((q) => q.dispose());
    },
  };
  return rig;
}
