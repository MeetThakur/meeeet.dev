import * as THREE from "three";
import { enamel, matte, mesh, steel, V } from "./kit";
import { makeBall } from "./kit-ball";
import { bumper, ledge, peg } from "./rigs/fittings";
import { fronds } from "./rigs/fronds";
import { letters } from "./rigs/letters";
import { maze } from "./rigs/maze";
import { post } from "./rigs/post";
import { shelf } from "./rigs/shelf";
import { talk } from "./rigs/talk";
import { tray } from "./rigs/tray";
import { wheel } from "./rigs/wheel";
import { G, rails, route, type Run } from "./run";
import type { Ctx, Rig } from "./types";

export type Light = { at: number; dir: THREE.Vector3; sun: THREE.Vector3; amb: THREE.Vector3; lamp: number; env: number };

/* Bolts the whole run to the wall, top to bottom, in the order the ball meets it. */
export function build(ctx: Ctx, run: Run) {
  const { W, H, R, sound, mobile } = ctx;
  const X0 = -W / 2, X1 = W / 2, Z = R * 2.5;
  const rigs: Rig[] = [];
  const add = <T extends Rig>(r: T) => (rigs.push(r), r);
  const box = (sel: string) => ctx.box(sel)!;
  const pad = parseFloat(getComputedStyle(document.querySelector(".hero")!).paddingLeft);
  /** Each band ends in a lip of its own paint, hanging over the next one. */
  const lip = (sel: string) => {
    const el = document.querySelector<HTMLElement>(sel)!;
    add(ledge(ctx, box(sel).y, (el.previousElementSibling as HTMLElement).dataset.paint!));
  };
  const gutL = X0 + (mobile ? R * 1.75 : pad * 0.5 + R * 0.8), gutR = X1 - (mobile ? R * 1.75 : pad * 0.5 + R * 0.8);

  const track = (pts: THREE.Vector3[], radius = 70, opts?: Parameters<typeof rails>[2]) => {
    const path = route(pts, radius);
    let a = -Infinity, b = Infinity;
    for (const p of path) { a = Math.max(a, p.y); b = Math.min(b, p.y); }
    add({ group: rails(path, R, opts), span: [a + 80, b - 80] });
    return path;
  };
  /** Lands on the start of a rail with a small skip, then rolls it. */
  const ride = (path: THREE.Vector3[], speed = 560) => {
    run.fly(path[0]);
    run.mark(() => sound.wood(2));
    run.fly(path[Math.min(path.length - 1, 5)], R * 0.5);
    run.roll(path.slice(Math.min(path.length - 2, 5)), speed);
  };
  const stop = (at: THREE.Vector3, dir: 1 | -1, hex: string) => {
    const b = add(bumper(ctx, at, dir, hex));
    run.mark(() => (b.hit(), sound.wood(1)));
  };

  // ---------- MEET ----------
  const hero = box("[data-rig=letters]");
  const meet = add(letters(ctx, hero)), mz = meet.valley.z;
  const chute = V(meet.valley.x - R * 0.25, hero.y + R * 4.4, mz);
  track([V(X0 - 90, chute.y + (chute.x - X0) * 0.13 + 12, mz), V(chute.x - R * 2.1, chute.y, mz)], 40, { pins: 110 });
  run.start(V(chute.x - R * 2.3, chute.y + 1, mz));
  run.roll([run.here.clone(), chute.clone()], 150, 1);
  run.fly(meet.valley);
  run.mark(() => (meet.hit(0), sound.letter(0)));
  for (const [i, u, up] of [[1, 0.46, 0.34], [2, 0.5, 0.4], [3, 0.26, 0.46]] as const) {
    run.fly(meet.land(i, u), hero.h * up);
    run.mark(() => (meet.hit(i), sound.letter(i)));
  }
  const over = V(hero.x + hero.w + R * 0.7, meet.land(3, 1).y, mz);
  // it rolls to a stop on the edge of the T, and waits there for the page to move
  run.roll([run.here.clone(), V(over.x - R * 1.9, over.y, mz)], 460, 0, 1);
  run.rest = run.total;
  run.roll([run.here.clone(), over], 300, 1);
  const off = track([V(over.x + R * 0.3, over.y - R * 1.5, mz), V(X1 + 120, over.y - R * 1.5 - (X1 + 120 - over.x) * 0.34, mz)]);
  ride(off, 620);

  const s = Math.max(0.5, Math.min(1.15, W / 1300));
  add(
    fronds(
      [
        { p: V(X0 - W * 0.28, hero.y + 470 * s, 400), len: 700 * s, rot: -0.62 },
        { p: V(X0 - W * 0.36, hero.y + 260 * s, 480), len: 660 * s, rot: -0.2 },
        { p: V(X0 - W * 0.16, hero.y + 560 * s, 440), len: 560 * s, rot: -1.0 },
      ],
      [hero.y + 1200, hero.y - 1500],
    ),
  );

  // ---------- About: one long rail, then down the margin past the words ----------
  const about = box(".about"), aText = box(".about .big");
  lip(".about");
  const aY = Math.max(aText.y + R * 3.4 + W * 0.045, about.y - H * 0.15);
  const aRail = track([V(X1 + 110, aY, Z), V(gutL + R * 0.4, aY - W * 0.045, Z)], 60, { pins: mobile ? 120 : 210 });
  run.fly(aRail[0]);
  run.cue(0.3);
  run.roll(aRail, 620);
  stop(run.here, -1, "#ffb01f");
  run.cue(0.27);
  // the pegs hand the ball down the margin to the start of the shelf
  const sh = box("[data-rig=shelf]"), size = Math.min(sh.h * 0.98, 180);
  const cols = [...document.querySelectorAll(".scores > li")].map((_, i, a) => sh.x + (sh.w / a.length) * (i + 0.5));
  const top = sh.y - sh.h + 6, zz = Math.max(Z * 1.05, size * 0.33);
  const T = add(shelf(ctx, top, cols, sh.w / cols.length, size, zz, gutL - R * 1.9));
  const kx = T.kingX - (size / 1.55) * 0.38 - R * 0.98;
  const sRail = [V(gutL, top + R, zz), V(kx - R * 1.1, top + R, zz)];
  const fall = run.here.y - sRail[0].y - size - R * 3.5, pegs = 3;
  const top0 = run.here.y;
  for (let i = 1; i <= pegs; i++) {
    const side = i % 2 ? 1 : -1, p = V(gutL + side * R * 0.42, top0 - (fall * i) / pegs, Z);
    const q = add(peg(ctx, V(p.x + side * R * 0.95, p.y - R * 1.18, Z), ["#e4482a", "#1b3fd6", "#ffb01f"][i % 3], R * 0.5));
    run.fly(p, i === 1 ? 0 : R * 0.6);
    run.mark(() => (q.hit(), sound.wood(i)));
    run.cue(0.5);
  }
  lip(".ratings");

  // ---------- The shelf: everything on it answers as the ball goes by ----------
  run.fly(sRail[0], R);
  run.mark(() => sound.wood(3));
  run.cue(0.56);
  const t0 = run.total, L = sRail[sRail.length - 1].x - sRail[0].x;
  run.roll(sRail, 560);
  const t1 = run.total, pass = (x: number, fn: (d: 1 | -1, v: number) => void) => run.marks.push({ t: t0 + ((x - sRail[0].x) / L) * (t1 - t0), fn: fn as (typeof run.marks)[number]["fn"] });
  pass(T.knightX, () => T.nod());
  T.bars.forEach((x, i) => pass(x, () => (T.hop(i), sound.step(i * 2))));
  T.stars.forEach((x, i) => pass(x, (d, v) => (T.spin(i, -13 * d * Math.min(1, v)), sound.step(8 + i))));
  run.roll([run.here.clone(), V(kx, top + R, zz)], 420);
  const felled = run.total;
  run.mark((d) => (T.topple(d > 0), sound.wood()));
  run.cue(0.5);
  // it bounces back off the king and drops in front of the plank, between the last two scores
  const gapX = cols[3] - sh.w / cols.length / 2 - R * 1.9;
  run.fly(V(gapX, top - R * 3, zz + R * 2.4), R * 1.4);

  // ---------- ConvoMetrics: back across to the first thing said ----------
  const convo = box(".job--convo"), C = add(talk(ctx, box("[data-rig=talk]"))), said = C.land(0);
  lip(".job--convo");
  const cx1 = Math.min(gutR, gapX + R * 0.6), cEnd = V(said.x + R * 2.6, Math.min(said.y + R * 3.4, convo.y - R * 4.5 - (cx1 - said.x) * 0.05), said.z);
  ride(track([V(cx1, cEnd.y + (cx1 - cEnd.x) * 0.05 + 4, cEnd.z), cEnd], 40, { pins: mobile ? 100 : 180 }), 600);
  run.cue(0.3);
  for (let i = 0; i < C.count; i++) {
    run.fly(C.land(i), i ? R * 1.6 : R * 0.3);
    run.mark(() => (C.hit(i), sound.step([2, 4, 3, 6, 5, 8, 1][i])));
    run.cue(0.46);
  }

  // ---------- Krono ----------
  const krono = box(".job--krono"), wb = box("[data-rig=wheel]"), wr = Math.min(wb.w, wb.h) / 2 - R * 2.5;
  const clock = add(wheel(ctx, V(wb.x + wb.w / 2 + (mobile ? 0 : wb.w * 0.06), wb.y - wb.h / 2, 0), wr));
  lip(".job--krono");
  const last = C.land(C.count - 1), kTop = clock.enter.y + R * 5.5;
  const kStart = V(Math.min(last.x + R * 3, clock.enter.x - R * 7), Math.min(krono.y - R * 3.5, kTop + (clock.enter.x - last.x) * 0.05), Z);
  const kEnd = V(clock.enter.x - R * 1.6, Math.min(kTop, kStart.y - 14), Z);
  ride(track([kStart, kEnd], 40, { pins: mobile ? 100 : 180 }), 600);
  run.cue(0.28);
  run.fly(clock.enter);
  run.mark(() => sound.bell());
  run.cue(0.36);
  const c0 = run.total;
  run.custom(1.5, clock.at, clock.exit);
  const c1 = run.total, spin = clock.step!;
  clock.step = (dt, time, t) => {
    if (t <= c0) clock.turn = 0;
    if (t >= c1) clock.turn = -(Math.PI * 2) / 3;
    spin(dt, time, t);
  };
  run.cue(0.44);

  // ---------- Playdeck ----------
  const play = box(".job--play"), mb = box("[data-rig=maze]"), M = add(maze(ctx, mb));
  lip(".job--play");
  const mTop = M.enter.y + R * 5.5, px = Math.min(gutR, clock.exit.x + R * 1.2);
  const pStart = V(px, Math.min(play.y - R * 3.5, mTop + (px - M.enter.x) * 0.05), Z);
  const pEnd = V(M.enter.x + R * 1.6, Math.min(mTop, pStart.y - 14), Z);
  ride(track([pStart, pEnd], 40, { pins: mobile ? 100 : 180 }), 600);
  run.cue(0.26);
  run.fly(M.enter);
  run.mark(() => sound.wood(5));
  run.cue(0.3);
  run.custom(3.4, M.at, V(M.exit.x, M.exit.y, M.enter.z));
  run.cue(0.46);
  // down the hole in the crown, and out of the wall below the board
  const sink = run.here.clone();
  run.custom(0.3, (u, o) => o.set(sink.x, sink.y, sink.z - u * u * (sink.z + R * 1.6)), M.exit);
  run.mark(() => sound.wood());
  const vent = V(mb.x + mb.w / 2, mb.y - mb.h - R * 3.6, 0);
  run.custom(0.12, (u, o) => o.set(vent.x, vent.y, -R * 1.5), V(vent.x, vent.y, -R * 1.5));
  run.custom(0.34, (u, o) => o.set(vent.x, vent.y - u * u * 40, -R * 1.5 + u * (Z + R * 1.5)), V(vent.x, vent.y - 40, Z));
  add({ group: hole(vent, R), span: [vent.y + 60, vent.y - 60] });
  add({ group: disc(V(M.exit.x, M.exit.y, 0.8), R * 1.3), span: [M.exit.y + 60, M.exit.y - 60] });

  // ---------- Skills ----------
  const skills = box(".skills"), tr = box("[data-rig=tray]"), Q = add(tray(ctx, tr, skills.y));
  lip(".skills");
  const now = V(0, 0), bounce = mobile ? [0.42, 0.62, 0.2] : [0.84, 0.5, 0.2]; // on a phone the pipe hangs on the right
  const pile = tr.y - tr.h * 0.42;
  run.mark(() => Q.wake(), 0.1);
  run.fly(V(tr.x + tr.w * bounce[0], pile, Z * 1.4), R);
  const q0 = run.total;
  run.mark(() => sound.wood(3));
  run.cue(0.5);
  run.fly(V(tr.x + tr.w * bounce[1], pile - tr.h * 0.04, Z * 1.4), tr.h * 0.42, G * 0.7);
  run.mark(() => sound.wood(1));
  run.fly(V(tr.x + tr.w * bounce[2], pile, Z * 1.4), tr.h * 0.36, G * 0.7);
  run.mark(() => sound.wood(4));
  run.cue(0.54);
  const q1 = run.total;

  // ---------- The post ----------
  const cb = box(".contact"), O = add(post(ctx, box("[data-rig=post]"))), cText = box(".contact .big");
  lip(".contact");
  const oY = Math.max(cText.y + R * 3.2, cb.y - H * 0.13), oEndX = O.mouth.x - O.r * 2.1;
  run.fly(V(gutL, tr.y - tr.h - R * 2, Z), tr.h * 0.5);
  run.cue(0.5);
  if (mobile) {
    // the box is under the form here, so the ball drops past it and swings in from the side
    const q = V(gutL + R * 0.3, O.mouth.y - R * 2, Z * 1.4), k = add(peg(ctx, V(q.x - R * 0.5, q.y - R * 1.45, q.z), "#ffb01f", R * 0.6));
    run.fly(q);
    run.mark(() => (k.hit(), sound.wood(2)));
  } else {
    const p = track([V(gutL, oY, Z), V(oEndX - 150, oY - (oEndX - 150 - gutL) * 0.06, Z), V(oEndX, O.mouth.y + 120, Z)], 130, { pins: 200 });
    ride(p, 620);
  }
  run.cue(0.44);
  run.fly(O.mouth, mobile ? R * 5 : R * 0.8);
  const m = O.mouth;
  run.custom(0.16, (u, o) => o.set(m.x, m.y - u * 4, m.z - u * O.r * 1.1), V(m.x, m.y - 4, m.z - O.r * 1.1));
  run.mark((d) => d > 0 && O.swallow());
  run.cue(0.44);

  const guest = Q.step!;
  Q.step = (dt, time, t) => {
    Q.guest.on = t > q0 - 0.4 && t < q1 + 0.3;
    if (Q.guest.on) {
      run.at(t, now);
      Q.guest.x = now.x;
      Q.guest.y = now.y;
    }
    if (t > q0 - 2.2) Q.wake();
    guest(dt, time, t);
  };

  // ---------- The day ----------
  const y = (sel: string, k = 0.5) => { const b = box(sel); return -b.y + b.h * k; };
  const L_ = (at: number, dir: [number, number, number], sun: [number, number, number], amb: [number, number, number], lamp = 0, env = 1): Light => ({ at, dir: V(...dir).normalize(), sun: V(...sun), amb: V(...amb), lamp, env });
  const lights = [
    L_(y(".hero", 0.6), [-0.7, 0.54, 0.74], [0.5, 0.6, 0.5], [0.56, 0.41, 0.46]),
    L_(y(".about"), [-0.6, 0.8, 0.62], [0.6, 0.64, 0.54], [0.42, 0.37, 0.48]),
    L_(y(".ratings"), [-0.42, 0.86, 0.55], [0.62, 0.62, 0.58], [0.4, 0.4, 0.46]),
    L_(y(".job--convo"), [0.5, 0.72, 0.62], [0.66, 0.6, 0.48], [0.38, 0.38, 0.44]),
    L_(y(".job--krono"), [0.64, 0.7, 0.6], [0.62, 0.6, 0.54], [0.38, 0.38, 0.44]),
    L_(y(".job--play"), [0.74, 0.58, 0.56], [0.68, 0.58, 0.44], [0.38, 0.36, 0.44]),
    L_(y(".skills", 0.45), [0.82, 0.42, 0.6], [0.6, 0.46, 0.32], [0.62, 0.55, 0.58]),
    L_(y(".contact", 0.4), [-0.4, 0.8, 0.6], [0.1, 0.13, 0.18], [0.72, 0.78, 0.9], 1, 0.26),
  ];
  /** Puts everything that remembers the ball in the state it should be in at time t. */
  const sync = (t: number) => {
    if (t >= felled) T.topple(true);
  };
  void enamel;
  return { rigs, lights, ball: makeBall(R), lamp: O.lamp, cursors: [Q.cursor], posted: O.send, sync, size: O.r };
}

/** Where the ball comes back out of the wall. */
function hole(p: THREE.Vector3, R: number) {
  const g = disc(V(p.x, p.y, 0.8), R * 1.2);
  const ring = mesh(new THREE.TorusGeometry(R * 1.28, R * 0.16, 12, 44), steel());
  ring.position.set(p.x, p.y, 2);
  g.add(ring);
  return g;
}
function disc(p: THREE.Vector3, r: number) {
  const g = new THREE.Group(), d = mesh(new THREE.CircleGeometry(r, 40), matte("#0b0d18"), false);
  d.position.copy(p);
  g.add(d);
  return g;
}
