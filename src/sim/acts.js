// Things plants do that are not shooting. `step` runs every tick while the plant is awake and on screen, `die` when it is killed.
import { clamp } from '../core/math.js';

const near = (S, e, type, R) => { let o = null, bd = R; for (const q of S.enemies) { if (q === e || q.dead || q.type !== type || q.lk > S.t || q.sy > S.view.top) continue; const d = Math.hypot(q.sx - e.sx, q.sy - e.sy); if (d < bd) { bd = d; o = q; } } return o; };
/** first time this player meets the trick, somebody says what it was */
const act = (S, e, name) => S.emit('act', { e, name, type: e.type });

export const ACTS = {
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
