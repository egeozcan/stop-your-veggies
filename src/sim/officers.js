// Seven officers, seven tricks. Each generator runs beside the officer's guns until the officer falls.
import { TAU } from '../core/math.js';
const D = -Math.PI / 2;
const up = (S, e) => S.captain === e && !e.dead && !S.over;
const tell = (S, a, b) => S.emit('banner', { a, b, warn: true });

/** Colonel Allium: wears rings of himself as armour, then throws them */
function* rings(e, S) {
  e.def.thorns = { n: 6, R: 4.1, hp: 16 }; let told = 0; yield 2;
  while (up(S, e)) {
    e.thorn = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * TAU, hp: 16 * S.hpMul })); S.sfx('clang'); if (!told++) tell(S, 'Onion rings', 'They stop your shots. Break them, or wait for the throw');
    for (let t = 0; t < 7 && up(S, e) && e.thorn.some((q) => q.hp > 0); t += 0.25) yield 0.25; if (!up(S, e)) return;
    S.sfx('warn'); e.shakeX = 1; yield 0.7; e.shakeX = 0; for (const q of e.thorn) if (q.hp > 0 && q.x != null) S.bullet('big', q.x, q.y, Math.atan2(q.y - e.sy, q.x - e.sx) * 0.4 + S.aim(q.x, q.y) * 0.6, 8.5, { bnc: 1 }); e.thorn = null; S.sfx('boom'); yield 4.5;
  }
}
/** Major Birch: stamps every box on the form except one */
function* stamps(e, S) {
  let told = 0; yield 4;
  while (up(S, e)) {
    const v = S.view, C = v.hw > 13 ? 4 : 3, R = 3, w = (v.hw * 2) / C, y0 = v.bot + 0.5, h = (v.top * 0.35 - y0) / R; const pc = Math.min(C - 1, Math.max(0, Math.floor((S.p.x + v.hw) / w))), pr = Math.min(R - 1, Math.max(0, Math.floor((S.p.y - y0) / h)));
    let sc = pc, sr = pr; for (let g = 0; g < 12 && sc === pc && sr === pr; g++) { if (S.r() < 0.6) sc = Math.max(0, Math.min(C - 1, pc + S.r.sign())); else sr = Math.max(0, Math.min(R - 1, pr + S.r.sign())); }
    if (!told++) tell(S, 'In triplicate', 'He stamps every box but one. Find it'); S.hush = Math.max(S.hush, 1.6); S.sfx('warn');
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (c !== sc || r !== sr) S.lob(-v.hw + (c + 0.5) * w, v.top + 5, -v.hw + (c + 0.5) * w, y0 + (r + 0.5) * h, 1.75, Math.min(w, h) * 0.56, 22, 'chip'); yield 1.75; S.shake = 0.9; S.sfx('boom2'); yield 5.5;
  }
}
/** Deputy Opuntia: trick shots off the walls, then a quick draw */
function* ricochet(e, S) {
  let told = 0; yield 2.5;
  while (up(S, e)) {
    if (!told++) tell(S, 'Trick shots', 'His needles come back off the walls');
    for (let i = 0; i < 4 && up(S, e); i++) { for (const s of [-1, 1]) S.fan('needle', e.sx, e.sy, D + s * (0.75 + i * 0.12), 3, 0.3, 11, { bnc: 2, life: 7 }); S.sfx('eshoot', e.sx); yield 0.5; } yield 1.6; if (!up(S, e)) return;
    for (let i = 0; i < 3 && up(S, e); i++) { S.laser(e, { a: S.aim(e.sx, e.sy), w: 0.9, warn: 0.62, dur: 0.16, dmg: 26 }); yield 0.78; } yield 3.2;
  }
}
/** The Maitre d': gets hold of the plane and pulls */
function* reel(e, S) {
  let told = 0; yield 3.5;
  while (up(S, e)) {
    if (!told++) tell(S, 'This way, please', 'He is pulling you in. Fly against it'); S.pull = { e, t: 3.4, k: Math.min(10.5, S.st.speed * 0.6) }; S.sfx('lob', e.sx);
    for (let i = 0; i < 6 && up(S, e); i++) { S.ring('sap', e.sx, e.sy, 9, 4.6, i * 0.35, { curve: 0.5 }); S.sfx('eshoot', e.sx); yield 0.55; } S.pull = null; S.sfx('snap'); yield 5.5;
  }
}
/** Two-Cap Vito: three hats, one gangster */
function* monte(e, S) {
  let told = 0; const X = [-0.62, 0, 0.62]; yield 3;
  while (up(S, e)) {
    if (!told++) tell(S, 'Find the boss', 'Watch the one that winks. The other two are full of spores'); const hw = S.view.hw, hb = e.habit; e.habit = 'post'; e.strafe = 0; S.hush = Math.max(S.hush, 3.6); const all = [e, ...[0, 1].map(() => { const q = S.spawn(e.type, { x: e.x, y: e.y, move: 'hover', habit: 'post', hx: e.hx, hy: e.hy, hold: 1e9, scale: e.scale, hpX: 1.1, spd: 17, free: true, decoy: 1, strafe: 0, gx: [{ p: 'aimed', n: 1, every: 1.5, first: 0.6, spd: 9, b: 'spore' }] }); q.r = e.r; q.def = { ...q.def, split: null, death: { p: 'ring', n: 14, spd: 6, b: 'spore' }, drop: { spore: 2 } }; return q; })];
    const spd = e.spd; e.spd = 17; let pos = [[1, 0, 2], [0, 1, 2], [2, 1, 0]][S.r.int(0, 2)]; const put = () => all.forEach((q, i) => (q.hx = X[pos[i]] * hw)); put(); S.emit('vanish', { x: e.x, y: e.y }); yield 0.9; S.emit('wink', { e }); S.sfx('note'); yield 0.6;
    for (let i = 0; i < 4 && up(S, e); i++) { const a = S.r.int(0, 2), b = (a + 1 + S.r.int(0, 1)) % 3; [pos[a], pos[b]] = [pos[b], pos[a]]; put(); S.sfx('tab'); yield 0.46; }
    for (let t = 0; t < 8 && up(S, e) && all.some((q, i) => i && !q.dead); t += 0.25) yield 0.25; for (const q of all) if (q !== e && !q.dead) { q.hold = 0; q.age = 1; q.exit = 1; } e.habit = hb; e.spd = spd; e.hx = 0; yield 5;
  }
}
/** Nicky Gas: opens the mains under three streets out of five, then drops a match. Hurt him while the valve is open and it all comes back up the pipe */
function* mains(e, S) {
  let told = 0; yield 2.4;
  while (up(S, e)) {
    if (!told++) tell(S, 'Gas leak', 'Find a street with no gas in it. Or hit him hard while the valve is open'); const v = S.view, N = 5, w = v.hw / N, T = 1.9, order = [0, 1, 2, 3, 4].sort(() => S.r() - 0.5), mine = Math.min(4, Math.max(0, Math.floor((S.p.x + v.hw) / (w * 2)))); S.hush = Math.max(S.hush, T);
    const lit = order.slice(0, e.half ? 4 : 3); if (!lit.includes(mine)) lit[0] = mine; const xs = lit.map((i) => -v.hw + (i * 2 + 1) * w), h0 = e.hp; e.gas = 1; S.sfx('warn', e.sx); for (const x of xs) S.emit('gas', { x, w: w * 0.92, t: T, from: [e.sx, e.sy] }); let back = 0;
    for (let t = 0; t < T && up(S, e) && !back; t += 0.1) { yield 0.1; if (h0 - e.hp > e.max * 0.055) back = 1; } e.gas = 0; if (!up(S, e)) return;
    if (back) { S.emit('backfire', { x: e.sx, y: e.sy }); S.sfx('boom2', e.sx); S.shake = 0.9; S.blast(e.sx, e.sy, 6, e.max * 0.01, 'fire'); e.stun = Math.max(e.stun || 0, 2.2); e.reel = S.t + 2.2; e.hp = Math.max(1, e.hp - e.max * 0.07); e.burn = 6 * S.hpMul; e.burnT = 2; for (let i = 0; i < 4; i++) S.drop('caps', 1, e.sx + S.r.range(-3, 3), e.sy); S.clearBullets(true); yield 4.5; continue; }
    S.emit('ignite', { xs, w: w * 0.92 }); S.sfx('boom2'); S.shake = Math.max(S.shake, 0.8); for (let i = 0; i < 6 && up(S, e); i++) { if (!S.p.dead && xs.some((x) => Math.abs(S.p.x - x) < w * 0.86)) { S._by = e.type; S.damage(20 * S.dmgK, S.p.x, S.p.y - 1, e.type); break; } yield 0.12; }
    yield 1.2; for (let i = 0; i < 5 && up(S, e); i++) { S.lob(e.sx, e.sy, S.p.x + S.r.range(-5, 5), S.p.y + S.r.range(-3, 3), 1.3, 1.7, 15, 'flame'); S.sfx('lob', e.sx); yield 0.4; } yield 2.4;
  }
}
/** La Duchesse: requires you to dance. Outside the circle, on the beat, it hurts */
function* waltz(e, S) {
  let told = 0; yield 3;
  while (up(S, e)) {
    if (!told++) tell(S, 'May I have this dance', 'Stay inside the gold circle on every beat'); const v = S.view, Y = v.bot * 0.45, q = (S.dance = { x: S.p.x, y: Math.max(v.bot + 5, Math.min(0, S.p.y)), r: 3.9, t: 0, a: 0 }), T = 0.95; S.hush = Math.max(S.hush, 2.2); S.sfx('note'); const x0 = q.x, y0 = q.y, s = S.r.sign(); let t = 0; yield T * 2;
    for (let i = 0; i < 10 && up(S, e); i++) { for (let j = 0; j < 19; j++) { t += T / 19; const u = Math.min(1, t / 2.5); q.x = x0 * (1 - u) + u * s * Math.sin(t * 0.85) * v.hw * 0.62; q.y = y0 * (1 - u) + u * (Y + Math.sin(t * 1.7) * 3); yield T / 19; } q.t = 1; S.emit('beat', { n: i, x: q.x, y: q.y }); S.sfx('note'); if (Math.hypot(S.p.x - q.x, S.p.y - q.y) > q.r + 0.4) { S._by = e.type; S.damage(13 * S.dmgK, S.p.x, S.p.y, e.type); } if (i % 3 === 2) S.ring('petal', e.sx, e.sy, 12, 6, i); } S.dance = null; yield 6;
  }
}
/** The First Graft: wears one army after another, with that army's manners and that army's weakness */
const COATS = [
  ['wood', 'Bark up', function* (e, S, L) { yield* L.logs(['p', -0.6, 0.6], 0.35); yield 0.8; yield* L.logs(['p', 0], 0.4); }], ['wet', 'Wet through', function* (e, S, L) { for (let i = 0; i < 4; i++) { L.bolt('p'); L.bolt(S.r.range(-0.9, 0.9)); yield 0.9; } }],
  ['thorn', 'All thorns', function* (e, S) { for (let i = 0; i < 4; i++) { S.fan('needle', e.sx, e.sy, D, 7, 2.4, 10, { bnc: 1 }); S.sfx('eshoot'); yield 0.8; } }], ['flower', 'In bloom', function* (e, S) { for (let i = 0; i < 10; i++) { S.ring('petal', e.sx, e.sy, 7, 7, i * 0.23, { curve: i % 2 ? 0.5 : -0.5 }); yield 0.32; } }],
  ['fungi', 'Gone off', function* (e, S, L) { yield* L.rain('puffball', 5, 0.35, { spd: 6 }); }],
];
function* coats(e, S, L) { let i = S.r.int(0, 4); yield 2.5; while (up(S, e)) { const [army, name, act] = COATS[i++ % COATS.length]; e.def.army = army; e.coat = army; S.emit('coat', { e, army, name }); S.sfx('warn'); S.emit('blast', { x: e.sx, y: e.sy, R: 4, k: 'rad' }); yield 0.7; yield* act(e, S, L); yield 2.6; } }

export const TRICKS = { onion: rings, birch: stamps, pear: ricochet, sundew: reel, stinkhorn: monte, orchid: waltz, graft: coats, gas: mains };
