// Pure terrain functions shared by the simulation (ground enemy placement) and the renderer.
import { noise2, fbm2, ridge2, smooth, sat, lerp, hashf, clamp } from '../core/math.js';

/** Each shape returns {h, a, b, wet, glow}: height (base ~ -12), splat weights for layers B and C, water depth hint, glow. */
const riverX = (s, o) => noise2(s * 0.011, 3.3, o.seed) * 17 + noise2(s * 0.031, 7.7, o.seed) * 5;
const S = {
  farm(x, s, o, r) {
    // patchwork fields separated by dirt tracks
    const w = 26, l = 34, row = Math.floor(s / l), off = hashf(row, 9, o.seed) * w;
    const col = Math.floor((x + off) / w), fx = (x + off) - col * w, fz = s - row * l;
    const edge = Math.min(fx, w - fx, fz, l - fz), id = hashf(col, row, o.seed + 3);
    const road = 1 - smooth(0.9, 1.9, edge); const swell = fbm2(x * 0.018, s * 0.018, 3, o.seed);
    r.field = road > 0.4 ? -1 : id; r.dir = hashf(col, row, o.seed + 8) < 0.5 ? 0 : 1;
    r.h = swell * 2.2 - road * 0.25; r.b = Math.max(road, id > 0.72 ? 0.9 : 0); r.c = 0;
    if (o.crater) { const cx = Math.floor(x / 15), cs = Math.floor(s / 15), q = hashf(cx, cs, 77 + o.seed); if (q < o.crater) { const px = (cx + 0.3 + 0.4 * hashf(cx, cs, 5)) * 15, ps = (cs + 0.3 + 0.4 * hashf(cx, cs, 6)) * 15, R = 2.5 + 4 * hashf(cx, cs, 7), d = Math.hypot(x - px, s - ps) / R; if (d < 1.5) { r.h += d < 1 ? -1.8 * (1 - d * d) : 0; r.h += Math.exp(-((d - 1.05) ** 2) * 22) * 0.7; const k = 1 - smooth(0.8, 1.5, d); r.c = k; r.field = -1; if (o.ember) r.glow = Math.max(0, 1 - d * 1.6) * o.ember; } } }
  },
  hills(x, s, o, r) {
    const n = ridge2(x * 0.02, s * 0.02, 4, o.seed), e = fbm2(x * 0.05, s * 0.05, 3, o.seed + 4);
    const valley = smooth(4, 34, Math.abs(x - riverX(s, o) * 0.6));
    r.h = (n - 0.45) * (o.amp || 9) * (0.25 + 0.75 * valley) + e * 1.6; r.slopeRock = 1; r.b = smooth(0.15, 0.5, e) * 0.6; r.c = 0;
  },
  canyon(x, s, o, r) {
    const c = riverX(s, o) * 0.7, w = 13 + noise2(s * 0.02, 1, o.seed) * 5, d = Math.abs(x - c) + fbm2(x * 0.09, s * 0.09, 3, o.seed) * 7;
    const t = [smooth(w, w + 2.2, d), smooth(w + 6, w + 8, d), smooth(w + 14, w + 16.5, d)];
    r.h = -2 + t[0] * 3 + t[1] * 2.6 + t[2] * 2.6 + fbm2(x * 0.06, s * 0.06, 3, o.seed + 9) * 0.9; r.slopeRock = 1; r.b = (t[0] + t[1] + t[2]) * 0.22; r.c = 0;
    const m = noise2(x * 0.045 + noise2(x * 0.11, s * 0.11, 9) * 0.5, s * 0.045 + noise2(s * 0.12, x * 0.12, 5) * 0.5, o.seed + 40); if (m > 0.56) { const k = smooth(0.6, 0.69, m); r.h += k * 3.2; r.b = Math.max(r.b, smooth(0.56, 0.66, m) * 0.7); }
  },
  dunes(x, s, o, r) {
    const u = s * 0.09 + noise2(x * 0.03, s * 0.02, o.seed) * 3.2 + x * 0.03, f = u - Math.floor(u); const crest = f < 0.72 ? f / 0.72 : (1 - f) / 0.28;
    r.crest = crest; r.h = crest * 2.6 * (0.5 + 0.5 * noise2(x * 0.02, s * 0.02, o.seed + 2)) + fbm2(x * 0.02, s * 0.02, 2, o.seed + 1) * 2; r.b = smooth(0.3, 0.55, noise2(x * 0.03, s * 0.03, o.seed + 5)); r.c = 0; if (r.b > 0) r.h += r.b * 1.2; r.slopeRock = 1;
  },
  flats(x, s, o, r) {
    r.h = fbm2(x * 0.03, s * 0.03, 2, o.seed) * 0.5; r.b = smooth(0.2, 0.5, noise2(x * 0.02, s * 0.02, o.seed + 5)) * 0.8; r.c = 0;
    const g = 46, cs = Math.floor(s / g), px = (hashf(cs, 1, o.seed) - 0.5) * 50, ps = (cs + 0.5) * g, R = 8 + 9 * hashf(cs, 2, o.seed), d = Math.hypot(x - px, s - ps) / R;
    if (d < 1.7 && !o.flat) { r.h += d < 1 ? -4.2 * (1 - d * d) : 0; r.h += Math.exp(-((d - 1.04) ** 2) * 26) * 1.5; r.c = 1 - smooth(0.7, 1.6, d); r.glow = (o.ember || 0) * Math.max(0, 1 - d * 2.2); }
  },
  swamp(x, s, o, r) {
    const n = fbm2(x * 0.045, s * 0.045, 4, o.seed), c = Math.abs(x - riverX(s, o)) - 6; r.h = n * 3.4 - 0.4 - (1 - smooth(0, 8, c)) * 2.2; r.b = smooth(0, 0.4, noise2(x * 0.06, s * 0.06, o.seed + 6)); r.c = 0;
  },
  ocean(x, s, o, r) { const n = fbm2(x * 0.03, s * 0.03, 3, o.seed); r.h = -4 + n * 5.4; r.b = smooth(0, 0.35, n); r.c = 0; },
  city(x, s, o, r) {
    const bw = 17, bl = 21, sw = 2.6, cx = Math.floor(x / bw), cs = Math.floor(s / bl), fx = x - cx * bw, fz = s - cs * bl, ed = Math.min(fx, bw - fx, fz, bl - fz);
    const st = 1 - smooth(sw - 0.2, sw + 0.2, ed); r.street = st; r.h = (st ? 0 : 0.35) + fbm2(x * 0.02, s * 0.02, 2, o.seed) * 0.6; r.b = smooth(-0.1, 0.4, fbm2(x * 0.04, s * 0.04, 3, o.seed + 2)) * (1 - st * 0.4); r.c = st * 0.8;
    r.lane = st > 0.5 ? 1 : 0; r.cell = [cx, cs, fx / bw, fz / bl];
  },
  garden(x, s, o, r) {
    // French formal garden: mirrored parterres, gravel walks, round basins
    const l = 58, k = Math.floor(s / l), v = s - k * l, ax = Math.abs(x), kind = Math.floor(hashf(k, 2, o.seed) * 3);
    let walk = 0; walk = Math.max(walk, 1 - smooth(2.6, 3.0, ax), 1 - smooth(1.5, 1.8, Math.min(v, l - v)), 1 - smooth(1.2, 1.5, Math.abs(ax - 16)), 1 - smooth(1.4, 1.7, Math.abs(ax - 34)));
    const dx = ax - 9.5, dz = v - l / 2, d = Math.hypot(dx * (kind === 1 ? 1.3 : 1), dz * (kind === 1 ? 0.6 : 0.8));
    const ring = 1 - smooth(0.7, 0.95, Math.abs(d - 5.2)); walk = Math.max(walk, ring); if (kind === 2) walk = Math.max(walk, 1 - smooth(0.6, 0.8, Math.abs(Math.abs(dz) - ax * 1.1 + 2)));
    r.h = fbm2(x * 0.02, s * 0.01, 2, o.seed) * 0.6; r.b = walk; r.c = 0; const basin = kind === 0 && d < 3.4; if (basin) { r.h = -2.4; r.b = 0; } r.pool = basin ? 1 : 0;
    r.bed = !walk && !basin ? (d < 4.4 ? 1 : ax > 18 && ax < 32 ? 2 : 3) : 0; r.gk = kind;
  },
  hall(x, s, o, r) { // a gallery 28 wide, lawns outside it
    const ax = Math.abs(x); r.h = ax < 14.6 ? 0 : -0.5 + fbm2(x * 0.03, s * 0.03, 2, o.seed) * 0.5; r.b = ax < 14.6 || Math.abs(ax - 19.5) < 1 ? 1 : 0; r.c = 0; r.lane = 0;
  },
  canal(x, s, o, r) { // the Grand Canal: a long water with a cross arm every 96
    const ax = Math.abs(x), l = 96, v = s - Math.floor(s / l) * l, dv = Math.abs(v - l / 2), wat = ax < 7.8 || dv < 7 || Math.hypot(ax, dv) < 11.5; r.pool = wat || dv < 8.4 ? 1 : 0; r.h = wat ? -3.4 : 0.1; r.b = !wat && (ax < 13 || dv < 10 || (ax - 13) % 7.2 > 5.9) ? 1 : 0; r.c = 0;
  },
  harbor(x, s, o, r) { // Manhattan on the right, the East River on the left
    S.city(x, s, o, r); const c = -3.6 + 0.4 * Math.sign(Math.sin(s * 0.21)); if (x < c) { r.h = -4; r.b = r.c = 0; r.street = r.lane = 0; }
  },
  rings(x, s, o, r) {
    // Garden No. 9: the original gamma garden. Concentric crop rings around a (moving) source.
    const l = 220, k = Math.floor(s / l), ps = (k + 0.5) * l, px = (hashf(k, 4, o.seed) - 0.5) * 20, d = Math.hypot(x - px, s - ps), q = d / 7.5, f = q - Math.floor(q), path = 1 - smooth(0.07, 0.11, Math.min(f, 1 - f));
    const crack = ridge2(x * 0.035, s * 0.035, 3, o.seed + 3), cr = smooth(0.72, 0.8, crack);
    r.h = fbm2(x * 0.02, s * 0.02, 3, o.seed) * 1.6 + (d < 9 ? 3 * (1 - d / 9) : 0) - cr * 2.2; r.b = Math.max(path, cr); r.c = smooth(0.1, 0.5, fbm2(x * 0.03, s * 0.03, 3, o.seed + 7)); r.glow = cr * 0.9; r.ring = Math.floor(q); r.field = path > 0.4 || cr > 0.3 ? -1 : hashf(Math.floor(q), k, o.seed);
  },
  womb(x, s, o, r) {
    // The oldest room: pale terraces round a still pool, one after another, and a cot on every step.
    const L = o.len || 66, k = Math.floor(s / L), ps = (k + 0.5) * L, wob = noise2(x * 0.05, s * 0.05, o.seed) * 2.4, d = Math.hypot(x, (s - ps) * 0.96) + wob, st = (d - 11) / 6.5, n = Math.max(0, Math.floor(st)), f = st - Math.floor(st);
    const rise = d < 11 ? 0 : n + smooth(0.0, 0.13, f); r.h = -1.6 + rise * 1.25 - smooth(11.5, 8.5, d) * 4 + fbm2(x * 0.09, s * 0.09, 2, o.seed + 1) * 0.5; r.ring = n; r.d = d; r.b = d > 11 ? 1 - smooth(0.02, 0.22, f) : 0; const v = ridge2(x * 0.07, s * 0.07, 3, o.seed + 5); r.c = smooth(0.8, 0.86, v) * 0.7; r.glow = Math.max(smooth(0.84, 0.9, v) * 0.6, d > 11 ? smooth(0.0, 0.05, f) * (1 - smooth(0.07, 0.16, f)) : 0);
  },
  roots(x, s, o, r) {
    const n = ridge2(x * 0.028 + noise2(x * 0.02, s * 0.02, 3) * 0.8, s * 0.02, 4, o.seed); r.h = (n - 0.6) * 15 + fbm2(x * 0.1, s * 0.1, 2, o.seed + 1) * 1.2; r.b = smooth(0.62, 0.8, n); r.c = 0; r.glow = smooth(0.52, 0.4, n) * 1; if (r.h < -4.2) r.h = lerp(r.h, -4.2, 0.6);
  },
};
export function makeTerrain(def) {
  const o = { seed: 7, base: -13, water: null, ...def }, fn = S[o.shape], maxH = -4.2;
  const T = { o, sample(x, s, r) {
    r.h = r.a = r.b = r.c = r.glow = 0; r.field = r.bed = 0; r.street = 0; r.pool = 0; r.lane = 0; r.slopeRock = 0;
    fn(x, s, o, r);
    if (o.river) { const d = Math.abs(x - riverX(s, o)) + noise2(x * 0.15, s * 0.15, 5) * 1.6, k = 1 - smooth(o.river, o.river + 5, d); r.h -= k * 5; if (k > 0.25) { r.field = -1; r.b = Math.max(r.b, 0.8 * k); } }
    r.h = Math.min(o.base + r.h, maxH); return r;
  }, tmp: {}, height(x, s) { T.sample(x, s, T.tmp); return o.water != null ? Math.max(T.tmp.h, o.base + o.water) : T.tmp.h; }, waterY: o.water != null ? o.base + o.water : -999, riverX: (s) => riverX(s, o) };
  return T;
}
