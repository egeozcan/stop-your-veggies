export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sat = (v) => clamp(v, 0, 1);
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const sign = Math.sign;

/** Small fast seeded RNG (mulberry32) with helpers. */
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = (a) => a[Math.floor(f() * a.length)];
  f.chance = (p) => f() < p;
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}
const hash2 = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Value noise, -1..1 */
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm2(x, y, oct = 4, s = 0) { let a = 0, m = 0.5, f = 1; for (let i = 0; i < oct; i++) { a += noise2(x * f, y * f, s + i * 17) * m; f *= 2.03; m *= 0.5; } return a; }
export const ridge2 = (x, y, oct, s) => { let a = 0, m = 0.5, f = 1; for (let i = 0; i < oct; i++) { a += (1 - Math.abs(noise2(x * f, y * f, s + i * 31))) * m; f *= 2.1; m *= 0.5; } return a; };
export const hashf = (a, b = 0, s = 0) => hash2(a | 0, b | 0, s | 0);

/** Catmull-Rom through pts [[x,y],...] -> {pos(d), len} parameterised by arc length. */
export function spline(pts) {
  const P = [pts[0], ...pts, pts[pts.length - 1]], tab = [], N = 14; let len = 0, px, py;
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < N; k++) {
    const t = k / N, t2 = t * t, t3 = t2 * t, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const f = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3);
    const x = f(0), y = f(1); if (tab.length) len += Math.hypot(x - px, y - py); tab.push([len, x, y]); px = x; py = y;
  }
  const e = pts[pts.length - 1]; len += Math.hypot(e[0] - px, e[1] - py); tab.push([len, e[0], e[1]]);
  const l = tab[tab.length - 1], k = tab[tab.length - 2], L = Math.hypot(l[1] - k[1], l[2] - k[2]) || 1, ex = (l[1] - k[1]) / L, ey = (l[2] - k[2]) / L;
  return { len, pos(d, out) {
    if (d >= len) { out.x = l[1] + ex * (d - len); out.y = l[2] + ey * (d - len); return out; }
    if (d <= 0) { out.x = tab[0][1]; out.y = tab[0][2]; return out; }
    let a = 0, b = tab.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (tab[m][0] <= d) a = m; else b = m; }
    const A = tab[a], B = tab[b], t = (d - A[0]) / (B[0] - A[0] || 1); out.x = A[1] + (B[1] - A[1]) * t; out.y = A[2] + (B[2] - A[2]) * t; return out;
  } };
}
