// Choreography vocabulary for level scripts. Positions are normalised to the playfield (-1..1),
// so portrait phones and wide monitors get the same dance on a different floor.
import { sorties } from './sorties.js';
import { setpieces } from './setpieces.js';
import { TAU } from '../core/math.js';
export const PATHS = {
  S: [[-0.7, 1.2], [-0.72, 0.55], [-0.1, 0.25], [0.65, 0], [0.7, -0.5], [0.3, -1.4]],
  sweep: [[-1.25, 0.75], [-0.5, 0.62], [0.3, 0.3], [0.75, 0.55], [1.35, 0.8]],
  hook: [[-0.55, 1.2], [-0.6, 0.3], [-0.3, -0.15], [0.15, 0.05], [0.35, 0.5], [0.6, 1.4]],
  U: [[-0.8, 1.2], [-0.75, 0.2], [-0.4, -0.3], [0.4, -0.3], [0.75, 0.2], [0.8, 1.4]],
  loop: [[-0.2, 1.2], [-0.1, 0.5], [0.45, 0.25], [0.6, 0.6], [0.25, 0.85], [-0.2, 0.45], [-0.5, -0.2], [-0.7, -1.4]],
  cross: [[-1.2, 0.95], [-0.4, 0.45], [0.4, 0.05], [1.35, -0.5]],
  rise: [[-0.75, -1.25], [-0.8, -0.3], [-0.55, 0.45], [0, 0.6], [0.55, 0.45], [0.85, 0.75], [1.4, 0.95]],
  riseC: [[-0.92, -1.25], [-0.88, 0.2], [-0.6, 0.75], [-0.2, 0.4], [0.1, -0.3], [0.2, -1.4]],
  dropin: [[-0.3, 1.2], [-0.3, 0.2], [-0.35, -0.4], [-0.9, -0.7], [-1.4, -0.6]],
  zig: [[-0.85, 1.2], [0.5, 0.7], [-0.5, 0.3], [0.5, -0.1], [-0.6, -0.5], [0.1, -1.4]],
  spiral: [[0, 1.2], [0.6, 0.7], [0.5, 0.15], [-0.1, 0], [-0.5, 0.35], [-0.2, 0.7], [0.3, 0.5], [0.3, 0], [0, -0.4], [0, -1.4]],
  straight: [[0, 1.2], [0, 0], [0, -1.4]],
  boomer: [[-0.9, 1.15], [-0.5, 0], [0.1, -0.5], [0.6, -0.1], [0.7, 0.6], [0.2, 0.9], [-0.6, 1.4]],
  side: [[-1.3, 0.35], [-0.6, 0.35], [0, 0.1], [0.5, 0.35], [1.4, 0.35]],
};
/** how each army's heavies arrive: null flies in from the top, the rest drop out of the sky, burst from the ground, or come round the side or from behind */
const ENTER = { veg: [null, 'side', 'drop'], wood: ['drop', null, 'side'], thorn: ['burst', null, 'side'], wet: ['burst', 'side', null], fungi: ['burst', 'drop', null], flower: ['drop', 'side', null], root: ['burst', 'drop', 'rear', 'side'] };
export function makePhrases(S) {
  S.army = { w1: 'veg', w2: 'wood', w3: 'thorn', w4: 'wet', w5: 'fungi', w6: 'flower', w7: 'root' }[S.level.world] || 'veg';
  const v = () => S.view, top = () => v().top, hw = () => v().hw;
  const L = { PATHS, S,
    /* one raider per army, and nobody else moves like them */
    *skippers(n = 5, gap = 0.4) { const o = S.r() * 6; for (let i = 0; i < n; i++) { S.spawn('beet', { x: Math.sin(i * 2.4 + o) * hw() * 0.75, y: top() + 2 }); yield gap; } },
    *pack(n = 4, side = 0, type = 'dogwood') { const q = side || S.r.sign(); for (let i = 0; i < n; i++) { S.spawn(type, { x: q * (hw() - 1.3), y: top() + 2.5, fs: q, li: i, move: 'flank' }); yield 0.16; } },
    *leapers(n = 6, gap = 0.3) { const o = S.r() * 6; for (let i = 0; i < n; i++) { S.spawn('cholla', { x: Math.sin(i * 2.4 + o) * hw() * 0.8, y: top() + 2 }); yield gap; } },
    raft(c = 7, r = 3, o = {}) { const gx = 2.15, C = Math.min(c, Math.floor((hw() * 1.45) / gx) + 1), R = { x: 0, y: top() + 2 + r * 2, ty: top() * 0.78, dir: S.r.sign(), W: ((C - 1) / 2) * gx, n0: C * r }; for (let j = 0; j < r; j++) for (let i = 0; i < C; i++) { const e = S.spawn('duckweed', { raft: R, rx: (i - (C - 1) / 2) * gx, ry: j * 2.05, x: 0, y: top() + 8, hpX: o.hpX || 1 }); for (const g of e.guns) g.t = 1.5 + S.r() * 6; } },
    *toss(n = 6, gap = 0.35, type = 'earthstar') { S.emit('warnrear', {}); S.sfx('warn'); yield 0.9; const V = Math.sqrt(2 * 15 * (top() * 1.35 - v().bot + 2)); for (let i = 0; i < n; i++) { const x = (i % 2 ? 1 : -1) * S.r.range(0.25, 0.92) * hw(); S.spawn(type, { x, y: v().bot - 2, vy: V * S.r.range(0.86, 1.02), vx: -x * S.r.range(0.05, 0.4), move: 'toss' }); yield gap; } },
    contra(xs = [-0.5, 0, 0.5], o = {}) { return xs.map((x, i) => S.spawn('poppy', { x: x * hw(), rx: x * hw(), y: top() + 2 + (o.stag ? (i % 2) * 3 : 0), vy2: o.spd })); },
    cradles(xs, o = {}) { return L.hold('cradle', xs, { exit: 1, time: 10, enter: null, strafe: 1.5, ...o }); },
    /** single unit */
    one(type, o = {}) { const x = (o.x || 0) * hw(); return S.spawn(type, { ...o, x, y: o.y != null ? o.y * top() : top() + 2.5, ...(o.hx != null ? { hx: o.hx * hw(), hy: (o.hy ?? 0.5) * top() } : {}) }); },
    /** follow-the-leader along a named path: the signature Tyrian stream */
    *stream(type, path, n = 6, o = {}) { const { gap = 0.24, mir = false, spd = 13, both = false, ...rest } = o; for (let i = 0; i < n; i++) { const sp = { path, spd, ...rest, ...(i === n - 1 && o.gift ? {} : { gift: null }) }; S.spawn(type, { ...sp, mir }); if (both) S.spawn(type, { ...sp, mir: !mir }); yield gap; } },
    /** V formation flying straight down */
    vee(type, n = 5, o = {}) { const c = (o.x || 0) * hw(), g = o.gapX || 2.4, up = o.up; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; S.spawn(type, { ...o, x: c + k * g, y: up ? v().bot - 2 - Math.abs(k) * 1.5 : top() + 2.5 + Math.abs(k) * 1.6 * (o.inv ? -1 : 1) + (o.inv ? n : 0), move: 'drift', vy: up ? o.spd || 9 : -(o.spd || 8), sway: o.sway || 0 }); } },
    line(type, n = 6, o = {}) { const w = (o.w || 0.85) * hw(); for (let i = 0; i < n; i++) S.spawn(type, { ...o, x: n > 1 ? -w + (2 * w * i) / (n - 1) : 0, y: top() + 2.5 + (o.stag ? (i % 2) * 2.4 : 0), move: o.move || 'drift', vy: -(o.spd || 6) }); },
    /** three reels come down, stop one after the other, and pay out */
    fruitMachine(kinds = ['lemon', 'cherry', 'grapes']) { const m = Math.min(1, hw() / 13); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) L.one(kinds[S.r.int(0, kinds.length - 1)], { x: ((c - 1) * 7 * m) / hw(), y: (top() + 3 + r * 4 + c * 5) / top(), move: 'hover', hx: ((c - 1) * 7 * m) / hw(), hy: 0.78 - r * 0.29, hold: 6.5 - c * 0.5, spd: 13, habit: 'post', strafe: 0, exit: 1, hpX: 0.75, gx: [{ p: 'aimed', n: 1, burst: 2, gap: 0.25, every: 2.6, first: 1.2 + c * 0.7, spd: 8, b: 'juice' }] }); },
    /** heavies that enter, hold station, and leave */
    hold(type, xs, o = {}) {
      const a = Array.isArray(xs) ? xs : [xs], cyc = ENTER[S.army] || ENTER.veg, early = S.level.id === '1-1', en = o.enter !== undefined ? o.enter : o.from != null || early ? null : cyc[(S.hc = (S.hc || 0) + 1) % cyc.length];
      return a.map((x, i) => { const side = Math.sign(x || (S.hc & 1 ? 1 : -1)), Q = { ...o, x: (o.from != null ? o.from : x) * hw(), y: top() + 3 + i * 0.6, move: 'hover', hx: x * hw(), hy: (o.y ?? 0.55) * top() - (o.stag ? (i % 2) * 3 : 0), strafe: (o.strafe ?? 0.12) * hw(), hold: o.time || 9, spd: o.spd || 9, exit: o.exit || -1 };
        if (en === 'side') { Q.x = side * (hw() + 3 + i); Q.y = Q.hy + 2; } else if (en === 'rear') { Q.x = side * (hw() - 1); Q.y = v().bot - 3 - i * 2; Q.spd = 13; if (!i) { S.emit('warnrear', {}); S.sfx('warn'); } } else if (en) { Q.x = Q.hx; Q.y = Q.hy; Q.ent = { k: en, t: -i * 0.22, T: en === 'drop' ? 1.05 : 1.25 }; }
        return S.spawn(type, Q); });
    },
    /** big one with small ones circling it */
    escort(big, small, n = 5, o = {}) { const [c] = L.hold(big, [o.x || 0], { enter: null, ...o }); for (let i = 0; i < n; i++) S.spawn(small, { x: c.x, y: c.y, move: 'orbit', center: c, oR: (o.R || 3.6), oa: (i / n) * TAU, ow: o.ow || 1.7, turn: 1.4, spd: 10 }); return c; },
    *rain(type, n = 14, dt = 0.18, o = {}) { let last = 9; for (let i = 0; i < n; i++) { let x = S.r.range(-0.92, 0.92); if (Math.abs(x - last) < 0.25) x = -x; last = x; S.spawn(type, { ...o, x: x * hw(), move: o.move || 'drift', vy: -(o.spd || 9) * S.r.range(0.85, 1.2), sway: o.sway ?? 2 }); yield dt; } },
    *dives(type, n = 5, dt = 0.4, o = {}) { for (let i = 0; i < n; i++) { const x = o.track ? S.p.x / hw() + S.r.range(-0.15, 0.15) : ((i * 0.618 + (o.x0 || 0)) % 1) * 1.7 - 0.85; S.spawn(type, { ...o, x: Math.max(-0.93, Math.min(0.93, x)) * hw(), move: 'dive', hy: (o.hy ?? S.r.range(0.45, 0.8)) * top() }); yield dt; } },
    /** from behind. warns first */
    *behind(type, n = 6, o = {}) { S.emit('warnrear', {}); S.sfx('warn'); yield 1.1; yield* L.stream(type, o.path || 'rise', n, { spd: 14, ...o }); },
    *logs(xs, dt = 0.35) { for (const x of xs) { S.spawn(S.worldN === 7 ? 'taproot' : 'log', { x: (x === 'p' ? S.p.x : x * hw()) }); yield dt; } },
    /** solid wall with one gap */
    wall(gap = 0, o = {}) { const w = 2.75, n = Math.ceil((hw() * 2) / w); for (let i = 0; i < n; i++) { const x = -hw() + w / 2 + i * w; if (Math.abs(x - gap * hw()) < (o.gapW || 3)) continue; S.spawn(o.type || 'wall', { x, y: top() + 2, move: 'drift', vy: -(o.spd || 5.5), g0: 1 }); } },
    /** ground targets on the terrain, x in -1..1 of the *ground* visible width */
    g(type, xs, o = {}) { const a = Array.isArray(xs) ? xs : [xs]; const G = hw() * 1.18; return a.map((x) => S.spawn(type, { ...o, x: x * G })); },
    *glane(type, x, n, dt = 0.9, o = {}) { for (let i = 0; i < n; i++) { L.g(type, [x + (i % 2 ? 0.08 : -0.08)], o); yield dt; } },
    beds(xs, guard) { L.g('bed', xs); if (guard) L.g(guard, xs.map((x) => x + (x > 0 ? -0.22 : 0.22))); },
    /** a few extra bars from the army's songbook, chosen per level */
    *reprise(army, n, from = 0) { const B = BARS[army]; if (!S.halfway) { S.halfway = 1; yield 'cp'; } for (let i = 0; i < n; i++) { yield* B[(from + i) % B.length](L, S); yield 0.8; } },
    /** a chain on one path; cut it and everything behind the cut breaks off and comes for you */
    *train(types, path, o = {}) { const id = ++S.pid, spd = o.spd || 8.5, n = types.length; for (let i = 0; i < n; i++) { const e = S.spawn(types[i], { path, mir: o.mir, spd, link: id, li: i, scale: o.scale || 1, hpX: o.hpX || 1.4, turn: 1.3 }); yield (e.r * 1.75 * (o.scale || 1)) / spd; } },
    /** two units joined by a live beam */
    tether(type, x0, x1, o = {}) { const mk = (x, y) => S.spawn(type, { x: x * hw(), y: top() + 3 + y, move: 'drift', vy: -(o.spd || 4.5), hpX: o.hpX || 1.3 }); const a = mk(x0, 0), b = mk(x1, o.tilt || 0); S.laser(a, { to: b, w: 0.5, warn: 1.6, dur: 60, dmg: 18, len: 1 }); return [a, b]; },
    /** a tethered pair wheeling round a common centre */
    pinwheel(type, x = 0, o = {}) { const mk = (q) => S.spawn(type, { x: 0, y: top() + 9, move: 'spin', cx: x * hw(), cy: top() + 6, oR: o.R || 5, oa: q, ow: o.ow || 0.9, vy: o.spd || 3.4, hpX: o.hpX || 1.3 }); const a = mk(0), b = mk(Math.PI); S.laser(a, { to: b, w: 0.5, warn: 1.4, dur: 60, dmg: 18, len: 1 }); },
    /** a wheel of n on rotating spokes, rolling down the field */
    carousel(type, n = 6, o = {}) { for (let i = 0; i < n; i++) S.spawn(type, { x: 0, y: top() + 9, move: 'spin', cx: (o.x || 0) * hw(), cy: top() + 6 + (o.dy || 0), oR: (o.R || 5) * Math.min(1, hw() / 14), oa: (i / n) * TAU, ow: o.ow || 1, vy: o.spd || 4 }); if (o.core) S.spawn(o.core, { x: (o.x || 0) * hw(), y: top() + 6 + (o.dy || 0), move: 'drift', vy: -(o.spd || 4) }); },
    /** two diagonal files that cross in the middle */
    *scissors(type, n = 7, o = {}) { const vx = o.vx || 11, vy = -(o.vy || 9); for (let i = 0; i < n; i++) { for (const s of [-1, 1]) S.spawn(type, { ...o, x: s * (hw() + 1.5), y: top() * (o.y ?? 0.95), move: 'drift', vx: -s * vx, vy, sway: 0 }); yield o.gap || 0.2; } },
    /** half the field at a time, left then right, with a step between */
    *ladder(type, rows = 5, o = {}) { let s = S.r.sign(); for (let r = 0; r < rows; r++) { const g = 2.5, n = Math.ceil((hw() * 1.05) / g); for (let i = 0; i < n; i++) S.spawn(type, { ...o, x: s * (hw() - 1 - i * g), y: top() + 2.5, move: 'drift', vy: -(o.spd || 8), sway: 0 }); s = -s; yield o.dt || 1; } },
    /** a heavy at the point of a wedge */
    spear(big, small, n = 6, o = {}) { const c = (o.x || 0) * hw(); S.spawn(big, { x: c, y: top() + 3, move: 'drift', vy: -(o.spd || 5) }); for (let i = 1; i <= n / 2; i++) for (const s of [-1, 1]) S.spawn(small, { x: c + s * i * 2.3, y: top() + 3 + i * 1.7, move: 'drift', vy: -(o.spd || 5), sway: 0 }); },
    /** a pair low on either flank, shooting across you */
    crossfire(type, o = {}) { return L.hold(type, [-0.9, 0.9], { enter: 'side', y: 0.05, strafe: 0.02, time: 7, ...o }); },
    /** they were under you all along */
    ambush(type, n = 6, o = {}) { const a0 = S.r() * TAU, cx = S.p.x * 0.5, cy = Math.min(2, S.p.y + 5), R = o.R || 7; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, x = Math.max(-hw() + 1.5, Math.min(hw() - 1.5, cx + Math.cos(a) * R)), y = Math.max(v().bot * 0.6, Math.min(top() - 2, cy + Math.sin(a) * R)); S.spawn(type, { x, y, move: 'hover', hx: x, hy: y, hold: o.time || 5, strafe: 1, spd: 9, exit: 1, ent: { k: 'burst', t: -i * 0.12, T: 1.3 } }); } },
    /** a closing ring with one way out */
    encircle(type, n = 16, o = {}) { const g = S.r() * TAU, cx = S.p.x * 0.6, cy = S.p.y * 0.5; S.sfx('warn'); for (let i = 0; i < n; i++) { const oa = g + ((i + 1.5) / (n + 2)) * TAU; S.spawn(type, { move: 'close', cx, cy, oR: 23, oa, ow: o.ow ?? 0.45, cs: o.cs || 4.4, x: cx + Math.cos(oa) * 23, y: cy + Math.sin(oa) * 23 }); } },
    /** block of infantry in step, side to side and always closer */
    phalanx(type, cols = 6, rows = 3, o = {}) { const gx = o.gx || 2.6, gy = o.gy || 2.4, amp = Math.max(1, hw() - (cols * gx) / 2 - 0.6); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = o.core && r === rows - 1 && Math.abs(c - (cols - 1) / 2) < 1 ? o.core : type; S.spawn(k, { move: 'march', mx: (c - (cols - 1) / 2) * gx, x: (c - (cols - 1) / 2) * gx, y: top() + 2 + (rows - r) * gy, amp, spd: o.spd || 3.2, trait0: 1 }); } },
    /** gunships that come up behind and stay on your tail */
    *pursuit(type, xs, o = {}) { S.emit('warnrear', {}); S.sfx('warn'); yield 1; for (const x of xs) S.spawn(type, { x: x * hw(), y: v().bot - 3, move: 'hover', habit: o.habit || 'x', hx: x * hw(), hy: v().bot * 0.74, strafe: 0.3 * hw(), hold: o.time || 9, spd: o.spd || 10, exit: 1, rear: 1, ang: Math.PI / 2, gx: o.gx || [{ p: 'aimed', n: 1, burst: 4, gap: 0.12, every: 1.7, first: 0.8, spd: 11, b: o.b || 'pea' }] }); },
    /** a fortress: a hothouse that cannot be hurt until its battery is silenced */
    fort(x, kinds, o = {}) { const G = hw() * 1.18, n = kinds.length; const guards = kinds.map((k, i) => { const a = (i / n) * TAU + (o.rot || 0.5); return S.spawn(k, { x: x * G + Math.cos(a) * 5.2, dgs: 5 + Math.sin(a) * 4.4 }); }); return S.spawn('core', { x: x * G, dgs: 5, guards, inv: true, hpX: o.hpX || 1, ...(o.note ? { note: o.note } : {}), gift: o.gift }); },
    /** armoured column on the move, with the pay waggon at the back */
    *convoy(kinds, x, o = {}) { for (let i = 0; i < kinds.length; i++) { L.g(kinds[i], [x], { gv: o.v ?? 2.6 }); yield o.gap || 0.8; } },
    /** crosswind: shoves the plane, carries the light stuff */
    *gust(dir, secs, type, n = 20) { S.wind = dir * 7.5; S.windT = secs; S.emit('gust', { dir, secs }); S.sfx('wind'); for (let i = 0; i < n; i++) { S.spawn(type, { x: -dir * (hw() + 2), y: S.r.range(-0.55, 1) * top(), move: 'drift', vx: dir * S.r.range(13, 19), vy: -S.r.range(1, 4), sway: 0 }); yield secs / n; } },
    /** lightning down a lane you have a second to leave */
    bolt(x, o = {}) { const X = x === 'p' ? S.p.x : x * hw(), e = { sx: X, sy: top() + 3, def: { army: 'wet' }, frozen: 0 }; S.laser(e, { a: -Math.PI / 2, w: o.w || 1.7, warn: o.warn || 1, dur: 0.24, dmg: 40, len: 60, bolt: 1 }); },
    /** shock rings with a gap to find */
    *shock(n = 3, k = 'flame', o = {}) { const cx = (o.x || 0) * hw(), cy = (o.y ?? 0.35) * top(); for (let q = 0; q < n; q++) { S.emit('blast', { x: cx, y: cy, R: 6, k: 'fire' }); S.sfx('boom2'); S.shake = 1; const N = 46, g = S.aim(cx, cy) + S.r.range(-0.9, 0.9); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; if (Math.abs(((a - g + Math.PI * 5) % TAU) - Math.PI) > (o.gap || 0.24)) S.bullet(k, cx, cy, a, 8.2); } yield o.dt || 1.25; } },
    /** walls whose gap wanders: fly the hedge */
    *maze(n = 8, o = {}) { let g = 0; for (let i = 0; i < n; i++) { g = Math.max(-0.72, Math.min(0.72, g + S.r.sign() * S.r.range(0.25, o.step || 0.5))); L.wall(g, { spd: o.spd || 8, gapW: o.gapW || 3.4 }); if (o.with && i % 2) L.one(o.with, { x: g, move: 'drift', vy: -(o.spd || 8), y: 1.45 }); yield o.dt || 1.15; } },
    /** Mother's collection: pale copies of officers you have already put down, all at once */
    *ghosts() { const G = [['onion', 'strafe', -0.6], ['birch', 'peek', 0.6], ['pear', 'dash', 0], ['parasol', 'circle', -0.5], ['orchid', 'mirror', 0.5]]; for (const [t, habit, x] of G) { const e = S.spawn(t, { x: x * hw(), y: top() + 4, move: 'hover', hx: x * hw(), hy: top() * 0.55, hold: 16, habit, scale: 1.45, hpX: 2.2, cloak: 0.4 }); e.r *= 1.4; e.def = { ...e.def, split: null }; yield 3.6; } yield 5; },
    /** background harassment from the army's light units, so heavies never fight alone */
    *pressure() { const B = LIGHT[S.army] || LIGHT.veg, W = S.worldN; let i = S.r.int(0, 5); yield 9; for (;;) { if (!S.boss && !S.captain && !S.over && !S.quiet && S.threat() < 3.2 + W * 0.45) yield* B[i++ % B.length](L, S); for (let w = S.r.range(3.4, 5.2) - W * 0.12; w > 0; w -= 0.4) { yield 0.4; if (S.threat() < 0.4) w -= 1.2; } } },
    /** an outsized officer with its own name plate; levels without a boss end on one */
    captain(type, name, title, o = {}) {
      S.quiet = 1; S.emit('warncap', { name }); S.sfx('siren'); const { loot, half, taunt, ...rest } = o;
      const e = S.spawn(type, { scale: 1.75, hpX: 9, ...rest, x: 0, y: top() + 5, move: 'hover', hx: 0, hy: (o.y ?? 0.5) * top(), hold: 1e9, habit: o.habit || 'strafe' });
      e.r *= 1.6; e.wear = o.wear; e.taunt = taunt; e.onhalf = half; S.bossName = name; e.def = { ...e.def, army: e.def.army, name, title, score: 2500, death: null, split: null, drop: { scrap: 26, ...(loot || {}) } }; S.captain = e; return e;
    },
    /** the big machine of the army: comes in alone, gets its name on the board, and stays until one of you has had enough */
    *heavy(type, title, o = {}) {
      S.emit('banner', { a: S.kinds[type].name, b: title }); S.sfx('siren'); yield 0.8; const [e] = L.hold(type, [o.x || 0], { time: 22, enter: null, y: 0.6, scale: 1.2, ...o }); e.r *= 1.12; e.def = { ...e.def, title }; S.heavy = e; for (let i = 0; i < 48 && !e.dead && !e.gone && !S.ffwd; i++) yield 0.5; yield 1.2;
    },
    boss(id) { S.emit('warnboss', { id }); S.sfx('siren'); const b = S.spawnBoss(id); S.bossName = b?.def?.name || S.boss?.def?.name; return b; },
    /** the Scarecrow comes past with her deck guns going and throws you something */
    airship(x = -0.35) { S.emit('banner', { a: 'The Scarecrow', b: 'Friendly guns' }); S.sfx('horn'); S.ally('airship', { x }); },
    trawler() { S.emit('banner', { a: 'Trawler off the stern', b: 'See her across. She takes hits meant for you' }); S.sfx('horn'); S.boat(); },
    dusters() { S.emit('banner', { a: 'The Farm Bureau', b: 'People you dug up, flying whatever they could find' }); S.sfx('horn'); S.dusters(); },
    seedlings(n = 24) { S.emit('banner', { a: 'The seedlings', b: 'They have picked a side' }); S.sfx('power'); S.ally('sprout', { n }); },
    speed(s) { S.speedT = s; }, say(who, text) { S.emit('say', { who, text }); },
    gift(k, x = 0) { const e = S.spawn('crate', { x: x * hw() * 1.1, gift: k }); return e; },
    note(id, x = 0) { return S.spawn('crate', { x: x * hw() * 1.1, note: id, noteCrate: 1 }); },
    secret(id, x, type = 'crate') { return S.spawn(type, { x: x * hw() * 1.15, secret: id, hpX: 5, odd: 1 }); },
  };
  return Object.assign(L, sorties(S, L), setpieces(S, L));
}

/** Light harassment per army: 1-2 s of fodder, chosen to arrive from an angle the heavies are not covering. */
const st = (t, p, n, o) => function* (L, S) { yield* L.stream(t, p, n, { gap: 0.13, mir: S.r() < 0.5, ...o }); };
const LIGHT = {
  veg: [function* (L) { yield* L.skippers(4, 0.3); }, st('radish', 'cross', 7), st('zucchini', 'side', 3, { gap: 0.5 }), st('radish', 'hook', 7), function* (L) { yield* L.dives('carrot', 3, 0.35, { track: true }); }, st('sprout', 'sweep', 5, { gap: 0.25 })],
  wood: [function* (L) { yield* L.pack(4); }, st('leafbat', 'side', 12, { gap: 0.08, spd: 16 }), st('samara', 'cross', 7), function* (L) { yield* L.logs(['p'], 0.4); }, st('leafbat', 'hook', 12, { gap: 0.08, spd: 17 }), st('samara', 'boomer', 8)],
  thorn: [function* (L) { yield* L.leapers(4, 0.3); }, st('burr', 'side', 9), function* (L) { yield* L.rain('tumble', 3, 0.35, { move: 'bounce' }); }, st('burr', 'dropin', 9, { spd: 15 }), st('burr', 'cross', 8, { both: true })],
  wet: [st('midge', 'side', 12, { gap: 0.09, spd: 15 }), function* (L) { yield* L.dives('cattail', 3, 0.4, { track: true }); }, st('kelp', 'cross', 4, { gap: 0.3, spd: 12 }), st('midge', 'dropin', 12, { gap: 0.09 }), function* (L, S) { L.one('flytrap', { x: S.r.sign() * 0.9 }); }],
  fungi: [function* (L) { yield* L.toss(5, 0.25); }, st('sporeling', 'side', 10), st('zombie', 'cross', 2, { gap: 0.6, spd: 16 }), st('sporeling', 'dropin', 10), function* (L) { yield* L.rain('puffball', 2, 0.4, { spd: 7 }); }, st('sporeling', 'hook', 10)],
  flower: [function* (L) { L.contra([-0.45, 0, 0.45]); yield 1; }, st('daisy', 'side', 8), st('bee', 'cross', 5, { gap: 0.22, spd: 15 }), st('lavender', 'side', 4, { gap: 0.3 }), st('daisy', 'dropin', 9), st('bee', 'boomer', 4, { gap: 0.25 })],
  root: [function* (L) { L.hold('hand', [0], { time: 7 }); yield 1; }, st('rootling', 'side', 10), st('zombie', 'cross', 2, { gap: 0.6, spd: 17 }), st('rootling', 'dropin', 10), function* (L) { yield* L.dives('cattail', 3, 0.35, { track: true }); }, st('rootling', 'hook', 10, { both: true }), function* (L) { yield* L.logs(['p'], 0.4); }],
  fruit: [st('banana', 'boomer', 7, { gap: 0.2 }), function* (L) { yield* L.rain('cherry', 4, 0.35, { spd: 8 }); }, st('grape', 'dropin', 9), st('banana', 'cross', 7), st('cherry', 'side', 5, { gap: 0.3 })],
};

/** Songbook: self-contained encounters per army, 6-10 s each. */
const BARS = {
  fruit: [
    function* (L) { L.fruitMachine(); yield 7.5; yield* L.stream('banana', 'boomer', 6, { both: true, gap: 0.25, spd: 15 }); yield 2; },
    function* (L) { L.g('grenadier', [-0.55, 0.55]); yield* L.rain('cherry', 9, 0.3, { spd: 8, sway: 3 }); L.hold('grapes', [0], { time: 7 }); yield 5; },
    function* (L) { L.carousel('cherry', 7, { core: 'grapes', R: 5.5 }); yield 5; L.hold('lemon', [-0.5, 0.5], { time: 6 }); yield 4; },
  ],
  veg: [
    function* (L) { yield* L.skippers(6, 0.35); yield 1.6; L.hold('peapod', [-0.5, 0.5], { time: 6 }); yield 3.5; },
    function* (L) { L.line('radish', 7, { stag: 1, spd: 8 }); yield 1.2; L.hold('tomato', [-0.6, 0.6], { time: 6 }); yield 3; yield* L.dives('carrot', 4, 0.3, { track: true }); yield 2; },
    function* (L) { yield* L.stream('radish', 'loop', 8, { both: true, gap: 0.18 }); yield 1; L.g('broccoli', [-0.5, 0, 0.5]); yield 1.6; L.hold('peapod', [0], { time: 6 }); yield 3.5; },
    function* (L) { yield* L.stream('chili', 'boomer', 4, { both: true, gap: 0.45 }); yield 2.4; L.g('cabbage', [-0.35, 0.35]); yield* L.dives('carrot', 5, 0.35); yield 3; },
    function* (L) { L.escort('tomato', 'radish', 6, { x: -0.5, time: 7 }); L.escort('tomato', 'radish', 6, { x: 0.5, time: 7 }); yield 6; yield* L.stream('radish', 'sweep', 8, { gap: 0.15, both: true }); yield 2; },
    function* (L) { L.vee('radish', 7); yield 1.3; L.vee('radish', 5, { x: -0.5 }); L.vee('radish', 5, { x: 0.5 }); yield 1.6; L.hold('corn', [0], { time: 8 }); yield 7; },
    function* (L) { L.g('silo', [-0.6, 0.6]); L.g('broccoli', [-0.45, 0.45]); L.hold('eggplant', [0], { time: 8, strafe: 0.6 }); yield 4; yield* L.stream('radish', 'zig', 10, { gap: 0.14 }); yield 3; },
    function* (L, S) { L.carousel('radish', 8, { core: 'onion', R: 5.5 }); yield 5; yield* L.dives('carrot', 3, 0.4, { track: true }); yield 2; },
    function* (L, S) { yield* L.scissors('radish', 8); yield 0.8; L.hold('tomato', [-0.3, 0.3], { time: 6 }); yield 4; },
    function* (L, S) { yield* L.ladder('radish', 5, { spd: 8.5, dt: 1.05 }); yield 2.5; L.hold('peapod', [0], { time: 5 }); yield 3; },
    function* (L, S) { L.spear('onion', 'radish', 8); yield 2.2; L.crossfire('peapod'); yield 6; },
    function* (L, S) { L.ambush('zuccling', 5); yield 5; yield* L.stream('chili', 'cross', 4, { both: true, gap: 0.4 }); yield 2.5; },
    function* (L, S) { L.phalanx('radish', 6, 2, { core: 'tomato', spd: 4 }); yield 3; yield* L.pursuit('peapod', [0], { time: 5 }); yield 4; },
    function* (L, S) { L.encircle('radish', 13); yield 4.5; L.g('cabbage', [-0.4, 0.4]); L.hold('eggplant', [0], { time: 6 }); yield 5; },
  ],
  wood: [
    function* (L) { yield* L.pack(4, -1); yield 1.4; yield* L.pack(4, 1); L.hold('acorn', [0], { time: 6 }); yield 3.4; },
    function* (L) { yield* L.stream('samara', 'S', 9, { both: true, gap: 0.16 }); yield 1.4; L.hold('acorn', [-0.55, 0, 0.55], { stag: 1, time: 7 }); yield 5; },
    function* (L) { yield* L.logs([-0.7, 0, 0.7], 0.5); yield 0.8; yield* L.stream('leafbat', 'hook', 14, { gap: 0.08, both: true, spd: 16 }); yield 2.6; },
    function* (L) { L.hold('mistletoe', [0], { y: 0.74, time: 8 }); L.hold('pinecone', [-0.4, 0.4], { time: 8 }); L.g('stump', [-0.6, 0.6]); yield 7; },
    function* (L) { L.g('spruce', [-0.5, 0.5]); yield* L.rain('samara', 18, 0.12, { sway: 6 }); yield 1; yield* L.logs(['p', 'p'], 0.7); yield 2; },
    function* (L) { L.escort('acorn', 'leafbat', 8, { x: -0.45, time: 7 }); L.escort('acorn', 'leafbat', 8, { x: 0.45, time: 7 }); yield 6; yield* L.stream('leafbat', 'zig', 18, { gap: 0.07, spd: 17 }); yield 1.6; },
    function* (L) { L.hold('birch', [0], { time: 9, strafe: 0.4 }); yield 3; yield* L.logs([-0.8, 0.8], 0.3); yield 5; },
    function* (L, S) { L.pinwheel('acorn', 0, { R: 5 }); yield 3.4; yield* L.stream('leafbat', 'sweep', 12, { gap: 0.08, both: true, spd: 15 }); yield 3; },
    function* (L, S) { yield* L.gust(S.r.sign(), 3, 'leafbat', 18); L.hold('pinecone', [0], { time: 6 }); yield 4.5; },
    function* (L, S) { yield* L.ladder('samara', 6, { spd: 9, dt: 0.85 }); yield 1; yield* L.logs(['p', 'p'], 0.6); yield 2; },
    function* (L, S) { L.carousel('samara', 7, { core: 'mistletoe', R: 4.6, spd: 3.6 }); L.hold('acorn', [-0.7, 0.7], { time: 7 }); yield 7; },
    function* (L, S) { L.crossfire('acorn'); yield 2; yield* L.logs([-0.3, 0.3, 0], 0.45); yield 4; },
    function* (L, S) { L.ambush('pinecone', 4, { time: 4 }); yield 6; yield* L.scissors('leafbat', 9, { gap: 0.1, vx: 13 }); yield 2; },
    function* (L, S) { L.tether('acorn', -0.7, 0.1, { spd: 5 }); yield 2.2; L.tether('acorn', -0.1, 0.7, { spd: 5, tilt: 3 }); yield 5; L.g('spruce', [-0.4, 0.4]); yield 2; },
  ],
  thorn: [
    function* (L) { yield* L.leapers(7, 0.25); yield 1; L.g('cactus', [-0.5, 0.5]); yield 4; },
    function* (L) { L.g('cactus', [-0.6, 0, 0.6]); yield* L.stream('burr', 'loop', 10, { both: true, gap: 0.14 }); yield 3; },
    function* (L) { yield* L.rain('tumble', 6, 0.4, { move: 'bounce' }); yield 1; L.hold('yucca', [0], { y: 0.76, time: 7 }); yield 5; },
    function* (L) { L.hold('barrel', [-0.6, 0, 0.6], { time: 7, strafe: 0.25 }); yield 2.5; yield* L.stream('burr', 'sweep', 9, { both: true, gap: 0.14 }); yield 3; },
    function* (L) { L.hold('pear', [-0.4, 0.4], { time: 8, stag: 1 }); yield 6; L.vee('burr', 9); yield 2; },
    function* (L) { L.hold('agave', [0], { time: 8 }); L.hold('yucca', [-0.75, 0.75], { y: 0.78, time: 8 }); yield 7; },
    function* (L) { L.wall(0.45); yield 1.8; L.wall(-0.45); yield 1.4; yield* L.stream('burr', 'zig', 14, { gap: 0.1 }); yield 2; },
    function* (L, S) { L.carousel('burr', 9, { core: 'barrel', R: 5 }); yield 4; L.g('cactus', [-0.5, 0.5]); yield 3; },
    function* (L, S) { yield* L.scissors('burr', 9, { gap: 0.16 }); yield 1; L.hold('pear', [0], { time: 6 }); yield 5; },
    function* (L, S) { L.ambush('barrel', 5, { R: 8 }); yield 5; yield* L.rain('tumble', 4, 0.35, { move: 'bounce' }); yield 2.5; },
    function* (L, S) { L.crossfire('pear', { time: 6 }); yield 2.5; yield* L.ladder('burr', 4, { spd: 8, dt: 1 }); yield 3; },
    function* (L, S) { yield* L.maze(5, { spd: 8.5 }); yield 2.5; },
    function* (L, S) { L.tether('yucca', -0.6, 0.6, { spd: 3.6 }); yield 3; yield* L.stream('burr', 'hook', 10, { both: true, gap: 0.12 }); yield 4; },
    function* (L, S) { L.spear('agave', 'burr', 8, { spd: 4 }); yield 6; L.g('cactus', [-0.7, 0, 0.7]); yield 3; },
  ],
  wet: [
    function* (L) { L.raft(7, 3); yield 7; },
    function* (L) { L.g('pitcher', [-0.5, 0.5]); yield* L.stream('midge', 'boomer', 14, { both: true, gap: 0.09 }); yield 3; },
    function* (L) { yield* L.stream('kelp', 'sweep', 8, { both: true, gap: 0.2, spd: 12 }); yield 1.6; yield* L.dives('cattail', 5, 0.35, { track: true }); yield 2.6; },
    function* (L) { L.one('flytrap', { x: -0.8 }); L.one('flytrap', { x: 0.8 }); L.hold('sundew', [0], { time: 7 }); yield 6; },
    function* (L) { L.line('urchin', 5, { spd: 5, stag: 1 }); yield 1.6; yield* L.stream('midge', 'spiral', 18, { gap: 0.08 }); yield 3; },
    function* (L) { L.g('lily', [-0.5, 0.5]); L.hold('lotus', [0], { time: 9 }); yield 8; },
    function* (L) { yield* L.stream('cattail', 'cross', 6, { both: true, gap: 0.3, spd: 16 }); yield 1; L.hold('sundew', [-0.6, 0.6], { time: 8 }); L.g('pitcher', [0]); yield 6; },
    function* (L, S) { for (const q of [-0.5, 0.5, 'p']) { L.bolt(q); yield 0.5; } yield* L.scissors('midge', 12, { gap: 0.09, vx: 13 }); L.hold('sundew', [0], { time: 6 }); yield 5; },
    function* (L, S) { L.carousel('urchin', 6, { R: 5.5, spd: 3.4 }); yield 4; yield* L.dives('cattail', 4, 0.35, { track: true }); yield 2.5; },
    function* (L, S) { L.ambush('kelp', 6, { time: 5 }); yield 4.5; L.one('flytrap', { x: S.r.sign() * 0.7 }); yield 3.5; },
    function* (L, S) { L.crossfire('lotus', { time: 7 }); yield 3; yield* L.stream('midge', 'U', 14, { both: true, gap: 0.09 }); yield 4; },
    function* (L, S) { yield* L.ladder('urchin', 4, { spd: 6, dt: 1.4 }); yield 3.5; L.g('pitcher', [-0.4, 0.4]); yield 2.5; },
    function* (L, S) { L.spear('lotus', 'kelp', 6, { spd: 4 }); yield 3; for (let i = 0; i < 4; i++) { L.bolt('p'); yield 0.75; } yield 3; },
    function* (L, S) { L.encircle('midge', 18, { cs: 5 }); yield 4.2; L.hold('sundew', [-0.6, 0.6], { time: 6 }); yield 5; },
  ],
  fungi: [
    function* (L) { yield* L.toss(8, 0.28); yield 1; L.hold('parasol', [0], { time: 6 }); yield 3; },
    function* (L) { yield* L.stream('sporeling', 'U', 14, { both: true, gap: 0.1 }); yield 1; L.hold('parasol', [-0.4, 0.4], { time: 7 }); yield 5; },
    function* (L) { yield* L.stream('zombie', 'boomer', 4, { both: true, gap: 0.5, spd: 15 }); yield 4; L.g('bracket', [-0.5, 0.5]); yield 2; },
    function* (L) { L.hold('morel', [-0.5, 0.5], { time: 8, strafe: 0.3 }); L.g('inkcap', [0]); yield 7.5; },
    function* (L) { yield* L.rain('puffball', 7, 0.35, { spd: 6 }); yield 1; yield* L.stream('sporeling', 'zig', 18, { gap: 0.08 }); yield 2.5; },
    function* (L) { L.escort('parasol', 'sporeling', 7, { x: -0.5, time: 8 }); L.escort('parasol', 'sporeling', 7, { x: 0.5, time: 8 }); yield 7; },
    function* (L) { L.hold('stinkhorn', [0], { time: 9, strafe: 0.5 }); yield 4; yield* L.stream('zombie', 'sweep', 3, { gap: 0.6, spd: 16 }); yield 4; },
    function* (L, S) { L.carousel('sporeling', 9, { core: 'puffball', R: 5 }); yield 3.4; L.hold('parasol', [0], { time: 6 }); yield 5; },
    function* (L, S) { yield* L.pursuit('zombie', [-0.5, 0.5], { b: 'tracer', time: 6 }); yield 2; yield* L.stream('sporeling', 'S', 12, { gap: 0.1 }); yield 5; },
    function* (L, S) { L.ambush('morel', 4, { time: 5, R: 8 }); yield 7; },
    function* (L, S) { yield* L.scissors('sporeling', 11, { gap: 0.13 }); L.g('bracket', [-0.6, 0.6]); L.g('inkcap', [0]); yield 5; },
    function* (L, S) { L.crossfire('stinkhorn', { time: 7 }); yield 3; yield* L.rain('puffball', 4, 0.5, { spd: 6 }); yield 4; },
    function* (L, S) { yield* L.ladder('puffball', 4, { spd: 6, dt: 1.5 }); yield 2; yield* L.stream('zombie', 'cross', 3, { both: true, gap: 0.6, spd: 15 }); yield 3; },
    function* (L, S) { L.encircle('sporeling', 17); yield 4.4; L.spear('stinkhorn', 'sporeling', 8, { spd: 4 }); yield 6; },
  ],
  flower: [
    function* (L) { L.contra([-0.66, -0.22, 0.22, 0.66]); yield 1.4; yield* L.stream('bee', 'sweep', 6, { gap: 0.22 }); yield 4; },
    function* (L) { yield* L.stream('daisy', 'boomer', 9, { both: true, gap: 0.14 }); yield 1; L.hold('rose', [0], { time: 8 }); yield 6; },
    function* (L) { L.g('tulip', [-0.5, 0, 0.5]); yield* L.stream('bee', 'sweep', 7, { both: true, gap: 0.25 }); yield 4; },
    function* (L) { L.hold('dandelion', [-0.7, -0.35, 0.35, 0.7], { time: 7 }); yield 2; yield* L.stream('lavender', 'cross', 8, { both: true, gap: 0.2 }); yield 3; },
    function* (L) { L.hold('sunflower', [0], { time: 9, strafe: 0 }); yield* L.stream('daisy', 'loop', 12, { both: true, gap: 0.12 }); yield 6; },
    function* (L) { L.hold('orchid', [-0.4, 0.4], { time: 8, strafe: 0.2 }); yield 7; L.vee('daisy', 9); yield 2; },
    function* (L) { L.g('topiary', [-0.4, 0.4]); L.hold('rose', [-0.5, 0.5], { time: 8 }); yield 8; },
    function* (L, S) { L.carousel('daisy', 10, { core: 'rose', R: 5.4, spd: 3.4 }); yield 7; },
    function* (L, S) { yield* L.scissors('bee', 7, { gap: 0.3, vx: 10 }); yield 1; L.g('tulip', [-0.4, 0.4]); L.hold('dandelion', [0], { time: 6 }); yield 5; },
    function* (L, S) { L.crossfire('sunflower', { time: 7, y: 0.35 }); yield 3; yield* L.stream('daisy', 'zig', 12, { gap: 0.12 }); yield 4; },
    function* (L, S) { yield* L.ladder('daisy', 6, { spd: 8.5, dt: 0.95 }); yield 1; L.hold('orchid', [0], { time: 6 }); yield 5; },
    function* (L, S) { L.ambush('lavender', 7, { time: 5 }); yield 5; yield* L.pursuit('bee', [-0.6, 0, 0.6], { b: 'star', time: 5 }); yield 4; },
    function* (L, S) { L.tether('rose', -0.55, 0.55, { spd: 3.6 }); yield 3.5; yield* L.stream('bee', 'loop', 5, { both: true, gap: 0.25 }); yield 4; },
    function* (L, S) { L.phalanx('daisy', 6, 3, { core: 'sunflower', spd: 3 }); yield 8; },
  ],
  root: [
    function* (L) { L.cradles([-0.4, 0.4]); L.hold('lullaby', [0], { time: 9 }); yield 7; },
    function* (L) { L.hold('hand', [-0.4, 0.4], { time: 9 }); yield 2; yield* L.stream('rootling', 'hook', 10, { both: true, gap: 0.14 }); yield 5; },
    function* (L) { yield* L.train(['worm', 'wormseg', 'wormseg', 'wormseg', 'wormseg', 'wormseg'], 'zig', { spd: 7 }); yield 6; },
    function* (L) { L.hold('moonvine', [-0.5, 0.5], { time: 9 }); L.hold('mimic', [0], { time: 9 }); yield 8; },
    function* (L) { yield* L.stream('rootling', 'loop', 14, { both: true, gap: 0.11 }); yield 1; L.g('tendril', [-0.5, 0.5]); L.hold('mandrake', [0], { time: 8 }); yield 6; },
    function* (L) { L.hold('graft', [0], { time: 9 }); yield 3; yield* L.stream('chili', 'cross', 6, { both: true, gap: 0.3 }); yield 5; },
    function* (L) { yield* L.logs(['p', -0.5, 0.5], 0.4); yield 1; L.hold('morel', [-0.5, 0.5], { time: 8 }); L.g('tendril', [0]); yield 7; },
    function* (L) { L.hold('seedship', [0], { time: 10 }); yield 4; yield* L.dives('cattail', 6, 0.3, { track: true }); yield 5; },
    function* (L) { L.hold('mandrake', [-0.55, 0.55], { time: 9 }); L.hold('yucca', [0], { y: 0.78, time: 9 }); yield 8; },
    function* (L) { L.hold('sundew', [-0.5, 0.5], { time: 8 }); yield 2; yield* L.stream('rootling', 'spiral', 22, { gap: 0.08 }); yield 5; },
    function* (L, S) { L.ambush('mandrake', 3, { R: 8, time: 5 }); yield 7; },
    function* (L, S) { yield* L.scissors('rootling', 11, { gap: 0.13 }); L.hold('graft', [0], { time: 7 }); yield 6; },
    function* (L, S) { L.carousel('rootling', 10, { core: 'seedship', R: 6, spd: 3 }); yield 7; },
    function* (L, S) { L.crossfire('moonvine', { time: 7 }); yield 2; yield* L.logs(['p', 'p', 'p'], 0.6); yield 5; },
    function* (L, S) { yield* L.maze(6, { spd: 9, gapW: 3.6 }); L.g('tendril', [-0.4, 0.4]); yield 3; },
    function* (L, S) { L.tether('graft', -0.6, 0.6, { spd: 3.4 }); yield 4; yield* L.dives('cattail', 4, 0.35, { track: true }); yield 4; },
    function* (L, S) { L.encircle('rootling', 18, { cs: 5 }); yield 4.2; yield* L.pursuit('zombie', [-0.4, 0.4], { b: 'tracer', time: 5 }); yield 4; },
  ],
};
