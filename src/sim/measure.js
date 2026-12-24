// Test stand. Fires a loadout at fixed targets for a few seconds of simulated time, so that two builds can be compared honestly.
import { Sim } from './sim.js';
import { FRONT, REAR, SIDE } from './weapons.js';
import { computeStats } from './upgrades.js';
const STAND = { id: 'stand', world: 'w1', name: 'Test stand', hp: 1, rate: 0, speed: 0, terrain: { shape: 'farm', seed: 3 }, look: { biome: 'farm', time: 'day' }, *script() { for (;;) yield 60; } };
export function measure(lo, secs = 9, army = 'veg', rear = false) {
  const S = new Sim({ level: STAND, loadout: structuredClone(lo), view: { hw: 12, top: 13, bot: -13 }, seed: 5 }); let dmg = 0; const h0 = S.hurt.bind(S);
  for (const [x, y] of [[0, 6], [-3.2, 9], [3.2, 9]]) { const e = S.spawn('onion', { x, y, move: 'drift', vy: 1e-6, free: true }); e.hp = e.max = 1e9; e.r = 1.6; e.layer = 0; e.def = { ...e.def, g: [], army, split: null, death: null, layers: 0, trait: null }; }
  if (rear) for (const [x, y] of [[0, -11], [-7.5, -5], [7.5, -5]]) { const e = S.spawn('onion', { x, y, move: 'drift', vy: 1e-6, free: true }); e.hp = e.max = 1e9; e.r = 1.6; e.layer = 0; e.w = 0.45; (S.rears ||= new Set()).add(e.id); e.def = { ...e.def, g: [], army, split: null, death: null, layers: 0, trait: null }; }
  // homing shots pick the nearest thing ahead of them, so the ones behind are only there for guns that point that way
  S.damage = () => false; const sh = S.shot.bind(S); S.shot = (k, x, y, a, v, d, o = {}) => sh(k, x, y, a, v, d, o.hom && Math.sin(a) > 0 ? { ...o, fore: 1 } : o); S.hurt = (e, n, t, s) => { const b = e.hp; h0(e, n, t, s); dmg += Math.max(0, b - e.hp) * (e.w || 1); }; S.p.x = 0; S.p.y = -6;
  const n = Math.round(secs * 60), warm = 60; for (let i = 0; i < n + warm; i++) { if (i === warm) dmg = 0; S.p.x = Math.sin(i * 0.02) * 0.8; S.step({ dx: 0, dy: 0, fire: true }); S.events.length = 0; S.eb.length = 0; } return dmg / secs;
}
/** energy the fitted guns ask for, per second */
export function loadOf(lo) { const r = computeStats(lo).rate, l = (id) => lo.levels[id] || 1, per = (d, id) => (d ? d.cost(l(id)) / (d.rate ? d.rate(l(id)) * r : 1) : 0); return per(FRONT[lo.front], lo.front) + per(REAR[lo.rear], lo.rear) + per(SIDE[lo.left], lo.left) + per(SIDE[lo.right], lo.right); }
