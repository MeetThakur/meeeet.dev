import * as THREE from "three";
import { bar, mesh, steel, V } from "./kit";

/* The ball's route, built once per layout. Every leg lasts as long as it would in real life
   (rolling speed, or free fall under G), so time along the run is in seconds. Scrolling only
   decides how far along those seconds we are. */

export const G = 2500; // px / s², the wall's gravity
const UP = V(0, 1, 0);

type Leg = { t0: number; dur: number; at: (u: number, out: THREE.Vector3) => void; end: THREE.Vector3 };
export type Cue = { t: number; y: number; f: number };
type Mark = { t: number; fn: (dir: 1 | -1, speed: number) => void };

export class Run {
  legs: Leg[] = [];
  marks: Mark[] = [];
  cues: Cue[] = [];
  total = 0;
  /** Where the ball waits, before anyone scrolls. */
  rest = 0;
  here = V(0, 0, 0);

  constructor(public R: number) {}

  start(p: THREE.Vector3) {
    this.here = p.clone();
    return this;
  }

  private push(dur: number, at: Leg["at"], end: THREE.Vector3) {
    this.legs.push({ t0: this.total, dur, at, end: end.clone() });
    this.total += dur;
    this.here = end.clone();
    return this;
  }

  /** Something that happens when the ball passes this moment, in either direction. */
  mark(fn: Mark["fn"], offset = 0) {
    this.marks.push({ t: this.total + offset, fn });
    return this;
  }

  /** Where the ball should sit on screen here: f = 0 is the top edge, 1 the bottom. */
  cue(f = 0.5, y = this.here.y) {
    this.cues.push({ t: this.total, y, f });
    return this;
  }

  /** A leg whose motion belongs to a contraption: u runs 0 to 1. */
  custom(dur: number, at: Leg["at"], end: THREE.Vector3) {
    return this.push(dur, at, end);
  }

  wait(dur: number, wobble = 0) {
    const p = this.here.clone();
    return this.push(dur, (u, o) => o.set(p.x + Math.sin(u * 14) * wobble * (1 - u), p.y, p.z), p);
  }

  /** Free flight to a point, clearing `rise` px above the higher end. rise = 0 is a straight drop. */
  fly(to: THREE.Vector3, rise = 0, g = G) {
    const a = this.here.clone(), b = to.clone();
    const top = Math.max(a.y, b.y) + rise;
    const up = Math.sqrt((2 * Math.max(0, top - a.y)) / g), down = Math.sqrt((2 * Math.max(0, top - b.y)) / g);
    const dur = Math.max(0.08, up + down);
    return this.push(
      dur,
      (u, o) => {
        const t = u * dur - up;
        o.set(a.x + (b.x - a.x) * u, top - 0.5 * g * t * t, a.z + (b.z - a.z) * u);
      },
      b,
    );
  }

  /** Follow a sampled curve at a rolling speed; `ease` starts it from rest, `brake` ends it at rest. */
  roll(pts: THREE.Vector3[], speed = 560, ease = 0, brake = 0) {
    const n = pts.length, cum = new Float32Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + pts[i].distanceTo(pts[i - 1]);
    const L = cum[n - 1];
    const dur = (L / speed) * (1 + ease * 0.5 + brake * 0.5);
    const shape = (u: number) => {
      if (ease && brake) return u * u * (3 - 2 * u) * 0.8 + u * 0.2;
      if (ease) return Math.pow(u, 1 + ease * 0.55);
      if (brake) return 1 - Math.pow(1 - u, 1 + brake * 0.55);
      return u;
    };
    let hint = 0;
    return this.push(
      dur,
      (u, o) => {
        const s = shape(u) * L;
        while (hint < n - 2 && cum[hint + 1] < s) hint++;
        while (hint > 0 && cum[hint] > s) hint--;
        const k = (s - cum[hint]) / Math.max(1e-5, cum[hint + 1] - cum[hint]);
        o.lerpVectors(pts[hint], pts[hint + 1], Math.min(1, Math.max(0, k)));
      },
      pts[n - 1],
    );
  }

  private li = 0;
  at(t: number, out: THREE.Vector3) {
    const L = this.legs;
    t = Math.min(this.total, Math.max(0, t));
    while (this.li < L.length - 1 && t > L[this.li].t0 + L[this.li].dur) this.li++;
    while (this.li > 0 && t < L[this.li].t0) this.li--;
    const l = L[this.li];
    l.at(Math.min(1, Math.max(0, (t - l.t0) / l.dur)), out);
    return out;
  }
}

/** Straight lines with rounded corners, sampled evenly enough to roll along. */
export function route(pts: THREE.Vector3[], radius: number, step = 9): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const line = (a: THREE.Vector3, b: THREE.Vector3) => {
    const n = Math.max(1, Math.round(a.distanceTo(b) / step));
    for (let i = 0; i < n; i++) out.push(a.clone().lerp(b, i / n));
  };
  let prev = pts[0].clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1].clone().sub(p), b = pts[i + 1].clone().sub(p);
    const la = a.length(), lb = b.length();
    a.normalize();
    b.normalize();
    const half = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)) / 2;
    const cut = Math.min(radius / Math.tan(half), la * 0.49, lb * 0.49);
    const p1 = p.clone().addScaledVector(a, cut), p2 = p.clone().addScaledVector(b, cut);
    line(prev, p1);
    const r = cut * Math.tan(half);
    const c = p.clone().addScaledVector(a.clone().add(b).normalize(), r / Math.sin(half));
    const v1 = p1.clone().sub(c), v2 = p2.clone().sub(c);
    const ang = v1.angleTo(v2), axis = v1.clone().cross(v2).normalize();
    const n = Math.max(3, Math.round((ang * r) / step));
    for (let k = 0; k < n; k++) out.push(v1.clone().applyAxisAngle(axis, (ang * k) / n).add(c));
    prev = p2;
  }
  line(prev, pts[pts.length - 1]);
  out.push(pts[pts.length - 1].clone());
  return out;
}

/** Two polished rods the ball rides on, pinned to the wall. `side` = 1 keeps them under a ball moving right. */
export function rails(path: THREE.Vector3[], R: number, opts: { rod?: number; pins?: number; stops?: boolean } = {}) {
  const g = new THREE.Group();
  const rod = opts.rod ?? Math.max(2, R * 0.15);
  const n = path.length;
  const t0 = path[Math.min(n - 1, 4)].clone().sub(path[0]);
  const side = t0.x >= 0 ? 1 : -1;
  const gauge = R * 0.6, sink = Math.sqrt(Math.max(1, (R + rod) ** 2 - gauge ** 2));
  const rows: THREE.Vector3[][] = [[], []];
  const norms: THREE.Vector3[] = [];
  const tan = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    tan.subVectors(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]).normalize();
    const down = V(tan.y * side, -tan.x * side, 0).normalize();
    norms.push(down);
    const c = path[i].clone().addScaledVector(down, sink);
    rows[0].push(c.clone().add(V(0, 0, gauge)));
    rows[1].push(c.clone().add(V(0, 0, -gauge)));
  }
  const m = steel();
  for (const row of rows) {
    const curve = new THREE.CatmullRomCurve3(row.filter((_, i) => i % 2 === 0 || i === n - 1), false, "centripetal");
    g.add(mesh(new THREE.TubeGeometry(curve, Math.min(400, Math.round(n * 0.8)), rod, 8), m));
    for (const e of [row[0], row[n - 1]]) {
      const cap = mesh(new THREE.SphereGeometry(rod * 1.02, 10, 8), m);
      cap.position.copy(e);
      g.add(cap);
    }
  }
  let L = 0;
  const every = opts.pins ?? 150;
  let next = every * 0.35;
  const ties: THREE.BufferGeometry[] = [];
  for (let i = 1; i < n; i++) {
    L += path[i].distanceTo(path[i - 1]);
    if (L < next) continue;
    next += every;
    const a = rows[0][i].clone().addScaledVector(norms[i], rod * 1.2), b = rows[1][i].clone().addScaledVector(norms[i], rod * 1.2);
    ties.push(bar(a, V(b.x, b.y, 0), rod * 0.8, 8));
    const foot = new THREE.CylinderGeometry(rod * 2.6, rod * 2.9, 3, 16);
    foot.rotateX(Math.PI / 2);
    foot.translate(b.x, b.y, 1.5);
    ties.push(foot);
  }
  ties.forEach((t) => g.add(mesh(t, m)));
  return g;
}

export { UP };
