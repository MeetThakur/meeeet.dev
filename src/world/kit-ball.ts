import * as THREE from "three";
import { mesh } from "./kit";
import { dress } from "./shade";

export { disposeKit } from "./kit";
export { dress };

/** The ball: ivory phenolic with one vermilion band, so you can see it roll. */
export function makeBall(R: number) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff6e4";
  x.fillRect(0, 0, 1024, 512);
  x.fillStyle = "#ee3a17";
  x.fillRect(0, 172, 1024, 168);
  x.fillStyle = "#141a3c";
  x.fillRect(0, 158, 1024, 7);
  x.fillRect(0, 347, 1024, 7);
  for (const cx of [256, 768]) {
    x.fillStyle = "#fff6e4";
    x.beginPath();
    x.arc(cx, 256, 58, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#141a3c";
    x.font = "800 74px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("M", cx, 262);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = dress(new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }));
  const b = mesh(new THREE.SphereGeometry(R, 48, 32), m);
  b.rotation.set(0.35, 0.5, 0.25);
  return b;
}
