// Procedural modelling kit. Every model is built from code: primitives with per-vertex colour,
// glow and surface weights, merged into one geometry, then given baked ambient occlusion.
import * as THREE from 'three';
import { TAU, clamp, lerp, noise2, rng, sat } from '../core/math.js';

const C = (c) => (c && c.isColor ? c : new THREE.Color(c));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _c = new THREE.Color();
export const tex = {}; // filled by stage: skin, bark, metal normal maps

/** aux attribute = [glow, bark weight, metalness, sway] */
/** a profile drawn from the top down comes out inside out: turn it back */
function turn(g) { const I = g.index.array, N = g.attributes.normal.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
export class Kit {
  constructor(seed = 1) { this.parts = []; this.r = rng(seed * 991 + 7); }
  /** add geometry with options {c, c2, axis, col(fn), glow, bark, metal, sway, p, r, s, noise, namp} */
  add(g, o = {}) {
    if (g.index) g = g.toNonIndexed ? g : g; const pos = g.attributes.position, n = pos.count; const col = new Float32Array(n * 3), aux = new Float32Array(n * 4); const a = C(o.c ?? 0xffffff), b = o.c2 != null ? C(o.c2) : null, ax = o.axis ?? 1;
    g.computeBoundingBox(); const lo = g.boundingBox.min.getComponent(ax), hi = g.boundingBox.max.getComponent(ax) || 1;
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(pos, i); const t = (_v.getComponent(ax) - lo) / (hi - lo || 1); if (b) _c.copy(a).lerp(b, o.ramp ? o.ramp(t) : t); else _c.copy(a);
      if (o.col) o.col(_c, _v, t, i); if (o.mott) { const q = 1 + noise2(_v.x * 3.1 + _v.z * 1.7, _v.y * 3.1 - _v.z * 2.3, 5) * o.mott; _c.multiplyScalar(q); }
      col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; aux[i * 4] = typeof o.glow === 'function' ? o.glow(_v, t) : o.glow || 0; aux[i * 4 + 1] = o.bark || 0; aux[i * 4 + 2] = o.metal || 0; aux[i * 4 + 3] = typeof o.sway === 'function' ? o.sway(_v, t) : o.sway || 0;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 4)); if (!g.attributes.normal) g.computeVertexNormals();
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s; _m.compose(_v.set(...p).clone(), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s)); g.applyMatrix4(_m); if (o.m) g.applyMatrix4(o.m); this.parts.push(g); return this;
  }
  /** lathe: profile [[radius,y],...] */
  lathe(prof, o = {}) { const pts = smoothProfile(prof, o.smooth ?? 5).map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)); const g = new THREE.LatheGeometry(pts, o.seg || 20); let vol = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; vol += (b.y - a.y) * (a.x * a.x + a.x * b.x + b.x * b.x); } if (vol < 0) turn(g); if (o.def) deform(g, o.def); return this.add(g, o); }
  /** loose foliage: n leaf blades lying on a set of blobs [[x,y,z,r],...], shaded like the blob they sit on */
  foliage(blobs, n, len, o = {}) {
    const P = [], N = [], I = [], T = [], r = this.r, q = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), tot = blobs.reduce((a, b) => a + b[3] * b[3], 0);
    for (const [bx, by, bz, R] of blobs) for (let i = 0, m = Math.round((n * R * R) / tot); i < m; i++) {
      const y = 1 - (1.55 * (i + 0.5)) / m, a = i * 2.39996 + bx * 7, s = Math.sqrt(Math.max(0, 1 - y * y)); q.set(Math.cos(a) * s, y, Math.sin(a) * s); u.set(r() - 0.5, r() - 0.9, r() - 0.5).addScaledVector(q, 0.35).normalize(); w.crossVectors(q, u).normalize(); u.crossVectors(w, q).addScaledVector(q, 0.35 + r() * 0.5).normalize();
      const L = len * (0.7 + r() * 0.7), W = L * (o.w ?? 0.36), px = bx + q.x * R * 0.93, py = by + q.y * R * 0.93, pz = bz + q.z * R * 0.93, k = P.length / 3, t = r(); P.push(px, py, pz, px + u.x * L * 0.5 + w.x * W, py + u.y * L * 0.5 + w.y * W, pz + u.z * L * 0.5 + w.z * W, px + u.x * L, py + u.y * L, pz + u.z * L, px + u.x * L * 0.5 - w.x * W, py + u.y * L * 0.5 - w.y * W, pz + u.z * L * 0.5 - w.z * W);
      for (let j = 0; j < 4; j++) { N.push(q.x + u.x * 0.25, q.y + 0.15, q.z + u.z * 0.25); T.push(t * 0.55 + (y + 0.6) * 0.28 + (j === 2 ? 0.12 : j ? 0 : -0.2)); } I.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const a = C(o.c), b = C(o.c2); return this.add(g, { sway: o.sway, col: (c, v, t, i) => c.copy(a).lerp(b, sat(T[i])) });
  }
  ball(r, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || 20, Math.round((o.seg || 20) * 0.75)); if (o.def) deform(g, o.def); return this.add(g, o); }
  ico(r, d, o = {}) { let g = new THREE.IcosahedronGeometry(r, d); if (o.def) deform(g, o.def); return this.add(g, o); }
  box(w, h, d, o = {}) { const g = bevelBox(w, h, d, o.bev ?? Math.min(w, h, d) * 0.14); if (o.def) deform(g, o.def); return this.add(g, { metal: 0, ...o }); }
  cyl(r0, r1, h, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg || 14, o.hs || 1, !!o.open), o); }
  cone(r, h, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 8, o.hs || 1), o); }
  torus(R, r, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.ts || 8, o.seg || 24, o.arc || TAU), o); }
  /** tube along points with radius fn(t) */
  tube(pts, rad, o = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), L = o.ls || Math.max(6, pts.length * 5), S = o.seg || 9, F = cv.computeFrenetFrames(L, false); const P = [], I = [], U = []; const rf = typeof rad === 'function' ? rad : () => rad;
    for (let i = 0; i <= L; i++) { const c = cv.getPointAt(i / L), R = rf(i / L); for (let j = 0; j <= S; j++) { const a = (j / S) * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R; P.push(c.x + F.normals[i].x * x + F.binormals[i].x * y, c.y + F.normals[i].y * x + F.binormals[i].y * y, c.z + F.normals[i].z * x + F.binormals[i].z * y); U.push(i / L); } }
    for (let i = 0; i < L; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const oo = { ...o }; if (o.c2 != null) { const a = C(o.c), b = C(o.c2), pc = o.col; oo.c2 = null; oo.col = (c, v, t, i) => { c.copy(a).lerp(b, U[i]); if (pc) pc(c, v, U[i], i); }; } if (typeof o.glow === 'function') { /* by length */ } return this.add(g, oo);
  }
  /** curved leaf blade: length along +Z(away), droop/curl in Y. shape: 0 oval, 1 lance, 2 petal(wide tip) */
  leaf(len, wid, o = {}) {
    const L = o.ls || 9, W = o.ws || 4, P = [], I = [], sh = o.shape || 0, T = []; const curl = o.curl ?? 0.5, cup = o.cup ?? 0.25, a = C(o.c ?? 0x4f8a2c), b = C(o.c2 ?? o.c ?? 0x8fc04a), rib = C(o.rib ?? _c.copy(b).multiplyScalar(1.25).getHex());
    for (let i = 0; i <= L; i++) { const t = i / L; let w = sh === 1 ? Math.pow(1 - t, 0.75) * (0.35 + 0.65 * sat(t * 5)) : sh === 2 ? Math.sqrt(sat(1 - Math.pow((t - 0.68) / (t > 0.68 ? 0.33 : 0.95), 2))) : Math.sin(Math.pow(t, 0.8) * Math.PI) * 0.98 + 0.02; w *= wid; if (o.jag) w *= 1 + (i % 2 ? o.jag : -o.jag); const ang = curl * t, z = len * t * (1 - 0.18 * Math.abs(curl) * t), y = -Math.sin(ang * 1.2) * len * t * 0.55 + (o.rise || 0) * t; for (let j = 0; j <= W; j++) { const u = (j / W) * 2 - 1; P.push(u * w * 0.5, y + cup * Math.abs(u) ** 1.6 * w * 0.5 + (o.wave ? Math.sin(t * o.wave + (u > 0 ? 1 : 0)) * 0.07 * len * Math.abs(u) : 0), z); T.push(t, Math.abs(u)); } }
    for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) { const q = i * (W + 1) + j, k = q + W + 1; I.push(q, k, q + 1, q + 1, k, k + 1); }
    const n = P.length / 3, th = o.th ?? 0.02; for (let i = 0; i < n; i++) P.push(P[i * 3], P[i * 3 + 1] - th, P[i * 3 + 2]); const m = I.length; for (let i = 0; i < m; i += 3) I.push(I[i] + n, I[i + 2] + n, I[i + 1] + n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.add(g, { ...o, c: 0xffffff, c2: null, col: (c, v, t0, i) => { const k = i % n, t = T[k * 2], u = T[k * 2 + 1]; c.copy(a).lerp(b, t); if (u < 0.05 && !o.norib) c.lerp(rib, 0.55); c.multiplyScalar((i >= n ? 0.72 : 1) * (1 - 0.18 * u)); if (o.lc) o.lc(c, t, u); }, sway: o.sway ?? ((v) => 0) });
  }
  /** a real wing: lofted section, root chord [zLead, zTrail] at x0 to tip chord at x1, thickness and dihedral. paint(c, span 0..1, chord 0..1, top) */
  wing(o) {
    const N = o.n || 26, M = o.mm || 14, P = [], I = [], T = []; for (let i = 0; i <= N; i++) { const t = i / N, x = lerp(o.x0, o.x1, t), a = lerp(o.root[0], o.tip[0], t) + (o.bow || 0) * Math.sin(t * Math.PI), b = lerp(o.root[1], o.tip[1], t), e = t > 0.93 ? Math.sqrt(1 - ((t - 0.93) / 0.07) ** 2 * 0.86) : 1, th = lerp(o.th, o.th * (o.taper ?? 0.45), t) * e, mid = (a + b) / 2; for (let s = 0; s < 2; s++) for (let j = 0; j <= M; j++) { const v = j / M, z = mid + (lerp(a, b, v) - mid) * (0.55 + 0.45 * e), h = 1.9 * (Math.sqrt(v) * 0.62 - v * 0.62 + Math.sin(v * Math.PI) * 0.22) * th; P.push(x, (o.dih || 0) * t * t + (o.y || 0) + (s ? -h * 0.5 : h), z); T.push(t, v, s); } }
    const R = 2 * (M + 1); for (let i = 0; i < N; i++) for (let s = 0; s < 2; s++) for (let j = 0; j < M; j++) { const a = i * R + s * (M + 1) + j, b = a + R; if (s) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); }
    const c0 = N * R; for (let j = 0; j < M; j++) I.push(c0 + j, c0 + M + 1 + j, c0 + j + 1, c0 + j + 1, c0 + M + 1 + j, c0 + M + 2 + j);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n0 = g.attributes.normal, up = n0.getY(Math.floor(N / 2) * R + Math.floor(M / 2)); if (up < 0) turn(g); return this.add(g, { metal: 0.9, ...o, col: (c, v, t, i) => o.paint && o.paint(c, T[i * 3], T[i * 3 + 1], !T[i * 3 + 2]) });
  }
  /** n copies around Y */
  ring(n, fn, o = {}) { const base = o.a0 || 0; for (let i = 0; i < n; i++) { const a = base + (i / n) * TAU; const k0 = this.parts.length; fn(i, a); const m = new THREE.Matrix4().makeRotationY(a); for (let k = k0; k < this.parts.length; k++) { if (o.R) this.parts[k].translate(0, o.y || 0, o.R); else if (o.y) this.parts[k].translate(0, o.y, 0); this.parts[k].applyMatrix4(m); } } return this; }
  mirror(fn) { const k0 = this.parts.length; fn(1); const k1 = this.parts.length; for (let k = k0; k < k1; k++) { const g = this.parts[k].clone(); g.scale(-1, 1, 1); flip(g); this.parts.push(g); } return this; }
  group(fn, o = {}) { const k0 = this.parts.length; fn(); _m.compose(new THREE.Vector3(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), new THREE.Vector3(...(o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s))); const m = _m.clone(); for (let k = k0; k < this.parts.length; k++) this.parts[k].applyMatrix4(m); return this; }
  /** angry glowing eyes, looking down-screen (+z) and up at the camera */
  eyes(x, y, z, s = 0.2, c = 0xffe14a, o = {}) { return this.mirror(() => { this.ball(s, { seg: 10, c: 0x100804, p: [x, y, z], s: [1.25, 0.8, 1] }); this.ball(s * 0.8, { seg: 10, c, glow: o.glow ?? 1.6, p: [x, y + s * 0.3, z + s * 0.42], s: [1.1, 0.55, 0.8], r: [0, 0, -0.35] }); this.box(s * 2.4, s * 0.6, s * 1.1, { c: o.brow ?? 0x1c140c, p: [x * 0.94, y + s * 0.62, z + s * 0.15], r: [0.2, 0.25, 0.42] }); }); }
  gun(p, len = 0.8, rad = 0.12, o = {}) { if (this.barrel && !o.c) { this.barrel(this, p, len, rad); return this; } const g = o.c || 0x5b6066; this.cyl(rad * 1.5, rad * 1.5, len * 0.5, { c: g, metal: 1, p: [p[0], p[1], p[2]], r: [Math.PI / 2, 0, 0], seg: 10 }); this.cyl(rad, rad * 0.9, len, { c: 0x34383c, metal: 1, p: [p[0], p[1], p[2] + len * 0.55], r: [Math.PI / 2, 0, 0], seg: 10 }); this.cyl(rad * 1.35, rad * 1.35, len * 0.16, { c: 0x202326, metal: 1, p: [p[0], p[1], p[2] + len * 1.02], r: [Math.PI / 2, 0, 0], seg: 10 }); return this; }
  rivets(n, R, y, o = {}) { return this.ring(n, () => this.ball(o.s || 0.05, { seg: 6, c: 0x9aa0a4, metal: 1 }), { R, y }); }
  build(o = {}) { const g = mergeParts(this.parts); if (o.scale) g.scale(o.scale, o.scale, o.scale); if (!o.noao) bakeAO(g, o.ao ?? 1); g.computeBoundingSphere(); this.parts = []; return g; }
}
function smoothProfile(p, k) { if (p.length < 3 || k < 2) return p; const c = new THREE.CatmullRomCurve3(p.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal'); return c.getPoints(p.length * k).map((v) => [Math.max(0, v.x), v.y]); }
export function deform(g, fn) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); fn(_v, i); p.setXYZ(i, _v.x, _v.y, _v.z); } g.computeVertexNormals(); weldNormals(g); }
/** average normals of coincident vertices so lathe/sphere seams stay invisible after deformation */
export function weldNormals(g) { const p = g.attributes.position, n = g.attributes.normal, map = new Map(); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 800)},${Math.round(p.getY(i) * 800)},${Math.round(p.getZ(i) * 800)}`; const a = map.get(k); if (a) a.push(i); else map.set(k, [i]); } for (const a of map.values()) if (a.length > 1) { let x = 0, y = 0, z = 0; for (const i of a) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const l = Math.hypot(x, y, z) || 1; for (const i of a) n.setXYZ(i, x / l, y / l, z / l); } }
function flip(g) { if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } else { for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], s = at.itemSize, A = at.array; for (let i = 0; i < at.count; i += 3) for (let j = 0; j < s; j++) { const t = A[i * s + j]; A[i * s + j] = A[(i + 1) * s + j]; A[(i + 1) * s + j] = t; } } } }
function bevelBox(w, h, d, b) { const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position; const f = (v, s) => { const e = s / 2, q = Math.abs(v); return q > e - 1e-4 ? v : Math.sign(v) * (e - b); }; for (let i = 0; i < p.count; i++) { let x = f(p.getX(i), w), y = f(p.getY(i), h), z = f(p.getZ(i), d); const ex = Math.abs(x) > w / 2 - 1e-3, ey = Math.abs(y) > h / 2 - 1e-3, ez = Math.abs(z) > d / 2 - 1e-3, n = ex + ey + ez; if (n === 2) { const k = b * 0.3; if (ex) x -= Math.sign(x) * k; if (ey) y -= Math.sign(y) * k; if (ez) z -= Math.sign(z) * k; } if (n === 3) { const k = b * 0.45; x -= Math.sign(x) * k; y -= Math.sign(y) * k; z -= Math.sign(z) * k; } p.setXYZ(i, x, y, z); } g.computeVertexNormals(); weldNormals(g); return g; }
function mergeParts(parts) {
  let nv = 0, ni = 0; for (const g of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Cc = new Float32Array(nv * 3), A = new Float32Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
  for (const g of parts) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); Cc.set(g.attributes.color.array, v * 3); A.set(g.attributes.aux.array, v * 4); const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + v; else for (let i = 0; i < c; i++) I[k++] = i + v; v += c; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('aux', new THREE.BufferAttribute(A, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
/** Voxel-occupancy AO: cheap enough to run at load for every model. Multiplies vertex colour. */
export function bakeAO(g, k = 1) {
  g.computeBoundingBox(); const b = g.boundingBox, S = 26, sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z) || 1, h = m / S, nx = Math.ceil(sz.x / h) + 5, ny = Math.ceil(sz.y / h) + 5, nz = Math.ceil(sz.z / h) + 5; const occ = new Float32Array(nx * ny * nz), P = g.attributes.position, N = g.attributes.normal, Q = g.attributes.color, I = g.index.array; const id = (x, y, z) => x + nx * (y + ny * z);
  const put = (x, y, z) => { const a = Math.floor((x - b.min.x) / h) + 2, c = Math.floor((y - b.min.y) / h) + 2, d = Math.floor((z - b.min.z) / h) + 2; occ[id(a, c, d)] = 1; };
  for (let i = 0; i < I.length; i += 3) { const a = I[i], c = I[i + 1], d = I[i + 2]; const ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), bx = P.getX(c) - ax, by = P.getY(c) - ay, bz = P.getZ(c) - az, cx = P.getX(d) - ax, cy = P.getY(d) - ay, cz = P.getZ(d) - az, l = Math.max(Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz)), n = Math.min(8, Math.ceil(l / h)); for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const s = u / n || 0, t = w / n || 0; put(ax + bx * s + cx * t, ay + by * s + cy * t, az + bz * s + cz * t); } }
  const samp = (x, y, z) => { const a = Math.floor((x - b.min.x) / h) + 2, c = Math.floor((y - b.min.y) / h) + 2, d = Math.floor((z - b.min.z) / h) + 2; if (a < 0 || c < 0 || d < 0 || a >= nx || c >= ny || d >= nz) return 0; return occ[id(a, c, d)]; };
  const dirs = []; for (let i = 0; i < 14; i++) { const y = 1 - (2 * (i + 0.5)) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), X = N.getX(i), Y = N.getY(i), Z = N.getZ(i); let o = 0, w = 0; for (const [dx, dy, dz] of dirs) { const q = dx * X + dy * Y + dz * Z; if (q < 0.15) continue; w += q; let hit = 0; for (let s = 1.8; s < 8; s += 1.6) if (samp(x + (X * 0.7 + dx * s) * h, y + (Y * 0.7 + dy * s) * h, z + (Z * 0.7 + dz * s) * h)) { hit = 1 - s / 10; break; } o += hit * q; } const ao = clamp(1 - (o / (w || 1)) * 0.85 * k, 0.22, 1) * lerp(1, 0.82, sat(-Y) * k); Q.setXYZ(i, Q.getX(i) * ao, Q.getY(i) * ao, Q.getZ(i) * ao); }
}

/* ---------- shared material ---------- */
export const uni = { time: { value: 0 }, rim: { value: new THREE.Color(0.5, 0.6, 0.8) }, rimK: { value: 0.55 }, skinN: { value: null }, barkN: { value: null }, metalN: { value: null } };
export function plantMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.52, metalness: 0, envMapIntensity: o.env ?? 1, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }); m.userData.o = o; const tint = { value: new THREE.Color(o.tint ?? 0xffffff) }, add = { value: new THREE.Color(o.add ?? 0) }, addK = { value: o.addK ?? 0 }, glowK = { value: o.glowK ?? 1 }, ds = { value: o.ds ?? 1 }; Object.assign(m.userData, { tint, add, addK, glowK });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: uni.time, uRim: uni.rim, uRimK: o.rim ? { get value() { return uni.rimK.value * o.rim; } } : uni.rimK, tSkin: uni.skinN, tBark: uni.barkN, tMetal: uni.metalN, uTint: tint, uAdd: add, uAddK: addK, uGlowK: glowK, uDs: ds });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec3 vOP; varying vec3 vON; uniform float uTime;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvAux=aux; vOP=position*uDsV; vON=normal;\n${o.inst ? 'float ph=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.4;' : 'float ph=modelMatrix[3][0]*.3;'} transformed.xz += aux.w*vec2(sin(uTime*2.1+ph+position.y),cos(uTime*1.7+ph*1.3))*.12;`).replace('attribute vec4 aux;', 'attribute vec4 aux; uniform float uDsV;');
    s.uniforms.uDsV = { value: 0.42 * (o.ds ?? 1) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vAux; varying vec3 vOP; varying vec3 vON; uniform sampler2D tSkin,tBark,tMetal; uniform vec3 uRim,uTint,uAdd; uniform float uRimK,uAddK,uGlowK; vec3 gTri;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bw=pow(abs(normalize(vON)),vec3(4.)); bw/=dot(bw,vec3(1.));
        vec3 sx=mix(mix(texture2D(tSkin,vOP.zy).xyz,texture2D(tBark,vOP.zy).xyz,vAux.y),texture2D(tMetal,vOP.zy*.9).xyz,vAux.z);
        vec3 sy=mix(mix(texture2D(tSkin,vOP.xz).xyz,texture2D(tBark,vOP.xz).xyz,vAux.y),texture2D(tMetal,vOP.xz*.9).xyz,vAux.z);
        vec3 sz=mix(mix(texture2D(tSkin,vOP.xy).xyz,texture2D(tBark,vOP.xy).xyz,vAux.y),texture2D(tMetal,vOP.xy*.9).xyz,vAux.z);
        gTri=vec3(0.,sx.xy*2.-1.)*vec3(1.,1.,1.)*bw.x+vec3(sy.x*2.-1.,0.,sy.y*2.-1.)*bw.y+vec3(sz.xy*2.-1.,0.)*bw.z;
        float cav=sx.z*bw.x+sy.z*bw.y+sz.z*bw.z;${o.plain ? 'float pk=max(vAux.y,vAux.z); gTri*=pk; cav=mix(.68,cav,pk);' : ''} diffuseColor.rgb*=mix(.62+.62*cav,.8+.3*cav,vAux.z); diffuseColor.rgb*=uTint;${o.back ? 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.68)*vec3(1.02,1.01,1.03);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness*(1.15-.35*cav),.36+.25*(1.-cav),vAux.z); roughnessFactor=mix(roughnessFactor,.92,vAux.y);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=vAux.z*.6;`)
      .replace('#include <normal_fragment_maps>', `normal=normalize(normal+(viewMatrix*vec4(gTri,0.)).xyz*mix(.5,.9,vAux.y));`)
      .replace('#include <emissivemap_fragment>', `float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6); totalEmissiveRadiance+=vColor.rgb*vAux.x*uGlowK*2.2+uRim*fr*uRimK*(${o.back ? '.12' : '.7'}+diffuseColor.rgb); totalEmissiveRadiance+=uAdd*uAddK*(.45+.8*fr);${o.edge ? 'float eg=smoothstep(.45,.98,1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.)); totalEmissiveRadiance+=vec3(1.,.93,.8)*eg*'+o.edge.toFixed(2)+'*(.35+diffuseColor.rgb);' : ''}`);
  };
  m.customProgramCacheKey = () => 'plant' + (o.inst ? 1 : 0) + (o.back ? 1 : 0) + (o.edge || 0) + (o.plain ? 'p' : ''); return m;
}
