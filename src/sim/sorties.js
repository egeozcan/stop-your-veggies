// One sortie per world has a rule of its own. These are the pieces those rules are made of.
import { TAU, clamp } from '../core/math.js';

export function sorties(S, L) {
  const hw = () => S.view.hw, top = () => S.view.top, W = S.worldN;
  return {
    /** the line under the score that says what this sortie wants; f returns [text, 0..1 or null, bad] */
    goal(name, f) { S.goal = name ? { name, f } : null; },
    /** a fight in the middle is over: back to ordinary flying */
    onward() { S.quiet = 0; S.captain = null; S.sqT = 0; S.emit('onward', {}); },

    /* ---- the chase ---- */
    /** vehicles that hold station ahead of you for a while and then get away */
    column(kinds, T = 13, dy = 0) { const n = kinds.length; kinds.forEach((k, i) => { const u = n > 1 ? i / (n - 1) - 0.5 : 0; S.spawn(k, { x: u * hw() * 1.5, dgs: 1 + (i % 2) * 2, pace: { x: u * hw() * 1.5, y: top() * (0.66 - (i % 2) * 0.3 - dy), T: T + i * 0.7 } }); S.haul.out++; }); },
    *overhaul(secs = 18) { for (let i = 0; i < secs * 5 && S.enemies.some((e) => e.pace && !e.dead); i++) yield 0.2; },

    /* ---- the slide ---- */
    /** something is coming up behind and it is not going to stop: d is how much of the bottom of the screen it has */
    front(k, to, o = {}) { if (!k) { if (S.front) { S.front.to = -9; S.front.v = 9; } return; } if (!S.front || S.front.k !== k) S.front = { k, d: -7, to, v: 3 }; if (to > S.front.to + 1.5) { S.sfx('warn'); S.shake = Math.max(S.shake, 0.6); if (o.say !== 0) S.emit('warnrear', {}); } S.front.to = to; S.front.v = o.v || 3.2; },

    /* ---- the tests ---- */
    /** a bomb goes off at the top of the sky. Whatever is behind concrete lives */
    *test(xs, o = {}) {
      const was = S.speedT, n = (S.tests = (S.tests || 0) + 1); for (const x of xs) S.spawn('bunker', { x: x * hw() * 1.1, inv: true, dgs: Math.abs(x) * 1.5 });
      S.speedT = 9; for (let i = 0; i < 60 && !S.enemies.some((e) => e.type === 'bunker' && !e.dead && e.sy < top() * 0.62); i++) yield 0.1;
      S.speedT = 1.1; S.glare = { x: (o.x || 0) * hw(), t: 0, T: o.T || 4.2, n, of: o.of || 5, on: 0 }; S.sfx('siren'); S.emit('banner', { a: `Test ${n} of ${o.of || 5}`, b: 'Put a bunker between you and the flash', warn: 1 });
      for (let i = 0; i < 90 && S.glare; i++) yield 0.1; S.speedT = was;
    },

    /* ---- the collectors ---- */
    /** an officer with a second trick, run for as long as they last */
    collector(type, name, title, trick, o) { const e = L.captain(type, name, title, o); S.fork(trick(e), 1); return e; },

    /* ---- the duel ---- */
    /** a boss who leaves with whatever health is left and comes back with it */
    duel(id, from, flee, say) { const b = L.boss(id); b.hp = b.max * from; b.flee = flee; b.bye = say; b.phase = 0; return b; },

    /* ---- the throat ---- */
    /** the walls breathe */
    throat(q) { S.sqHold = 1; S.squeeze(q, 'root'); },
    open() { S.sqHold = 0; S.sqT = 0; },
    /** a ring that closes on where you are, and bursts */
    noose(k, n = 9, R = 6, o = {}) { const cx = S.p.x, cy = S.p.y, g = S.r() * TAU; for (let i = 0; i < n; i++) { const a = g + (i / (n + 1.6)) * TAU; S.lob(clamp(cx + Math.cos(a) * R * 2.4, -hw(), hw()), cy + Math.sin(a) * R * 2.4, clamp(cx + Math.cos(a) * R, -hw() + 1, hw() - 1), cy + Math.sin(a) * R, o.t || 1.3, 1.7, 13, k); } S.sfx('lob', cx); },
    hard: W > 3,
  };
}

/** the bits of the simulation that only those sorties use */
export const RULES = {
  /** 0 in the open, 1 in the shadow of something solid */
  shade(x, y) { const G = this.glare; if (!G) return 1; const oy = this.view.top + 11; for (const b of this.enemies) { if (b.type !== 'bunker' || b.dead || b.sy < y + 0.4) continue; const u = (oy - y) / Math.max(1, oy - b.sy), cx = G.x + (b.sx - G.x) * u; if (Math.abs(x - cx) < 2.05 * u) return 1; } return 0; },
  stepGlare(dt) {
    const G = this.glare, p = this.p, v = this.view; G.t += dt;
    if (!G.on) { // for the autopilot: the nearest patch of shade
      let best = null, bd = 1e9; const oy = v.top + 11, y = Math.max(v.bot + 2, Math.min(p.y, v.bot * 0.3)); for (const b of this.enemies) { if (b.type !== 'bunker' || b.dead || b.sy < y + 1) continue; const u = (oy - y) / Math.max(1, oy - b.sy), x = G.x + (b.sx - G.x) * u; if (Math.abs(x) > v.hw - 1) continue; const d = Math.abs(x - p.x); if (d < bd) { bd = d; best = { x, y, r: 1.2 }; } } this.cover = best;
      if (G.t >= G.T) { G.on = 1; G.t = 0; G.hit = 0; this.shake = 1.4; this.sfx('boom2'); this.sfx('bossdie'); this.emit('glare', { x: G.x, y: v.top + 4 }); }
      return;
    }
    for (const b of this.eb) if (!this.shade(b.x, b.y)) b.life = 0;
    for (const e of this.enemies) if (!e.dead && e.type !== 'bunker' && !e.boss && !e.isPart && !e.def.struct && e.sy < v.top && !this.shade(e.sx, e.sy)) this.hurt(e, 170 * this.hpMul * dt, 'fire');
    G.hit -= dt; if (G.hit <= 0 && !this.shade(p.x, p.y)) { G.hit = 0.22; G.burnt = 1; this.damage(12 * this.dmgK, p.x, p.y + 1, 'flash'); }
    if (G.t > 1.25) { this.glare = null; this.cover = null; if (!G.burnt) { this.stats.score += 1500; this.stats.shaded = (this.stats.shaded || 0) + 1; } }
  },
  stepFront(dt) {
    const F = this.front, p = this.p, y = this.view.bot; F.d += clamp(F.to - F.d, -F.v * dt, F.v * dt); if (F.to < -8 && F.d < -7) { this.front = null; return; }
    const edge = y + F.d + 0.9; F.hit = (F.hit || 0) - dt; if (p.y < edge && !this.over) { p.y += Math.min(edge - p.y, 17 * dt); if (F.hit <= 0) { F.hit = 0.32; this.damage(9 * this.dmgK, p.x, p.y - 1, F.k); this.shake = Math.max(this.shake, 0.4); } }
    for (const e of this.enemies) if (!e.dead && !e.boss && !e.ground && e.age > 1 && e.sy < y + F.d - 0.5 && e.sy > y - 3 && !e.rear) this.hurt(e, 400 * dt * this.hpMul, 'kinetic'); for (const b of this.eb) if (b.y < y + F.d - 1) b.life = 0;
  },
  /** somebody important has seen enough of you for now */
  withdraw(b) { b.leaving = 0.01; b.inv = true; this.boss = null; this.clearBullets(true); this.shake = 0.7; for (const [k, v] of Object.entries(b.def.drop || {})) { const n = Math.round(v * this.lootMul * 0.22); if (n) this.drop(k, n, b.x, b.y); } this.emit('phase', { e: b, say: b.bye }); this.stats.score += 800; },
};
