// Bakes the wall's tiling plaster map: RG = surface normal, B = cavity. node scripts/plaster.mjs
import { spawnSync } from "node:child_process";
const N = 1024, h = new Float32Array(N * N);
let s = 7; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const wrap = (v) => ((v % N) + N) % N;
// periodic value noise
const lattice = (p) => { const g = new Float32Array(p * p).map(rnd); return (x, y) => {
  const fx = (x / N) * p, fy = (y / N) * p, x0 = Math.floor(fx), y0 = Math.floor(fy);
  const u = fx - x0, v = fy - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (i, j) => g[(j % p) * p + (i % p)];
  return (at(x0, y0) * (1 - a) + at(x0 + 1, y0) * a) * (1 - b) + (at(x0, y0 + 1) * (1 - a) + at(x0 + 1, y0 + 1) * a) * b; }; };
const oct = [4, 8, 16, 32, 64, 128, 256].map(lattice), amp = [0.5, 0.36, 0.2, 0.08, 0.034, 0.03, 0.034];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; oct.forEach((o, i) => (v += o(x, y) * amp[i])); h[y * N + x] = v; }
// overlapping trowel passes: each lays a shallow tilted facet with one crisp edge
for (let i = 0; i < 110; i++) {
  const cx = rnd() * N, cy = rnd() * N, a = -0.5 + rnd() * 1.4 + (rnd() < 0.3 ? 1.6 : 0), L = 150 + rnd() * 240, W = 46 + rnd() * 92;
  const lift = (rnd() - 0.5) * 0.045, tilt = (rnd() - 0.5) * 0.0011, ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(L + W), bend = (rnd() - 0.5) * 0.002;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const u = dx * ca + dy * sa, v = -dx * sa + dy * ca + bend * u * u; if (Math.abs(u) > L || Math.abs(v) > W) continue;
    const eu = Math.min(1, (L - Math.abs(u)) / (L * 0.6)), ev = Math.min(1, (v + W) / (W * 1.5)) * Math.min(1, (W - v) / 22), m = eu * eu * (3 - 2 * eu) * ev * 0.34;
    const k = wrap(Math.round(cy + dy)) * N + wrap(Math.round(cx + dx)); h[k] = h[k] * (1 - m) + (0.62 + lift + tilt * v * 10 + (h[k] - 0.62) * 0.35) * m;
  }
}
// pits
for (let i = 0; i < 260; i++) { const cx = rnd() * N, cy = rnd() * N, r = 0.8 + rnd() * 2.4; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.hypot(dx, dy) / r; if (d < 1.4) h[wrap(Math.round(cy + dy)) * N + wrap(Math.round(cx + dx))] -= 0.05 * Math.exp(-d * d * 1.6); } }
const blur = (src, r) => { const t = new Float32Array(N * N), o = new Float32Array(N * N), n = 2 * r + 1;
  for (let y = 0; y < N; y++) { let a = 0; for (let k = -r; k <= r; k++) a += src[y * N + wrap(k)]; for (let x = 0; x < N; x++) { t[y * N + x] = a / n; a += src[y * N + wrap(x + r + 1)] - src[y * N + wrap(x - r)]; } }
  for (let x = 0; x < N; x++) { let a = 0; for (let k = -r; k <= r; k++) a += t[wrap(k) * N + x]; for (let y = 0; y < N; y++) { o[y * N + x] = a / n; a += t[wrap(y + r + 1) * N + x] - t[wrap(y - r) * N + x]; } } return o; };
const soft = blur(h, 1), wide = blur(h, 14), px = Buffer.alloc(N * N * 3);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (i, j) => soft[wrap(y + j) * N + wrap(x + i)];
  const k = 26, nx = (g(-1, 0) - g(1, 0)) * k, ny = (g(0, -1) - g(0, 1)) * -k, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 3, c = (soft[y * N + x] - wide[y * N + x]) * 6;
  px[i] = 127.5 + (nx / l) * 127.5; px[i + 1] = 127.5 + (ny / l) * 127.5; px[i + 2] = Math.max(0, Math.min(255, 127.5 + c * 127.5)); }
spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${N}x${N}`, "-i", "-", "/tmp/claude-503/plaster.png"], { input: px, stdio: ["pipe", "inherit", "inherit"] });
spawnSync("cwebp", ["-quiet", "-q", "82", "-sharp_yuv", "/tmp/claude-503/plaster.png", "-o", "public/tex/plaster.webp"], { stdio: "inherit" });
