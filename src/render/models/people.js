// The people in the Beds, and the airship they live on.
import { TAU } from '../../core/math.js';
const H = Math.PI / 2, SKIN = [0xe8b890, 0x8a5636, 0xd8a070, 0x5e3a24, 0xf0c8a4, 0xc08a5c], HAIR = [0x3a2418, 0x14100e, 0x7a5230, 0xb0622c, 0xc8c4bc, 0xd8b060], CLOTH = [0x3f6a9a, 0xa84034, 0xd0a850, 0x4a7a5a, 0xe0d8c8, 0x74486a, 0x5a7884, 0xb87840], LEG = [0x3a4650, 0x5a4634, 0x2e3c38, 0x6a5c48, 0x28303c];
const mul = (c, k) => { const f = (q) => Math.min(255, Math.round(((c >> q) & 255) * k)) << q; return f(16) | f(8) | f(0); };
/** arms: [elbow, hand] for the figure's left (+x) and right (-x), shoulder at (±.19, 1.38, 0). Legs: [hip, knee, ankle]. */
const ARMS = {
  rest: [[[0.27, 1.13, -0.03], [0.25, 0.89, 0.08]], [[-0.27, 1.13, -0.02], [-0.24, 0.89, 0.07]]], hip: [[[0.4, 1.16, -0.06], [0.2, 1.0, 0.06]], [[-0.27, 1.13, 0], [-0.25, 0.9, 0.1]]],
  fold: [[[0.27, 1.14, 0.08], [-0.07, 1.16, 0.2]], [[-0.27, 1.14, 0.08], [0.08, 1.12, 0.22]]], shade: [[[0.33, 1.42, 0.17], [0.08, 1.64, 0.22]], [[-0.27, 1.13, 0], [-0.25, 0.9, 0.08]]],
  chest: [[[0.26, 1.14, 0.05], [0.03, 1.24, 0.18]], [[-0.26, 1.14, 0.05], [-0.04, 1.2, 0.19]]], point: [[[0.3, 1.36, 0.2], [0.34, 1.44, 0.46]], [[-0.27, 1.13, 0], [-0.25, 0.9, 0.08]]],
  wave: [[[0.4, 1.5, 0.02], [0.37, 1.78, 0.06]], [[-0.27, 1.13, 0], [-0.25, 0.9, 0.08]]], cheer: [[[0.36, 1.58, 0], [0.27, 1.86, 0.05]], [[-0.37, 1.56, 0.02], [-0.3, 1.84, 0.04]]], fist: [[[0.34, 1.52, 0.08], [0.25, 1.8, 0.1]], [[-0.38, 1.16, -0.05], [-0.2, 1.0, 0.08]]],
  hug: [[[0.27, 1.2, 0.2], [0.09, 1.24, 0.42]], [[-0.27, 1.14, 0.2], [-0.07, 1.1, 0.42]]], lap: [[[0.27, 1.12, 0.12], [0.13, 0.98, 0.36]], [[-0.27, 1.12, 0.12], [-0.13, 0.98, 0.36]]],
};
const POSE = { stand: ['rest', 'hip', 'fold', 'shade', 'chest', 'rest', 'point'], up: ['wave', 'cheer', 'fist', 'cheer', 'wave'], hug: ['hug'], sit: ['lap'] };
/** pose: stand | up (arms raised) | hug (arms forward) | sit. Feet at y=0, about 1.75 tall, facing +z. Number i picks build, face, clothes and bearing. */
export function person(k, i = 0, o = {}) {
  const skin = o.skin ?? SKIN[(i * 5 + 1 + (i >> 2)) % 6], woman = o.woman ?? (o.shirt == null && i % 2 === 1), kid = o.kid ?? (o.shirt == null && !o.buried && i % 9 === 6), old = i % 7 === 5 && o.hair == null, hair = o.hair ?? (old ? 0xc8c4bc : HAIR[[0, 1, 2, 3, 0, 5, 1, 2][(i * 3 + (i >> 3)) % 8]]), shirt = o.shirt ?? CLOTH[(i * 5 + 2) % 8], leg = o.leg ?? LEG[(i * 2) % 5], pose = o.pose || 'stand', lo = (o.seg || 8) < 8, sg = lo ? 6 : 10;
  const girth = o.shirt != null ? 1 : [1, 0.94, 1.16, 1.02, 0.9, 1.08][i % 6] * (woman ? 0.93 : 1), tall = (kid ? 0.7 : 1) * [1, 1.04, 0.95, 0.98, 1.05][(i * 3) % 5], sit = pose === 'sit', drop = sit ? 0.42 : 0, dress = woman && !sit && (i >> 1) % 3 !== 2, style = woman ? ['bob', 'bun', 'scarf', 'long'][(i >> 1) % 4] : kid ? 'short' : ['short', 'cap', 'short', 'bald', 'short'][(i >> 1) % 5];
  const arms = ARMS[POSE[pose][(i * 3 + (i >> 2)) % POSE[pose].length]], shift = pose === 'stand' && !o.buried ? (i % 3 - 1) * 0.035 : 0, turn = sit ? 0 : ((i * 7) % 5 - 2) * 0.16, nod = pose === 'up' ? -0.16 : pose === 'hug' ? 0.2 : ((i * 5) % 3 - 1) * 0.07, shoe = i % 3 ? 0x2a1c14 : 0x4a3020;
  k.group(() => {
    // legs
    if (!o.buried) for (const s of [1, -1]) {
      const fw = sit ? 0 : s * shift * 2.2, J = sit ? [[s * 0.1, 0.5, -0.02], [s * 0.13, 0.52, 0.4], [s * 0.13, 0.08, 0.42]] : [[s * 0.09 + shift, 0.9, 0], [s * 0.115 + shift * 0.5, 0.5, 0.03 + Math.max(0, fw)], [s * 0.12, 0.09, -0.01 + fw * 0.5]];
      if (dress) k.tube(J, (t) => 0.062 - t * 0.022, { c: mul(skin, 0.94), seg: sg, ls: 6 }); else k.tube(J, (t) => (0.092 - 0.03 * t) * girth, { c: leg, seg: sg, ls: 7 });
      k.ball(0.075, { c: shoe, seg: 8, p: [J[2][0] + s * 0.012, 0.05, J[2][2] + 0.06], s: [0.72, 0.62, 1.55] });
    }
    k.group(() => {
      const coat = !woman && i % 6 === 4 && !lo && o.shirt == null, dk = mul(shirt, 0.72);
      if (!dress) k.ball(0.165, { c: leg, seg: sg + 2, p: [0, 0.875, 0], s: [girth, 0.62, 0.74 * girth] });
      // body
      if (woman) k.lathe([[0.15, 0.84], [0.165, 0.94], [0.125, 1.08], [0.165, 1.26], [0.16, 1.36], [0.09, 1.44], [0.05, 1.47]], { c: shirt, seg: sg + 4, smooth: 2, s: [girth, 1, 0.68 * girth] }); else k.lathe([[0.15, 0.84], [0.16, 0.95], [0.165, 1.1], [0.195, 1.28], [0.175, 1.39], [0.09, 1.455], [0.05, 1.47]], { c: shirt, seg: sg + 4, smooth: 2, s: [girth, 1, 0.66 * girth] });
      if (dress) { k.lathe([[0.27, 0.45], [0.3, 0.46], [0.265, 0.62], [0.2, 0.88], [0.13, 1.07]], { c: shirt, c2: mul(shirt, 1.12), seg: 18, smooth: 2, s: [girth, 1, 0.82 * girth], def: (v) => { const a = Math.atan2(v.x, v.z), q = 1 + 0.07 * Math.sin(a * 7 + i) * Math.max(0, (0.95 - v.y) * 2); v.x *= q; v.z *= q; } }); if (!lo) k.lathe([[0.135, 1.05], [0.135, 1.09]], { c: mul(shirt, 0.5), seg: 14, s: [girth, 1, 0.7 * girth] }); }
      else if (!lo) { k.lathe([[0.168, 0.9], [0.17, 0.95]], { c: 0x2a1c12, seg: 14, s: [girth, 1, 0.7 * girth] }); if (!coat && i % 2 === 0) k.mirror(() => k.tube([[0.08, 0.95, 0.115 * girth], [0.095, 1.2, 0.135 * girth], [0.1, 1.38, 0.075], [0.09, 1.4, -0.06], [0.05, 1.1, -0.12 * girth]], 0.014, { c: 0x6a4424, seg: 4, ls: 10 })); }
      if (coat) { k.lathe([[0.2, 0.67], [0.225, 0.68], [0.195, 1.0], [0.208, 1.24], [0.19, 1.39], [0.1, 1.45]], { c: dk, seg: 18, smooth: 2, s: [girth, 1, 0.74 * girth] }); k.mirror(() => k.box(0.05, 0.3, 0.02, { c: mul(shirt, 0.55), p: [0.05, 1.25, 0.148 * girth], r: [-0.05, 0, 0.18], bev: 0.006 })); }
      else if (!lo) k.mirror(() => k.box(0.055, 0.03, 0.03, { c: 0xf0e8d8, p: [0.04, 1.44, 0.062], r: [0.3, 0.2, -0.5], bev: 0.006 }));
      // arms
      [1, -1].forEach((s, n) => { const [e, h] = arms[n], sh = [s * 0.175 * Math.min(1.08, girth), 1.365, 0], sl = coat ? dk : shirt, bare = woman || i % 3 === 0; k.ball(0.066, { c: sl, seg: sg, p: sh }); k.tube([sh, [(sh[0] + e[0]) / 2 + s * 0.012, (sh[1] + e[1]) / 2, (sh[2] + e[2]) / 2], e], (t) => 0.062 - t * 0.012, { c: sl, seg: sg, ls: 5 }); k.ball(0.05, { c: bare ? skin : sl, seg: sg, p: e }); k.tube([e, h], (t) => 0.047 - t * 0.014, { c: bare ? skin : sl, seg: sg, ls: 3 }); const d = [h[0] - e[0], h[1] - e[1], h[2] - e[2]], l = Math.hypot(...d) || 1; k.ball(0.043, { c: skin, seg: 7, p: [h[0] + (d[0] / l) * 0.03, h[1] + (d[1] / l) * 0.03, h[2] + (d[2] / l) * 0.03], s: [0.85, 1.2, 0.8] }); });
      // head
      k.group(() => {
        const q = kid ? 1.22 : 1; k.group(() => {
          k.cyl(0.048, 0.055, 0.14, { c: mul(skin, 0.9), p: [0, 0.0, -0.005], seg: sg }); k.ball(0.118, { c: skin, seg: sg + 4, p: [0, 0.165, 0], s: [0.9, 1.08, 1] }); k.ball(0.085, { c: skin, seg: sg, p: [0, 0.085, 0.022], s: [woman ? 0.88 : 1, 0.85, 1] });
          if (!lo) {
            k.mirror(() => { k.ball(0.018, { c: 0xf4efe4, seg: 6, p: [0.043, 0.168, 0.1], s: [1.25, 0.8, 0.6] }); k.ball(0.0115, { c: 0x22160e, seg: 6, p: [0.042, 0.167, 0.111] }); k.box(0.05, 0.011, 0.016, { c: old ? 0xb0aca4 : mul(hair, 0.8), p: [0.044, 0.2, 0.106], r: [0, 0.25, pose === 'up' ? 0.12 : -0.1], bev: 0.002 }); k.ball(0.026, { c: mul(skin, 0.94), seg: 6, p: [0.106, 0.15, -0.002], s: [0.5, 1.1, 0.8] }); k.ball(0.03, { c: mul(skin, 1.05), seg: 6, p: [0.05, 0.125, 0.082], s: [1, 0.8, 0.6] }); });
            k.ball(0.019, { c: mul(skin, 0.96), seg: 6, p: [0, 0.14, 0.118], s: [0.85, 1.25, 1] }); k.box(pose === 'up' ? 0.05 : 0.042, pose === 'up' ? 0.018 : 0.009, 0.012, { c: woman ? 0xa83a34 : 0x7a3a30, p: [0, 0.086, 0.101], bev: 0.003 }); if (!woman && old) k.ball(0.075, { c: 0xc8c4bc, seg: 8, p: [0, 0.06, 0.05], s: [0.95, 0.75, 0.8], bark: 0.4 });
          }
          const cap = (s = 1, y = 0.195, z = -0.022) => k.ball(0.126 * s, { c: hair, seg: sg + 2, p: [0, y, z], s: [0.95, 0.95, 1], bark: 0.5 }); const st = o.hat ? 'short' : style;
          if (st === 'bald') k.lathe([[0.112, 0.1], [0.12, 0.17], [0.1, 0.2]], { c: hair, seg: 14, p: [0, 0, -0.022], bark: 0.5 }); else if (st === 'cap') { cap(0.98); k.lathe([[0.14, 0.215], [0.15, 0.245], [0.11, 0.3], [0, 0.312]], { c: mul(leg, 1.25), seg: 14, smooth: 2, p: [0, 0, -0.01] }); k.ball(0.075, { c: mul(leg, 1.05), seg: 8, p: [0, 0.226, 0.115], s: [1.15, 0.18, 0.85] }); }
          else if (st === 'scarf') { const c = CLOTH[(i * 3 + 1) % 8]; k.ball(0.137, { c, seg: 14, p: [0, 0.19, -0.022], s: [0.96, 1, 1] }); k.ball(0.04, { c, seg: 7, p: [0, 0.12, -0.14], s: [1.3, 1, 1] }); k.leaf(0.17, 0.12, { c, c2: mul(c, 0.8), p: [0, 0.11, -0.14], r: [-0.9, Math.PI, 0], norib: 1, ls: 3, ws: 2 }); k.ball(0.06, { c: hair, seg: 8, p: [0, 0.235, 0.075], s: [1.5, 0.5, 0.6] }); }
          else { cap(1); if (st === 'short') k.ball(0.07, { c: hair, seg: 8, p: [0.025, 0.268, 0.045], s: [1.35, 0.5, 0.9], bark: 0.5 }); else { k.ball(0.07, { c: hair, seg: 8, p: [-0.02, 0.265, 0.05], s: [1.5, 0.5, 0.8], bark: 0.5 }); if (st === 'bob' || st === 'long') k.lathe([[0.1, st === 'bob' ? 0.06 : -0.06], [0.128, 0.09], [0.128, 0.2]], { c: hair, seg: 14, smooth: 2, p: [0, 0, -0.035], s: [0.98, 1, 0.92], bark: 0.6, def: (v) => { if (v.z > 0.03) v.z = 0.03; } }); if (st === 'bun') k.ball(0.062, { c: hair, seg: 9, p: [0, 0.25, -0.125], bark: 0.5 }); } }
          if (o.hat) { k.lathe([[0.27, 0.225], [0.2, 0.238], [0.128, 0.245], [0.122, 0.35], [0.06, 0.368], [0, 0.355]], { c: o.hat, seg: 20, p: [0, 0, -0.01], def: (v) => { if (Math.hypot(v.x, v.z) > 0.18) v.y += Math.abs(v.x) * 0.12 - 0.02; } }); k.lathe([[0.129, 0.247], [0.127, 0.272]], { c: 0x3a2418, seg: 16, p: [0, 0, -0.01] }); }
        }, { s: q });
      }, { p: [0, 1.47, 0], r: [nod, turn, shift * 1.6] });
    }, { p: [shift * 0.6, -drop, 0], r: [sit ? 0.06 : 0, 0, -shift * 0.7] });
  }, { p: o.p || [0, 0, 0], r: o.r || [0, 0, 0], s: (o.s || 1) * tall });
}
/** the airship Scarecrow: nose toward -z, about 40 long */
export function buildAirship(k) {
  const env = 0xe0d2ac, red = 0xb83a22, dk = 0x3c4448, wood = 0x7a5a38;
  k.lathe([[0, -20], [1.5, -19.2], [3.6, -16.5], [5.2, -11.5], [5.9, -4], [5.8, 4], [4.8, 11], [3.0, 16.5], [1.1, 19.6], [0, 20.2]], { c: env, r: [H, 0, 0], seg: 48, hs: 6, col: (c, v) => { const a = Math.atan2(v.x, v.z), y = v.y; const p = Math.sin(a * 5 + Math.floor(y / 4) * 2.1) * Math.sin(y * 1.1 + Math.floor(a * 3)); if (y < -14.5) c.setHex(red); else if (Math.abs(y - 6.5) < 1.1) c.setHex(red); else if (p > 0.82) c.setHex(0xa8885a); else if (p < -0.86) c.setHex(0x8a9a88); }, def: (v) => { const a = Math.atan2(v.x, v.z), q = 1 + 0.012 * Math.cos(a * 16); v.x *= q; v.z *= q; } });
  for (const z of [-14, -9, -3.5, 2, 9.5, 14]) { const R = z < -12 ? 4.75 : z < -6 ? 5.62 : z < 6 ? 5.98 : z < 12 ? 5.2 : 3.95; k.torus(R, 0.07, { c: 0x8a7448, p: [0, 0, z] }); }
  for (let i = 0; i < 4; i++) { const a = i * H + H / 2; k.group(() => { k.box(0.28, 5.4, 5.2, { c: i % 2 ? env : red, p: [0, 4.4, 15.2], r: [-0.25, 0, 0] }); k.box(0.2, 4.4, 1.6, { c: dk, p: [0, 4.6, 18.4], r: [-0.12, 0, 0] }); }, { r: [0, 0, a] }); }
  // gondola and hangar
  k.box(2.7, 1.7, 13, { c: wood, bark: 0.4, p: [0, -6.9, -2.5], bev: 0.35 }); k.box(2.9, 0.25, 13.4, { c: red, p: [0, -6.1, -2.5] }); k.mirror(() => { for (let i = 0; i < 9; i++) k.box(0.1, 0.55, 0.8, { c: 0xffd890, glow: 0.9, p: [1.36, -6.75, -7.6 + i * 1.3] }); for (let i = 0; i < 5; i++) k.cyl(0.05, 0.05, 1.8, { c: dk, metal: 1, p: [1.2, -5.5, -7 + i * 2.6], r: [0, 0, -0.35] }); });
  k.mirror(() => { for (const z of [-7, 5]) { k.cyl(0.12, 0.12, 2.6, { c: dk, metal: 1, r: [0, 0, H], p: [6.6, -2.4, z] }); k.lathe([[0.2, -1.4], [0.62, -0.8], [0.62, 0.8], [0.25, 1.5]], { c: dk, metal: 1, r: [H, 0, 0], p: [7.8, -2.4, z] }); k.torus(1.5, 0.05, { c: 0xc8c0a0, p: [7.8, -2.4, z + 1.5] }); for (let i = 0; i < 3; i++) k.box(0.22, 2.8, 0.06, { c: 0xc8a868, p: [7.8, -2.4, z + 1.5], r: [0, 0, (i * TAU) / 6] }); } });
  // the trapeze the plane hooks on to
  k.mirror(() => k.tube([[0.9, -7.6, 1.5], [0.7, -9.2, 1.5], [0.7, -10.2, 1.5]], 0.09, { c: dk, metal: 1 })); k.cyl(0.1, 0.1, 1.6, { c: 0xe0b020, metal: 1, r: [0, 0, H], p: [0, -10.2, 1.5] });
  // figurehead: the scarecrow himself
  k.group(() => { k.box(7.5, 0.3, 0.3, { c: wood, bark: 1 }); k.box(0.34, 4.6, 0.34, { c: wood, bark: 1, p: [0, -0.8, 0] }); k.box(1.9, 2.0, 0.9, { c: 0x3060a0, p: [0, -0.7, 0], bev: 0.3 }); k.box(1.95, 0.7, 0.95, { c: 0xa03828, p: [0, -1.8, 0], bev: 0.2 }); k.mirror(() => { k.tube([[0.9, 0, 0], [2.2, 0.05, 0], [3.3, 0, 0]], 0.42, { c: 0x3060a0 }); k.ring(7, () => k.leaf(0.9, 0.14, { c: 0xe8c868, r: [0, 0, 0] }), {}); k.parts.splice(-7).forEach((g, i) => { g.rotateX((i - 3) * 0.2); g.rotateY(H); g.translate(3.3, 0, 0); k.parts.push(g); }); }); k.ball(0.85, { c: 0xd8b880, p: [0, 1.15, 0], bark: 0.6 }); k.mirror(() => k.ball(0.13, { c: 0x1a1410, p: [0.3, 1.3, -0.75] })); k.lathe([[1.7, 0], [0.95, 0.12], [0.75, 1.2], [0, 1.35]], { c: 0x6a4a2c, p: [0, 1.75, 0], bark: 0.6 }); }, { p: [0, 1.2, -20.2], r: [0.25, 0, 0], s: 1.0 });
}

/** the Second Helping: forty feet of trawler, bow toward -z */
export function trawler(k) {
  const hull = 0x3f9ab0, w = 0xfff2d8; k.box(1.9, 1.0, 5.6, { c: hull, glow: 0.22, p: [0, 0.1, 0], bark: 0.3, bev: 0.2, def: (v) => { const q = v.z < 0 ? 1 - Math.pow(-v.z / 2.9, 2.4) * 0.92 : 1 - (v.z / 2.9) * 0.16; v.x *= q * (v.y < 0 ? 0.7 : 1); if (v.z < -1.6 && v.y > 0) v.y += (-v.z - 1.6) * 0.32; } }); k.box(1.6, 0.08, 4.9, { def: (v) => { if (v.z < -0.6) v.x *= 1 - Math.pow((-v.z - 0.6) / 2.1, 2) * 0.72; }, c: 0xd8a868, glow: 0.18, bark: 0.8, p: [0, 0.64, 0.1] }); k.tube([[-0.88, 0.75, 0.6], [-0.7, 0.85, -1.2], [-0.3, 1.15, -2.2], [0, 1.25, -2.6], [0.3, 1.15, -2.2], [0.7, 0.85, -1.2], [0.88, 0.75, 0.6]], 0.05, { c: 0xfff2d8, glow: 0.3, seg: 6, ls: 22 }); k.box(1.92, 0.1, 5.4, { c: 0xb83a22, p: [0, -0.28, 0], def: (v) => { if (v.z < 0) v.x *= 1 - Math.pow(-v.z / 2.8, 2.4) * 0.9; } });
  k.box(1.05, 0.95, 1.2, { c: w, glow: 0.3, p: [0, 1.1, 0.9], bev: 0.08 }); k.box(1.2, 0.1, 1.4, { c: 0xe04a2a, glow: 0.3, p: [0, 1.62, 0.9] }); for (const x of [-0.3, 0, 0.3]) k.box(0.22, 0.26, 0.04, { c: 0xffd890, glow: 0.8, p: [x, 1.24, 0.28] }); k.cyl(0.2, 0.17, 0.8, { c: 0x2a2a28, p: [0.1, 2.0, 1.25], seg: 10 }); k.cyl(0.05, 0.04, 2.4, { c: 0x7a5a38, p: [0, 1.7, -0.5], seg: 6 }); k.tube([[0, 2.7, -0.5], [0.7, 1.9, -1.4]], 0.03, { c: 0x3a3430, seg: 4, ls: 2 });
  k.gun([0, 0.95, -1.7], 0.01, 0.12); k.cyl(0.1, 0.08, 1.3, { c: 0x3a4044, metal: 1, r: [H, 0, 0], p: [0, 1.05, -2.0], seg: 8 }); k.cyl(0.3, 0.34, 0.3, { c: 0x4a5458, metal: 1, p: [0, 0.75, -1.5], seg: 10 }); for (let i = 0; i < 4; i++) k.cyl(0.17, 0.17, 0.36, { c: [0xc8a040, 0x8a5a34, 0x5a7a4a, 0xb84a34][i], p: [-0.5 + (i % 2) * 0.36, 0.82, 1.9 + (i >> 1) * 0.36], seg: 8 });
  person(k, 2, { p: [0.5, 0.66, -0.5], s: 0.62, r: [0, Math.PI, 0], seg: 6, pose: 'up' }); person(k, 7, { p: [-0.5, 0.66, -0.9], s: 0.62, r: [0, 2.6, 0], seg: 6 }); person(k, 4, { p: [0.45, 0.66, 2.0], s: 0.62, r: [0, 2.9, 0], seg: 6, pose: 'up' });
}
/** a Farm Bureau crop duster, nose toward -z */
export function biplane(k, i = 0) {
  const c = [0xf0b428, 0xd8482c, 0x3a8a9a, 0xe8dcc0, 0x7a9a3a][i % 5], c2 = 0xf4ead0; k.lathe([[0, -1.55], [0.3, -1.4], [0.36, -0.7], [0.3, 0.4], [0.12, 1.6], [0, 1.7]], { c, r: [-H, 0, 0], s: [1, 1, 1], seg: 14, smooth: 2, metal: 0.3 }); for (const y of [-0.22, 0.42]) { k.box(4.0, 0.08, 0.72, { c, p: [0, y, -0.62 + (y > 0 ? -0.12 : 0.1)], bev: 0.03 }); k.mirror(() => k.box(0.5, 0.09, 0.73, { c: c2, p: [1.62, y, -0.62 + (y > 0 ? -0.12 : 0.1)] })); } k.mirror(() => { for (const x of [0.6, 1.5]) k.cyl(0.03, 0.03, 0.66, { c: 0x5a4430, p: [x, 0.1, -0.6], seg: 5 }); k.ball(0.15, { c: 0x201c1a, p: [0.42, -0.5, -0.85], s: [0.4, 1, 1] }); });
  k.box(1.5, 0.06, 0.45, { c, p: [0, 0.06, 1.45] }); k.box(0.07, 0.62, 0.45, { c: c2, p: [0, 0.34, 1.5] }); k.cyl(0.3, 0.3, 0.16, { c: 0x6a7074, metal: 1, r: [H, 0, 0], p: [0, 0, -1.5], seg: 12 }); k.cyl(0.95, 0.95, 0.02, { c: 0xd8d0b8, r: [H, 0, 0], p: [0, 0, -1.64], seg: 18 }); k.ball(0.17, { c: 0xc89468, p: [0, 0.42, 0.18] }); k.ball(0.18, { c: 0x5a3a22, p: [0, 0.47, 0.2], s: [1, 0.85, 1] });
}
