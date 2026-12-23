// Carved-toy people, and the airship they live on.
import { TAU } from '../../core/math.js';
const H = Math.PI / 2, SKIN = [0xe8b890, 0x8a5636, 0xd8a070, 0x5e3a24, 0xf0c8a4], HAIR = [0x3a2418, 0x14100e, 0x7a5230, 0xb0622c, 0xc8c4bc], CLOTH = [0x3f6a9a, 0xb84a3a, 0xd8b860, 0x4a7a5a, 0xe0d8c8, 0x7a4a6a], LEG = [0x34404a, 0x5a4634, 0x2c3a34];
/** pose: stand | up (arms raised) | hug (arms forward) | sit. Feet at y=0, about 1.75 tall, facing +z. */
export function person(k, i = 0, o = {}) {
  const skin = o.skin ?? SKIN[i % 5], hair = o.hair ?? HAIR[(i * 3 + 1) % 5], shirt = o.shirt ?? CLOTH[(i * 5) % 6], leg = o.leg ?? LEG[i % 3], pose = o.pose || 'stand', seg = o.seg || 8, sit = pose === 'sit' ? 0.42 : 0;
  k.group(() => {
    k.mirror(() => {
      if (o.buried) { /* planted to the knee */ } else if (sit) { k.tube([[0.11, 0.42, 0], [0.13, 0.42, 0.38], [0.13, 0.05, 0.42]], 0.085, { c: leg, seg }); k.box(0.13, 0.09, 0.24, { c: 0x2a1c14, p: [0.13, 0.04, 0.48] }); } else { k.cyl(0.085, 0.075, 0.78, { c: leg, p: [0.11, 0.42, 0], seg }); k.box(0.13, 0.09, 0.24, { c: 0x2a1c14, p: [0.11, 0.045, 0.04] }); }
      const A = { stand: [[0.2, 1.24, 0], [0.29, 1.0, 0.02], [0.28, 0.76, 0.06]], up: [[0.2, 1.24, 0], [0.38, 1.45, 0.02], [0.34, 1.78, 0.04]], hug: [[0.2, 1.24, 0], [0.27, 1.08, 0.14], [0.12, 1.08, 0.34]], sit: [[0.2, 0.86, 0], [0.27, 0.66, 0.1], [0.16, 0.56, 0.3]] }[pose];
      k.tube(A, 0.06, { c: shirt, seg: 6, ls: 5 }); k.ball(0.07, { c: skin, seg: 6, p: A[2] });
    });
    const y = -sit; k.lathe([[0.17, 0.74], [0.2, 0.9], [0.23, 1.14], [0.16, 1.29], [0.07, 1.34]], { c: shirt, seg: seg + 4, s: [1, 1, 0.72], p: [0, y, 0] }); k.box(0.36, 0.06, 0.26, { c: 0x2a1c14, p: [0, 0.78 + y, 0] });
    k.ball(0.15, { c: skin, seg: 10, p: [0, 1.5 + y, 0.01], s: [0.92, 1.1, 0.96] }); k.mirror(() => { k.ball(0.034, { c: 0xfffaf0, seg: 6, p: [0.055, 1.525 + y, 0.135] }); k.ball(0.021, { c: 0x1c120c, seg: 6, p: [0.054, 1.523 + y, 0.16] }); k.box(0.062, 0.014, 0.02, { c: hair, p: [0.056, 1.572 + y, 0.147], r: [0, 0, -0.12], bev: 0.002 }); k.ball(0.035, { c: skin, seg: 6, p: [0.142, 1.5 + y, 0.0] }); }); k.ball(0.028, { c: skin, seg: 6, p: [0, 1.485 + y, 0.158], s: [0.8, 1.1, 1.2] }); k.box(0.07, 0.016, 0.02, { c: 0x8a3a30, p: [0, 1.428 + y, 0.138], bev: 0.002 }); k.ball(0.165, { c: hair, seg: 10, p: [0, 1.55 + y, -0.035], s: [0.96, 1, 0.92], bark: 0.4 }); if (o.hat) { k.cyl(0.27, 0.27, 0.03, { c: o.hat, p: [0, 1.62 + y, 0], seg: 14 }); k.cyl(0.14, 0.16, 0.13, { c: o.hat, p: [0, 1.69 + y, 0], seg: 12 }); }
  }, { p: o.p || [0, 0, 0], r: o.r || [0, 0, 0], s: o.s || 1 });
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
