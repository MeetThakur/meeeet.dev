import * as THREE from "three";
import type { Stats } from "../data/defaultStats";
import { build, type Light } from "./build";
import { disposeKit, dress } from "./kit-ball";
import { Run } from "./run";
import { patchShadows, setBands, shared, wallMaterial } from "./shade";
import { Sound } from "./sound";
import type { Ctx, Rig, Skill } from "./types";

/* The wall, the light on it, and the ball.
   One world unit is one CSS pixel at the wall's surface, x from the middle, y up from the page top,
   so a DOM element's box is also its place in the scene. The page itself scrolls on a real, tall
   body; this class turns that into two things, how far the wall has slid and how far the ball has run. */

export type WorldOpts = {
  canvas: HTMLCanvasElement;
  wall: HTMLElement;
  stats: Stats;
  skills: Skill[];
  onReady: () => void;
  /** The machinery cannot be drawn after all; the page should go back to plain paint. */
  onFail: () => void;
  onBand: (i: number) => void;
};

const FOV = 27;
export const STACKED = 900; // below this width the page is one column

/** The viewport with a phone's address bar tucked away, which is the only height that never changes. */
export function tallest() {
  const p = document.createElement("div");
  p.style.cssText = "position:fixed;top:0;height:100vh;height:100lvh;visibility:hidden";
  document.body.append(p);
  const h = p.offsetHeight;
  p.remove();
  return h || innerHeight;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class World {
  sound = new Sound();
  rigs: Rig[] = [];
  run!: Run;
  ctx!: Ctx;
  length = 0; // scrollable distance
  s = 0; // smoothed scroll
  t = 0; // seconds along the run
  slide = 0; // how far the wall has moved up
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(FOV, 1, 10, 6000);
  private sunL = new THREE.DirectionalLight(0xffffff, 3);
  private skyL = new THREE.DirectionalLight(0xffffff, 0.2);
  private wallMesh!: THREE.Mesh;
  private rigRoot = new THREE.Group();
  private ball!: THREE.Mesh;
  private W = 0;
  private H = 0;
  private T: number[] = [];
  private Y: number[] = [];
  private lights: Light[] = [];
  private made!: ReturnType<typeof build>;
  private glow = new THREE.PointLight("#ffc27a", 0, 0, 2);
  private reach = 1;
  private bands: { top: number; el: HTMLElement }[] = [];
  private band = -1;
  private raf = 0;
  private prev = 0;
  private lean = { x: 0, y: 0, tx: 0, ty: 0 };
  private ray = new THREE.Raycaster();
  private pos = v3(0, 0, 0);
  private was = v3(0, 0, 0);
  private lastT = 0;
  private dead = false;
  private even = false;
  auto = 0;
  private onAuto?: () => void;

  constructor(private o: WorldOpts) {
    patchShadows();
    const mobile = innerWidth < STACKED;
    this.renderer = new THREE.WebGLRenderer({ canvas: o.canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0, 0);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    for (const [l, size] of [[this.sunL, mobile ? 2048 : 3072], [this.skyL, 1024]] as const) {
      l.castShadow = true;
      l.shadow.mapSize.set(size, size);
      l.shadow.bias = -0.0009;
      l.shadow.normalBias = 0.6;
      this.scene.add(l, l.target);
    }
    this.skyL.shadow.autoUpdate = false; // so soft that every other frame is plenty
    this.scene.environment = courtyard(this.renderer);
    this.scene.add(this.rigRoot, this.glow);

    const tex = new THREE.TextureLoader().load("/tex/plaster.webp", () => this.o.onReady(), undefined, () => this.o.onFail());
    o.canvas.addEventListener("webglcontextlost", this.lost);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    this.wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wallMaterial(tex));
    this.wallMesh.receiveShadow = true;
    this.wallMesh.frustumCulled = false;
    this.wallMesh.renderOrder = -10;
    this.scene.add(this.wallMesh);

    this.layout();
    this.raf = requestAnimationFrame(this.frame);
  }

  private lost = () => {
    if (!this.dead) this.o.onFail();
  };

  /** Measures the page and rebuilds everything bolted to it. */
  layout() {
    const { wall } = this.o;
    const W = document.documentElement.clientWidth, H = tallest();
    this.W = W;
    this.H = H;
    this.rigs.forEach((r) => {
      r.dispose?.();
      this.rigRoot.remove(r.group);
      strip(r.group);
    });
    this.dropBall();

    const mobile = W < STACKED, R = Math.max(12, Math.min(23, W * 0.0158));
    const base = wall.getBoundingClientRect();
    this.ctx = {
      W, H, R, mobile,
      stats: this.o.stats,
      skills: this.o.skills,
      eye: this.cam.position,
      sound: this.sound,
      font: getComputedStyle(document.body).fontFamily,
      renderer: this.renderer,
      box: (sel) => {
        const el = wall.querySelector<HTMLElement>(sel);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { x: b.left - base.left - W / 2, y: -(b.top - base.top), w: b.width, h: b.height, el };
      },
    };

    const bandEls = [...wall.querySelectorAll<HTMLElement>("[data-paint]")];
    this.bands = bandEls.map((el) => ({ top: el.getBoundingClientRect().top - base.top, el }));
    setBands(this.bands.map((b) => ({ y: -b.top, color: b.el.dataset.paint! })));

    this.run = new Run(R);
    const made = (this.made = build(this.ctx, this.run));
    shared.uLamp.value.copy(made.lamp);
    this.glow.position.copy(made.lamp).add(v3(0, made.size * 0.1, made.size * 1.5));
    this.reach = made.size * 2.2;
    this.rigs = made.rigs;
    this.lights = made.lights;
    this.rigs.forEach((r) => this.rigRoot.add(r.group));
    this.ball = made.ball;
    this.scene.add(this.ball);

    this.pace(wall.offsetHeight);
    document.body.style.height = `${Math.ceil(this.length + H)}px`;
    this.s = Math.min(this.s, this.length);
    if (this.lastT !== 0 || this.s > 2) this.t = this.read(this.Y, this.T, this.s); // a rebuilt page starts where it was
    this.lastT = -1;

    const pad = 140;
    this.renderer.setSize(W, H);
    this.wallMesh.scale.set(W + pad * 2, H + pad * 2, 1);
    const reach = Math.hypot(W, H) / 2 + 120;
    for (const [l, size] of [[this.sunL, 0.016], [this.skyL, 0.9]] as const) {
      const c = l.shadow.camera;
      c.left = c.bottom = -reach;
      c.right = c.top = reach;
      c.near = 100;
      c.far = 3400;
      c.updateProjectionMatrix();
      // light size as UV of penumbra per unit of normalised depth
      l.shadow.radius = (size * (c.far - c.near)) / (reach * 2);
    }
    if (process.env.NEXT_PUBLIC_WORLD_DEBUG) (window as unknown as { __world: World }).__world = this;
  }

  /** Ties the run to the page: for every cue, how far down the page is when the ball gets there.
      The page itself always moves one for one with the scroll; only the ball's timing bends. */
  private pace(docH: number) {
    const end = Math.max(1, docH - this.H), { cues, rest, total } = this.run;
    this.T = [rest];
    this.Y = [0];
    for (const c of [...cues].sort((a, b) => a.t - b.t)) {
      const i = this.T.length - 1, dt = c.t - this.T[i];
      if (dt <= 0.01) continue;
      // long level stretches still get some page to happen in, or the ball would teleport
      this.Y.push(Math.max(this.Y[i] + dt * 70, -c.y - c.f * this.H));
      this.T.push(c.t);
    }
    // whatever is left of the page after the last cue, the ball sits still for
    const over = this.Y[this.Y.length - 1] / end;
    if (over > 1) this.Y = this.Y.map((y) => y / over);
    else if (over < 1) {
      this.Y.push(end);
      this.T.push(total + 0.001);
    }
    this.length = end;
  }

  /** Monotone cubic through a table, so speed changes never jerk. */
  private read(X: number[], V: number[], x: number) {
    const n = X.length;
    let i = 0;
    while (i < n - 2 && x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], u = Math.min(1, Math.max(0, (x - X[i]) / h));
    const d = (k: number) => (V[k + 1] - V[k]) / (X[k + 1] - X[k]);
    const m = (k: number) => {
      if (k <= 0 || k >= n - 1) return 0;
      const a = d(k - 1), b = d(k);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    };
    const m0 = i === 0 ? d(0) : m(i), m1 = i === n - 2 ? d(i) : m(i + 1), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * V[i + 1] + (u3 - u2) * h * m1;
  }

  /** Scroll position that brings a page y (from the wall's top) to the top of the screen. */
  scrollFor(y: number) {
    return Math.min(this.length, Math.max(0, y));
  }

  /** Lets the run play by itself, at real speed. */
  play(done: () => void) {
    if (this.s > this.length - 4) scrollTo(0, 0);
    this.auto = Math.max(this.run.rest, this.s > this.length - 4 ? 0 : this.t);
    this.onAuto = done;
  }
  stop() {
    if (!this.auto) return;
    this.auto = 0;
    this.onAuto?.();
  }

  private frame = (ms: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (ms - this.prev) / 1000 || 0.016);
    this.prev = ms;
    if (this.auto) {
      this.auto += dt;
      scrollTo(0, this.read(this.T, this.Y, this.auto));
      if (this.auto >= this.run.total) this.stop();
    }
    const goal = Math.min(this.length, Math.max(0, scrollY));
    this.s += (goal - this.s) * (1 - Math.exp(-dt * (this.ctx.mobile ? 24 : 15)));
    if (Math.abs(goal - this.s) < 0.05) this.s = goal;
    this.tune(dt);
    this.slide = this.s;
    // The ball runs after the page: at its own speed when it is close, faster the further it has fallen behind
    const to = this.read(this.Y, this.T, this.s), gap = to - this.t;
    const opening = this.s < 2 && this.t < this.run.rest;
    const pace = opening ? 1 : Math.max(1, Math.abs(gap) * 3.4);
    this.t += Math.sign(gap) * Math.min(Math.abs(gap), dt * pace);
    this.draw(dt, ms / 1000);
  };

  /** The words are real page text and stay sharp whatever happens here; this is only the objects and their
      shadows. About three million pixels is what a laptop can light 120 times a second. */
  private ratio = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(3e6 / (innerWidth * innerHeight))));
  private slow = 0;
  private beat = 0;
  /** Slower machine: give up resolution before giving up smoothness. */
  private tune(dt: number) {
    if (document.hidden || dt >= 0.05 || dt < 0.004) return;
    // under 48 frames a second, or stumbling between two speeds, which looks worse than a steady slow one
    const bad = dt > 0.021 || Math.abs(dt - this.beat) > 0.005;
    this.beat = dt;
    this.slow = this.slow * 0.97 + (bad ? 0.03 : 0);
    if (this.slow > 0.5 && this.ratio > 0.9) {
      this.ratio = Math.max(0.9, this.ratio * 0.82);
      this.renderer.setPixelRatio(this.ratio);
      this.renderer.setSize(this.W, this.H);
      this.slow = 0;
    }
  }

  private draw(dt: number, time: number) {
    const { W, H } = this, mid = -(this.slide + H / 2);
    this.o.wall.style.transform = `translate3d(0,${-this.slide}px,0)`;
    shared.uTime.value = time;

    // Lean the viewpoint, but keep the wall's plane glued to the screen: a window, not a camera.
    const L = this.lean;
    L.x += (L.tx - L.x) * (1 - Math.exp(-dt * 5));
    L.y += (L.ty - L.y) * (1 - Math.exp(-dt * 5));
    const D = H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)), k = this.cam.near / D;
    this.cam.position.set(L.x, mid + L.y, D);
    this.cam.projectionMatrix.makePerspective((-W / 2 - L.x) * k, (W / 2 - L.x) * k, (H / 2 - L.y) * k, (-H / 2 - L.y) * k, this.cam.near, this.cam.far);
    this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    this.wallMesh.position.set(0, mid, 0);

    // Ball
    const p = this.pos;
    this.run.at(this.t, p);
    if (this.lastT < 0) {
      this.was.copy(p);
      this.made.sync(this.t);
    }
    const dx = p.x - this.was.x, dy = p.y - this.was.y, dz = p.z - this.was.z;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      // Rolls about the axis across its travel, as if the surface were beneath it
      const ax = v3(-dy * 0.35, 0, -Math.sign(dx || 1) * dist - dx * 0).normalize();
      this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, Math.min(1.2, dist / this.run.R)));
    }
    this.ball.position.copy(p);
    if (this.lastT >= 0 && this.lastT !== this.t) this.fire(this.lastT, this.t, dt);
    this.lastT = this.t;
    this.was.set(p.x, p.y, p.z + dz * 0);

    // Light for this hour of the wall
    this.light(this.slide + H / 2, mid);

    const top = -this.slide + 420, bot = -this.slide - H - 420;
    for (const r of this.rigs) {
      const vis = r.span[0] > bot && r.span[1] < top;
      r.group.visible = vis;
      if (vis) r.step?.(dt, time, this.t);
    }

    let b = 0;
    for (let i = 0; i < this.bands.length; i++) if (this.bands[i].top < this.slide + H * 0.4) b = i;
    if (b !== this.band) {
      this.band = b;
      this.o.onBand(b);
    }
    this.even = !this.even;
    this.skyL.shadow.needsUpdate = this.even;
    this.renderer.render(this.scene, this.cam);
  }

  private fire(a: number, b: number, dt: number) {
    const lo = Math.min(a, b), hi = Math.max(a, b), dir = b > a ? 1 : -1;
    const speed = Math.min(1.6, (hi - lo) / Math.max(dt, 0.008));
    for (const m of this.run.marks) if (m.t > lo && m.t <= hi) m.fn(dir, speed);
  }

  private light(y: number, mid: number) {
    const L = this.lights;
    let i = 0;
    while (i < L.length - 2 && y > L[i + 1].at) i++;
    const a = L[i], b = L[i + 1] ?? a, u = THREE.MathUtils.smoothstep(y, a.at, b.at);
    const dir = shared.uSunDir.value.copy(a.dir).lerp(b.dir, u).normalize();
    const sun = shared.uSunCol.value.copy(a.sun).lerp(b.sun, u), amb = shared.uAmbCol.value.copy(a.amb).lerp(b.amb, u);
    shared.uLampOn.value = THREE.MathUtils.lerp(a.lamp, b.lamp, u);
    this.glow.intensity = shared.uLampOn.value * 3.4 * this.reach ** 2;
    // The same light, in three.js units: a flat white card on the wall comes out at sun + ambient
    const pk = Math.max(sun.x, sun.y, sun.z, 0.001);
    this.sunL.color.setRGB(sun.x / pk, sun.y / pk, sun.z / pk);
    this.sunL.intensity = (Math.PI * pk) / Math.max(dir.z, 0.3);
    this.sunL.target.position.set(0, mid, 0);
    this.sunL.position.copy(dir).multiplyScalar(1700).add(this.sunL.target.position);
    this.skyL.color.setRGB(amb.x, amb.y, amb.z);
    this.skyL.intensity = 0.5;
    this.skyL.target.position.copy(this.sunL.target.position);
    this.skyL.position.set(0, mid + 900, 1500);
    this.scene.environmentIntensity = ((amb.x + amb.y + amb.z) / 3) * 1.75 * THREE.MathUtils.lerp(a.env, b.env, u);
    this.skyL.intensity = 0.5 * THREE.MathUtils.lerp(a.env, b.env, u);
  }

  point(x: number, y: number) {
    const a = this.ctx.mobile ? 0 : 1;
    this.lean.tx = (x / this.W - 0.5) * 110 * a;
    this.lean.ty = -(y / this.H - 0.5) * 70 * a;
    for (const c of this.made.cursors) c.set(x - this.W / 2, -(this.slide + y));
  }
  /** A letter was really sent: show it going in. */
  posted() {
    this.made.posted();
  }

  /** Whether there is something under the pointer that answers a click. */
  touches(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2((x / this.W) * 2 - 1, -(y / this.H) * 2 + 1), this.cam);
    return this.ray.intersectObjects(this.rigs.filter((r) => r.press && r.group.visible).map((r) => r.group), true).length > 0;
  }

  press(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2((x / this.W) * 2 - 1, -(y / this.H) * 2 + 1), this.cam);
    for (const h of this.ray.intersectObjects(this.rigs.filter((r) => r.press && r.group.visible).map((r) => r.group), true)) {
      const rig = this.rigs.find((r) => {
        let n: THREE.Object3D | null = h.object;
        while (n && n !== r.group) n = n.parent;
        return !!n;
      });
      if (rig?.press?.(h.object, h.point)) return true;
    }
    return false;
  }

  private dropBall() {
    if (!this.ball) return;
    this.scene.remove(this.ball);
    this.ball.geometry.dispose();
    const m = this.ball.material as THREE.MeshPhysicalMaterial;
    m.map?.dispose();
    m.dispose();
  }

  dispose() {
    if (this.dead) return;
    this.dead = true;
    this.o.canvas.removeEventListener("webglcontextlost", this.lost);
    cancelAnimationFrame(this.raf);
    this.sound.enable(false);
    this.rigs.forEach((r) => {
      r.dispose?.();
      strip(r.group);
    });
    this.dropBall();
    this.scene.environment?.dispose();
    disposeKit();
    this.renderer.dispose();
  }
}

const strip = (g: THREE.Object3D) =>
  g.traverse((x) => {
    (x as THREE.Mesh).geometry?.dispose();
    if (x instanceof THREE.InstancedMesh) x.dispose();
  });

/* What the metal sees: open sky above, a bright wall to the left, warm ground, and two dark doorways
   so polished surfaces have something to draw a hard edge with. */
function courtyard(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const put = (w: number, h: number, c: THREE.Color, p: THREE.Vector3, k = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c.multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.copy(p);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `varying vec3 d; void main(){ float h = d.y;
        vec3 sky = mix(vec3(.95,.97,1.), vec3(.42,.62,.95), smoothstep(.0,.9,h));
        vec3 ground = mix(vec3(1.05,.95,.8), vec3(.5,.4,.33), smoothstep(-.1,-.95,h));
        gl_FragColor = vec4(mix(ground, sky, smoothstep(-.03,.03,h)), 1.); }`,
    }),
  );
  s.add(dome);
  put(26, 30, new THREE.Color("#fff3dc"), v3(-24, 8, 14), 3.4);
  put(9, 34, new THREE.Color("#ffffff"), v3(14, 26, 18), 5);
  // what a flat enamel face, seen straight on, reflects: a tall bright gateway up and to the left
  put(17, 13, new THREE.Color("#fff6e6"), v3(-16, 12, 38), 2.8);
  put(8, 18, new THREE.Color("#0c0f1a"), v3(22, -1, 20));
  put(40, 5, new THREE.Color("#2a1c18"), v3(0, -12, 24));
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, 0.012).texture;
  g.dispose();
  s.traverse((o) => {
    (o as THREE.Mesh).geometry?.dispose();
    ((o as THREE.Mesh).material as THREE.Material)?.dispose?.();
  });
  return t;
}

export { dress };
