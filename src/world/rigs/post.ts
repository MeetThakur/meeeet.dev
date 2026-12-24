import * as THREE from "three";
import { bar, box as block, brass, enamel, mesh, Spring, steel, V } from "../kit";
import { dress } from "../shade";
import type { Ctx, Rig } from "../types";

/* The end of the run: a red pillar box under a lamp. The ball goes in the slot, and so does your letter. */
export function post(ctx: Ctx, box: { x: number; y: number; w: number; h: number }) {
  const { R } = ctx, g = new THREE.Group(), h = Math.min(box.h * 0.66, box.w * 1.35), r = h * 0.215, z = r * 0.86 + 6;
  const cx = box.x + box.w * 0.52, foot = box.y - box.h + 4, red = enamel("#e2231a", 0.2), black = enamel("#15161c", 0.35);
  const P = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * r, y * h)), 72);
  const body = new THREE.Group();
  body.position.set(cx, foot, z);
  body.add(
    mesh(P([[0.001, 0.09], [1, 0.09], [1, 0.8], [0.001, 0.8]]), red),
    mesh(P([[0.001, 0], [1.1, 0], [1.12, 0.012], [1.12, 0.07], [1.06, 0.09], [0.001, 0.09]]), black),
    mesh(P([[1, 0.79], [1.13, 0.8], [1.15, 0.812], [1.15, 0.842], [1.1, 0.856], [1.02, 0.868], [0.86, 0.905], [0.6, 0.94], [0.32, 0.958], [0.12, 0.964], [0.12, 0.99], [0.001, 0.995]]), red),
    mesh(P([[1.005, 0.6], [1.03, 0.604], [1.03, 0.616], [1.005, 0.62]]), red),
  );
  // slot, hood and the enamel plate
  const slotY = h * 0.7, slot = mesh(block(Math.max(r * 1.2, R * 3), R * 2.3, r * 0.5, R * 0.5), black);
  slot.position.set(0, slotY, r * 0.82);
  const hood = mesh(block(Math.max(r * 1.36, R * 3.3), h * 0.014, r * 0.5, 2), red);
  hood.position.set(0, slotY + R * 1.4, r * 0.92);
  hood.rotation.x = 0.28;
  body.add(slot, hood);
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 384;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#fff4df";
  c.fillRect(0, 0, 512, 384);
  c.strokeStyle = c.fillStyle = "#141a3c";
  c.lineWidth = 8;
  c.strokeRect(20, 20, 472, 344);
  c.textAlign = "center";
  c.font = `800 78px ${ctx.font}`;
  c.fillText("Meet", 256, 118);
  c.font = `600 40px ${ctx.font}`;
  c.fillText("Next collection", 256, 208);
  c.font = `800 70px ${ctx.font}`;
  c.fillText("within a day", 256, 290);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const arc = 0.98, sign = new THREE.CylinderGeometry(r * 1.018, r * 1.018, r * arc * 0.75, 28, 1, true, -arc / 2, arc);
  const plaque = mesh(sign, dress(new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.3, clearcoat: 0.6 })), false);
  plaque.position.y = h * 0.43;
  body.add(plaque);
  const lock = new THREE.CylinderGeometry(r * 0.055, r * 0.055, r * 0.1, 20);
  lock.rotateX(Math.PI / 2);
  const key = mesh(lock, brass());
  key.position.set(0, h * 0.2, r);
  body.add(key);
  for (const y of [h * 0.18, h * 0.74]) body.add(mesh(bar(V(0, y, -z), V(0, y, -r * 0.7), r * 0.1), steel()));
  g.add(body);

  // gooseneck lamp
  const lx = cx, ly = box.y - box.h * 0.1, lz = r * 1.55, lampM = enamel("#fff1d8", 0.3);
  const neck = new THREE.CatmullRomCurve3([V(lx, ly + r * 0.35, 0), V(lx, ly + r * 0.5, r * 0.4), V(lx, ly + r * 0.62, lz * 0.75), V(lx, ly + r * 0.42, lz), V(lx, ly + r * 0.2, lz)]);
  g.add(mesh(new THREE.TubeGeometry(neck, 50, r * 0.05, 12), black));
  const rose = new THREE.CylinderGeometry(r * 0.2, r * 0.22, 7, 32);
  rose.rotateX(Math.PI / 2);
  rose.translate(lx, ly + r * 0.35, 3.5);
  g.add(mesh(rose, black));
  const shadeG = new THREE.LatheGeometry([[0.1, 0.24], [0.17, 0.23], [0.2, 0.12], [0.36, 0.03], [0.66, -0.1], [0.72, -0.16], [0.7, -0.17], [0.6, -0.1], [0.3, 0.0], [0.1, 0.1]].map(([x, y]) => new THREE.Vector2(x * r, y * r)), 56);
  const hat = mesh(shadeG, lampM);
  hat.position.set(lx, ly, lz);
  g.add(hat);
  const bulbM = new THREE.MeshBasicMaterial({ color: "#ffe2ad", toneMapped: false });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 24, 18), bulbM);
  bulb.position.set(lx, ly - r * 0.08, lz);
  g.add(bulb);

  // the letter
  const letter = new THREE.Group(), paper = enamel("#fff8ea", 0.6);
  letter.add(mesh(block(r * 1.02, r * 0.66, 3, 3), paper));
  const flap = new THREE.Shape();
  flap.moveTo(-r * 0.5, r * 0.32);
  flap.lineTo(0, -r * 0.06);
  flap.lineTo(r * 0.5, r * 0.32);
  flap.closePath();
  const fl = mesh(new THREE.ExtrudeGeometry(flap, { depth: 1.4, bevelEnabled: false }), enamel("#ffe7bd", 0.6));
  fl.position.z = 1.6;
  const seal = mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.09, 3, 24).rotateX(Math.PI / 2), enamel("#f0401c"));
  seal.position.z = 4;
  letter.add(fl, seal);
  letter.visible = false;
  g.add(letter);
  let fly = -1;
  const thud = new Spring(300, 9);

  const inZ = z + r * 0.75;
  const rig: Rig & { mouth: THREE.Vector3; swallow: () => void; send: () => void; lamp: THREE.Vector3; r: number } = {
    group: g,
    r,
    span: [box.y + 60, foot - 40],
    lamp: V(lx, ly - r * 0.1, lz),
    mouth: V(cx, foot + slotY, inZ + r * 0.5),
    swallow: () => {
      thud.hit(1);
      ctx.sound.bell();
    },
    send: () => {
      fly = 0;
      letter.visible = true;
    },
    step(dt, time) {
      if (!thud.still) {
        const k = thud.step(dt);
        body.scale.set(1 + k * 0.35, 1 - k * 0.5, 1 + k * 0.35);
      }
      bulbM.color.set("#ffe2ad").multiplyScalar(0.96 + Math.sin(time * 31) * 0.012 + Math.sin(time * 7.3) * 0.012);
      if (fly < 0) return;
      fly += dt / 1.5;
      const u = Math.min(1, fly), e = u < 0.72 ? 1 - Math.pow(1 - u / 0.72, 3) : 1, inn = THREE.MathUtils.smoothstep(u, 0.78, 1);
      const sx = box.x - box.w * 0.35, sy = foot + h * 0.45;
      letter.position.set(sx + (cx - sx) * e, sy + (foot + slotY + r * 0.05 - sy) * e + Math.sin(e * Math.PI) * h * 0.3, inZ + r * 0.85 - inn * r * 1.5);
      letter.rotation.set(-Math.PI / 2 * THREE.MathUtils.smoothstep(u, 0.45, 0.76), (1 - e) * 5, (1 - e) * -0.6);
      letter.scale.setScalar(1 - inn * 0.1);
      if (fly >= 1) {
        fly = -1;
        letter.visible = false;
        rig.swallow();
      }
    },
    press(o) {
      let n: THREE.Object3D | null = o;
      while (n && n !== body) n = n.parent;
      if (!n) return false;
      rig.swallow();
      return true;
    },
    dispose: () => tex.dispose(),
  };
  return rig;
}
