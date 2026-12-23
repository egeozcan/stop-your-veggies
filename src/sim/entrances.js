// How each army comes on: the first thing you see in a sortie, and you should know whose sortie it is before you can read the name.
import { TAU, sat } from '../core/math.js';
const K = { veg: ['radish', 10], wood: ['samara', 14], thorn: ['burr', 12], wet: ['midge', 13], fungi: ['sporeling', 11], flower: ['daisy', 15], root: ['rootling', 12], fruit: ['banana', 7] };
const EXTRA = { veg: 'caps', wood: 'resin', thorn: 'silica', wet: 'spore', fungi: 'spore', flower: 'resin', root: 'spore', fruit: 'silica' };

export function* entrance(S, army) {
  const D = K[army]; if (!D || S.ffwd) return; const [type, n] = D, hw = S.view.hw, top = S.view.top, F = { n, k: 0, army, res: EXTRA[army] }, all = []; yield 1;
  const go = (i, fn, o = {}) => { const e = S.spawn(type, { x: 0, y: top + 6, move: 'fn', fn, ang: -Math.PI / 2, fm: F, ...o }); if (e) { e.fi = i; fn(e, 0); all.push(e); } return e; }, loose = (e, o = {}) => { if (e.move !== 'fn') return; e.move = 'chase'; e.turn = 1.2; e.spd = 10; e.va = e.ang; e.age = 0; e.life = 3; Object.assign(e, o); };
  const set = (e, x, y) => { const dx = x - e.x, dy = y - e.y; if (Math.hypot(dx, dy) > 0.01) e.ang = Math.atan2(dy, dx); e.x = x; e.y = y; };
  if (army === 'veg') { // on parade: two files, in step, eyes front. Then somebody shouts
    for (let i = 0; i < n; i++) { const c = i % 2 ? 1 : -1, r = i >> 1; go(i, (e, t) => { const b = t / 0.42, s = Math.floor(b) + sat((b % 1) * 3); e.x = c * hw * 0.34; e.y = top + 2 + r * 2.3 - s * 1.7; e.lift = Math.sin(sat((b % 1) * 3) * Math.PI) * 0.5; e.ang = -Math.PI / 2; if (t > 4.1 + r * 0.12) loose(e, { va: -Math.PI / 2 - c * 0.5 }); }); }
    yield 5;
  } else if (army === 'wood') { // one gust, and the whole tree lets go at once
    S.emit('gust', { dir: 1 }); for (let i = 0; i < n; i++) go(i, (e, t) => { const u = t - i * 0.11; set(e, -hw - 2 + u * 9, top * 0.72 - u * 2.6 + Math.sin(u * 3.1) * 3.2); if (e.x > hw + 2) e.gone = e.dead = true; });
    yield 4.6;
  } else if (army === 'thorn') { // a wheel, rolling down the main street
    const c = S.r.sign(); for (let i = 0; i < n; i++) go(i, (e, t) => { const a = (i / n) * TAU - c * t * 2.6, x = c * (-hw * 0.5 + Math.sin(t * 0.75) * hw * 0.55), y = top + 5 - t * 5.2; e.x = x + Math.cos(a) * 3.5; e.y = y + Math.sin(a) * 3.5; e.ang = a - c * Math.PI / 2; if (t > 3.5) loose(e, { va: e.ang, turn: 0.4, spd: 15, life: 2 }); });
    yield 4.4;
  } else if (army === 'wet') { // something long, just under the surface. Then not under it
    const c = S.r.sign(); for (let i = 0; i < n; i++) go(i, (e, t) => { const u = t - i * 0.14, d = Math.sin(u * 2.2); set(e, c * Math.sin(u * 1.35) * hw * 0.72, top + 1 - u * 4.6); e.lift = d * 1.2; e.cloak = d < -0.35 ? 0.85 : 0; if (e.y < S.view.bot - 2) e.gone = e.dead = true; }, { scale: 1.3 - i * 0.045 });
    yield 5.6;
  } else if (army === 'fungi') { // a fairy ring. You are what it is round
    const cx = S.p.x, cy = Math.min(S.p.y + 1, -2); S.emit('ring14', { x: cx, y: cy }); S.sfx('warn'); for (let i = 0; i < n; i++) { const a = (i / (n + 1)) * TAU + 1.5; go(i, (e, t) => { const R = 8.6 - Math.max(0, t - 1) * 0.95; e.x = cx + Math.cos(a + t * 0.34) * R; e.y = cy + Math.sin(a + t * 0.34) * R; e.lift = -5 * (1 - sat(t * 1.6 - i * 0.05)); if (t > 5) loose(e, { va: a, turn: 0, spd: 13, life: 1 }); }); }
    yield 5.6;
  } else if (army === 'flower') { // it opens. It is meant to be admired
    for (let i = 0; i < n; i++) go(i, (e, t) => { const a = (i / n) * TAU + t * 0.55, o = sat(t / 1.8), R = (2.2 + 4.2 * Math.abs(Math.cos(a * 2.5 - t * 1.4))) * o; e.x = Math.cos(a) * R; e.y = top * 0.52 + Math.sin(a) * R * 0.8 + 9 * (1 - o); e.ang = a; if (t > 4.4) loose(e, { va: a, turn: 2.4, spd: 11, life: 1.6 }); });
    yield 5.2;
  } else if (army === 'root') { // two hands, closing
    S.emit('ring14', { x: 0, y: 0 }); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, f = i >> 1; go(i, (e, t) => { const u = sat((t - f * 0.12) / 2.6), c = 1 - (1 - u) ** 2, bend = Math.sin(((f + 0.5) / (n / 2)) * Math.PI); e.x = s * (hw + 2 - c * (hw * (0.42 + bend * 0.32))); e.y = top * 0.8 - f * 3.6 - c * 1.5; e.ang = s > 0 ? Math.PI : 0; if (t > 3.6 + f * 0.14) loose(e, { va: e.ang, turn: 1.6, spd: 14, life: 1.5 }); }); }
    yield 5;
  } else { // fruit: whatever that was meant to be
    for (let i = 0; i < n; i++) go(i, (e, t) => { const u = t - i * 0.2; e.x = (i - (n - 1) / 2) * 3.6; e.y = top + 2 - u * 6 + Math.abs(Math.sin(u * 4)) * 4; e.ang = u * 5; if (e.y < S.view.bot - 2) e.gone = e.dead = true; }); yield 4;
  }
}
