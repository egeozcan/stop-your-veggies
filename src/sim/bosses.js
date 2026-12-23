// Boss definitions. Each phase has a looping generator script: yield seconds between beats.
import { TAU, lerp } from '../core/math.js';
const D = -Math.PI / 2;
const aimP = (b, S, ox = 0, oy = 0) => S.aim(b.x + ox, b.y + oy);
function* roam(b, S, secs, amp = 0.8, every = 1.4) { const n = Math.ceil(secs / every); for (let i = 0; i < n; i++) { b.tx = S.r.range(-amp, amp) * S.view.hw; yield every; } }
/** rows of bullets marching down with a moving gap */
function* march(b, S, k, rows, gapW, spd, dt) { const hw = S.view.hw; let g = S.r.range(-0.5, 0.5) * hw; for (let r = 0; r < rows; r++) { g += S.r.range(-3.2, 3.2); g = Math.max(-hw + 3, Math.min(hw - 3, g)); for (let x = -hw + 0.6; x < hw; x += 1.55) if (Math.abs(x - g) > gapW) S.bullet(k, x, S.view.top + 1, D, spd); S.sfx('eshoot'); yield dt; } }
function* spiral(b, S, k, arms, n, dt, step, spd, ox = 0, oy = 0) { let a = S.r() * TAU; for (let i = 0; i < n; i++) { a += step; S.ring(k, b.x + ox, b.y + oy, arms, spd, a); if (i % 4 === 0) S.sfx('eshoot', b.x); yield dt; } }
/** Strobilus: shut (armoured, soaking) then open (soft, and handing it all back) */
function* scales(b, S, shut, open) {
  b.shut = 1; b.soak = 0; b.anim.open = 0; S.sfx('clang'); b.tx = S.r.range(-0.6, 0.6) * S.view.hw; yield* spiral(b, S, 'chip', 3, Math.round(shut / 0.12), 0.12, 0.23, 7.5);
  b.shut = 0; b.anim.open = 1; S.sfx('roar'); const n = 14 + Math.min(14, Math.round((b.soak / b.max) * 600)); S.ring('chip', b.x, b.y, n, 9, S.r() * 6); yield 0.3; S.ring('chip', b.x, b.y, n, 6.5, S.r() * 6);
  for (let t = 0; t < open; t += 0.55) { S.fan('sap', b.x, b.y, aimP(b, S), 3, 0.42, 10.5); S.sfx('eshoot'); yield 0.55; }
}
/** Century Plant: a bud on a stalk, against the clock */
function* bloom(b, S, secs, heat) {
  b.tx = S.r.range(-0.6, 0.6) * S.view.hw; const q = S.addPart(b, b.def.parts[0], true); q.scale = 0.4; b.anim.bloom = 0; let t = 0; S.sfx('warn');
  while (t < secs && !q.dead) { q.scale = 0.4 + 0.9 * (t / secs); q.r = 1.54 * (0.55 + 0.6 * (t / secs)); if (Math.floor(t / 0.3) % 4 === 1) { S.fan('needle', b.x, b.y, aimP(b, S), 3 + heat * 2, 1.3, 8.5, { hom: 1.6, homT: 1 }); S.sfx('eshoot'); } t += 0.3; yield 0.3; }
  if (q.dead) { S.emit('say2', { text: 'Bud down. It is reeling.' }); b.stun = 2.2; yield 1.2; return; }
  q.dead = true; S.emit('kill', { e: q }); b.anim.bloom = 1; S.sfx('roar'); S.shake = 1; for (let i = 0; i < 4 + heat * 2; i++) { S.ring('needle', b.x, b.y, 20 + heat * 3, 7.5, i * 0.11); S.sfx('eshoot'); yield 0.42; } b.anim.bloom = 0; yield 1.4;
}
/** sets every other column of the field alight, then the ones between: read the glow and change lanes */
function* furrows(b, S, k, n) { const w = (S.view.hw * 2) / n, o = S.r() < 0.5 ? 0 : 1; for (let r = 0; r < 2; r++) { S.sfx('warn'); for (let i = (o + r) % 2; i < n; i += 2) S.laser({ sx: -S.view.hw + w * (i + 0.5), sy: S.view.top + 3, def: { army: 'veg' }, frozen: 0 }, { a: D, w: w * 0.8, warn: 1.15, dur: 0.7, dmg: 18, len: 60 }); S.fan('juice', b.x, b.y, S.aim(b.x, b.y), 3, 0.5, 8); yield 1.7; } }
const alive = (b, k) => b.parts.find((q) => q.k === k && !q.dead);
const say = (S, who, text) => S.emit('say', { who, text });

export const BOSSES = {
  /* ---- World 1 ---- */
  jack: { name: 'JACK', title: 'Pumpkin Siege Tank', who: 'cob', army: 'veg', secs: 32, hp: 1450, r: 3, mv: 'charge', holdY: 0.52, score: 3000, drop: { scrap: 45, caps: 14, uranium: 2 },
    phases: [
      { until: 0.55, *script(b, S) { b.tx = S.r.range(-0.7, 0.7) * S.view.hw; b.anim.mouth = 0.3; for (let i = 0; i < 3; i++) { S.fan('flame', b.x, b.y - 1.5, aimP(b, S), 5, 0.7, 9); S.sfx('eshoot'); yield 0.45; } yield 0.5; for (let i = 0; i < 2; i++) { S.bullet('big', b.x + (i ? 2 : -2), b.y - 1, D + (i ? 0.35 : -0.35), 6, { fuse: { t: 1.3, n: 10, k: 'juice', spd: 7 } }); yield 0.35; } yield 0.9; } },
      { until: 0, say: ['jack', 'CANDLE. LIT.'], *script(b, S) { b.anim.mouth = 1; b.tx = S.p.x; yield 0.7; for (let i = 0; i < 22; i++) { S.bullet('flame', b.x, b.y - 2, D + Math.sin(i * 0.42) * 0.85, 11); if (i % 3 === 0) S.bullet('flame', b.x, b.y - 2, D - Math.sin(i * 0.42) * 0.85, 9); yield 0.075; } b.anim.mouth = 0.3; yield 0.4; S.ring('juice', b.x, b.y, 20, 7); yield 0.5; S.ring('juice', b.x, b.y, 20, 7, 0.16); yield 0.7; } },
    ] },
  cob: { name: 'MARSHAL COB', title: 'Supreme Commander, Vegetable Front', who: 'cob', army: 'veg', secs: 55, hp: 2600, r: 2.7, mv: 'edges', holdY: 0.55, score: 8000, drop: { scrap: 90, caps: 35, uranium: 6 },
    parts: [{ k: 'huskL', x: -2.6, y: -0.2, r: 1.7, hp: 420, drop: { scrap: 8, caps: 5 } }, { k: 'huskR', x: 2.6, y: -0.2, r: 1.7, hp: 420, drop: { scrap: 8, caps: 5 } }],
    phases: [
      { until: 0.72, shielded: ['huskL', 'huskR'], *script(b, S) { for (const s of [-1, 1]) if (alive(b, s < 0 ? 'huskL' : 'huskR')) { b.tx = s * S.view.hw * 0.4; for (let i = 0; i < 3; i++) { S.fan('pea', b.x + s * 2.6, b.y - 1.5, aimP(b, S, s * 2.6), 4, 0.5, 9.5); S.sfx('eshoot'); yield 0.4; } } yield* march(b, S, 'kernel', 3, 3, 7, 0.8); for (let i = 0; i < 4; i++) S.spawn('carrot', { x: (i - 1.5) * 5, y: S.view.top + 2 + i, free: true }); yield 1.6; } },
      { until: 0.34, say: ['cob', 'You have SHUCKED a superior officer!'], *script(b, S) { yield* furrows(b, S, 'flame', 6); b.tx = S.r.range(-0.6, 0.6) * S.view.hw; for (let i = 0; i < 26; i++) { S.bullet('kernel', b.x + Math.sin(i) * 1.2, b.y - 2, D + S.r.range(-0.6, 0.6), S.r.range(9, 13)); if (i % 3 === 0) S.sfx('eshoot'); yield 0.06; } for (let i = 0; i < 4; i++) { S.bullet('popcorn', b.x, b.y - 1, D + (i - 1.5) * 0.5, 8, { drag: 0.6, fuse: { t: 1.1 + i * 0.16, n: 9, k: 'kernel', spd: 6.5 } }); yield 0.22; } yield 1.1; } },
      { until: 0, say: ['cob', 'The heat... I can feel myself... ADVANCING!'], *script(b, S) { b.anim.hot = 1; b.tx = 0; yield* spiral(b, S, 'kernel', 4, 30, 0.1, 0.17, 7.5); for (let i = 0; i < 3; i++) { b.tx = S.p.x; S.ring('popcorn', b.x, b.y, 7, 5.5, S.r() * 6, { drag: 0.5, fuse: { t: 1.2, n: 7, k: 'kernel', spd: 6.5 } }); S.sfx('pop'); yield 0.8; } yield* march(b, S, 'kernel', 4, 2.7, 8, 0.65); yield 0.4; } },
    ] },
  /* ---- World 2 ---- */
  cone: { name: 'STROBILUS', title: 'Pinecone Dreadnought', who: 'oak', army: 'wood', secs: 40, hp: 1900, r: 2.7, mv: 'orbit', holdY: 0.5, score: 3500, drop: { scrap: 50, resin: 26, uranium: 3 },
    // scales: shut, it shrugs off everything and saves it up; open, it gives it back and can be hurt
    phases: [
      { until: 0.5, *script(b, S) { yield* scales(b, S, 2.4, 3.6); } },
      { until: 0, say: ['', 'STROBILUS opens every scale.'], *script(b, S) { yield* scales(b, S, 2, 3.2); b.tx = S.r.range(-0.7, 0.7) * S.view.hw; for (let i = 0; i < 3; i++) { S.spawn('log', { x: S.p.x + (i - 1) * 6, free: true }); yield 0.5; } } },
    ] },
  oak: { name: 'THE OLD GROWTH', title: 'Eleven Hundred Rings', who: 'oak', army: 'wood', secs: 70, hp: 3300, r: 3.3, holdY: 0.62, spd: 2, score: 9000, drop: { scrap: 80, resin: 60, uranium: 8 },
    parts: [{ k: 'armL', x: -5.4, y: -0.5, r: 1.6, hp: 480, drop: { resin: 10 } }, { k: 'armR', x: 5.4, y: -0.5, r: 1.6, hp: 480, drop: { resin: 10 } }],
    phases: [
      { until: 0.68, *script(b, S) { b.tx = S.r.range(-0.2, 0.2) * S.view.hw; for (const s of [-1, 1]) { const q = alive(b, s < 0 ? 'armL' : 'armR'); if (q) for (let i = 0; i < 4; i++) { S.fan('seed', q.x, q.y, aimP(b, S, s * 5), 3, 0.24, 9 + i); S.sfx('eshoot'); yield 0.22; } } for (let i = 0; i < 20; i++) { S.bullet('chip', S.r.range(-1, 1) * S.view.hw, S.view.top + 1, D, S.r.range(3.5, 5.5), { floaty: S.r() * 6 }); yield 0.07; } yield 0.6; } },
      { until: 0.3, say: ['oak', 'I was tall... before you had... a word... for tall.'], *script(b, S) { S.squeeze(0.32, 'root'); for (let k = 0; k < 2; k++) { const lx = S.p.x; for (let i = -1; i <= 1; i++) S.spawn('log', { x: lx + i * 6.4 * (k ? 0.6 : 1), free: true }); yield 1.1; } b.anim.open = 1; yield* spiral(b, S, 'sap', 5, 16, 0.16, 0.2, 6.5); b.anim.open = 0; for (let i = 0; i < 8; i++) S.spawn('leafbat', { path: 'S', mir: i % 2, ox: S.r.range(-3, 3), oy: i * 1.1, spd: 12, free: true }); yield 1.2; } },
      { until: 0, say: ['oak', 'Then burn... little match. Burn... brightly.'], *script(b, S) { S.squeeze(0); b.anim.hot = 1; let g = S.r.range(-0.5, 0.5) * S.view.hw; for (let k = 0; k < 14; k++) { g += Math.sin(k * 0.9) * 2.2; for (let x = -S.view.hw; x <= S.view.hw; x += 2.1) if (Math.abs(x - g) > 3.1) S.bullet('flame', x + (k % 2), S.view.top + 1, D, 8); yield 0.32; } S.sfx('roar'); for (let i = 0; i < 4; i++) { S.ring('seed', b.x, b.y, 16, 8, i * 0.1); yield 0.3; } yield 0.7; } },
    ] },
  /* ---- World 3 ---- */
  century: { name: 'THE CENTURY PLANT', title: 'Blooms Once. Now.', who: 'cactus', army: 'thorn', secs: 42, hp: 2900, r: 2.8, holdY: 0.5, score: 3800, drop: { scrap: 50, silica: 28, uranium: 3 },
    parts: [{ k: 'bud', x: 0, y: -2.7, r: 1.1, hp: 230, late: 1, drop: { silica: 5 } }],
    // it grows a flower stalk: cut the bud down in time and the plant reels; miss it and it blooms
    phases: [
      { until: 0.5, *script(b, S) { yield* bloom(b, S, 6.5, 1); } },
      { until: 0, say: ['', 'It took a hundred years to be this angry.'], *script(b, S) { yield* bloom(b, S, 5.4, 2); for (let i = 0; i < 5; i++) { S.lob(b.x, b.y, S.p.x + S.r.range(-2, 2), S.p.y + S.r.range(-2, 2), 1.1, 2.1, 18, 'acid'); yield 0.28; } yield 0.6; } },
    ] },
  sheriff: { name: 'SHERIFF SAGUARO', title: 'Law of the Thorn Legion', who: 'cactus', army: 'thorn', secs: 68, hp: 3400, r: 2.7, mv: 'charge', holdY: 0.56, spd: 9, score: 9000, drop: { scrap: 80, silica: 60, uranium: 8 },
    parts: [{ k: 'gunL', x: -3.7, y: 0.2, r: 1.35, hp: 430, drop: { silica: 9 } }, { k: 'gunR', x: 3.7, y: 0.2, r: 1.35, hp: 430, drop: { silica: 9 } }],
    phases: [
      { until: 0.66, *script(b, S) { b.tx = S.p.x + S.r.range(-3, 3); yield 0.7; const g = ['gunL', 'gunR'].map((k) => alive(b, k)).filter(Boolean); say(S, 'cactus', 'Draw.'); for (const q of g) S.laser(q, { a: aimP(b, S, q.px, q.py), w: 0.6, warn: 0.75, dur: 0.22, dmg: 22 }); yield 1.1; for (let i = 0; i < 3; i++) { for (const q of g) S.fan('needle', q.x, q.y - 1, aimP(b, S, q.px), 3, 0.3, 11); S.sfx('eshoot'); yield 0.32; } yield 0.6; } },
      { until: 0.32, say: ['cactus', 'This desert ain\'t big enough. And it is a VERY big desert.'], *script(b, S) { S.wind = S.r.sign() * 6; S.windT = 5; S.emit('gust', { dir: Math.sign(S.wind), secs: 5 }); S.sfx('wind'); for (let i = 0; i < 3; i++) S.spawn('tumble', { x: (i - 1) * 7, bx: i % 2 ? 1 : -1, free: true }); b.tx = -S.view.hw * 0.7; yield 0.8; for (let i = 0; i < 9; i++) { b.tx = lerp(-0.7, 0.7, i / 8) * S.view.hw; S.fan('needle', b.x, b.y - 2, D, 5, 0.9, 9.5); S.sfx('eshoot'); yield 0.24; } for (let i = 0; i < 3; i++) { S.laser(b, { a: aimP(b, S) + (i - 1) * 0.26, w: 0.6, warn: 0.8, dur: 0.3, dmg: 22 }); yield 0.18; } yield 1.4; } },
      { until: 0, say: ['cactus', 'High noon, Captain.'], *script(b, S) { b.anim.hot = 1; b.tx = 0; const s = S.r.sign(); for (let i = 0; i < 4; i++) S.laser(b, { a: (i / 4) * TAU + 0.5, rot: 0.42 * s, w: 0.55, warn: 1, dur: 4.2, dmg: 20 }); yield 1.1; for (let i = 0; i < 7; i++) { S.ring('needle', b.x, b.y, 11, 7, i * 0.25); S.sfx('eshoot'); yield 0.55; } yield 1; for (let i = 0; i < 3; i++) { b.tx = S.p.x; yield 0.45; S.fan('needle', b.x, b.y - 2, aimP(b, S), 9, 1, 13); S.sfx('eshoot'); } yield 0.6; } },
    ] },
  /* ---- World 4 ---- */
  lotusq: { name: 'NELUMBO', title: 'Lotus Flagship', who: 'madame', army: 'wet', secs: 42, hp: 2700, r: 3, mv: 'eight', holdY: 0.5, score: 4000, drop: { scrap: 55, spore: 26, silica: 14, uranium: 4 },
    phases: [
      { until: 0.5, *script(b, S) { b.anim.open = 1; b.tx = S.r.range(-0.5, 0.5) * S.view.hw; for (let i = 0; i < 6; i++) { S.ring('petal', b.x, b.y, 14, 6.5, i * 0.13, { curve: i % 2 ? 0.35 : -0.35 }); S.sfx('eshoot'); yield 0.36; } b.anim.open = 0.1; yield 0.8; for (let i = 0; i < 4; i++) S.spawn('midge', { x: b.x, y: b.y, move: 'chase', ang: D + (i - 1.5) * 0.7, turn: 1.1, spd: 8, free: true }); yield 1; } },
      { until: 0, say: ['', 'NELUMBO folds shut. Her nurses are feeding her.'], *script(b, S) {
        // petals closed: nothing gets in, and every nurse pours health back
        b.anim.open = 0; b.shut = 1; b.tx = 0; const N = [-1, 0, 1].map((q) => S.spawn('nurse', { x: q * 9, y: S.view.top + 2, move: 'hover', hx: q * S.view.hw * 0.66, hy: q ? -1.5 : 1.2 - 4, hold: 60, free: true })); let t = 0;
        while (N.some((n) => !n.dead) && t < 22) { for (const n of N) if (!n.dead && t > 1.5) { b.hp = Math.min(b.max * 0.55, b.hp + b.max * 0.0028); S.emit('heal', { x0: n.sx, y0: n.sy, x1: b.x, y1: b.y }); } if (Math.floor(t / 0.35) % 5 === 4) { S.ring('petal', b.x, b.y, 10, 5.6, t, { curve: 0.3 }); S.sfx('eshoot'); } t += 0.35; yield 0.35; }
        b.shut = 0; b.anim.open = 1; S.sfx('roar'); for (let r = 0; r < 2; r++) { for (let i = 0; i < 24; i++) { S.ring('petal', b.x, b.y, 5, 7.5, i * 0.19, { curve: 0.5 }); if (i % 2) S.ring('acid', b.x, b.y, 4, 5.5, -i * 0.23, { curve: -0.3 }); if (i % 3 === 0) S.sfx('eshoot'); yield 0.14; } b.tx = S.r.range(-0.5, 0.5) * S.view.hw; yield 1.4; } } },
    ] },
  madame: { name: 'MADAME DIONAEA', title: 'Proprietor, Chef, Digestive Tract', who: 'madame', army: 'wet', secs: 75, hp: 4000, r: 2.6, holdY: 0.62, spd: 4, score: 10000, drop: { scrap: 90, spore: 60, uranium: 10 },
    parts: [{ k: 'headL', x: -5, y: -2, r: 1.6, hp: 520, drop: { spore: 10 } }, { k: 'headR', x: 5, y: -2, r: 1.6, hp: 520, drop: { spore: 10 } }, { k: 'headC', x: 0, y: -3.6, r: 1.7, hp: 640, drop: { spore: 12 } }],
    phases: [
      { until: 0.66, shielded: ['headC'], *script(b, S) { b.tx = S.r.range(-0.35, 0.35) * S.view.hw; for (const k of ['headL', 'headR', 'headC']) { const q = alive(b, k); if (!q) continue; const hx = q.px, hy = q.py; q.anim = 1; for (let i = 0; i < 3; i++) { S.fan('acid', q.x, q.y - 1, S.aim(q.x, q.y), 3, 0.4, 8.5); S.sfx('eshoot'); yield 0.28; } yield 0.25; S.emit('lane', { x: S.p.x, w: 1.7, t: 0.6 }); const tx = S.p.x - b.x, ty = Math.max(S.p.y - b.y - 1, -S.view.top * 1.55); S.sfx('warn'); yield 0.6; for (let i = 1; i <= 7; i++) { if (q.dead) break; q.px = lerp(hx, tx, i / 7); q.py = lerp(hy, ty, i / 7); yield 0.035; } S.sfx('snap'); yield 0.3; for (let i = 1; i <= 14; i++) { if (q.dead) break; q.px = lerp(tx, hx, i / 14); q.py = lerp(ty, hy, i / 14); yield 0.04; } q.anim = 0; } yield 0.5; } },
      { until: 0.33, say: ['madame', 'The appetiser is fighting back. How *fresh*.'], *script(b, S) { S.squeeze(0.3, 'vine'); b.tx = S.r.range(-0.6, 0.6) * S.view.hw; for (let i = 0; i < 6; i++) { S.lob(b.x, b.y, S.p.x + S.r.range(-4, 4), S.p.y + S.r.range(-3, 3), 1.2, 2.2, 18, 'acid'); yield 0.2; } S.sfx('lob'); for (let i = 0; i < 3; i++) { S.ring('sap', b.x, b.y, 18, 6.5, i * 0.17); yield 0.5; } for (const s of [-1, 1]) S.spawn('flytrap', { x: s * 8, y: S.view.top + 2, free: true }); yield 1.5; } },
      { until: 0, say: ['madame', 'NOBODY leaves my table!'], *script(b, S) { S.squeeze(0.42, 'vine'); b.anim.hot = 1; b.tx = S.p.x; for (let i = 0; i < 22; i++) { S.ring('acid', b.x, b.y, 3, 8.5, i * 0.29); S.ring('spore', b.x, b.y, 3, 6, -i * 0.21); if (i % 3 === 0) S.sfx('eshoot'); yield 0.12; } b.tx = 0; b.ty = S.view.top * 0.1; yield 1; S.ring('acid', b.x, b.y, 30, 9); S.sfx('snap'); yield 0.4; S.ring('spore', b.x, b.y, 30, 7, 0.1); b.ty = S.view.top * 0.62; yield 1.3; } },
    ] },
  /* ---- World 5 ---- */
  fort: { name: 'ROTTEN MARY', title: 'B-52, 1 Previous Owner', who: 'don', army: 'fungi', secs: 48, hp: 3900, r: 3, mv: 'edges', holdY: 0.56, spd: 5, score: 4500, drop: { scrap: 90, spore: 24, uranium: 5 },
    parts: [{ k: 'engL', x: -4.6, y: 0.6, r: 1.3, hp: 380, drop: { scrap: 14 } }, { k: 'engR', x: 4.6, y: 0.6, r: 1.3, hp: 380, drop: { scrap: 14 } }],
    phases: [
      { until: 0.5, *script(b, S) { b.tx = S.r.range(-0.6, 0.6) * S.view.hw; for (let k = 0; k < 2; k++) { const a = aimP(b, S); for (let i = 0; i < 8; i++) { for (const s of [-1, 1]) S.bullet('tracer', b.x + s * 2, b.y - 1.5, a + S.r.range(-0.06, 0.06), 16); S.sfx('eshoot'); yield 0.07; } yield 0.4; } for (let i = 0; i < 7; i++) { S.bullet('big', b.x + (i - 3) * 1.6, b.y, D, 4.5, { fuse: { t: 1 + S.r() * 0.8, n: 7, k: 'spore', spd: 6 } }); yield 0.12; } yield 0.9; } },
      { until: 0, say: ['tiller', 'My tail gunner is reporting, Captain. He is reporting *mushrooms*.'], *script(b, S) { for (let i = 0; i < 2; i++) S.spawn('zombie', { path: 'sweep', mir: i, spd: 15, free: true }); b.tx = -S.view.hw * 0.75; yield 1.1; b.tx = S.view.hw * 0.75; for (let i = 0; i < 16; i++) { S.bullet('spore', b.x, b.y - 1, D + S.r.range(-0.2, 0.2), S.r.range(4, 8)); S.lob(b.x, b.y, b.x + S.r.range(-2, 2), S.p.y + S.r.range(-3, 6), 1.1, 1.6, 16, 'void'); yield 0.17; } S.sfx('lob'); yield 0.7; S.ring('tracer', b.x, b.y, 26, 10); S.sfx('eshoot'); yield 0.8; } },
    ] },
  don: { name: 'DON BOLETUS', title: 'The Family', who: 'don', army: 'fungi', secs: 75, hp: 4600, r: 3, mv: 'eight', holdY: 0.58, spd: 7, score: 11000, drop: { scrap: 100, spore: 75, uranium: 14 },
    phases: [
      { until: 0.68, *script(b, S) { b.tx = S.r.range(-0.6, 0.6) * S.view.hw; b.anim.open = 1; for (let i = 0; i < 4; i++) { S.ring('spore', b.x, b.y, 15, 7, i * 0.21, { curve: 0.3 * (i % 2 ? 1 : -1) }); S.sfx('eshoot'); yield 0.4; } b.anim.open = 0; for (const s of [-1, 1]) S.spawn('zombie', { path: 'hook', mir: s > 0, spd: 14, free: true }); for (let i = 0; i < 12; i++) { S.bullet('tracer', b.x + Math.sin(i * 2) * 2, b.y - 1.5, aimP(b, S) + S.r.range(-0.12, 0.12), 15); if (i % 2) S.sfx('eshoot'); yield 0.09; } yield 0.7; } },
      { until: 0.34, say: ['don', 'Nice plane. Be a shame if something... grew on it.'], *script(b, S) { b.cloak = 0.9; S.emit('vanish', { x: b.x, y: b.y }); yield 0.7; b.x = b.tx = S.r.range(-0.75, 0.75) * S.view.hw; b.y = b.ty = S.view.top * S.r.range(0.35, 0.7); yield 0.35; b.cloak = 0; S.emit('vanish', { x: b.x, y: b.y }); S.fan('void', b.x, b.y, aimP(b, S), 9, 1.3, 10); S.sfx('eshoot'); yield 0.3; S.fan('void', b.x, b.y, aimP(b, S), 8, 1.2, 8); yield 0.5; for (let i = 0; i < 10; i++) S.bullet('spore', b.x, b.y, S.r() * TAU, S.r.range(2, 7), { drag: 0.6, life: 5 }); yield 0.6; } },
      { until: 0, say: ['don', 'You want a mushroom cloud, sweetheart? I AM the mushroom cloud.'], *script(b, S) { b.cloak = 0; b.anim.hot = 1; b.tx = 0; b.ty = S.view.top * 0.5; yield 1; S.emit('nukewarn', { x: b.x, y: b.y }); S.sfx('warn'); yield 0.9; for (let k = 0; k < 3; k++) { const g = aimP(b, S) + S.r.range(-0.5, 0.5); for (let i = 0; i < 56; i++) { const a = (i / 56) * TAU; let q = Math.abs(((a - g + Math.PI * 3) % TAU) - Math.PI); if (q > 0.24) S.bullet('flame', b.x, b.y, a, 7.5 + k); } S.sfx('boom2'); S.shake = 0.7; yield 0.85; } yield* spiral(b, S, 'spore', 4, 20, 0.12, -0.21, 7); yield 0.7; } },
    ] },
  /* ---- World 6 ---- */
  noir: { name: 'LE CHEVALIER NOIR', title: 'Black Rose, Queen\'s Champion', who: 'queen', army: 'flower', secs: 45, hp: 3300, r: 2.2, holdY: 0.45, spd: 13, score: 4800, drop: { scrap: 55, caps: 22, resin: 22, uranium: 5 },
    phases: [
      { until: 0.5, *script(b, S) { b.spdY = 14; const s = S.r.sign(); b.tx = s * S.view.hw * 0.7; yield 0.6; b.tx = -s * S.view.hw * 0.7; for (let i = 0; i < 9; i++) { S.fan('petal', b.x, b.y, D, 3, 0.35, 9 + (i % 3)); S.sfx('eshoot'); yield 0.13; } yield 0.4; S.emit('lane', { x: S.p.x, w: 2, t: 0.6 }); b.tx = S.p.x; S.sfx('warn'); yield 0.65; b.spdY = 38; b.ty = S.view.bot * 0.7; yield 0.7; S.ring('petal', b.x, b.y, 16, 7.5); b.spdY = 16; b.ty = S.view.top * 0.5; yield 1; } },
      { until: 0, say: ['noir', 'En garde. Encore. Encore!'], *script(b, S) { for (let k = 0; k < 3; k++) { b.tx = S.r.range(-0.8, 0.8) * S.view.hw; b.ty = S.view.top * S.r.range(0.3, 0.75); yield 0.42; for (let i = 0; i < 5; i++) S.fan('petal', b.x, b.y, aimP(b, S), 2 + i, 0.16 * i, 12 - i * 1.2); S.sfx('eshoot'); yield 0.32; } yield* spiral(b, S, 'petal', 6, 16, 0.09, 0.14, 8); yield 0.6; } },
    ] },
  queen: { name: 'HELIANTHE', title: 'The Sun Queen', who: 'queen', army: 'flower', secs: 78, hp: 5200, r: 3.2, mv: 'orbit', holdY: 0.56, spd: 4, score: 12000, drop: { scrap: 110, caps: 40, resin: 40, silica: 30, uranium: 16 },
    parts: [{ k: 'budL', x: -5.2, y: 1, r: 1.3, hp: 560, drop: { resin: 8, caps: 6 } }, { k: 'budR', x: 5.2, y: 1, r: 1.3, hp: 560, drop: { resin: 8, caps: 6 } }],
    phases: [
      { until: 0.7, shielded: ['budL', 'budR'], *script(b, S) { for (let i = 0; i < 5; i++) { S.ring('star', b.x, b.y, 18, 6.2, i * 0.17); for (const q of b.parts) if (!q.dead) S.fan('petal', q.x, q.y, S.aim(q.x, q.y), 3, 0.3, 9); S.sfx('eshoot'); yield 0.55; } b.tx = S.r.range(-0.3, 0.3) * S.view.hw; for (const q of b.parts) if (!q.dead) S.laser(q, { a: D + (q.px < 0 ? 0.5 : -0.5), rot: q.px < 0 ? -0.28 : 0.28, w: 0.8, warn: 1, dur: 1.7, dmg: 20 }); yield 2.6; } },
      { until: 0.35, say: ['queen', 'Kneel. The sun does not ask twice.'], *script(b, S) { b.tx = 0; const s = S.r.sign(); for (let i = 0; i < 5; i++) S.laser(b, { a: (i / 5) * TAU + 0.2, rot: 0.36 * s, w: 0.8, warn: 1.1, dur: 5, dmg: 20 }); yield 1.2; for (let i = 0; i < 9; i++) { S.fan('star', b.x, b.y, aimP(b, S), 5, 0.6, 8.5); S.sfx('eshoot'); yield 0.55; } yield 0.9; S.spawn('rose', { x: 0, hx: -8, hy: S.view.top * 0.3, move: 'hover', hold: 8, free: true }); S.spawn('rose', { x: 0, hx: 8, hy: S.view.top * 0.3, move: 'hover', hold: 8, free: true }); yield 1; } },
      { until: 0, say: ['queen', 'Then look at me. LOOK AT ME. And go blind.'], *script(b, S) { b.anim.hot = 1; b.tx = S.p.x * 0.5; for (let i = 0; i < 34; i++) { S.ring('star', b.x, b.y, 6, 8, i * 0.137); if (i % 5 === 0) S.ring('petal', b.x, b.y, 14, 5.5, i); if (i % 2) S.sfx('eshoot'); yield 0.1; } S.laser(b, { a: aimP(b, S), w: 3.2, warn: 1.25, dur: 1, dmg: 30 }); yield 2.5; } },
    ] },
  /* ---- World 7 ---- */
  warden: { name: 'THE WARDEN', title: 'Keeper of the Beds', who: 'mother', army: 'root', secs: 52, hp: 4200, r: 2.9, holdY: 0.52, spd: 6, score: 6000, drop: { scrap: 90, uranium: 10 },
    parts: [{ k: 'clawL', x: -4.4, y: -1.4, r: 1.5, hp: 460, drop: { scrap: 10 } }, { k: 'clawR', x: 4.4, y: -1.4, r: 1.5, hp: 460, drop: { scrap: 10 } }],
    phases: [
      { until: 0.5, *script(b, S) { b.tx = S.p.x * 0.6; for (const q of b.parts) if (!q.dead) { for (let i = 0; i < 3; i++) { S.fan('void', q.x, q.y, S.aim(q.x, q.y), 4, 0.5, 9.5); S.sfx('eshoot'); yield 0.24; } } for (let i = 0; i < 5; i++) { S.lob(b.x, b.y, S.p.x + S.r.range(-5, 5), S.p.y + S.r.range(-4, 4), 1.1, 2, 18, 'void'); yield 0.1; } S.sfx('lob'); yield 1.1; } },
      { until: 0, mv: 'charge', say: ['', 'The chains come loose. All of them.'], *script(b, S) { b.tx = S.r.range(-0.6, 0.6) * S.view.hw; yield* spiral(b, S, 'flame', 4, 22, 0.1, 0.23, 8); S.laser(b, { a: D - 0.7, rot: 0.75, w: 0.9, warn: 0.9, dur: 1.8, dmg: 22 }); yield 0.9; for (let i = 0; i < 4; i++) { S.fan('void', b.x, b.y, aimP(b, S), 5, 1.2, 9); yield 0.4; } yield 0.7; } },
    ] },
  mother: { name: 'MOTHER ROOT', title: 'Garden No. 9', who: 'mother', army: 'root', secs: 115, hp: 3600, r: 3.4, holdY: 0.62, spd: 3, gate: true, score: 30000, drop: { uranium: 30 },
    parts: [{ k: 'ten1', x: -8.5, y: 0.4, r: 1.5, hp: 620, drop: { uranium: 1 } }, { k: 'ten2', x: -4.6, y: -2.2, r: 1.5, hp: 620, drop: { uranium: 1 } }, { k: 'ten3', x: 4.6, y: -2.2, r: 1.5, hp: 620, drop: { uranium: 1 } }, { k: 'ten4', x: 8.5, y: 0.4, r: 1.5, hp: 620, drop: { uranium: 1 } }],
    phases: [
      { *script(b, S) { const q = b.parts.filter((e) => !e.dead); for (const e of q) { S.fan('void', e.x, e.y, S.aim(e.x, e.y), 5, 0.9, 8.5); S.sfx('eshoot'); yield 0.35; } if (q.length) { const e = S.r.pick(q); S.laser(e, { a: S.aim(e.x, e.y), w: 0.8, warn: 0.9, dur: 0.6, dmg: 22 }); } S.ring('spore', b.x, b.y, 20, 6.5); yield 0.7; for (let i = 0; i < 3; i++) S.spawn('rootling', { path: 'S', mir: i % 2, oy: i * 2, spd: 13, free: true }); yield 1.2; } },
      { hp: 1, say: ['mother', 'you are not fighting me. you are fighting lunch.'], *script(b, S) { b.anim.open = 1; b.tx = S.r.range(-0.3, 0.3) * S.view.hw; for (let i = 0; i < 24; i++) { S.ring('petal', b.x, b.y, 4, 7.5, i * 0.21, { curve: 0.3 }); S.ring('pea', b.x, b.y, 4, 6, -i * 0.17, { curve: -0.3 }); if (i % 3 === 0) S.sfx('eshoot'); yield 0.13; } yield 0.6; yield* march(b, S, 'kernel', 3, 3, 7.5, 0.75); for (let i = 0; i < 4; i++) { S.spawn('log', { x: S.p.x + S.r.range(-2, 2), free: true }); yield 0.45; } yield 1; } },
      { hp: 1.1, say: ['mother', 'cutting. come home. tell them what grows in the dark of that machine.'], *script(b, S) { const s = S.r.sign(); b.tx = 0; for (let i = 0; i < 3; i++) S.laser(b, { a: (i / 3) * TAU + D + 1, rot: 0.4 * s, w: 0.9, warn: 1.1, dur: 4.4, dmg: 22 }); yield 1.2; for (let i = 0; i < 6; i++) { S.fan('needle', b.x, b.y, aimP(b, S), 5, 1.6, 8.5, { hom: 1.7, homT: 1.2 }); for (let j = 0; j < 2; j++) S.lob(b.x, b.y, S.p.x + S.r.range(-4, 4), S.p.y + S.r.range(-3, 3), 1.2, 2, 18, 'void'); S.sfx('eshoot'); yield 0.7; } yield 0.9; } },
      { hp: 1.1, say: ['mother', 'i fed you. i fed ALL of you.'], *script(b, S) { S.squeeze(0.26, 'root'); b.anim.hot = 1; b.tx = S.r.range(-0.4, 0.4) * S.view.hw; for (let k = 0; k < 3; k++) { const g = aimP(b, S) + S.r.range(-0.6, 0.6); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, q = Math.abs(((a - g + Math.PI * 3) % TAU) - Math.PI); if (q > 0.26) S.bullet(['juice', 'spore', 'flame'][k], b.x, b.y, a, 7.5); } S.sfx('boom2'); yield 0.8; } yield* spiral(b, S, 'star', 5, 26, 0.09, 0.19, 8); yield* march(b, S, 'void', 4, 2.8, 8.5, 0.62); yield 0.5; } },
    ] },
  /* ---- Secrets ---- */
  zucc: { name: 'BIG ZUCC', title: 'Nobody Asked For This Many', who: 'cob', army: 'veg', secs: 50, hp: 2600, r: 3, mv: 'charge', holdY: 0.5, spd: 9, score: 6000, drop: { scrap: 130, caps: 25, uranium: 5 },
    // swells until somebody trims him; every slice off grows back as two more
    swell: 1,
    phases: [{ until: 0, *script(b, S) { b.tx = S.r.range(-0.7, 0.7) * S.view.hw; S.ring('pea', b.x, b.y, 14 + Math.round((b.fat || 0) * 14), 8); S.sfx('eshoot'); yield 0.6; S.ring('pea', b.x, b.y, 14 + Math.round((b.fat || 0) * 14), 6.5, 0.13); yield 0.9; for (let i = 0; i < 5; i++) { S.fan('juice', b.x, b.y - 2, aimP(b, S), 3 + Math.round((b.fat || 0) * 4), 0.7, 10); S.sfx('eshoot'); yield 0.32; } yield 1; } }] },
  tannen: { name: 'O TANNENBAUM', title: 'How Lethal Are Thy Branches', who: 'oak', army: 'wood', secs: 55, hp: 3200, r: 3, mv: 'eight', holdY: 0.52, spd: 6, score: 7000, drop: { scrap: 80, resin: 45, silica: 45, uranium: 8 },
    phases: [
      { until: 0.5, *script(b, S) { b.tx = S.r.range(-0.6, 0.6) * S.view.hw; for (let i = 0; i < 5; i++) { S.ring('star', b.x, b.y, 12, 7, i * 0.26); S.ring('ice', b.x, b.y, 12, 5.5, i * -0.2); S.sfx('eshoot'); yield 0.38; } for (let i = 0; i < 4; i++) S.spawn('bauble', { x: (i - 1.5) * 6, y: b.y, move: 'drift', vy: -5, free: true }); yield 1.2; } },
      { until: 0, say: ['al', 'The lights are blinking in a pattern, Captain. The pattern is *hostile*.'], *script(b, S) { for (let i = 0; i < 34; i++) { S.ring(['star', 'pea', 'star', 'ice'][i % 4], b.x, b.y, 5, 7.5, i * 0.17); if (i % 3 === 0) S.sfx('eshoot'); yield 0.1; } b.tx = S.p.x; yield 0.6; for (let i = 0; i < 24; i++) { S.bullet('ice', S.r.range(-1, 1) * S.view.hw, S.view.top + 1, D, S.r.range(4, 7), { floaty: S.r() * 6 }); yield 0.05; } yield 0.6; } },
    ] },
  pine: { name: 'KING ANANAS', title: 'Technically A Berry', who: 'queen', army: 'flower', secs: 55, hp: 3800, r: 2.8, mv: 'edges', holdY: 0.52, spd: 8, score: 8000, drop: { scrap: 90, silica: 40, caps: 40, spore: 30, uranium: 12 },
    phases: [
      { until: 0.5, *script(b, S) { b.tx = S.r.range(-0.7, 0.7) * S.view.hw; yield* spiral(b, S, 'juice', 6, 14, 0.12, 0.17, 8); yield* spiral(b, S, 'acid', 6, 14, 0.12, -0.17, 8); for (const s of [-1, 1]) S.spawn('banana', { path: 'boomer', mir: s > 0, spd: 17, free: true }); yield 0.8; } },
      { until: 0, say: ['pine', 'And I DO belong on pizza!'], *script(b, S) { b.shakeX = 1; S.sfx('warn'); yield 0.9; b.shakeX = 0; b.pin = 5.2; { const q = S.r.sign(); b.pvx = q * 11; b.pvy = -12.5; } yield 5.6; b.tx = S.p.x; for (let i = 0; i < 6; i++) { S.fan('acid', b.x, b.y, aimP(b, S), 7, 1.1, 10); S.sfx('eshoot'); yield 0.26; } S.ring('big', b.x, b.y, 7, 6, S.r() * 6, { fuse: { t: 1.1, n: 9, k: 'juice', spd: 7 } }); yield 1.4; } },
    ] },
};
