import type * as THREE from "three";
import type { Sound } from "./sound";
import type { Stats } from "../data/defaultStats";

export type Skill = { category: string; items: string[] };

export type Ctx = {
  W: number;
  H: number;
  R: number;
  mobile: boolean;
  stats: Stats;
  skills: Skill[];
  sound: Sound;
  font: string;
  /** Where the viewer is, live. */
  eye: THREE.Vector3;
  renderer: THREE.WebGLRenderer;
  /** An element's box in world space: x and y are its top-left corner, y pointing up. */
  box: (sel: string) => { x: number; y: number; w: number; h: number; el: HTMLElement } | null;
};

export type Rig = {
  group: THREE.Object3D;
  /** World y range this occupies, top then bottom, for culling. */
  span: [number, number];
  step?: (dt: number, time: number, t: number) => void;
  press?: (hit: THREE.Object3D, point: THREE.Vector3) => boolean;
  dispose?: () => void;
};
