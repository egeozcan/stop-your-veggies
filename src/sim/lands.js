// Landmarks: one or two unmistakable places in every level. Shared, because ground units keep clear of them.
/** level id -> [kind, scroll seconds, side x, clear radius, {y, ry, k, wet}] */
const LAND = {
  '1-1': [['elevator', 30, 11, 6], ['watertower', 78, -10, 4]], '1-2': [['drivein', 26, -11, 6.5], ['elevator', 82, 11, 6]], '1-3': [['ferris', 24, 11, 6], ['bigtop', 70, -11, 6]],
  '2-1': [['sawmill', 28, -10, 6], ['totem', 80, 10, 4]], '2-2': [['trestle', 22, 0, 9], ['chalet', 66, 11, 6]], '2-3': [['bunyan', 26, 10, 5.5], ['hollow', 78, -10, 6]],
  '3-1': [['motel', 24, 9, 7], ['mesaface', 74, -11, 6]], '3-2': [['shottower', 28, -9, 5], ['dish', 76, 10, 6]], '3-3': [['bomber', 24, 8, 8], ['pumpjack', 66, -10, 5]],
  '4-1': [['riverboat', 26, 8, 7, { wet: 1 }], ['still', 76, -10, 5]], '4-2': [['rig', 24, -9, 7, { wet: 1 }], ['lighthouse', 74, 10, 4, { wet: 1 }]], '4-3': [['steeple', 26, 8, 6, { wet: 1 }], ['riverboat', 78, -9, 7, { wet: 1 }]],
  '5-1': [['liberty', 26, 9, 7], ['subway', 74, -8, 6]], '5-2': [['marquee', 22, -9, 6], ['subway', 72, 8, 6]], '5-3': [['ballpark', 26, 0, 13], ['deco', 82, 10, 5]],
  '6-1': [['palace', 24, 0, 13], ['carousel', 78, 9, 5]], '6-2': [['orangery', 24, 10, 7], ['carousel', 78, -10, 5]], '6-3': [['arch', 26, 0, 8], ['lattice', 80, 10, 6]],
  '7-1': [['watertower', 22, 9, 4], ['schoolbus', 74, -9, 5]], '7-2': [['farmhouse', 16, 9, 6], ['schoolbus', 52, -9, 5]], '7-3': [['shed', 16, 8, 4.5]],
  s1: [['saucer', 26, 9, 6]], s2: [['carousel', 24, 9, 5], ['chalet', 52, -10, 6]], s3: [['galleon', 24, 9, 6, { wet: 1 }], ['tiki', 60, -10, 5]],
};
const spot = (T, s0, x0, r, wet) => { // nearest reasonably level ground (or open water)
  let best = null; const m = Math.sign(x0) || 0;
  for (let i = 0; i < 13; i++) for (let j = 0; j < 4; j++) { const s = s0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4, x = x0 + m * j * 1.2; let lo = 1e9, hi = -1e9; for (let a = 0; a < 7; a++) { const h = T.sample(x + (a ? Math.cos(a) * r * 0.65 : 0), s + (a ? Math.sin(a) * r * 0.65 : 0), {}).h; lo = Math.min(lo, h); hi = Math.max(hi, h); } const c = (wet ? Math.max(0, hi - T.waterY + 0.5) * 3 : hi - lo + Math.max(0, T.waterY + 0.3 - lo) * 4) + i * 0.06 + j * 0.05; if (!best || c < best.c) best = { c, s, x, h: wet ? T.waterY : lo + (hi - lo) * 0.3 }; }
  return best;
};
export function landmarks(level, T) { return (LAND[level.id] || []).map(([k, t, x, r, o = {}]) => { const p = spot(T, 34 + t * (level.speed || 6), x, r, o.wet && T.waterY > -900); return { k, x: p.x, s: p.s, h: Math.max(p.h, T.waterY), r, ry: x > 0 ? -0.16 : x < 0 ? 0.16 : 0 }; }); }
