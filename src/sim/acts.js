// Things plants do that are not shooting. `step` runs every tick while the plant is awake and on screen, `die` when it is killed.
import { clamp } from '../core/math.js';

const near = (S, e, type, R) => { let o = null, bd = R; for (const q of S.enemies) { if (q === e || q.dead || q.type !== type || q.lk > S.t || q.sy > S.view.top) continue; const d = Math.hypot(q.sx - e.sx, q.sy - e.sy); if (d < bd) { bd = d; o = q; } } return o; };
/** first time this player meets the trick, somebody says what it was */
const act = (S, e, name) => S.emit('act', { e, name, type: e.type });

/** one thing the first time a heavy does it, said out loud */
const eat = (S, e, d) => ACTS.sundew.step(S, e, d);
export const ACTS = {
  /** lines its header up with you, revs, and takes the row. Whatever salvage is in the row goes in the tank */
  combine: { step(S, e, d) {
    const q = (e.age + 0.6) % 6.2, W = S.view.hw - 2.6; eat(S, e, d); e.strafe = 0; if (q < 2.2) { e.ch = 0; e.hx = clamp(S.p.x, -W, W); e.hy = S.view.top * 0.62; e.spd = 7; e.shakeX = 0; }
    else if (q < 3.2) { if (!e.ch) { e.ch = 1; e.hx = e.x; S.emit('lane', { x: e.x, w: 3, t: 1 }); S.sfx('warn', e.x); act(S, e, 'reap'); } e.hy = S.view.top * 0.7; e.shakeX = 1; }
    else if (q < 4.3) { if (e.ch === 1) { e.ch = 2; S.sfx('dive', e.x); } e.shakeX = 0; e.hy = S.view.bot * 0.55; e.spd = 21; } else { if (e.ch === 2) { e.ch = 3; S.fan('chip', e.sx, e.sy + 1.5, S.aim(e.sx, e.sy), 7, 1.9, 7.5); S.sfx('eshoot', e.sx); } e.hy = S.view.top * 0.62; e.spd = 9; }
  }, die(S, e) { ACTS.sundew.die(S, e); } },
  /** two circular saws on two arms, and it can let go of both */
  sawship: { step(S, e, d) {
    e.saw = S.t < (e.out || 0) ? 0 : Math.min(1, (e.saw ?? 1) + d * 2.5);
    const q = e.age % 6.4, n = Math.floor(e.age / 6.4); if (q > 2.1 && q < 2.9) { e.shakeX = 1; if (e.sw !== n) { e.sw = n; S.sfx('warn', e.sx); act(S, e, 'saws'); } } else e.shakeX = 0;
    if (q >= 2.9 && e.sl !== n) { e.sl = n; e.out = S.t + 2.8; for (const s of [-1, 1]) S.spawn('sawblade', { x: e.sx + s * 3, y: e.sy - 1.1, bx: s, free: true, vx: s * (7 + S.r() * 3), vy: -6.5 }); S.sfx('lob', e.sx); }
  } },
  /** runs an oval track nobody laid, a little faster each time round, shedding hot coals */
  ironhorse: { step(S, e, d) {
    const v = S.view, w = Math.min(1.25, 0.72 + e.age * 0.035); if (e.ta === undefined) { e.ta = Math.PI / 2; e.td = S.p.x > 0 ? 1 : -1; e.lap = 0; } e.ta += w * d * e.td; e.spd = 26; e.strafe = 0; e.hx = Math.cos(e.ta) * (v.hw - 2.6); e.hy = v.top * 0.3 + Math.sin(e.ta) * v.top * 0.46;
    const L = Math.floor(Math.abs(e.ta - Math.PI / 2) / 6.283); if (L !== e.lap || !e.wh) { e.lap = L; e.wh = 1; S.sfx('horn', e.sx); if (L === 0) act(S, e, 'train'); } if ((e.co = (e.co ?? 0.5) - d) < 0) { e.co = 0.42; S.bullet('flame', e.sx, e.sy, -Math.PI / 2, 0.9, { life: 2.6 }); }
  } },
  /** two torpedoes every time it comes up. They steer, badly, for a while */
  kelpsub: { step(S, e) {
    if (e.under) { e.wu = 1; return; } if (e.wu || !e.t1) { e.wu = 0; e.t1 = 1; act(S, e, 'sub'); for (const s of [-1, 1]) S.after(0.5 + (s > 0 ? 0.35 : 0), () => { if (!e.dead && !S.over) { S.bullet('big', e.sx + s * 1.1, e.sy - 2.6, -Math.PI / 2 + s * 0.5, 7.4, { hom: 1.5, homT: 2.6, life: 6 }); S.sfx('lob', e.sx); } }); }
  } },
  /** the air under a rotor goes one way */
  capcopter: { step(S, e, d) {
    const p = S.p, v = S.view, dx = p.x - e.sx; e.strafe = v.hw * 0.62; e.strafeW = 0.8; if (p.dead || p.y > e.sy || Math.abs(dx) > 6.5) return; const k = 1 - Math.abs(dx) / 7.5; p.y = clamp(p.y - 7.5 * k * d, v.bot + 1.4, v.top - 2); p.x = clamp(p.x + Math.sign(dx || 1) * 5.5 * k * d, -v.hw + 0.9, v.hw - 0.9);
    if (!(e.gu > S.t)) { e.gu = S.t + 1.1; S.emit('gust', { e, a: Math.atan2(p.y - e.sy, dx) }); act(S, e, 'wash'); }
  } },
  /** too grand to dodge. Comes apart in three stages, and each one is company */
  bouquet: { step(S, e) {
    const k = e.hp < e.max * 0.33 ? 2 : e.hp < e.max * 0.66 ? 1 : 0; if (k > (e.st || 0)) { e.st = k; act(S, e, 'posy'); S.ring('petal', e.sx, e.sy, 16, 6.5, 0.2); S.sfx('squish', e.sx); S.emit('torn', { e }); for (let i = 0; i < 6; i++) S.after(i * 0.12, () => { if (!e.dead && !S.over) S.spawn('bee', { x: e.sx, y: e.sy, move: 'chase', turn: 1.7, spd: 10, va: (i / 6) * 6.283, life: 5, free: true }); }); }
  } },
  /** holds an umbrella over its friends: everything but fire stops at the cap until the cap is shot through */
  parasol: { step(S, e) {
    if (e.can === undefined) { e.can = e.canM = 80 * S.hpMul; } if (e.can <= 0) return;
    for (const b of S.pb) if (b.life > 0 && b.vy > 0 && b.type !== 'fire' && !b.aura && Math.abs(b.x - e.sx) < 2.7 && b.y > e.sy - 2.5 && b.y < e.sy - 0.8) {
      e.can -= b.dmg; b.life = 0; e.canHit = 0.1; if (S.r() < 0.4) S.emit('ping', { x: b.x, y: b.y }); if (e.can <= 0) { S.emit('torn', { e }); S.sfx('squish', e.sx); return; } }
  } },
  /** eats salvage. All of it comes back out if you get the thief */
  sundew: { step(S, e, d) {
    e.loot = e.loot || []; if (S.magnet) return; for (const q of S.picks) { if (q.note || q.k === 'secret' || q.k === 'fert' || q.t < 0.4 || e.loot.length > 11) continue; const dx = e.sx - q.x, dy = e.sy - q.y, D = Math.hypot(dx, dy); if (D > 9 || D > Math.hypot(S.p.x - q.x, S.p.y - q.y) * 1.2) continue;
      q.vx += (dx / D) * 90 * d; q.vy += (dy / D) * 90 * d; q.thief = S.t; if (D < 1.7) { e.loot.push([q.k, q.v]); q.y = -999; if (e.loot.length === 1) act(S, e, 'thief'); S.sfx('lob', e.sx); } }
  }, die(S, e) { for (const [k, v] of e.loot || []) S.drop(k, v, e.sx + S.r.range(-1.5, 1.5), e.sy); } },
  /** takes a breath, then blows you across the sky */
  dandelion: { step(S, e, d) {
    const q = (e.age + e.seed * 1.4) % 4.6, p = S.p; if (q > 2.3 && q < 3) { e.shakeX = 1; if (!e.br) { e.br = 1; S.emit('breath', { e, t: 0.7 }); S.sfx('warn', e.sx); } } else e.shakeX = 0; if (q < 2.3) e.br = 0;
    if (q >= 3 && q < 3.9) { const dx = p.x - e.sx, dy = p.y - e.sy, D = Math.hypot(dx, dy) || 1; if (e.br === 1) { e.br = 2; S.emit('gust', { e, a: Math.atan2(dy, dx) }); S.sfx('dive', e.sx); act(S, e, 'gust'); } if (D < 17 && !p.dead) { const k = 17 * (1 - D / 21) * d, v = S.view; p.x = clamp(p.x + (dx / D) * k, -v.hw + 0.9, v.hw - 0.9); p.y = clamp(p.y + (dy / D) * k, v.bot + 1.4, v.top - 2); } }
  } },
  /** two of them string a live wire between each other */
  urchin: { step(S, e) {
    if (e.lk > S.t || e.sy > S.view.top - 1) return; const o = near(S, e, 'urchin', 17); if (!o) return; e.lk = o.lk = S.t + 5.4; S._by = e.type; S.laser(e, { to: o, warn: 1.1, dur: 2.8, w: 0.5, dmg: 15 }); act(S, e, 'wire');
  } },
  /** past saving, and it knows: puts the nose down and comes for you */
  zombie: { step(S, e) { if (e.div || e.hp > e.max * 0.45 || e === S.captain) return; e.div = 1; e.move = 'chase'; e.turn = 1.15; e.spd = 15; e.age = 0; e.life = 1.6; e.guns = []; e.va = Math.atan2(S.p.y - e.sy, S.p.x - e.sx); S.emit('mayday', { e }); S.sfx('dive', e.sx); act(S, e, 'dive'); } },
  /** drags the air in while the drum is open, and you with it */
  thresher: { step(S, e) { const p = S.p; if (e.isOpen && e !== S.captain && !S.pull && p.y < e.sy && Math.abs(p.x - e.sx) < 15) { S.pull = { e, t: 0.12, k: Math.min(6, S.st.speed * 0.32) }; if (!e.pl) { e.pl = 1; act(S, e, 'drum'); } } } },
  /** comes down like a tree */
  birch: { die(S, e, type) {
    if (e.sy < S.view.bot * 0.4 || S.over) return; const x = e.sx, y = e.sy, by = e.type; S.emit('lane', { x, w: 1.9, t: 1 }); S.sfx('warn', x); act(S, e, 'timber');
    S.after(1, () => { S.emit('timber', { x, y }); S.sfx('boom2', x); S.shake = Math.max(S.shake, 0.7); const p = S.p; if (!p.dead && !S.over && Math.abs(p.x - x) < 2.1 && p.y < y) S.damage(18 * S.dmgK, p.x, p.y + 1, by); for (const q of S.enemies) if (q.crush && !q.dead && Math.abs(q.sx - x) < 2.6 + q.r && q.sy < y) { q.inv = false; q.crush(); S.hurt(q, 1e5, 'kinetic'); } for (const q of S.enemies) if (!q.dead && q !== S.boss && Math.abs(q.sx - x) < 2.2 + q.r && q.sy < y - 0.5) S.hurt(q, 150 * S.hpMul, 'kinetic'); });
  } },
};
/** a Grafted Horror takes the gun off whatever dies beside it */
export function graftOn(S, d) { if (d.free || d.isPart || d.type === 'graft' || !d.guns.length) return; for (const e of S.enemies) if (!e.dead && e.type === 'graft' && (e.took || 0) < 2 && Math.hypot(e.sx - d.sx, e.sy - d.sy) < 11) { e.took = (e.took || 0) + 1; const g = d.def.g[0]; if (!g || g.p === 'spawn') return; e.guns.push({ ...g, open: 0, t: 1.4, left: 0, a: 0, n0: 0 }); e.hp = Math.min(e.max, e.hp + e.max * 0.15); S.emit('heal', { x0: d.sx, y0: d.sy, x1: e.sx, y1: e.sy }); S.emit('grafted', { e }); S.sfx('squish', e.sx); act(S, e, 'graft'); return; } }
