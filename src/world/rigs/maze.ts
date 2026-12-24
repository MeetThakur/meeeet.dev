import * as THREE from "three";
import { box as block, brass, enamel, mesh, plate, rounded, Spring, V } from "../kit";
import type { Ctx, Rig } from "../types";

/* Playdeck's Barricade: an 11 × 11 board with a crown in the middle. Every wall spans two squares.
   After each one the same breadth-first search the game server runs checks that a way through still
   exists; if it does not, the wall is refused. The ball always takes the shortest way. */
const N = 11, MID = 5, GATE = 1;
type Wall = { h: boolean; x: number; y: number }; // h: below row y, columns x..x+1. v: right of column x, rows y..y+1
const START: Wall[] = [
  { h: true, x: 0, y: 1 }, { h: false, x: 2, y: 0 }, { h: true, x: 3, y: 2 }, { h: true, x: 5, y: 3 }, { h: false, x: 6, y: 1 },
  { h: false, x: 3, y: 4 }, { h: true, x: 1, y: 4 }, { h: true, x: 4, y: 6 }, { h: false, x: 7, y: 4 }, { h: true, x: 8, y: 2 },
  { h: false, x: 1, y: 6 }, { h: true, x: 6, y: 8 }, { h: false, x: 9, y: 7 }, { h: true, x: 2, y: 8 },
];

export function search(walls: Wall[]): [number, number][] | null {
  const shut = new Set<string>();
  for (const w of walls)
    for (const k of [0, 1]) shut.add(w.h ? `${w.x + k},${w.y},d` : `${w.x},${w.y + k},r`);
  const from = new Map<number, number>([[GATE, -1]]), q = [GATE];
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % N, y = (c / N) | 0;
    if (x === MID && y === MID) {
      const out: [number, number][] = [];
      for (let k = c; k >= 0; k = from.get(k)!) out.unshift([k % N, (k / N) | 0]);
      return out;
    }
    const go = (nx: number, ny: number, key: string) => {
      const n = ny * N + nx;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || shut.has(key) || from.has(n)) return;
      from.set(n, c);
      q.push(n);
    };
    go(x, y + 1, `${x},${y},d`);
    go(x + 1, y, `${x},${y},r`);
    go(x - 1, y, `${x - 1},${y},r`);
    go(x, y - 1, `${x},${y - 1},d`);
  }
  return null;
}

export function maze(ctx: Ctx, box: { x: number; y: number; w: number; h: number }) {
  const { R } = ctx, group = new THREE.Group(), S = Math.min(box.w, box.h), c = S / N, slab = R * 0.9, tall = R * 1.5;
  const cx = box.x + box.w / 2, cy = box.y - S / 2;
  const cell = (x: number, y: number, z = slab + R) => V(cx + (x - MID) * c, cy - (y - MID) * c, z);
  const half = S / 2 + c * 0.22, board = rounded([[-half, -half], [half, -half], [half, half], [-half, half]], c * 0.3);
  const pit = new THREE.Path();
  pit.absarc(0, 0, R * 1.22, 0, Math.PI * 2, true);
  board.holes.push(pit);
  const base = mesh(plate(board, 0, slab, 2.5, 30), enamel("#17205c", 0.36));
  base.position.set(cx, cy, 0);
  group.add(base);
  const dots: THREE.Matrix4[] = [];
  const sq = block(c * 0.86, c * 0.86, 2.4, c * 0.12);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x !== MID || y !== MID) dots.push(new THREE.Matrix4().makeTranslation(cell(x, y, slab + 0.7)));
  const tiles = new THREE.InstancedMesh(sq, enamel("#2b3aa0", 0.42), dots.length);
  dots.forEach((m, i) => tiles.setMatrixAt(i, m));
  tiles.receiveShadow = true;
  group.add(tiles);
  // the crown around the hole
  const ring = new THREE.TorusGeometry(R * 1.36, R * 0.17, 14, 48);
  const crown = mesh(ring, brass());
  crown.position.copy(cell(MID, MID, slab + 2));
  group.add(crown);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, t = mesh(new THREE.ConeGeometry(R * 0.2, R * 0.55, 12), brass());
    t.position.set(cx + Math.cos(a) * R * 1.62, cy + Math.sin(a) * R * 1.62, slab + 4);
    t.rotation.z = a - Math.PI / 2;
    group.add(t);
  }

  const walls = [...START], bars = new Map<Wall, { m: THREE.Mesh; s: Spring; grow: number }>();
  const shape = new Map<boolean, THREE.BufferGeometry>();
  for (const h of [true, false]) shape.set(h, block(h ? c * 1.86 : c * 0.17, h ? c * 0.17 : c * 1.86, tall, c * 0.07));
  const spot = (w: Wall) => (w.h ? cell(w.x + 0.5, w.y + 0.5, slab + tall / 2) : cell(w.x + 0.5, w.y + 0.5, slab + tall / 2));
  const raise = (w: Wall, now = false) => {
    const m = mesh(shape.get(w.h)!, enamel(walls.indexOf(w) % 3 ? "#ffb01f" : "#ff6d8f", 0.34));
    m.position.copy(spot(w));
    group.add(m);
    bars.set(w, { m, s: new Spring(300, 10), grow: now ? 1 : 0 });
  };
  walls.forEach((w) => raise(w, true));

  let path = search(walls)!, pts = path.map(([x, y]) => cell(x, y));
  const say = document.querySelector<HTMLElement>("[data-read=maze]");
  const tell = (extra = "") => say && (say.textContent = `${walls.length} walls. Shortest way in: ${path.length - 1} moves.${extra}`);
  tell();
  // a faint trail so you can see the search's answer change
  const trail = new THREE.InstancedMesh(new THREE.CircleGeometry(c * 0.1, 18), new THREE.MeshBasicMaterial({ color: "#fff4df", transparent: true, opacity: 0.75 }), N * N);
  const redraw = () => {
    trail.count = Math.max(0, path.length - 1);
    pts.forEach((p, i) => i < trail.count && trail.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, slab + 2.4)));
    trail.instanceMatrix.needsUpdate = true;
  };
  redraw();
  group.add(trail);

  const clash = (a: Wall, b: Wall) => (a.h === b.h ? (a.h ? a.y === b.y && Math.abs(a.x - b.x) < 2 : a.x === b.x && Math.abs(a.y - b.y) < 2) : a.x === b.x && a.y === b.y);
  const refused: { m: THREE.Mesh; life: number; x: number }[] = [];

  const rig: Rig & { enter: THREE.Vector3; at: (u: number, out: THREE.Vector3) => void; exit: THREE.Vector3; steps: () => number } = {
    group,
    span: [cy + half + 40, cy - half - 40],
    enter: cell(GATE, 0),
    exit: V(cx, cy, -R * 1.5),
    steps: () => path.length,
    at: (u, o) => {
      const q = Math.min(1, u) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(q)), k = q - i;
      o.lerpVectors(pts[i], pts[i + 1], k * k * (3 - 2 * k) * 0.55 + k * 0.45);
    },
    step(dt) {
      for (const b of bars.values()) {
        if (b.grow < 1) b.grow = Math.min(1, b.grow + dt * 4.5);
        const e = 1 - (1 - b.grow) ** 3;
        b.m.scale.z = Math.max(0.02, e);
        b.m.position.z = slab + (tall / 2) * e;
      }
      for (let i = refused.length - 1; i >= 0; i--) {
        const r = refused[i];
        r.life -= dt;
        r.m.position.x = r.x + Math.sin(r.life * 60) * c * 0.09 * Math.max(0, r.life);
        r.m.scale.z = Math.min(1, Math.max(0.02, r.life * 5));
        if (r.life <= 0) {
          group.remove(r.m);
          refused.splice(i, 1);
        }
      }
    },
    press(o, p) {
      const hit = [...bars].find(([, b]) => b.m === o)?.[0];
      if (hit) {
        group.remove(bars.get(hit)!.m);
        bars.delete(hit);
        walls.splice(walls.indexOf(hit), 1);
      } else {
        const gx = (p.x - cx) / c + MID + 0.5, gy = (cy - p.y) / c + MID + 0.5;
        if (gx < 0 || gy < 0 || gx > N || gy > N) return false;
        const ex = Math.abs(gx - Math.round(gx)), ey = Math.abs(gy - Math.round(gy)), h = ey < ex;
        const lim = (v: number) => Math.max(0, Math.min(N - 2, v));
        const w: Wall = h ? { h, x: lim(Math.floor(gx - 0.5)), y: lim(Math.round(gy) - 1) } : { h, x: lim(Math.round(gx) - 1), y: lim(Math.floor(gy - 0.5)) };
        if (walls.some((b) => clash(w, b))) return true;
        walls.push(w);
        if (!search(walls)) {
          walls.pop();
          const m = mesh(shape.get(w.h)!, enamel("#f0401c", 0.34));
          m.position.copy(spot(w));
          group.add(m);
          refused.push({ m, life: 0.7, x: m.position.x });
          tell(" That one would trap the ball, so it's refused.");
          ctx.sound.wood();
          return true;
        }
        raise(w);
      }
      path = search(walls)!;
      pts = path.map(([x, y]) => cell(x, y));
      redraw();
      tell();
      ctx.sound.wood(4);
      return true;
    },
  };
  return rig;
}
