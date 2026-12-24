// The whole fight, with no rendering or DOM in it. Runs in the browser at 60 Hz and headless in tools/bot.mjs.
import { PATROLS, BEAT } from './patrols.js';
import { RULES } from './sorties.js';
import { TRICKS } from './officers.js';
import { ACTS, graftOn } from './acts.js';
import { landmarks } from './lands.js';
import { entrance } from './entrances.js';
import { TAU, clamp, lerp, sat, rng, angDiff, spline, damp } from '../core/math.js';
import { KIT, RIBBON, kitList } from './upgrades.js';
import { ENEMIES, BK, MANNER } from './enemies.js';
import { FRONT, REAR, SIDE, SPECIAL, WEAK } from './weapons.js';
import { BOSSES } from './bosses.js';
import { makePhrases } from './phrases.js';
import { makeTerrain } from './terrain.js';
import { MODS } from './weapons.js';
import { computeStats } from './upgrades.js';

export const DT = 1 / 60;
export const DIFF = {
  seedling:    { name: 'Seedling',    hp: 0.82, dmg: 0.7, rate: 0.9, spd: 0.88, loot: 1.15, blurb: 'For people who overwater.' },
  perennial:   { name: 'Perennial',   hp: 1,    dmg: 1.24, rate: 1.17, spd: 1.03,    loot: 1,    blurb: 'The intended fight.' },
  hardy:       { name: 'Hardy',       hp: 1.16, dmg: 1.48, rate: 1.27, spd: 1.08, wrath: 1, loot: 1.1, blurb: 'They lead their shots, and the big ones shoot back as they go.' },
  invasive:    { name: 'Invasive',    hp: 1.3, dmg: 1.72, rate: 1.36, spd: 1.13, wrath: 2, loot: 1.2,  blurb: 'As Hardy, but three shots back, and tougher stems.' },
  monoculture: { name: 'Monoculture', hp: 1.42, dmg: 1.95, rate: 1.46, spd: 1.18, wrath: 2, loot: 1.35, blurb: 'Nothing else survives here.' },
};
/** the harder settings arrive over the first few levels, while the plane is still bare */
const LEVEL_ORDER = { '1-1': 1, '1-2': 1, '1-3': 1 };
const DOWN = -Math.PI / 2, UP = Math.PI / 2;
const pathCache = new Map();

const D2 = (e, k) => e.def.trait === k;
/** Bosses: drawn and hit this much larger than their base model; damage beyond a steady pace is mostly shrugged off. */
const HELP = { veg: 'radish', wood: 'samara', thorn: 'burr', wet: 'midge', fungi: 'sporeling', flower: 'bee', root: 'rootling', fruit: 'lemon' }, ARMY_N = ['', 'veg', 'wood', 'thorn', 'wet', 'fungi', 'flower', 'root'], LEAD = new Set(['pulse', 'brass', 'tracer', 'salt', 'sting', 'ice', 'gamma']), RES_K = new Set(['scrap', 'resin', 'caps', 'silica', 'spore', 'uranium']); /** how much of each kind of harm a generation of survivors learns to shrug off */
/** settings on which the ground crew quietly helps after a second loss in the same sector */
/** hand trim, from thousands of flown sorties: [the intended fight, the cruel ones]. Keeps the climb even on every setting. */
const TRIM = { '1-1': [1, 0.95], '1-2': [1.15, 1.1], '1-3': [1.15, 0.8], '2-1': [1.25, 1.05], '2-2': [1.1, 0.92], '2-3': [1.05, 0.85], '3-1': [1.15, 1.1], '3-2': [1.25, 1.25], '3-3': [1.06, 0.95], '4-1': [1, 0.78], '4-2': [1.3, 1.0], '4-3': [1.35, 1.05], '5-1': [1.45, 1.05], '5-2': [1.08, 1.05], '5-3': [1.15, 0.92], '6-1': [1.12, 0.92], '6-2': [1.08, 1.0], '6-3': [1.08, 0.95], '7-1': [1.3, 1], '7-2': [0.78, 0.68], '7-3': [1.34, 1], s1: [1.2, 1.2], s2: [1.2, 1.2], s3: [1.2, 1.2] };
const MERCY = { seedling: 1, perennial: 1, hardy: 1 }; export const BRED = 0.06; const TOUGH = 1.12, BIG = 1.4, RAY = 2.3;
/** what a plane of that sector usually lands on something big, per second. Boss fights are timed from this, not from hit points */
const FIGHT = 1, EXPECT = { '1-1': 60, '1-2': 170, '1-3': 150, '2-1': 150, '2-2': 220, '2-3': 210, '3-1': 200, '3-2': 500, '3-3': 270, '4-1': 310, '4-2': 330, '4-3': 280, '5-1': 390, '5-2': 160, '5-3': 230, '6-1': 360, '6-2': 330, '6-3': 230, '7-1': 560, '7-2': 700, '7-3': 730, s1: 300, s2: 400, s3: 450 };
export class Sim {
  constructor({ level, loadout, difficulty = 'perennial', seed = 1, view, from, tempo, crew = 100, kit, bred, veteran, falls = 0 }) { this.veteran = veteran; this.crew = crew; this.trailP = []; tempo = this.tempo = tempo || { dmg: 1, hp: 1 };
    this.bred = bred || {}; this.level = level; this.r = rng(seed * 7919 + 13); this.diff = { ...DIFF[difficulty] }; { const D = this.diff, k = Math.min(1, 0.45 + 0.11 * Object.keys(LEVEL_ORDER).indexOf(level.id)); if (level.id in LEVEL_ORDER) for (const q of ['hp', 'dmg', 'rate', 'spd']) if (D[q] > 1) D[q] = 1 + (D[q] - 1) * k; } { const T = TRIM[level.id] || [1, 1], q = { seedling: 1, perennial: T[0], hardy: (T[0] + T[1]) / 2 }[difficulty] ?? T[1]; this.diff.dmg *= q; this.diff.rate *= 1 + (q - 1) * 0.8; } { const m = MERCY[difficulty] ? Math.min(3, Math.max(0, falls - 1)) : 0; this.mercy = m; this.diff.dmg *= 1 - 0.13 * m; this.diff.rate *= 1 - 0.06 * m; } if (this.diff.wrath && +level.id[0] < 3) this.diff.wrath = +level.id[0] < 2 ? 0 : this.diff.wrath - 1; this.dmgK = this.diff.dmg * (level.dmg || 1) * tempo.dmg; this.lo = loadout;
    this.hurtBy = {}; this.view = view || { hw: 17.9, top: 14, bot: -14 }; this.cam = { x: 0, h: 36, y: -12 };
    this.terrain = makeTerrain(level.terrain); this.t = 0; this.scroll = 0; this.speed = level.speed || 6.5; this.speedT = this.speed0 = this.speed;
    this.kinds = ENEMIES; this.heavy = null; this.enemies = []; this.pb = []; this.eb = []; this.picks = []; this.ebeams = []; this.lobs = []; this.arcs = []; this.allies = []; this.sq = this.sqT = 0; this.hush = 0; this.balloons = []; this.events = [];
    this.pid = 0; this.wave = null; this.slowT = 0; this.over = null; this.endT = 0; this.boss = null; this.shake = 0;
    this.stats = { score: 0, kills: 0, spawned: 0, res: {}, survivors: 0, notes: [], by: {}, dmgTaken: 0, chain: 0, best: 0, bossT: 0, secrets: [] }; this.chainT = 0;
    this.st = computeStats(loadout); const st = this.st; this.kits = kitList(kit); for (const q of this.kits) KIT[q].fit(st); if (loadout.throttle > 0) { st.shieldMax = Math.round(st.shieldMax * 0.75); st.energyRegen *= 1.25; }
    this.p = { x: 0, y: this.view.bot * 0.62, vx: 0, vy: 0, shield: st.shieldMax, armor: st.armorMax, energy: st.energyMax, shieldWait: 0, inv: 1.5, fireT: 0, rearT: 0, n: 0, fert: 0, sp: 0, spMax: st.spCd, dome: 0, beam: 0, orbit: 0, recoil: 0, dead: false, side: [this.mkSide(loadout.left, -1), this.mkSide(loadout.right, 1)], bank: 0, heat: 0, sticky: 0 };
    this.p.sp = st.spCd * (this.kits.includes('culture') ? 1 : 0.5);
    this.eight = 0; this.subs = []; this.later = []; this.wind = 0; this.windT = 0; this.haul = { out: 0, got: 0, lost: 0 }; this.goal = null; this.quiet = 0; this.worldN = level.secret ? 3 : +level.id[0] || 1; this.lands = landmarks(level, this.terrain); this.L = makePhrases(this); { const body = level.script(this.L, this), who = level.id === 's3' ? 'fruit' : level.secret ? null : ARMY_N[this.worldN]; this.script = !who || level.id === '1-1' || level.id === '7-3' ? body : (function* (S) { yield* entrance(S, who); yield* body; })(this); } if (this.worldN > 1 && level.id !== 's1') this.fork(this.L.pressure(), 1); this.wait = 1.2; this.waitFor = null; this.waitMax = 0;
    this.hpMul = (level.hp || 1) * this.diff.hp * tempo.hp; this.bossMul = (1 + ((level.hp || 1) - 1) * 0.5) * this.diff.hp * (level.bossHp || 1) * tempo.hp; this.lootMul = ([1, 1, 1, 1, 0.92, 0.78, 0.68, 0.6][+level.id[0]] || 1) * this.diff.loot * (level.loot || 1) * st.loot; if (from) this.resume(from);
  }
  /** second go at a boss: run the script silently up to the last fight, then sweep the field */
  resume(cp) {
    this.ffwd = 1; let g = 0, v, left = cp.n || 1; do { const n = this.script.next(); if (n.done) break; v = n.value; if ((v === 'boss' || v === 'captain' || v === 'cp') && --left > 0) { this.boss = this.captain = null; this.enemies = []; v = 0; } } while (v !== 'boss' && v !== 'captain' && v !== 'cp' && g++ < 9000); this.ffwd = 0; this.allies = []; this.glare = null; this.marks = cp.n || 1; if (this.front) this.front.d = this.front.to;
    const B = this.boss || this.captain; this.enemies = this.enemies.filter((e) => e === B || e.parent === B); this.events = this.events.filter((e) => e.e && (e.e === B || e.e.parent === B)); this.pb = []; this.eb = []; this.ebeams = []; this.lobs = []; this.later = []; this.subs = this.subs.filter((s) => s.keep); this.balloons = []; this.picks = []; this.windT = 0; this.shake = 0; this.wait = v === 'cp' ? 1.2 : 0; this.waitFor = v === 'cp' ? null : v; if (v === 'cp') this.enemies = []; this.waitMax = 600; this.speed = this.speedT; this.scroll = cp.scroll; this.stats = { ...structuredClone(cp.stats), secrets: [], notes: [] }; this.resumed = true;
    this.cp = cp; for (const k in this.stats.res) this.stats.res[k] = Math.floor(this.stats.res[k] * 0.6);
  }
  mark(k) { this.marks = (this.marks || 0) + 1; if (k === 'cp') { if (!this.cp || this.cp.n < this.marks) { this.cp = { n: this.marks, k, scroll: this.scroll, stats: structuredClone({ ...this.stats }) }; this.emit('checkpoint', {}); } return; } if (!this.cp || this.cp.n < this.marks) this.cp = { n: this.marks, scroll: this.scroll, stats: structuredClone({ ...this.stats }) }; this.waitFor = k; this.waitMax = k === 'boss' ? 400 : 600; }
  mkSide(id, s) { return id ? { id, s, def: SIDE[id], x: s * 2.4, y: -8, t: 0.4 + (s > 0 ? 0.09 : 0) } : null; }
  emit(t, d) { this.events.push({ t, ...d }); }
  sfx(k, x) { this.events.push({ t: 'sfx', k, x }); }
  lvl(id) { return clamp((this.lo.levels[id] || 1) + this.p.fert, 1, 7); }

  /* ---------- spawning ---------- */
  spawn(type, o = {}) {
    const def = ENEMIES[type]; if (!def) throw new Error('enemy? ' + type);
    const e = { id: ++this.pid, type, def, x: 0, y: this.view.top + 3, ang: DOWN, hp: 0, r: def.r, age: 0, t: 0, move: def.move || (o.path ? 'path' : 'drift'), spd: def.spd || 9, turn: def.turn || 1.5, flash: 0, frozen: 0, stun: 0, cold: 0, burn: 0, burnT: 0, rad: 0, ground: !!def.ground, open: 1, cloak: 0, scale: 1, vis: 0, sx: 0, sy: 0, ps: 1, vx: 0, vy: 0, roll: this.r() * 6, seed: this.r(), hitT: {}, ...o };
    e.hp = e.max = def.hp * this.hpMul * (o.hpX || 1); e.guns = (o.gx || def.g).map((g) => ({ ...g, t: (g.first || 1) * this.r.range(0.85, 1.25), left: 0, a: this.r() * TAU, n0: 0 }));
    if (def.layers) e.layer = def.layers;
    if (def.thorns) e.thorn = Array.from({ length: def.thorns.n }, (_, i) => ({ a: (i / def.thorns.n) * TAU, hp: def.thorns.hp * this.hpMul }));
    if (e.path) { const k = e.path + (e.mir ? 'm' : '') + this.view.hw + this.view.top; let s = pathCache.get(k); if (!s) { s = spline(this.L.PATHS[e.path].map(([x, y]) => [x * this.view.hw * (e.mir ? -1 : 1), y < 0 ? -y * this.view.bot : y * this.view.top])); pathCache.set(k, s); } e.sp = s; e.d = 0; s.pos(0, e); e.x += e.ox || 0; e.y += e.oy || 0; }
    if (e.ground) { e.gx = o.x || 0; e.gs = this.scroll + this.groundLead() + (o.dgs || 0); if (!e.gv) for (const l of this.lands) if (Math.abs(e.gs - l.s) < l.r + e.r && Math.abs(e.gx - l.x) < l.r + e.r) { if (l.x) e.gx = l.x - Math.sign(l.x) * (l.r + e.r); else e.gs = l.s + l.r + e.r; } e.h = this.terrain.height(e.gx, e.gs); this.project(e); }
    else { e.sx = e.x; e.sy = e.y; }
    if (!def.struct && !o.free) this.stats.spawned++;
    this.enemies.push(e); this.emit('spawn', { e }); return e;
  }
  /** Distance along the track at which something on the ground is just beyond the top of the view. */
  groundLead() { const c = this.cam, k = c.h / (c.h + 12); return (this.view.top + 3.5 - c.y) / k + c.y; }
  project(e) { const c = this.cam, t = c.h / (c.h - e.h), gy = e.gs - this.scroll; e.ps = t; e.sx = c.x + (e.gx - c.x) * t; e.sy = c.y + (gy - c.y) * t; e.x = e.sx; e.y = e.sy; }
  /** a boss limb; `late` parts are grown by the boss script itself */
  addPart(b, p, force) { if (p.late && !force) return null; const id = b.type, def = b.def; const q = { id: ++this.pid, type: id + ':' + p.k, isPart: true, parent: b, k: p.k, def: { army: def.army, g: [], score: 250, drop: p.drop || { scrap: 3 }, name: p.k }, px: p.x, py: p.y, r: p.r * BIG, hp: p.hp * this.bossMul, x: b.x + p.x, y: b.y + p.y, sx: 0, sy: 0, age: 0, flash: 0, frozen: 0, stun: 0, cold: 0, burn: 0, burnT: 0, rad: 0, open: 1, cloak: 0, hitT: {}, guns: [], move: 'part', ang: DOWN, seed: 0, ps: 1, scale: 1 }; q.max = q.hp; b.parts = b.parts.filter((o) => !(o.k === p.k && o.dead)); b.parts.push(q); this.enemies.push(q); return q; }
  spawnBoss(id) {
    const def = BOSSES[id]; const b = { id: ++this.pid, type: id, def: { army: def.army, g: [], ...def }, boss: true, x: 0, y: this.view.top + (def.enterY || 9), ang: DOWN, r: def.r * (def.big || BIG), age: 0, flash: 0, frozen: 0, stun: 0, cold: 0, burn: 0, burnT: 0, rad: 0, open: 1, cloak: 0, scale: def.big || BIG, hitT: {}, seed: 0.5, phase: 0, parts: [], anim: {}, tx: 0, ty: 0, entering: 1, spdX: def.spd || 6, inv: true, sx: 0, sy: 0, vx: 0, vy: 0, move: 'boss', guns: [], ps: 1 };
    b.hp = b.max = def.hp * this.bossMul * TOUGH; b.poise = 0; b.reels = 0;
    for (const p of def.parts || []) this.addPart(b, p);
    this.enemies.push(b); this.boss = b; b.ty = (def.holdY ?? 0.5) * this.view.top - 3 - (this.view.hud || 0); b.script = null; this.stats.spawned++;
    this.emit('boss', { e: b }); return b;
  }

  /* ---------- helpers used by weapons / enemies ---------- */
  shot(k, x, y, a, spd, dmg, o) { const b = { k, x, y, a, spd, dmg: dmg * (this._dm || 1), r: 0.4, life: 1.6, t: 0, pierce: 0, type: this._type || 'kinetic', id: ++this.pid, lv: this._lv || 1, ...o }; if (this.st.lead && LEAD.has(k) && !b.hom) { b.hom = 1.5; b.acc = 0; b.vmax = spd; } if (this._mod) this._mod(b); b.vx = Math.cos(b.a) * b.spd; b.vy = Math.sin(b.a) * b.spd; this.pb.push(b); }
  bullet(k, x, y, a, spd, o = {}) { if (this.eb.length > (this.boss || this.captain ? 420 : 185)) return; const d = BK[k], s = spd * this.diff.spd * (this.level.bspd || 1), b = { k, x, y, a, vx: Math.cos(a) * s, vy: Math.sin(a) * s, spd: s, r: d.r, dmg: (o.dmg || d.dmg) * this.dmgK, t: 0, life: 9, by: this._by, id: ++this.pid, ...o }; this.eb.push(b); const M = MANNER[this._army]; if (M && M.on.includes(k) && !o.hom && !o.fuse && !o.hang && !o.wv && !o.curve && o.floaty == null && !o.drag && !o.acc && !o.grav && !o.bnc && !o.plain) M.set(b, this); if (b.still0) { b.vx *= 0.01; b.vy *= 0.01; } }
  ring(k, x, y, n, spd, rot = 0, o) { for (let i = 0; i < n; i++) this.bullet(k, x, y, rot + (i / n) * TAU, spd, o); }
  fan(k, x, y, a, n, spread, spd, o) { for (let i = 0; i < n; i++) this.bullet(k, x, y, a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), spd, o); }
  target() { const p = this.p; for (const s of p.side) if (s && s.def.decoy && this.r() < 0.4) return s; return p; }
  aim(x, y) { const bt = this.escort; if (bt && !bt.dead && this.r() < 0.35) return Math.atan2(bt.y - y, bt.x - x); const t = this.target(), q = this.diff.wrath && t === this.p ? this.diff.wrath * 0.3 * Math.min(1, Math.hypot(t.x - x, t.y - y) / 12) : 0; return Math.atan2(t.y + (t.vy || 0) * q - y, t.x + (t.vx || 0) * q - x); }
  laser(e, o) { const b = { e, ox: 0, oy: 0, a: DOWN, w: 0.7, warn: 1, dur: 1, dmg: 20, t: 0, rot: 0, len: 60, ...o }; b.dmg *= this.dmgK; this.ebeams.push(b); this.sfx('warn'); return b; }
  lob(x, y, tx, ty, t, rad, dmg, k) { this.lobs.push({ x0: x, y0: y, x: tx, y: ty, t: 0, T: t, rad, dmg: dmg * this.dmgK, k, by: this._by, id: ++this.pid }); }
  repair(n) { const p = this.p; p.armor = Math.min(this.st.armorMax, p.armor + n); }
  /** the bee only patches: never past half, and never in the middle of a beating */
  patch(n) { const p = this.p, m = this.st.armorMax * 0.5; if (p.armor >= m || p.shieldWait > 0) return false; p.armor = Math.min(m, p.armor + n); }
  clearBullets(fx) { if (fx) for (const b of this.eb) this.emit('fizz', { x: b.x, y: b.y, k: b.k }); this.eb.length = 0; this.lobs.length = 0; for (const b of this.ebeams) b.t = 1e9; }
  /** point defence: goes for whatever is about to hit the plane */
  intercept(d, R, n) { let c = 0; const p = this.p, q = this.eb.filter((b) => Math.hypot(b.x - d.x, b.y - d.y) < R).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); for (const b of q) { { b.life = 0; this.emit('zap', { x0: d.x, y0: d.y, x1: b.x, y1: b.y, c: 1 }); this.emit('fizz', { x: b.x, y: b.y, k: b.k }); if (++c >= n) break; } } if (c) this.sfx('zap'); return c > 0; }
  nearest(x, y, R, a, cone, skip) { let best = null, bd = R * R; for (const e of this.enemies) { if (!this.hittable(e) || (skip && skip.has(e.id))) continue; const dx = e.sx - x, dy = e.sy - y, q = dx * dx + dy * dy; if (q > bd) continue; if (cone != null && Math.abs(angDiff(a, Math.atan2(dy, dx))) > cone) continue; bd = q; best = e; } return best; }
  hittable(e) { return !e.dead && !e.ent && e.sy < this.view.top - (e.boss || e.isPart || e.r > 1.6 ? 0 : 0.9) && e.sy > this.view.bot - 1.5 && Math.abs(e.sx) < this.view.hw + 2.5 && e.cloak < 0.75; }
  arc(x, y, dmg, jumps, R, a, cone) {
    const A = this._arc || {}; jumps += A.jumps || 0; dmg *= A.dmg || 1; const seen = new Set(); let cx = x, cy = y, e = this.nearest(x, y, R, a, cone); if (!e) { this.emit('zap', { x0: x, y0: y, x1: x + this.r.range(-1.5, 1.5), y1: y + 4, c: 0 }); return; }
    for (let i = 0; i <= jumps && e; i++) { this.emit('zap', { x0: cx, y0: cy, x1: e.sx, y1: e.sy, c: 0 }); this.hurt(e, dmg * (this._dm || 1) * (i ? 0.75 : 1), 'shock'); if (A.stun && !e.boss && !e.isPart) e.stun = Math.max(e.stun || 0, A.stun); seen.add(e.id); cx = e.sx; cy = e.sy; e = this.nearest(cx, cy, 7, 0, null, seen); }
  }
  zap(d, R, dmg) { const e = this.nearest(d.x, d.y, R); if (!e) return false; this.emit('zap', { x0: d.x, y0: d.y, x1: e.sx, y1: e.sy, c: 2 }); this.hurt(e, dmg * this.st.dmg, 'fire'); e.burn = Math.max(e.burn, 2); e.burnT = 1; }

  /** gear that works together */
  react(e, type) {
    const cold = e.frozen > 0 || e.cold > 8, k = type === 'shock' ? (e.burn > 0 ? 'flashover' : cold ? 'conduct' : 0) : type === 'fire' ? (e.rad > 0 ? 'meltdown' : 0) : type === 'blade' ? (cold ? 'crack' : 0) : 0; if (!k) return;
    e.rx = this.t + (e.boss || e === this.captain ? 1.5 : 1); const D = 13 * Math.sqrt(this.hpMul) * this.hpMul ** 0.4 * this.st.dmg, x = e.sx, y = e.sy; this.emit('combo', { k, x, y, r: e.r }); this.stats.combos = (this.stats.combos || 0) + 1;
    if (k === 'flashover') { e.burn = 0; this.blast(x, y, 3.4 + e.r * 0.5, D * 1.5, 'fire'); }
    else if (k === 'meltdown') { e.rad = 0; this.hurt(e, D * 1.7, 'rad'); this.blast(x, y, 2.8 + e.r * 0.5, D * 0.9, 'rad', e); }
    else if (k === 'conduct') { const seen = new Set([e.id]); let cx = x, cy = y; for (let i = 0; i < 4; i++) { const q = this.nearest(cx, cy, 9, 0, null, seen); if (!q) break; seen.add(q.id); q.rx = this.t + 0.4; this.emit('zap', { x0: cx, y0: cy, x1: q.sx, y1: q.sy, c: 0 }); cx = q.sx; cy = q.sy; this.hurt(q, D, 'shock'); q.stun = Math.max(q.stun || 0, q.boss || q.isPart ? 0 : 0.5); } if (!e.dead) this.hurt(e, D, 'shock'); }
    else { e.cold = 0; this.hurt(e, D * 1.9, 'frost'); }
  }
  hurt(e, dmg, type, src) {
    if (e.dead) return; if (!(e.rx > this.t) && !e.inv) this.react(e, type); if (e.dead) return; if (this.st.art === 'shark' && Math.hypot(e.sx - this.p.x, e.sy - this.p.y) < 9 + e.r) dmg *= 1.3;
    const w = (WEAK[e.def.army] || {})[type] || 1; dmg *= w * (1 - BRED * (this.bred[type] || 0));
    if (e.frozen > 0) dmg *= 1.5; if (e.rad > 0) dmg *= 1.12; if (e.weak > this.t) dmg *= 2.6;
    if (e.push && !e.dead) { const m = Math.min(1.6, 0.3 + Math.sqrt(dmg) * 0.16), dx = src ? clamp((e.sx - src.x) / e.r, -1, 1) : clamp((e.sx - this.p.x) * 0.25, -1, 1); e.bx += dx * m * 1.5; e.by += m; if (this.r() < 0.4) this.emit('ping', { x: src ? src.x : e.sx, y: e.sy - e.r }); return; }
    if (e.inv) { if (this.r() < 0.2) this.emit('ping', { x: src ? src.x : e.sx, y: src ? src.y : e.sy }); return; }
    if (e.def.heavy) dmg *= clamp(1 - (1 - e.hp / e.max - e.age / 19 - 0.08) * 4, 0.16, 1); // thick plate: a big gun finishes it sooner, never at once
    if (e.def.shutter && e.open < 0.4) { dmg *= 0.15; if (this.r() < 0.4) this.emit('ping', { x: src ? src.x : e.sx, y: src ? src.y : e.sy }); }
    const B = e.boss || e === this.captain ? e : e.parent, big = B && (B.boss || B === this.captain);
    if (big && B === e) { if (B.shut) { dmg *= 0.12; if (this.r() < 0.3) this.emit('ping', { x: src ? src.x : e.sx, y: src ? src.y : e.sy }); } dmg = this.weigh(B, dmg * (B.reel > this.t ? 1.5 : 1), src); if (B.shut) B.soak = (B.soak || 0) + dmg; else this.shove(B, dmg * (type === 'kinetic' ? 0.75 : 0.45)); }
    if (e.hp > 0) this.stats.by[type] = (this.stats.by[type] || 0) + Math.min(e.hp, dmg); e.hp -= dmg; e.flash = 0.07; e.weakHit = w > 1.05; if (e.parent) { e.parent.hp -= big ? this.weigh(B, dmg * 0.35) : dmg * 0.35; e.parent.flash2 = 0.05; }
    if (e.layer && e.hp < (e.max * (e.layer - 1)) / e.def.layers && e.hp > 0) { e.layer--; e.r *= 0.86; this.ring('juice', e.sx, e.sy, 8, 6.5, this.r() * 6); this.emit('peel', { e }); }
    if (e.leaving) { e.hp = Math.max(1, e.hp); return; } if (e.hp <= 0 && e.boss && e.flee) { e.hp = 1; return; }
    if (e.hp <= 0) { if (e.boss) this.bossDown(e); else this.kill(e, type); }
  }
  /** what a big plant cannot take as harm it takes as a shove. Enough of them and it loses its footing: guns stop, the air clears, salvage shakes loose. Ballistic guns shove hardest */
  shove(B, n) {
    if (this.st.art === 'wolf') n *= 1.4;
    if (B.reel + 5 > this.t || B.entering > 0 || B.inv || (B.boss && B.reelPh === B.phase)) return; B.poise = (B.poise || 0) + n / B.max; if (B.poise < 0.13 * (1 + 0.16 * (B.reels || 0))) return;
    B.poise = 0; B.reelPh = B.phase; B.reels = (B.reels || 0) + 1; B.reel = this.t + 2.4; B.stun = Math.max(B.stun || 0, 2.4); this.clearBullets(true); this.shake = Math.max(this.shake, 0.8); this.stats.reels = (this.stats.reels || 0) + 1; this.emit('stagger', { e: B }); this.sfx('boom2', B.sx);
    const q = { veg: 'caps', wood: 'resin', thorn: 'silica', wet: 'spore', fungi: 'spore', flower: 'resin', root: 'spore', fruit: 'silica' }[B.def.army]; for (let i = 0; i < 3; i++) this.drop('scrap', 1, B.sx + this.r.range(-4, 4), B.sy - 1); if (q) this.drop(q, 2, B.sx, B.sy - 2);
  }
  /** how long this fight lasts for a plane that is fitted out the way most are by now */
  bossT(b) { if (!b.boss) return 27; const T = clamp((b.def.secs || 45) * 0.86, 36, 90); return (b.def.gate ? T / b.def.phases.length : T) * FIGHT; }
  /** one rule for everything too big to fall at once: a harder hitter always wins sooner, but twice the gun is not half the fight. It works from what you have landed over the last few seconds */
  weigh(b, n, src) {
    const t = this.t, D = (EXPECT[this.level.id] || 200) * Math.sqrt(this.diff.hp); b.rv = (b.rv ?? D * 3) * Math.exp(((b.rt ?? t) - t) / 3) + n; b.rt = t; this.stats.raw = (this.stats.raw || 0) + n; const x = Math.max(0.25, b.rv / 3 / D), k = (x > 1 ? x ** -0.42 : x ** -0.5) * (this.veteran ? 1.5 : 1), a = b.boss && !this.veteran ? this.act(b) : 1, late = 1 + clamp((b.clk || 0) / this.bossT(b) - 1.1, 0, 1.5) * 1.6, out = (n / D) * (b.max / this.bossT(b)) * k * a * late;
    if (a < 0.8) b.dig = t + 0.5; if (b.boss && x > 1.15) this.crack(b, out * (x - 1) * 0.5 + out * (1 / a - 1), src); return out;
  }
  /** every act of a big fight gets a turn on the stage. Run far ahead of the script and it digs in for a moment: what does not hurt it comes off as salvage */
  act(b) {
    const P = b.def.phases, i = b.phase | 0, hi = !i || P[i].hp != null ? 1 : P[i - 1].until ?? 1, lo = P?.[i]?.until ?? 0; if (b.actI !== i) { b.actI = i; b.actT = this.t; }
    return clamp(1 - ((hi - b.hp / b.max) / (hi - lo) - (this.t - b.actT) / (7.5 + 2 * (hi - lo)) - 0.35) * 2, 0.5, 1);
  }
  /** what is over and above goes into the bark: a piece comes off, smokes, and leaves salvage. Big guns are paid in parts */
  crack(b, n, src) {
    b.over = (b.over || 0) + n / b.max; if (b.over < 0.16 * (1 + 0.25 * (b.cracks?.length || 0)) || (b.cracks?.length || 0) >= 7) return; b.over = 0; const a = src ? Math.atan2(src.y - b.sy, src.x - b.sx) + this.r.range(-0.7, 0.7) : this.r() * TAU, R = b.r * this.r.range(0.45, 0.8), c = { x: Math.cos(a) * R, y: Math.sin(a) * R }; (b.cracks ||= []).push(c); b.stun = Math.max(b.stun || 0, 0.5);
    this.shake = Math.max(this.shake, 0.4); this.stats.score += 250; this.emit('crack', { e: b, x: b.sx + c.x, y: b.sy + c.y }); this.sfx('boom', b.sx); this.drop('scrap', 3, b.sx + c.x, b.sy + c.y); const q = Object.keys(b.def.drop || {}).filter((k) => k !== 'scrap' && k !== 'uranium')[0]; if (q) this.drop(q, 2, b.sx + c.x, b.sy + c.y);
  }
  kill(e, type) {
    if (e.dead) return; e.dead = true; if (e.def.hush) for (const b of this.eb) if (b.hu === e.id) { b.life = 0; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } const d = e.def, p = this.p; if (e.frozen > 0 && !e.isPart) { this.emit('shatter', { x: e.sx, y: e.sy, r: e.r }); this.blast(e.sx, e.sy, 3 + e.r, 9 + e.max * 0.3, 'frost', e); }
    if (!e.free || e.isPart) { if (!d.struct) this.stats.kills += e.isPart ? 0 : 1; }
    if (e.fm && ++e.fm.k === e.fm.n) { const F = e.fm; this.drop('scrap', 12, e.sx, e.sy); this.drop(F.res, 4, e.sx, e.sy); this.stats.score += 1500; this.emit('formation', { x: e.sx, y: e.sy }); this.sfx('unlock'); }
    this.chainT = 2.2 + this.st.chain; if (this.st.spcool) p.sp = Math.min(p.spMax, p.sp + 0.25); if (this.st.art === 'eight' && !d.struct && !e.isPart && ++this.eight % 8 === 0) { this.emit('eight', { x: e.sx, y: e.sy }); this.blast(e.sx, e.sy, 5, 15 * Math.sqrt(this.hpMul) * this.hpMul ** 0.4 * this.st.dmg, 'kinetic', e); this.sfx('boom2', e.sx); } const c = ++this.stats.chain; if (c > this.stats.best) this.stats.best = c; if (this.st.rhythm && c % 4 === 0) p.shield = Math.min(this.st.shieldMax, p.shield + 14);
    this.stats.score += Math.round((d.score || 50) * (1 + Math.min(c, 60) / 20)); if (this.st.breeder) { p.free = this.t + 1; p.energy = Math.min(this.st.energyMax, p.energy + 4 + Math.min(12, (d.hp || 20) * 0.07)); }
    if (this.st.bare && !d.struct && !e.isPart && p.shield < this.st.shieldMax) p.shield = Math.min(this.st.shieldMax, p.shield + 5 + Math.min(7, (d.hp || 20) * 0.04));
    if ((this.st.mould || e.mould > this.t) && !d.struct && !e.isPart) { const q = this.nearest(e.sx, e.sy, 8, 0, null, new Set([e.id])); if (q && !(q.mould > this.t)) { q.mould = this.t + 4; this.emit('spread', { x0: e.sx, y0: e.sy, x1: q.sx, y1: q.sy }); } }
    if (type === 'blade' && e.rad > 0 && !d.struct && !e.free) { this.drop('scrap', 1, e.sx, e.sy); if (d.drop) { const q = Object.keys(d.drop).filter((z) => z !== 'scrap'); if (q.length && this.r() < 0.5) this.drop(q[0], 1, e.sx, e.sy); } if (!(this.mu > this.t)) { this.mu = this.t + 0.4; this.emit('combo', { k: 'mulch', x: e.sx, y: e.sy, r: e.r }); } }
    const A = ACTS[e.type]; if (A && A.die && !(e.frozen > 0)) A.die(this, e, type); else if (A && A.die && e.loot) A.die(this, e, type); if (!d.struct) graftOn(this, e);
    this.emit('kill', { e, type }); if (e.rad > 0) this.blast(e.sx, e.sy, 2.4, 6, 'rad', e);
    if (d.death && e.sy > this.view.bot * 0.75 && !(e.frozen > 0)) { const f = d.death; if (f.p === 'ring') this.ring(f.b, e.sx, e.sy, f.n, f.spd, this.r() * 6); else if (f.p === 'cloud') for (let i = 0; i < f.n; i++) this.bullet(f.b, e.sx, e.sy, this.r() * TAU, f.spd * this.r.range(0.25, 1), { drag: 0.7, life: this.r.range(3, 4.5) }); else for (let i = 0; i < f.n; i++) this.bullet(f.b, e.sx, e.sy, this.r() * TAU, f.spd * this.r.range(0.4, 1), { floaty: this.r() * 6, life: 6 }); }
    if (d.trait && e.sy < this.view.top && e.sy > this.view.bot * 0.6) {
      if (d.trait === 'scatter' && this.level.id !== '1-1') { let n = 0; for (const q of this.enemies) if (!q.dead && q.type === e.type && q.move === 'path' && n < 2 && Math.hypot(q.sx - e.sx, q.sy - e.sy) < 5) { n++; q.move = 'chase'; q.turn = 2.1; q.spd = 12; q.age = 0; q.life = 1.2; } }
      else if (d.trait === 'haunt' && !(e.id & 1)) this.bullet('spore', e.sx, e.sy, DOWN, 1.6, { floaty: this.r() * 6, life: 4 });
      else if (d.trait === 'petal' && !(e.id & 1) && !(e.frozen > 0)) this.ring('petal', e.sx, e.sy, 5, 6.2, this.r() * 6);
      else if (d.trait === 'regrow' && !e.re && !['fire', 'rad', 'frost'].includes(type)) { const { sx, sy } = e, t = e.type; this.emit('regrow', { x: sx, y: sy }); this.after(1.5, () => { if (!this.over) this.spawn(t, { x: sx, y: sy, move: 'chase', turn: 1.5, spd: 9, re: 1, free: true, ang: DOWN }); }); }
    }
    if (e.link) for (const q of this.enemies) if (!q.dead && q.link === e.link && q.li > e.li && q.move === 'path') { q.move = 'chase'; q.turn = 1.3; q.spd = 9; q.age = 0; q.va = q.ang; q.life = 5; }
    if (e === this.captain) { this.clearBullets(true); this.shake = 1.1; this.emit('capdown', { e }); for (const q of this.enemies) if (!q.dead && !q.def.struct && q !== e) this.after(0.05 + this.r() * 0.4, () => this.kill(q)); }
    if (d.split) for (let i = 0; i < d.split.n; i++) { const a = (i / d.split.n) * TAU + 0.4; this.spawn(d.split.type, { x: e.sx + Math.cos(a), y: e.sy + Math.sin(a), ang: a, free: true }); }
    if (this.diff.wrath && !e.struct && !d.struct && !d.wallish && (d.hp || 0) >= 24 && e.sy > this.view.bot * 0.2 && !e.isPart && !d.phases) { const { sx, sy, type } = e, n = this.diff.wrath > 1 ? 3 : 1, A = d.army, K = { veg: 'juice', wood: 'chip', thorn: 'needle', wet: 'acid', fungi: 'spore', flower: 'petal', root: 'void' }[A]; if (K) this.after(0.1, () => { if (this.over) return; this._by = type; this._army = A; this.fan(K, sx, sy, this.aim(sx, sy), n, 0.5, 9.5); }); }
    if (d.boom) { this.blast(e.sx, e.sy, 4.2, 45, 'fire', e); this.shake = Math.max(this.shake, 0.5); }
    if (e.pace) { this.haul.got++; if (e.type === 'paywagon') this.haul.pay = 1; }
    if (e.jail && !e.jail.dead) { this.shove(e.jail, e.jail.max * 0.055); this.emit('chain', { e }); this.sfx('unlock'); }
    if (d.survivors) { this.balloons.push({ x: e.sx, y: e.sy, t: 0, n: this.r.int(3, 6) + (this.st.rescue || 0), id: ++this.pid }); this.sfx('free'); }
    if (e.secret) { this.picks.push({ k: 'secret', v: e.secret, x: e.sx, y: e.sy, vx: 0, vy: 2, t: 0, id: ++this.pid }); }
    if (e.note) this.drop('note', 1, e.sx, e.sy, e.note);
    if (e.gift) this.drop(e.gift, 1, e.sx, e.sy);
    if (d.drop) for (const [k, v] of Object.entries(d.drop)) { let n = v * this.lootMul * (e.free && !e.isPart ? 0.4 : 1) * (k === 'uranium' ? 1 : 1 + Math.min(c, 40) / 80); n = Math.floor(n + this.r()); while (n > 0) { const s = n >= 10 ? 5 : n >= 3 ? 2 : 1; this.drop(k, s, e.sx, e.sy); n -= s; } }
  }
  drop(k, v, x, y, id) { if (!id && RES_K.has(k)) for (const q of this.picks) if (q.k === k && q.v < 12 && !q.note && Math.abs(q.x - x) < 3.6 && Math.abs(q.y - y) < 3.6) { q.v += v; return; } const a = this.r() * TAU, s = this.r.range(1.5, 5.5); this.picks.push({ k, v, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 1, t: 0, id: ++this.pid, note: id }); }
  bossDown(b) {
    if (b.dead) return; const def = b.def;
    if (def.phases && b.phase < def.phases.length - 1 && def.gate) { this.nextPhase(b); return; }
    b.dead = true; this.boss = null; for (const q of b.parts) if (!q.dead) { q.dead = true; this.emit('kill', { e: q }); }
    this.stats.kills++; this.stats.score += def.score || 5000; this.clearBullets(true); this.shake = 1.6; this.emit('bossdown', { e: b });
    for (const [k, v] of Object.entries(def.drop || {})) { let n = Math.round(v * this.lootMul); while (n > 0) { const s = n >= 25 ? 10 : n >= 8 ? 4 : 1; this.drop(k, s, b.x + this.r.range(-2, 2), b.y + this.r.range(-2, 2)); n -= s; } }
    for (const e of this.enemies) if (!e.dead && !e.boss && e.parent !== b) this.kill(e);
  }
  nextPhase(b) { b.phase++; b.shut = 0; b.pin = 0; const ph = b.def.phases[b.phase]; if (ph.hp != null) { b.hp = b.max = b.def.hp * ph.hp * this.bossMul * TOUGH; b.clk = 0; b.over = 0; } b.script = null; b.wait = 1.4; b.inv = false; b.invT = 1.2; this.clearBullets(true); this.emit('phase', { e: b, say: ph.say }); this.shake = 0.9; if (b.ty0 != null) { b.ty = b.ty0; b.ty0 = null; } for (const q of b.parts) if (q.k === 'copy' && !q.dead) { q.dead = true; this.emit('kill', { e: q }); } if (ph.enter) ph.enter(b, this); }
  blast(x, y, R, dmg, type, skip, gmul = 1) { this.emit('blast', { x, y, R, k: type }); for (const e of this.enemies) if (e !== skip && this.hittable(e)) { const d = Math.hypot(e.sx - x, e.sy - y); if (d < R + e.r) this.hurt(e, dmg * (e.ground ? gmul : 1) * (1 - 0.5 * sat(d / (R + e.r))), type); } }

  damage(n, x, y, by) {
    const p = this.p; if (p.dead || p.inv > 0 || p.dome > 0 || this.over) return false; if (this.boss && this.level.bossDmg) n *= this.level.bossDmg; this.stats.dmgTaken += n; if (by) { this.lastBy = by; this.hurtBy[by] = (this.hurtBy[by] || 0) + n; } p.shieldWait = this.st.shieldWait * ((this.lo.throttle | 0) < 0 ? 0.6 : 1); this.stats.chain = Math.floor(this.stats.chain / 2);
    if (p.shield > 0) { const a = Math.min(p.shield, n); p.shield -= a; if (p.shield < this.st.shieldMax * 0.5) p.broke = 1; n = 0; this.emit('shieldhit', { x, y }); if (this.st.mirror && !(p.mirT > this.t)) { p.mirT = this.t + 0.12; let bd = 30, be = null; for (const e of this.enemies) { if (e.dead || e.under || e.def.struct) continue; const d = Math.hypot(e.sx - p.x, e.sy - p.y); if (d < bd) { bd = d; be = e; } } this._type = 'kinetic'; const m = this._mod; this._mod = null; this.shot('mirror', p.x, p.y, be ? Math.atan2(be.sy - p.y, be.sx - p.x) : Math.PI / 2, 44, 12 + this.st.tiers.Sh * 6, { r: 0.7, pierce: 1 }); this._mod = m; } if (p.shield <= 0) { this.emit('shielddown', {}); if (this.st.amber && !(p.ambT > this.t)) { p.ambT = this.t + 9; for (const e of this.enemies) if (!e.dead && !e.def.struct && Math.hypot(e.sx - p.x, e.sy - p.y) < 13) { e.stun = Math.max(e.stun || 0, e.boss || e === this.captain ? 0.8 : 2.2); e.amber = this.t + 2.2; if (!e.boss) e.weak = Math.max(e.weak || 0, this.t + 2.2); } this.emit('trait', { k: 'amber' }); } if (this.st.tiers.Sh === 3 && !(p.burstT > this.t)) { p.burstT = this.t + 10; p.inv = Math.max(p.inv, 0.5); for (const b of this.eb) if (Math.hypot(b.x - p.x, b.y - p.y) < 8) { b.life = 0; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } this.emit('trait', { k: 'burst' }); } } if (this.st.thornmail) { this._type = 'blade'; for (let i = 0; i < 10; i++) this.shot('tracer', p.x, p.y, (i / 10) * TAU, 36, 7, {}); } }
    if (n > 0 && this.st.scales && !(p.scaleT > this.t)) { p.scaleT = this.t + 7; p.inv = Math.max(p.inv, 0.2); this.emit('ping', { x, y }); this.emit('trait', { k: 'scale' }); n = 0; }
    if (n > 0 && this.st.belt) n *= 0.7;
    if (n > 0) { if (this.st.tiers.A === 3 && n > 12) n = 12 + (n - 12) * 0.5; p.armor -= n; p.inv = Math.max(p.inv, 0.12); this.emit('armorhit', { x, y, n }); this.shake = Math.max(this.shake, 0.25 + n * 0.02); if (this.kits.includes('patch') && !p.patched && p.armor > 0 && p.armor < this.st.armorMax * 0.34) { p.patched = 1; p.armor += this.st.armorMax * 0.4; this.emit('trait', { k: 'patch' }); } if (p.armor <= this.st.armorMax * 0.25) this.emit('lowarmor', {}); }
    if (p.armor <= 0) { if (this.st.lastStand && !p.usedLast) { p.usedLast = true; p.armor = this.st.armorMax * 0.2; p.shield = 0; p.shieldWait = 5; p.inv = 1.6; this.clearBullets(true); this.emit('laststand', {}); } else { p.armor = 0; p.dead = true; this.over = 'dead'; this.endT = 0; this.emit('dead', { x: p.x, y: p.y }); } }
    return true;
  }

  /* ---------- main step ---------- */
  step(inp) {
    const raw = DT; let dt = DT; if (this.slowT > 0) { this.slowT -= raw; dt *= 0.34; }
    this.t += dt; this.speed = damp(this.speed, this.speedT, 1.2, dt); this.scroll += this.speed * dt; this.edt = dt;
    if (this.over) { this.endT += raw; if (this.over === 'win') { this.magnet = true; } }
    else this.runScript(dt); if (this.dayT > 0) this.dayT -= dt; this.sq = damp(this.sq, this.boss || this.captain || this.sqHold ? this.sqT : 0, 1.1, dt); if (this.glare) this.stepGlare(dt); if (this.front) this.stepFront(dt); if (this.hush > 0) this.hush -= dt; if (this.allies.length) this.stepAllies(dt);
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.stats.chain = 0; }
    this.stepPlayer(inp, raw); this.stepEnemies(dt); this.stepBullets(raw, dt); this.stepMisc(raw, dt); 
    this.shake = Math.max(0, this.shake - raw * 1.6);
    const alive = (a) => { let j = 0; for (let i = 0; i < a.length; i++) if (!a[i].dead) a[j++] = a[i]; a.length = j; };
    alive(this.enemies); let j = 0; for (const b of this.pb) if (b.life > 0) this.pb[j++] = b; this.pb.length = j; j = 0; for (const b of this.eb) if (b.life > 0) this.eb[j++] = b; this.eb.length = j;
  }
  /** the last decision is flown, not clicked: hold the plane over one of two marks */
  /** the field goes quiet and the story takes over; whoever is running the game sets `picked` */
  offer() { this.clearBullets(true); this.quiet = true; this.p.inv = 1e9; this.choice = true; for (const q of this.picks) if (q.k !== 'secret') this.collect(q); this.picks.length = 0; this.emit('choice', {}); }
  /** the walls of the arena move in: q is the share of each side that is taken away */
  squeeze(q, kind) { if (kind) this.sqK = kind; if (q > this.sqT + 0.05) { this.sfx('warn'); this.shake = Math.max(this.shake, 0.4); } this.sqT = q * Math.min(1, this.view.hw / 15); }
  /** friends: the Scarecrow with her deck guns, or a swarm of seedlings that have changed their minds */
  ally(k, o = {}) { const v = this.view; if (k === 'airship') this.allies.push({ k, x: (o.x ?? -0.35) * v.hw, y: v.bot - 16, t: 0, w: 0, id: ++this.pid }); else for (let i = 0; i < (o.n || 24); i++) this.after(i * 0.22, () => this.allies.push({ k, x: this.r.range(-0.9, 0.9) * v.hw, y: v.bot - 2, a: UP, spd: 9, t: 0, id: ++this.pid })); }
  /** a trawler to see safely across: it draws fire, it takes damage, and it shoots back */
  boat(o = {}) { this.allies.push({ ...o, k: 'boat', x: 0, y: this.view.bot - 5, t: 0, w: 1, hp: 100, id: ++this.pid }); }
  /** people you dug up, in whatever they could find with wings on */
  /** a debt repaid: somebody on the surface has turned a very large flower towards the shaft */
  daylight() {
    this.dayT = 2.2; this.emit('daylight', {}); this.sfx('power'); for (const b of this.eb) { b.life = 0; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } for (const b of this.ebeams) b.t = 99; this.lobs = [];
    for (const e of this.enemies) if (!e.dead && !e.inv && !e.isPart) { if (e.boss) this.shove(e, e.max * 0.06); else e.stun = Math.max(e.stun, 2.2), this.hurt(e, e.max * 0.5 + 20, 'fire', { x: e.sx, y: e.sy }); }
  }
  dusters() { const v = this.view, n = Math.max(2, Math.min(5, 1 + Math.floor(this.crew / 45))); for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; this.allies.push({ k: 'duster', x: o * Math.min(5.2, (v.hw * 1.7) / n), y: v.bot - 4 - Math.abs(o) * 2.4, t: -i * 0.1, w: 0.5 + i * 0.13, id: ++this.pid }); } return n; }
  stepAllies(dt) {
    const v = this.view; for (const a of this.allies) { a.t += dt;
      if (a.k === 'boat') {
        const gone = a.stay ? a.go : a.t > 27, dk = a.stay ? 0.24 : 1; a.y += (gone ? 7 : (v.bot * 0.3 + Math.sin(a.t * 0.35) * 2 - a.y) * 0.7) * dt; a.x += (Math.sin(a.t * 0.27) * v.hw * 0.5 - a.x) * 0.5 * dt; a.hit = Math.max(0, (a.hit || 0) - dt);
        for (const b of this.eb) if (Math.abs(b.x - a.x) < 1.5 && Math.abs(b.y - a.y) < 2.7) { b.life = 0; a.hp -= 2.2 * dk; a.hit = 0.2; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } for (const e of this.enemies) if (!e.dead && !e.ground && !e.boss && Math.abs(e.sx - a.x) < 1.5 + e.r && Math.abs(e.sy - a.y) < 2.6 + e.r) { a.hp -= 7 * dk; a.hit = 0.3; this.hurt(e, 90, 'kinetic'); }
        a.w -= dt; if (a.w <= 0 && a.t > 2) { a.w = 0.9; const e = this.nearest(a.x, a.y, 20); if (e) { this._type = 'kinetic'; this.shot('slug', a.x, a.y + 2, Math.atan2(e.sy - a.y - 2, e.sx - a.x), 36, 30, { r: 0.7 }); this.sfx('slug', a.x); } }
        if (a.hp <= 0) { a.dead = 1; this.blast(a.x, a.y, 4, 30, 'fire'); this.sfx('boom2'); this.stats.boat = 0; this.emit('boat', { ok: 0 }); } else if (a.y > v.top + 5) { a.dead = 1; this.stats.survivors += 14; this.stats.score += 3000; this.stats.boat = 1; this.emit('boat', { ok: 1 }); } continue;
      }
      if (a.k === 'roof') {
        a.y -= this.speed * dt; a.hit = Math.max(0, a.hit - dt); a.fl = Math.max(0, (a.fl || 0) - dt); if (a.y < v.bot - 8) { a.dead = 1; continue; } if (a.hp <= 0) continue;
        for (const e of this.enemies) if (e.climb && !e.dead && Math.abs(e.sx - a.x) < 2.6 + e.r && Math.abs(e.sy - a.y) < 2.2 + e.r) { a.hp -= e.max > 25 * this.hpMul ? 9 : 3.4; a.hit = 0.3; e.climb = 0; this.hurt(e, 9999, 'fire'); this.sfx('squish', a.x); }
        a.w -= dt; if (a.w <= 0) { let b = null, bd = 8; for (const e of this.enemies) if (e.climb && !e.dead) { const d = Math.hypot(e.sx - a.x, e.sy - a.y); if (d < bd) { bd = d; b = e; } } if (b) { a.w = 2.1; a.fl = 0.5; a.a = Math.atan2(b.sy - a.y, b.sx - a.x); this._type = 'fire'; for (let i = -2; i <= 2; i++) this.shot('flame', a.x, a.y, a.a + i * 0.13, 15, 9 * this.hpMul, { r: 0.7, grow: 2, life: 0.42, pierce: 9, burn: 6, tick: 0.2 }); this.sfx('rocket', a.x); } } continue;
      }
      if (a.k === 'duster') { a.y += (a.t < 3 ? 7 : a.t < 11 ? 0.35 : 9) * dt; a.x += Math.sin(a.t * 0.9 + a.id) * 0.8 * dt; a.w -= dt; if (a.w <= 0 && a.y < v.top) { a.w = 0.55; this._type = 'fire'; this.shot('rocket', a.x, a.y + 1, UP + this.r.range(-0.2, 0.2), 14, 26, { r: 0.45, hom: 3.4, acc: 34, vmax: 34, splash: 2.2, life: 2 }); this.sfx('rocket', a.x); } if (a.y > v.top + 5) a.dead = 1; continue; }
      if (a.k === 'airship') { a.y += (a.t < 4 ? (v.bot * 0.42 - a.y) * 0.8 : a.t < 16 ? 0.12 : (a.t - 16) * 5) * dt; a.x += Math.sin(a.t * 0.4) * 0.6 * dt; a.w -= dt; if (a.w <= 0 && a.t > 2.5 && a.t < 17) { a.w = 0.34; const e = this.nearest(a.x, a.y, 26); if (e) { const s = (a.n = -(a.n || 1)), x = a.x + s * 2.6, y = a.y + this.r.range(-3, 5); this._type = 'kinetic'; this.shot('slug', x, y, Math.atan2(e.sy - y, e.sx - x), 44, 26, { r: 0.7, pierce: 1 }); this.sfx('slug', x); } } if (a.t > 7 && !a.gift) { a.gift = 1; this.drop('repair', 1, a.x, a.y + 5); this.drop('fert', 1, a.x, a.y + 5); } if (a.y > v.top + 18) a.dead = 1; }
      else { const e = this.nearest(a.x, a.y, 14); if (e) a.a += clamp(angDiff(a.a, Math.atan2(e.sy - a.y, e.sx - a.x)), -4 * dt, 4 * dt); a.spd = Math.min(17, a.spd + 6 * dt); a.x += Math.cos(a.a) * a.spd * dt; a.y += Math.sin(a.a) * a.spd * dt; if (e && Math.hypot(e.sx - a.x, e.sy - a.y) < e.r + 0.6) { a.dead = 1; this.blast(a.x, a.y, 1.8, 34, 'rad'); } if (a.y > v.top + 3 || a.t > 7) a.dead = 1; } }
    this.allies = this.allies.filter((a) => !a.dead);
  }
  /** run a phrase alongside the main script */
  fork(it, keep) { this.subs.push({ it, w: 0, keep }); }
  after(t, fn) { this.later.push({ t, fn }); }
  /** how busy the player is: airborne enemies near or in view, and ground guns in view */
  patrol(dt) {
    if (this.quiet || this.ffwd || this.captain || this.boss || this.t < 9 || !BEAT[this.worldN] || !PATROLS[this.army]) return; this.pat = (this.pat ?? 4) - dt; if (this.pat > 0 || this.threat() > 1.5) return;
    const P = PATROLS[this.army], i = (this.patI = (this.patI ?? this.r.int(0, P.length - 1)) + 1) % P.length; this.pat = BEAT[this.worldN]; this.fork(P[i](this.L, this.r.sign() * this.r.range(0.25, 0.6)));
  }
  threat() { let n = 0; const v = this.view; for (const e of this.enemies) { if (e.dead || e.def.struct) continue; if (e.ground) { if (e.sy < v.top + 1 && e.sy > v.bot * 0.5) n += 0.7; } else if (e.sy > v.bot && e.sy < v.top + 7) n += e.max > 60 ? 1.6 : e.max > 25 ? 1 : 0.35; } return n; }
  runScript(dt) {
    for (let i = this.later.length - 1; i >= 0; i--) if ((this.later[i].t -= dt) <= 0) this.later.splice(i, 1)[0].fn();
    for (let i = this.subs.length - 1; i >= 0; i--) { const q = this.subs[i]; q.w -= dt; let g = 0; while (q.w <= 0 && g++ < 40) { const n = q.it.next(); if (n.done) { this.subs.splice(i, 1); break; } q.w += +n.value || 0; } }
    // the director: when the screen is empty the next wave does not wait its turn
    const dt0 = dt; if (!this.waitFor && this.wait > 0) { const th = this.threat(), lo = this.worldN < 2 ? 1 : this.worldN === 4 || this.worldN === 5 ? 3.4 : 2.3; if (th < lo) dt *= th < 0.7 ? 5.5 : 2.6; }
    if (this.waitFor) { this.waitMax -= dt; const busy = this.waitFor === 'boss' ? this.boss : this.waitFor === 'pick' ? !this.picked : this.waitFor === 'captain' ? this.captain && !this.captain.dead && !this.captain.gone : this.enemies.some((e) => !e.ground && !e.def.wallish); if (busy && this.waitMax > 0) return; this.waitFor = null; this.wait = 0.4; }
    this.patrol(dt0);
    this.wait -= dt; let guard = 0;
    while (this.wait <= 0 && guard++ < 50) {
      const n = this.script.next(); if (n.done) { if (!this.boss && !this.picks.some((q) => q.k === 'secret')) { this.over = 'win'; this.magnet = true; this.p.inv = 99; this.emit('win', {}); } else this.wait = 0.5; return; }
      const v = n.value; if (typeof v === 'number') this.wait += v; else if (v === 'clear') { this.waitFor = 'clear'; this.waitMax = 7; return; } else if (v === 'cp') this.mark(v); else if (v === 'captain' || v === 'boss') { this.mark(v); return; } else if (v === 'pick') { this.waitFor = 'pick'; this.waitMax = this.live ? 1e9 : 1; return; }
    }
  }
  stepPlayer(inp, dt) {
    const p = this.p, st = this.st, v = this.view; if (p.dead) return;
    const sp = st.speed * (inp.focus ? 0.5 : 1) * (p.sticky > 0 ? 0.5 : 1); p.sticky -= dt; let tx = 0, ty = 0;
    if (inp.ptr) { const dx = inp.ptr.x - p.x, dy = inp.ptr.y - p.y, d = Math.hypot(dx, dy), s = Math.min(st.speed * 1.9 * (p.sticky > 0 ? 0.45 : 1), d * 18); if (d > 0.01) { tx = (dx / d) * s; ty = (dy / d) * s; } p.vx = damp(p.vx, tx, 28, dt); p.vy = damp(p.vy, ty, 28, dt); }
    else { const m = Math.hypot(inp.dx, inp.dy), k = m > 1 ? 1 / m : 1; tx = inp.dx * k * sp; ty = inp.dy * k * sp; p.vx = damp(p.vx, tx, 13, dt); p.vy = damp(p.vy, ty, 13, dt); }
    if (this.over === 'win' && this.endT > 1.8) { p.vy += dt * 30 * (this.endT - 1.8) * 6; p.vx *= 0.9; p.x += p.vx * dt; p.y += p.vy * dt; }
    else { const W = v.hw * (1 - this.sq) - (this.sq > 0.02 ? 0.4 : 0.9), nx = p.x + p.vx * dt; if (this.sq > 0.02 && Math.abs(nx) > W + 0.01 && !(this.sqHit > this.t)) { this.sqHit = this.t + 0.45; this.damage(9 * this.dmgK, Math.sign(nx) * W, p.y, 'wall'); this.sfx('squish', nx); } p.x = clamp(nx, -W, W); p.y = clamp(p.y + p.vy * dt, v.bot + 1.4, v.top - 2);
      const Q = this.pull; if (Q) { Q.t -= dt; if (Q.t <= 0 || Q.e.dead || Q.e.gone) this.pull = null; else { const a = Math.atan2(Q.e.sy - p.y, Q.e.sx - p.x); p.x = clamp(p.x + Math.cos(a) * Q.k * dt, -W, W); p.y = clamp(p.y + Math.sin(a) * Q.k * dt, v.bot + 1.4, v.top - 2); } } }
    if (this.windT > 0) { this.windT -= dt; if (!this.over) p.x = clamp(p.x + this.wind * dt * Math.min(1, this.windT), -v.hw + 0.9, v.hw - 0.9); }
    p.bank = damp(p.bank, clamp(p.vx / 20, -1, 1), 9, dt); p.recoil = Math.max(0, p.recoil - dt * 6);
    if (p.inv > 0) p.inv -= dt; if (p.dome > 0) p.dome -= dt; if (this.over === 'win') { p.beam = 0; for (const s of p.side) if (s) { s.x = damp(s.x, p.x + s.s * (s.def.wide || 2.5), 11, dt); s.y = damp(s.y, p.y - 0.5, 14, dt); } return; }
    // reactor: weapons and shield recharge share one energy pool
    const reg = st.energyRegen * (st.tiers.R > 0 && p.energy < st.energyMax * 0.2 ? 1.2 : 1) * (st.fast && p.energy > st.energyMax * 0.7 ? 1.15 : 1); p.energy = Math.min(st.energyMax, p.energy + reg * dt);
    const thr = this.lo.throttle | 0; p.shieldWait -= dt; if (p.shieldWait <= 0 && p.shield < st.shieldMax && thr < 2) { const juice = thr < 0 ? 1 : clamp(p.energy / (st.energyMax * 0.16), 0, 1), g = Math.min(st.shieldRegen * (thr < 0 ? 1.7 : 1) * juice * dt, st.shieldMax - p.shield); p.starve = juice < 0.35; const was = p.shield; p.shield += g; if (st.tiers.Sh > 1 && p.broke && p.shield > st.shieldMax - 0.01 && was < p.shield) { p.broke = 0; for (const b of this.eb) if (Math.hypot(b.x - p.x, b.y - p.y) < 5) { b.life = 0; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } this.emit('ringout', { x: p.x, y: p.y }); } p.energy = Math.max(0, p.energy - g * 0.5); } else p.starve = false;
    const full = st.valve && p.shield >= st.shieldMax * 0.8; p.valve = full; const frate = st.rate * (full ? 0.8 : 1) * (p.free > this.t ? 0.87 : 1) * (thr > 0 ? 0.77 : thr < 0 ? 1.13 : 1); if (p.red > 0) p.red -= dt; this._dm = st.dmg * (this.kits.includes('brass') ? 1.12 : 1) * (st.fast && p.energy > st.energyMax * 0.7 ? 1.25 : 1) * (st.rhythm ? 1 + Math.min(this.stats.chain, 40) * 0.01 : 1) * (st.nerve && p.nerveT > this.t ? 1 + p.nerveN * 0.03 : 1); const pay = (c) => { if (p.free > this.t) return true; if (full) c *= 0.67; if (p.energy < c && st.tiers.R === 3 && !(p.scramT > this.t)) { p.scramT = this.t + 15; p.energy = st.energyMax * 0.6; this.emit('trait', { k: 'scram' }); } if (p.energy < c) { p.dry = 0.3; return false; } p.energy -= c; return true; }; if (p.dry > 0) p.dry -= dt;
    if (p.jam > 0) p.jam -= dt; const F = FRONT[this.lo.front], fire = (inp.fire = inp.fire && !this.choice && !(p.jam > 0)), M = MODS[this.lo.front]?.[this.lo.mods?.[this.lo.front]] || {}, Mc = M.cost || 1, Mr = M.rate || 1; const l = this.lvl(this.lo.front); p.beam = 0;
    if (F.beam) { if (fire && (p.beamOn ? p.energy > 1 : p.energy > 14)) { p.beamOn = true; pay(F.cost(l) * Mc * dt); const bd = F.beamDef(l); if (M.beam) { bd.w *= M.beam.w; bd.dps *= M.beam.dps; bd.dry = M.beam.dry || bd.dry; } bd.dps *= (thr > 0 ? 1.3 : thr < 0 ? 0.9 : 1) * (this.lo.ribbon === this.lo.front ? RIBBON : 1); this.playerBeam(bd, dt); } else p.beamOn = false; }
    else { p.fireT -= dt; if (fire && p.fireT <= 0) { if (pay(F.cost(l) * Mc * (Mr > 1 ? 1 + (Mr - 1) * 0.7 : Mr))) { const d0 = this._dm; if (this.lo.ribbon === this.lo.front) this._dm *= RIBBON; this._type = F.type; this._mod = M.shot; this._arc = M.arc; this._lv = l; F.fire(this, p, l); this._mod = this._arc = null; if (M.extra) M.extra(this, p, l); this._dm = d0; p.fireT = Math.max(0, p.fireT + F.rate(l) * Mr * frate); } else p.fireT = 0.08; } if (p.fireT < -0.1) p.fireT = 0; }
    if (st.glide) { p.tipT = (p.tipT || 0) - dt; if (fire && p.tipT <= 0) { p.tipT = 0.2 * frate; this._type = 'kinetic'; for (const q of [-1, 1]) this.shot('tracer', p.x + q * 2.35, p.y + 0.4, Math.PI / 2, 40, 2.6 + st.tiers.R * 0.9, {}); } }
    const Rr = REAR[this.lo.rear]; if (Rr) { const rl = this.lvl(this.lo.rear), d0 = this._dm; if (this.lo.ribbon === this.lo.rear) this._dm *= RIBBON; this._type = Rr.type; if (Rr.orbit) { if (pay(Rr.cost(rl) * dt)) this.playerOrbit(Rr.orbDef(rl), dt); else p.orbit = 0; } else { p.rearT -= dt; if (fire && p.rearT <= 0) { this._lv = rl; if (pay(Rr.cost(rl))) Rr.fire(this, p, rl); p.rearT = Math.max(0, p.rearT + Rr.rate(rl) * frate); } } this._dm = d0; }
    for (const s of p.side) if (s) { const w = s.def.wide || 2.5; s.x = damp(s.x, p.x + s.s * w, 11, dt); s.y = damp(s.y, p.y - 0.5, 9, dt); s.t -= dt; const sl = this.lvl(s.id); this._type = s.def.type; this._lv = sl; if (s.t <= 0 && (fire || s.id === 'ladybug' || s.id === 'honeybee')) { if (p.energy > s.def.cost(sl)) { const d0 = this._dm; if (st.art === 'stripes') this._dm *= 1.4; if (this.lo.ribbon === s.id) this._dm *= RIBBON; const ok = s.def.fire(this, s, sl); this._dm = d0; if (ok !== false) { p.energy -= s.def.cost(sl); s.t = s.def.rate(sl) * frate; } else s.t = 0.05; } } }
    p.sp = Math.min(p.spMax, p.sp + dt); if (inp.special && p.sp >= p.spMax && this.lo.special && !this.over) { p.sp = 0; p.spUsed = 1; this._type = 'fire'; SPECIAL[this.lo.special].use(this, p); if (st.tiers.R > 1) p.energy = Math.max(p.energy, Math.min(st.energyMax, p.energy + st.energyMax * 0.5)); }
    if (st.tiers.E > 1 && this.t > 3) { const v = Math.hypot(p.vx, p.vy); p.abT = (p.abT || 0) - dt; if (v > st.speed * 0.72 && p.abT <= 0) { p.abT = 0.07; this._type = 'fire'; this.shot('flame', p.x, p.y - 1.5, -Math.PI / 2 + this.r.range(-0.25, 0.25), 9, 3 + st.tiers.E * 1.4, { r: 0.45, grow: 2, life: 0.42, pierce: 99, burn: 4, tick: 0.14 }); } }
  }
  /** where the plane has been, for anything that is paying attention */
  remember() { const p = this.p, T = this.trailP; T.push({ x: p.x, y: p.y, sp: p.spUsed }); p.spUsed = 0; if (T.length > 120) T.shift(); }
  playerBeam(b, dt) {
    const p = this.p; p.beam = b.w; p.rays = b.rays || 0; p.dryB = Math.min(5, (p.dryB || 0) + 6.5 * dt); if (b.rays) for (const q of [-1, 1]) { const x = p.x + q * RAY; for (const e of this.enemies) if (this.hittable(e) && e.sy > p.y - 1 && Math.abs(e.sx - x) < e.r + 0.3) this.hurt(e, b.dps * b.rays * dt * this._dm, 'fire', { x, y: e.sy - e.r * 0.7 }); }
    for (const e of this.enemies) if (this.hittable(e) && e.sy > p.y && Math.abs(e.sx - p.x) < e.r + b.w) { this.hurt(e, b.dps * dt * this._dm, 'fire', { x: p.x, y: e.sy - e.r * 0.7 }); e.burn = Math.max(e.burn, b.burn); e.burnT = 1.2; if (this.r() < 0.25) this.emit('hit', { x: p.x + this.r.range(-0.3, 0.3), y: e.sy - e.r * 0.6, k: 'flame' }); }
    for (const q of this.eb) if (q.y > p.y + 1 && Math.abs(q.x - p.x) < b.w * b.dry && q.k !== 'big' && p.energy > 6 && p.dryB >= 1) { p.dryB--; q.life = 0; p.energy -= 1; this.emit('fizz', { x: q.x, y: q.y, k: q.k }); }
    if ((p.n++ & 7) === 0) this.sfx('beam');
  }
  playerOrbit(o, dt) {
    const p = this.p; p.orbit = o; p.orbA = (p.orbA || 0) + o.spd * dt;
    for (let i = 0; i < o.n; i++) { const a = p.orbA + (i / o.n) * TAU, x = p.x + Math.cos(a) * o.R, y = p.y + Math.sin(a) * o.R; for (const e of this.enemies) if (this.hittable(e) && Math.hypot(e.sx - x, e.sy - y) < e.r + 0.8 && !(e.hitT.orb > this.t)) { e.hitT.orb = this.t + 0.12; this.hurt(e, o.dmg * this._dm, 'blade', { x, y }); this.emit('hit', { x, y, k: 'saw' }); } const sw = (p.orbW ||= []); if (!(sw[i] > this.t)) for (const b of this.eb) if (Math.hypot(b.x - x, b.y - y) < 0.95 + b.r) { b.life = 0; sw[i] = this.t + 0.15; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); break; } }
  }

  /* ---------- enemies ---------- */
  stepEnemies(dt) {
    const v = this.view, p = this.p; this.remember();
    for (const e of this.enemies) {
      if (e.dead) continue; this._by = e.isPart ? e.parent.type : e.type; this._army = (e.isPart ? e.parent : e).def.army; e.flash -= dt; if (e.flash2 > 0) e.flash2 -= dt;
      if (e.burn > 0 && (e.burnT -= dt * (this.st.art === 'flames' ? 0.5 : 1)) > 0) { this.hurt(e, e.burn * dt * (e.boss ? 0.8 : 1) * (this.st.art === 'flames' ? 1.5 : 1), 'fire'); e.flash = Math.max(0, e.flash - 0.07); if (e.dead) continue; } else e.burn = 0;
      if (e.mould > this.t) { this.hurt(e, 9 * this.hpMul * dt * this.st.dmg * (e.boss || e === this.captain ? 0.5 : 1), 'mould'); e.flash = Math.max(0, e.flash - 0.07); if (e.dead) continue; }
      if (e.rad > 0) e.rad -= dt; if (e.cold > 0) e.cold -= dt * 6; if (e.stun > 0) e.stun -= dt;
      let k = 1; if (e.frozen > 0) { e.frozen -= dt; k = 0; } else if (e.stun > 0) k = 0.15; else if (e.cold > 0) k = 1 - 0.5 * sat(e.cold / 30);
      const d = dt * k; e.age += d;
      if (e.isPart) { const b = e.parent, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0); e.x = e.sx = b.x + (e.px * c - e.py * s) * b.scale; e.y = e.sy = b.y + (e.px * s + e.py * c) * b.scale; e.inv = b.entering > 0 || e.lock; }
      else if (e.boss) this.stepBoss(e, d);
      else { this.moveEnemy(e, d); const A = ACTS[e.type]; if (A && A.step && k > 0.5 && !e.dead && !e.ent && !e.leaving && e.sy < this.view.top + 0.5 && !this.over) A.step(this, e, d); if (!e.dead && k > 0.5 && !(e.under && e.cloak > 0.4)) this.guns(e, d); }
      if (e.dead) continue;
      if (e === this.captain) { if (e.act) { this.stats.bossT += dt; e.clk = (e.clk || 0) + dt; } if (e.poise) e.poise = Math.max(0, e.poise - dt * 0.004); if (!e.act && e.y < v.top) { e.act = 1; const T = TRICKS[e.wear || e.type]; if (T) this.fork(T(e, this, this.L)); } }
      if (e === this.captain && !e.half && e.hp < e.max * 0.5) { e.half = 1; for (const g of e.guns) g.every *= 0.72; this.clearBullets(true); this.emit('phase', { e, say: e.taunt }); if (e.onhalf) this.fork(e.onhalf(this.L, this)); }
      if (e.def.hush && k > 0.5) { // near a lullaby nothing moves. Then the verse ends
        const H = e.def.hush, q = e.age % H.T, on = q < H.T * 0.68; if (on !== !!e.sing) { e.sing = on; this.emit('hush', { e, on, r: H.r, t: H.T * 0.68 }); if (!on) { for (const b of this.eb) if (b.hu === e.id) { b.hu = 0; b.a = Math.atan2(p.y - b.y, p.x - b.x); b.vx = Math.cos(b.a) * 9.5 * this.diff.spd; b.vy = Math.sin(b.a) * 9.5 * this.diff.spd; b.curve = b.wv = b.drag = 0; b.dig = null; } this.sfx('eshoot', e.x); } }
        if (on) for (const b of this.eb) if (!b.hu && b.t > 0.25 && Math.hypot(b.x - e.sx, b.y - e.sy) < H.r && Math.hypot(b.x - e.sx, b.y - e.sy) > H.r * 0.45) { b.hu = e.id; b.vx = b.vy = 0; b.dig = null; b.wv = b.curve = 0; b.life = Math.max(b.life, 5); } }
      if (e.def.heal && k > 0.5) { e.healT = (e.healT || 0) - d; for (const o of this.enemies) if (o !== e && !o.boss && !o.isPart && o.hp < o.max && Math.hypot(o.sx - e.sx, o.sy - e.sy) < e.def.heal.r) { o.hp = Math.min(o.max, o.hp + e.def.heal.hps * this.hpMul * d); if (e.healT <= 0) this.emit('heal', { x0: e.sx, y0: e.sy, x1: o.sx, y1: o.sy }); } if (e.healT <= 0) e.healT = 0.35; }
      if (e.thorn) { const T = e.def.thorns; for (const q of e.thorn) if (q.hp > 0) { q.a += d * 1.9; q.x = e.sx + Math.cos(q.a) * T.R; q.y = e.sy + Math.sin(q.a) * T.R; if (!p.dead && Math.hypot(q.x - p.x, q.y - p.y) < 1.1) { this.damage(12 * this.dmgK, q.x, q.y, e.type); q.hp = 0; } } }
      // body collision (ground units pass beneath the plane)
      if (e.ent) continue; if (!e.ground && !p.dead && !e.under && Math.hypot(e.sx - p.x, (e.sy - p.y)) < (e.hitR || e.r) * 0.82 + 0.55 && (!e.def.wide || true)) { if (!(e.hitT.ram > this.t)) { e.hitT.ram = this.t + 0.5; if (D2(e, 'stick')) p.sticky = Math.max(p.sticky, 1.8); if (D2(e, 'leech')) { p.energy = Math.max(0, p.energy - 24); this.emit('leech', {}); } if (this.damage((e.def.ram || 14) * this.dmgK * (this.st.prow ? 0.3 : this.st.tiers.A ? 0.55 : 1), e.sx, e.sy, e.type) || p.dome > 0) { if (!e.boss && !e.isPart) this.hurt(e, this.st.prow ? 170 : 45, 'kinetic'); else if (this.st.prow) this.hurt(e, 60, 'kinetic'); if (this.st.prow) { this.emit('prow', { x: e.sx, y: e.sy }); this.sfx('saw'); } } } }
      else if (e.def.wide && !p.dead && Math.abs(e.sx - p.x) < e.def.wide + 0.4 && Math.abs(e.sy - p.y) < e.r * 0.7 + 0.5 && !(e.hitT.ram > this.t)) { e.hitT.ram = this.t + 0.6; this.damage(e.def.ram * this.dmgK, p.x, e.sy, e.type); }
      if (!e.boss && !e.isPart) { const out = e.ground ? e.sy < v.bot - 4 : (e.y < v.bot - 5 || Math.abs(e.x) > v.hw + 9 || e.y > v.top + 14) && e.age > 1.5; if ((out || (e.age > 40 && e.move !== 'fn') || (e.fled && e.sy > v.top + 4)) && e !== this.captain) { e.dead = true; e.gone = true; this.emit('gone', { e }); } }
    }
    // separation of player bullets vs thorns handled in stepBullets
  }
  /** enter, work a station according to temperament, leave */
  hover(e, dt, habit) {
    const v = this.view, p = this.p, a = e.age, W = v.hw - (e === this.captain ? Math.min(e.r * 1.25, v.hw * 0.42) : 1.3), hb = e.habit || habit, T = e.hold || 9; let tx = e.hx, ty = e.hy, k = 1, stay = a < T;
    if (!e.sos && !e.def.heavy && e.def.hp >= 60 && e.hp < e.max * 0.36 && a > 1 && a < T - 1 && e !== this.captain && !this.quiet) { // badly hurt: half of them fall back behind the others, the rest shout for help
      e.sos = 1; if ((e.id & 1) || this.sosT > this.t) { e.back = 1; e.hx = clamp(-e.hx || W * 0.6, -W, W); e.hy = v.top * 0.86; this.emit('fallback', { e }); } else { this.sosT = this.t + 7; this.emit('sos', { e }); this.sfx('warn', e.x); const K = HELP[e.def.army]; if (K) for (let i = 0; i < 4; i++) this.after(0.6 + i * 0.16, () => { if (!this.over && !this.boss) this.spawn(K, { x: Math.sign(e.x || 1) * (v.hw + 1.5), y: v.top * 0.75 - i, move: 'chase', turn: 1.5, spd: 11, va: e.x > 0 ? Math.PI : 0, life: 4, free: true }); }); }
    }
    if (e.back) { e.x = damp(e.x, e.hx, 1.4, dt); e.y = damp(e.y, e.hy, 1.8, dt); if (a > T) e.y += 9 * dt; return; }
    switch (hb) {
      case 'strafe': { const q = Math.asin(clamp(e.hx / W, -1, 1)); tx = Math.sin(q + a * 0.62 * (e.seed > 0.5 ? 1 : -1)) * W; ty += Math.sin(a * 1.7 + e.seed * 6) * 1.3; k = 1.25; break; }
      case 'advance': tx += Math.sin(a * 1.1 + e.seed * 6) * 1.6; ty -= Math.max(0, a - 1.2) * 2.3; stay = true; break;
      case 'float': tx += Math.sin(a * 0.9 + e.seed * 6) * 4; ty -= Math.max(0, a - 0.8) * 2; stay = true; break;
      case 'mirror': tx = clamp(p.x + e.hx * 0.45, -W, W); k = 0.62; ty += Math.sin(a * 1.3) * 0.8; break;
      case 'duel': { const q = a % 4.6; tx = clamp(p.x + (q < 3 ? e.hx * 0.4 : 0), -W, W); if (q > 3.3 && q < 4.1 && a > 3) { ty = Math.max(p.y + 1.5, v.bot * 0.7); k = 2.7; if (!e.lg) { e.lg = 1; this.sfx('dive', e.x); } } else { e.lg = 0; k = q < 3 ? 0.8 : 1.5; } if (q > 3 && q < 3.3) e.shakeX = 1; else e.shakeX = 0; break; }
      case 'dash': { const n = Math.floor(a / 1.35); if (n !== e.dn) { e.dn = n; e.dx = clamp(e.hx * 0.5 + this.r.range(-0.75, 0.75) * W, -W, W); e.dy = e.hy + this.r.range(-2.5, 2); } tx = e.dx; ty = e.dy; k = 2.4; break; }
      case 'peek': { const n = Math.floor(a / 3.4), q = a % 3.4; if (n !== e.dn) { e.dn = n; if (n) e.dx = this.r.range(-0.9, 0.9) * W; else e.dx = e.hx; } if (n && q < 0.8) { ty = v.top + 3; k = 1.8; } else { tx = e.dx; k = 1.7; } break; }
      case 'circle': { const q = a * 0.75 + e.seed * 6; tx = e.hx * 0.45 + Math.cos(q) * W * 0.5; ty += Math.sin(q) * 3.4; k = 1.15; break; }
      case 'creep': { const d = Math.hypot(p.x - e.x, p.y - e.y) || 1; if (a > 1.6) { tx = p.x; ty = p.y; k = e.spd ? 3.4 / (e.spd * 1.3) : 0.3; } if (d < 0.5) k = 0.1; break; }
      case 'hide': { let o = null, bd = 1e9; for (const q of this.enemies) if (q !== e && !q.dead && !q.ground && !q.def.heal && !q.boss && q.sy < v.top + 1) { const d = Math.hypot(q.sx - e.x, q.sy - e.y) - (q.hp < q.max ? 12 : 0) - (q.max > 50 ? 6 : 0); if (d < bd) { bd = d; o = q; } } if (o) { tx = o.sx; ty = Math.min(o.sy + o.r + 2.2, v.top - 1.4); } k = 1.1; break; }
      case 'blink': if (e.cloak > 0.85 && !e.bl) { e.bl = 1; e.hx = clamp(p.x + this.r.sign() * this.r.range(4, 9), -W, W); e.hy = this.r.range(0.05, 0.7) * v.top; e.x = e.hx; e.y = e.hy; } else if (e.cloak < 0.3) e.bl = 0; tx = e.hx; ty = e.hy; break;
      case 'plough': { // furrow by furrow, right across, one row nearer each time
        const T = 3.1, n = Math.floor(a / T), q = (a % T) / T, u = q < 0.8 ? q / 0.8 : 1, dir = (n & 1) ^ (e.seed > 0.5 ? 1 : 0) ? 1 : -1; tx = dir * (u * 2 - 1) * W; ty = v.top * 0.72 - n * 3.4 - (q > 0.8 ? ((q - 0.8) / 0.2) * 3.4 : 0); k = 1.9; break; }
      case 'swing': { // hangs from a thread and swings, lower each time
        const q = Math.sin(a * 1.35 + (e.seed > 0.5 ? 0 : Math.PI)) * 0.85, R = v.top * (0.75 + Math.min(0.5, a * 0.06)); tx = e.hx * 0.35 + Math.sin(q) * R * 1.15; ty = v.top + 2 - Math.cos(q) * R; k = 2.6; break; }
      case 'stomp': { // stands, crouches, jumps, lands heavily
        const T = 3.0, n = Math.floor(a / T), q = a % T; if (n !== e.dn) { e.dn = n; e.fx = e.dx ?? e.hx; if (n) e.dx = clamp(p.x + this.r.range(-5, 5), -W, W); else e.dx = e.hx; e.ld = 0; } e.shakeX = n && q < 0.4 ? 1 : 0; if (n && q > 0.4 && q < 0.85) { const u = (q - 0.4) / 0.45; e.x = e.fx + (e.dx - e.fx) * u; e.y = e.hy + Math.sin(u * Math.PI) * 3.2; return; } if (n && !e.ld && q >= 0.85) { e.ld = 1; this.shake = Math.max(this.shake, 0.4); this.sfx('boom', e.x); this.emit('land', { e, k: 'drop' }); for (const s of [-1, 1]) this.fan('chip', e.x, e.y, DOWN + s * 0.75, 3, 0.4, 9); } tx = e.dx; k = 1.4; break; }
      case 'updraft': { // falls fast with the canopy shut, floats back up with it open
        const T = 4.2, q = ((a + e.seed) % T) / T, lo = Math.max(v.bot * 0.45, v.bot + 6), hi = v.top * 0.75; tx = e.hx + Math.sin(a * 0.9 + e.seed * 6) * 2.4; ty = q < 0.25 ? lo : hi; k = q < 0.25 ? 2.3 : 0.75; if (Math.abs(p.x - tx) < 2.6 && q < 0.25) tx += Math.sign(tx - p.x || 1) * 2.6; tx = clamp(tx, -W, W); break; }
      case 'stalk': { // grandmother's footsteps: only walks when you are not lined up on it
        const see = Math.abs(p.x - e.x) < 2.2; if (see !== !!e.see) { e.see = see; if (see) this.emit('wink', { e }); } if (see || a < 1) { tx = see ? e.x : e.hx; ty = see ? e.y : e.hy; k = 1; } else { tx = clamp(p.x + Math.sign(e.x - p.x) * 1.5, -W, W); ty = Math.max(p.y + 7, v.bot * 0.2); k = 0.75; } break; }
      case 'suncourse': { // rises on one side, sets on the other
        const u = Math.min(1, a / T), q = Math.PI * u, dir = e.hx > 0.5 || (Math.abs(e.hx) <= 0.5 && e.seed > 0.5) ? 1 : -1; tx = dir * Math.cos(q) * W; ty = v.top * (0.12 + 0.66 * Math.sin(q)); k = 1.3; break; }
      case 'minuet': { // two by two round a point that glides up and down the room
        const q = a * 1.5 + (e.hx > 0.5 ? 0 : e.hx < -0.5 ? Math.PI : e.seed * 6), cx = Math.sin(a * 0.45) * W * 0.45; tx = cx + Math.cos(q) * 4.6; ty = v.top * 0.45 + Math.sin(q) * 3.2; k = 1.7; break; }
      case 'erupt': case 'surface': { // goes under and comes up somewhere worse
        const er = hb === 'erupt', T = er ? 3.4 : 5.2, n = Math.floor(a / T), q = a % T; if (n !== e.dn) { e.dn = n; if (n) { this.emit('burrow', { x: e.x, y: e.y }); if (er) { const s = p.x > 0 ? -1 : 1; e.dx = clamp(p.x + s * this.r.range(6.5, 10), -W, W); e.dy = clamp(p.y + this.r.range(3, 9), v.bot * 0.3, v.top * 0.75); } else { e.dx = this.r.range(-0.85, 0.85) * W; e.dy = this.r.range(0.2, 0.72) * v.top; } } else { e.dx = e.hx; e.dy = e.hy; } }
        const u = n > 0 && q < 1.05; e.cloak = damp(e.cloak, u ? 1 : 0, 12, dt); if (u) { e.x = damp(e.x, e.dx, 6, dt); e.y = damp(e.y, e.dy, 6, dt); if (this.r() < 0.12) this.emit('burrow', { x: e.dx, y: e.dy }); } else if (e.under) { this.emit('burrow', { x: e.x, y: e.y }); this.sfx(er ? 'dive' : 'lob', e.x); } e.under = u; tx = e.dx; ty = e.dy; k = 1.4; break; }
      case 'grasp': { // follows, chooses, closes
        const q = a % 4.4; if (q < 1.6) { e.gp = 0; tx = p.x; ty = Math.max(p.y + 8.5, v.top * 0.35); k = 1.5; } else if (q < 2.55) { if (!e.gp) { e.gp = 1; e.gx0 = p.x; e.gy0 = p.y; this.lob(e.x, e.y + 5, p.x, p.y, 0.98, 2.5, 24, 'void'); this.sfx('warn', e.x); } e.shakeX = 1; tx = e.x; ty = e.y + 0.6; } else if (q < 3.7) { e.shakeX = 0; tx = e.gx0; ty = e.gy0; k = 5; if (e.gp === 1 && q > 2.6) { e.gp = 2; this.sfx('snap', e.x); } } else { tx = e.hx; ty = e.hy; k = 1.6; } break; }
      case 'mow': { // sets the blades, takes one whole row at speed, lines up the next
        const T = 3.6, n = Math.floor(a / T), q = a % T; if (n !== e.dn) { e.dn = n; e.sd = n ? -e.sd : e.x > 0 ? 1 : -1; if (n) e.dy = clamp(p.y + (n & 1 ? 0 : 6), v.bot * 0.7, v.top * 0.6); } if (!n) break; tx = q < 1.3 ? -e.sd * W : e.sd * W; ty = q < 1.3 ? Math.max(e.dy, p.y + 6) : e.dy; if (q >= 0.75 && q < 1.3 && !e.rv) { e.rv = 1; this.sfx('warn', e.x); this.emit('row', { y: e.dy, h: e.r, t: 0.85 }); } if (q >= 1.3) { e.rv = 0; if (Math.abs(e.y - e.dy) > 0.6) { tx = -e.sd * W; k = 2.6; } else k = 2.4; } else k = 1.8; e.shakeX = q > 0.75 && q < 1.4 ? 1 : 0; break; }
      case 'bombrun': if (a < 1.9) { tx = clamp(p.x + e.hx * 0.3, -W, W); k = 1.2; } else { e.y -= Math.min(15, (a - 1.9) * 18) * dt; return; } break;
      default: tx += Math.sin(a * (e.strafeW || 0.9) + e.seed * 6) * (e.strafe || 0); ty += Math.sin(a * 1.3 + e.seed * 9) * 0.5;
    }
    if (e === this.captain && !e.boss) ty = Math.min(ty, v.top - (v.hud || 0) - e.r * 1.35); // people of rank are to be seen
    if (stay) { const dx = tx - e.x, dy = ty - e.y, m = Math.hypot(dx, dy), s = Math.min(e.spd * 1.3 * k, m * 2.6 * Math.max(1, k)); if (m > 0.01) { e.x += (dx / m) * s * dt; e.y += (dy / m) * s * dt; } } else { e.under = false; if (hb === 'erupt' || hb === 'surface') e.cloak = damp(e.cloak, 0, 12, dt); e.shakeX = 0; e.lv = (e.lv || 0) + dt * 9; e.y += (e.exit || -1) * e.lv * dt; }
  }
  moveEnemy(e, dt) {
    const v = this.view, p = this.p, ox = e.x, oy = e.y, D = e.def; let faceDir = D.face === 'dir';
    if (e.ent) { const q = e.ent; q.t += dt; e.age = 0; e.x = e.sx = e.hx; e.y = e.sy = e.hy; e.ang = DOWN; if (q.t >= q.T) { e.ent = null; this.emit('land', { e, k: q.k }); this.shake = Math.max(this.shake, 0.35); this.sfx(q.k === 'drop' ? 'boom' : 'dive', e.x); if (!p.dead && Math.hypot(p.x - e.x, p.y - e.y) < e.r + 1.2) this.damage(18 * this.dmgK, e.x, e.y, e.type); if (q.k === 'drop') this.ring(D.g[0]?.b && D.g[0].b !== 'big' ? D.g[0].b : 'chip', e.x, e.y, 8, 6, this.r() * 6); } return; }
    if (e.ground) { if (e.pace) { const q = e.pace, fl = e.age > q.T; if (fl && !e.fled) { e.fled = 1; this.haul.lost++; this.emit('fled', { e }); } e.gv = this.speed + clamp(((fl ? v.top + 16 : q.y) - e.sy) * 1.1, -7, 7); e.gx = clamp(q.x + Math.sin(e.age * 0.8 + e.seed * 6) * 1.6, -v.hw * 1.1, v.hw * 1.1); } if (e.gv) { e.gs += e.gv * dt; e.h = this.terrain.height(e.gx, e.gs); } this.project(e); e.ang = DOWN; if (e.guards) { e.inv = e.guards.some((q) => !q.dead); if (!e.inv && !e.bare) { e.bare = 1; this.emit('bare', { e }); this.sfx('unlock'); } } }
    else switch (e.move) {
      case 'path': { const G = e.link ? null : D.gait, a = e.age; let k = 1; if (G === 'dart') k = a % 0.9 < 0.32 ? 0.12 : 1.5; else if (G === 'bob') k = 0.95 + 0.55 * Math.sin(a * 5 + e.id); e.d += e.spd * k * dt; e.sp.pos(e.d, e); e.x += e.ox || 0; e.y += e.oy || 0; if (e.wob) e.x += Math.sin(a * 3 + e.seed * 6) * e.wob;
        if (G === 'flutter') { e.x += Math.sin(a * 6 + e.id * 1.9) * 1.5; e.y += Math.cos(a * 7.3 + e.id * 2.7) * 1.1; } else if (G === 'waltz') { const q = Math.min(1, a) * 1.5; e.x += Math.cos(a * 4.4 + e.id * 0.9) * q; e.y += Math.sin(a * 4.4 + e.id * 0.9) * q; } else if (G === 'bob') e.x += clamp((p.x - e.x) * 0.22, -2.2, 2.2) * Math.min(1, a); else if (G === 'burrow') { const u = (a + e.seed * 0.4) % 2.1 > 1.3 && e.sy < v.top - 1; e.cloak = damp(e.cloak, u ? 1 : 0, 12, dt); if (u !== !!e.under) { e.under = u; this.emit('burrow', { x: e.x, y: e.y }); } } else if (G === 'pounce' && e.y < v.top - 2 && e.y > p.y + 4 && Math.abs(e.x - p.x) < 0.8 && (e.id & 1)) { e.move = 'chase'; e.va = e.ang = DOWN; e.turn = 0.4; e.spd = 19; e.age = 0; e.life = 0.6; this.sfx('dive', e.x); } break; }
      case 'skip': { // a stone across a pond: every landing throws shot out along the row
        const T = 0.92, n = Math.floor(e.age / T), q = e.age % T; if (n !== e.dn) { e.dn = n; e.ld = 0; e.vx = clamp((p.x - e.x) * 0.5, -6, 6) + (e.id & 1 ? 3 : -3); } if (q < 0.6) { e.lift = Math.sin((q / 0.6) * Math.PI) * 2.4; e.x = clamp(e.x + e.vx * dt, 1 - v.hw, v.hw - 1); e.y -= 10.5 * dt; } else { e.lift = 0; if (!e.ld) { e.ld = 1; this.emit('hop', { x: e.x, y: e.y }); if (e.y > p.y - 2 && e.y < v.top) { for (const s of [0, Math.PI]) this.bullet('juice', e.x, e.y, s, 8.5); this.sfx('squish', e.x); } } } break; }
      case 'flank': { // down the edge, past you if it can, then straight across at whatever height you were
        const s = Math.sign(e.fs || e.x || 1); if (!e.mode) { e.x = damp(e.x, s * (v.hw - 1.3), 5, dt); e.y -= 14 * dt; if (e.y <= Math.max(p.y + (e.li || 0) * 1.9 - 1.9, v.bot * 0.75)) { e.mode = 1; e.at = 0.42 + (e.li || 0) * 0.16; this.emit('row', { y: e.y, h: e.r * 0.7, t: e.at }); if (!e.li) this.sfx('warn', e.x); } } else if (e.mode === 1) { e.shakeX = 1; e.ang = s > 0 ? Math.PI : 0; faceDir = false; if ((e.at -= dt) <= 0) { e.mode = 2; e.v = 9; e.shakeX = 0; this.sfx('dive', e.x); } } else { e.v = Math.min(26, e.v + 50 * dt); e.x -= s * e.v * dt; } break; }
      case 'leap': { // sulks along until you come within reach
        if (e.lp > 0) { e.lp -= dt; if (e.lp > 0.34) { e.shakeX = 1; e.va = Math.atan2(p.y - e.y, p.x - e.x); } else { e.shakeX = 0; e.lift = Math.sin((1 - e.lp / 0.34) * Math.PI) * 2; e.x += Math.cos(e.va) * 25 * dt; e.y += Math.sin(e.va) * 25 * dt; if (e.lp <= 0) { e.lift = 0; e.cd = 1.5; } } } else { e.cd = (e.cd || 0) - dt; e.y -= (e.spd < 9 ? e.spd : 3.6) * dt; e.x += Math.sin(e.age * 1.3 + e.seed * 6) * 1.4 * dt; if (e.cd <= 0 && (e.n0 = e.n0 || 0) < 3 && Math.hypot(p.x - e.x, p.y - e.y) < 8.5) { e.n0++; e.lp = 0.76; this.sfx('warn', e.x); } } break; }
      case 'raft': { // side to side, down a row at each edge, faster the fewer are left
        const R = e.raft; if (R.f !== this.t) { R.f = this.t; let n = 0; for (const q of this.enemies) if (q.raft === R && !q.dead) n++; const W = v.hw - 1 - R.W; R.x += R.dir * (3.4 + 9 * (1 - n / R.n0)) * dt; if (R.x * R.dir > W) { R.dir *= -1; R.ty -= 2.3; } R.y += clamp(R.ty - R.y, -9 * dt, 9 * dt); if (e.age > 24) R.ty -= 9 * dt; } e.x = R.x + e.rx; e.y = R.y + e.ry; e.lift = Math.sin(e.age * 2 + e.rx) * 0.15; break; }
      case 'toss': { // thrown up from under you; opens at the top, then comes down
        e.vy -= 15 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.roll += dt * 5; if (e.vy < 0 && !e.did) { e.did = 1; this.ring('spore', e.x, e.y, 6, 5.5, this.r() * 6, { plain: 1 }); this.sfx('pop', e.x); } break; }
      case 'contra': { // whatever you do, it does the other one
        e.x = damp(e.x, clamp(-p.x * 0.9 + (e.rx || 0), 1 - v.hw, v.hw - 1), 5, dt); e.y -= (e.vy2 || 3.4) * dt; break; }
      case 'copy': { // flies what you flew, a moment ago, the other way round
        const T = this.trailP, q = T[Math.max(0, T.length - 1 - Math.round((e.lag || 0.7) * 60))] || p, tx = clamp((e.flip ?? -1) * q.x, 1 - v.hw, v.hw - 1), ty = Math.max(-1, v.top * 0.16 - (q.y - v.bot * 0.6) * 0.4); e.x = damp(e.x, tx, e.age < 1.2 ? 2.5 : 12, dt); e.y = damp(e.y, ty, e.age < 1.2 ? 2.5 : 12, dt);
        if ((e.ft = (e.ft ?? 1.3) - dt) <= 0 && !this.over && !p.dead) { e.ft = 0.2; for (const s of [-0.7, 0.7]) this.bullet('void', e.x + s, e.y - 1.4, DOWN, 12.5); if ((e.fn = (e.fn || 0) + 1) % 7 === 0) this.fan('needle', e.x, e.y - 1, this.aim(e.x, e.y), 3, 0.7, 9); this.sfx('eshoot', e.x); } if (q.sp) { this.ring('juice', e.x, e.y, 18, 7.5); this.sfx('boom'); } break; }
      case 'hover': { // enter -> hold & strafe -> leave
        this.hover(e, dt, D.habit); break; }
      case 'spin': { e.cy -= (e.vy || 4) * dt; e.oa += (e.ow || 0.8) * dt; e.x = e.cx + Math.cos(e.oa) * e.oR; e.y = e.cy + Math.sin(e.oa) * e.oR; break; }
      case 'close': { e.oR -= (e.age < 1.1 ? 11 : e.cs || 4.6) * dt; e.oa += (e.ow || 0.35) * dt; const q = e.oR < 0.6 ? 0.6 - (0.6 - e.oR) * 2.4 : e.oR; e.x = e.cx + Math.cos(e.oa) * q; e.y = e.cy + Math.sin(e.oa) * q; break; }
      case 'march': { const T = 2.4, q = (e.age % (T * 2)) / T, tri = q < 1 ? q * 2 - 1 : 3 - q * 2; e.x = e.mx + tri * (e.amp || 4); if (!e.m0) { e.m0 = 1; } e.y -= (e.spd || 3) * dt; break; }
      case 'dive': { if (!e.mode) { e.y -= e.spd * 0.9 * dt; if (e.y < (e.hy ?? v.top * 0.62)) { e.mode = 1; e.at = 0.42; } } else if (e.mode === 1) { e.at -= dt; e.aim = Math.atan2(p.y - e.y, p.x - e.x); if (e.aim > -0.3) e.aim = DOWN; e.shakeX = 1; if (e.at <= 0) { e.mode = 2; e.v = 5; e.shakeX = 0; this.sfx('dive', e.x); } } else { e.v = Math.min(e.v + 38 * dt, 25 * this.diff.spd); const w = Math.atan2(p.y - e.y, p.x - e.x); if (e.y > p.y + 2) e.aim += clamp(angDiff(e.aim, w), -0.55 * dt, 0.55 * dt); e.x += Math.cos(e.aim) * e.v * dt; e.y += Math.sin(e.aim) * e.v * dt; } if (e.mode) { e.ang += angDiff(e.ang, e.aim) * Math.min(1, dt * 14); faceDir = false; } else e.ang = DOWN; faceDir = false; break; }
      case 'ram': { if (!e.mode) { e.y = v.top + 2.4; e.at = (e.at ?? 0.95) - dt; if (!e.warned) { e.warned = 1; this.emit('lane', { x: e.x, w: D.wide || 1.2, t: 0.95 }); this.sfx('warn'); } if (e.at <= 0) { e.mode = 1; e.v = 9; } } else { e.v = Math.min(e.v + 26 * dt, 27); e.y -= e.v * dt; e.roll += e.v * dt * 0.8; } break; }
      case 'fn': { faceDir = false; e.fn(e, e.age, dt); if (e.move !== 'fn') e.lift = 0; break; }
      case 'chase': { const w = Math.atan2(p.y - e.y, p.x - e.x); e.va = e.va ?? e.ang; if (e.age < (e.life ?? D.life ?? 8)) e.va += clamp(angDiff(e.va, w), -e.turn * dt, e.turn * dt); e.x += Math.cos(e.va) * e.spd * dt; e.y += Math.sin(e.va) * e.spd * dt; e.near = Math.hypot(p.x - e.x, p.y - e.y); break; }
      case 'bounce': { if (e.vx === 0 && e.vy === 0) { e.vx = (e.bx ?? this.r.sign()) * 8; e.vy = -5.5; } e.x += e.vx * dt; e.y += e.vy * dt; if (Math.abs(e.x) > v.hw - 1) { e.x = Math.sign(e.x) * (v.hw - 1); e.vx = -Math.sign(e.x) * Math.abs(e.vx); } e.roll += dt * 6; break; }
      case 'drift': { e.y += (e.vy || -6) * dt; e.x += (e.vx || 0) * dt + (e.sway ? Math.cos(e.age * (e.swayW || 1.6) + e.seed * 6) * e.sway * dt : 0); break; }
      case 'orbit': { const c = e.center; if (!e.mode && c.dead) { if (e.jail) { this.kill(e); break; } e.mode = 1; e.move = 'chase'; break; } if (e.jail) { e.oR = damp(e.oR, e.R1, 1.6, dt); e.ow = damp(e.ow, e.jail.reel > this.t ? 0.15 : 0.85, 2, dt); } e.oa = (e.oa || 0) + dt * (e.ow || 1.6); e.x = c.x + Math.cos(e.oa) * e.oR; e.y = c.y + Math.sin(e.oa) * e.oR; break; }
    }
    if (!e.ground) { e.sx = e.x; e.sy = e.y; e.vx2 = (e.x - ox) / (dt || 1); if (faceDir && (e.x !== ox || e.y !== oy)) { const a = Math.atan2(e.y - oy, e.x - ox); e.ang += angDiff(e.ang, a) * Math.min(1, dt * 12); } }
    if (D.trait === 'bomb' && !e.did && this.worldN > 1 && e.sy > p.y + 4 && e.sy < v.top - 1 && Math.abs(e.sx - p.x) < 1.1) { e.did = 1; this.bullet('seed', e.sx, e.sy, DOWN, 7.5); this.sfx('eshoot', e.sx); }
    if (D.inflate && !e.dead) { const n = Math.hypot(p.x - e.x, p.y - e.y); if (n < D.inflate.near) e.inf = (e.inf || 0) + dt / D.inflate.t; else e.inf = Math.max(0, (e.inf || 0) - dt); if (e.inf >= 1) this.kill(e); }
    if (D.shutter) { const T = D.shutter[0] + D.shutter[1], q = (e.age + e.seed * T) % T; const op = q > D.shutter[0] ? 1 : 0; if (op && !e.wasOpen) { e.wasOpen = 1; for (const g of e.guns) if (g.open) g.t = g.first || 0.2; } if (!op) e.wasOpen = 0; e.open = damp(e.open, op, 7, dt); e.isOpen = op; }
    if (D.mimic && !e.woke && Math.hypot(p.x - e.x, p.y - e.y) < 6.2 && e.age > 0.6) { e.woke = 1; e.isOpen = 1; e.move = 'chase'; e.turn = 2.4; e.spd = 9; e.va = e.ang = this.aim(e.x, e.y); e.life = 6; e.age = 0; this.ring('void', e.sx, e.sy, 10, 6, 0.3); this.sfx('dive', e.sx); } if (D.mimic) e.open = damp(e.open || 0, e.woke ? 1 : 0, 10, dt);
    if (D.cloak) { const T = D.cloak[0] + D.cloak[1], q = (e.age + e.seed) % T; const c = q > D.cloak[0] ? 1 : 0; e.cloak = damp(e.cloak, c, 6, dt); e.isOpen = !c; }
  }
  guns(e, dt) {
    const v = this.view; if (e.ent || this.hush > 0 || e.sy > v.top - 0.5 || Math.abs(e.sx) > v.hw + 0.5 || (e.sy < v.bot * 0.55 && !e.def.scream && !e.rear) || this.over || (e.move === 'ram')) return;
    for (const g of e.guns) {
      if (g.open && !e.isOpen) { g.left = 0; continue; }
      if (g.left > 0) { g.bt -= dt; if (g.bt <= 0) { g.bt += g.gap; g.left--; this.fireGun(e, g); } continue; }
      g.t -= dt * this.diff.rate * (this.level.rate || 1); if (g.t <= 0) { g.t += (g.every2 || g.every) * this.r.range(0.9, 1.1); if (g.t < 0) g.t = 0.1; g.ab = null; if (g.burst) { g.left = g.burst - 1; g.bt = g.gap; } this.fireGun(e, g); }
    }
  }
  fireGun(e, g) {
    const x = e.sx, y = e.sy, r = this.r, o = {}; if (g.fuse) o.fuse = { ...g.fuse }; if (g.hom) { o.hom = g.hom; o.homT = g.homT; }
    e.shootT = 0.18;
    switch (g.p) {
      case 'aimed': { if (g.ab == null) g.ab = this.aim(x, y); this.fan(g.b, x, y, g.ab, g.n, g.spread || 0, g.spd, o); break; }
      case 'homing': this.fan(g.b, x, y, this.aim(x, y), g.n, g.spread, g.spd, o); break;
      case 'down': this.fan(g.b, x, y, DOWN, g.n, g.spread || 0, g.spd, o); break;
      case 'fan': this.fan(g.b, x, y, DOWN, g.n, g.spread, g.spd, o); break;
      case 'face': this.fan(g.b, x, y, e.ang, g.n, g.spread || 0, g.spd, o); break;
      case 'lead': { const p = this.p, T = Math.hypot(p.x - x, p.y - y) / (g.spd * this.diff.spd), hw = this.view.hw; const a = Math.atan2(clamp(p.y + p.vy * T * 0.5, this.view.bot, this.view.top) - y, clamp(p.x + p.vx * T, -hw, hw) - x); this.fan(g.b, x, y, a, g.n, g.spread || 0, g.spd, o); break; } // leads the target: fly straight and it hits
      case 'hem': { const k = g.n0++ % 6, a = this.aim(x, y); if (k < 5) for (const s of [-1, 1]) this.bullet(g.b, x + s * 0.6, y, a + s * (g.spread || 0.34), g.spd, o); else this.fan(g.b2 || g.b, x, y, a, 3, 0.16, g.spd * 0.8, o); break; } // rails either side, then one down the middle
      case 'helix': for (const s of [-1, 1]) this.bullet(g.b, x, y, g.ab ?? (g.ab = this.aim(x, y)), g.spd, { ...o, wv: s * (g.amp || 9) }); break;
      case 'boomer': { const a = this.aim(x, y); for (let i = 0; i < g.n; i++) this.bullet(g.b, x, y, a + (i - (g.n - 1) / 2) * g.spread, g.spd, { ...o, acc: -g.spd * 0.95, life: 3.6 }); break; } // out, and back past you
      case 'hang': for (let i = 0; i < g.n; i++) this.bullet(g.b, x, y, DOWN + r.range(-0.5, 0.5) * g.spread, g.spd * r.range(0.5, 1.2), { ...o, drag: 2.6, hang: { t: 1.0 + i * 0.07, spd: g.dash || 11 } }); break; // litters the air, thinks, then goes for you
      case 'hedge': { const hw = this.view.hw, gx = clamp(this.p.x + r.range(-6, 6), -hw + 2.5, hw - 2.5); for (let q = -hw + 0.6; q < hw; q += 1.7) if (Math.abs(q - gx) > (g.gap0 || 2.4)) this.bullet(g.b, q, y, DOWN, g.spd, o); break; }
      case 'side': for (const s of [-1, 1]) this.bullet(g.b, x, y, e.ang + s * Math.PI / 2, g.spd, o); break;
      case 'ring': { const rot = g.rot ? (g.n0++) * g.rot : r() * TAU; if (g.gapA) { const a0 = this.aim(x, y) + r.range(-0.7, 0.7); for (let i = 0; i < g.n; i++) { const a = (i / g.n) * TAU; if (Math.abs(angDiff(a, a0)) > g.gapA * 0.42) this.bullet(g.b, x, y, a, g.spd, o); } this.emit('scream', { e }); if (Math.hypot(this.p.x - x, this.p.y - y) < 11) { this.p.jam = 1.1; this.emit('act', { e, name: 'scream', type: e.type }); } } else this.ring(g.b, x, y, g.n, g.spd, rot, o); break; }
      case 'spiral': g.a += g.step; this.ring(g.b, x, y, g.n, g.spd, g.a, o); break;
      case 'spray': for (let i = 0; i < g.n; i++) this.bullet(g.b, x, y, DOWN + r.range(-0.5, 0.5) * g.spread, g.spd * r.range(0.8, 1.15), o); break;
      case 'rand': for (let i = 0; i < g.n; i++) this.bullet(g.b, x, y, DOWN + r.range(-0.5, 0.5) * g.spread, g.spd * r.range(0.8, 1.1), o); break;
      case 'mine': this.bullet(g.b, x, y, DOWN + r.range(-0.5, 0.5), g.spd, { ...o, drag: 1.2 }); break;
      case 'lob': for (let i = 0; i < g.n; i++) { const q = i ? g.spread : 1; this.lob(x, y, clamp(this.p.x + r.range(-q, q), -this.view.hw + 1, this.view.hw - 1), clamp(this.p.y + r.range(-q, q), this.view.bot + 1, this.view.top - 3), g.t0 || (g.tt = 1.3) + i * 0.12, g.rad, g.dmg, g.b); } this.sfx('lob', x); return;
      case 'laser': { const a = g.aim || g.sweep ? this.aim(x, y) : DOWN; this.laser(e, { a: a - (g.sweep ? g.sweep * 0.5 * Math.sign(g.s = -(g.s || r.sign())) : 0), rot: g.sweep ? (g.sweep / g.dur) * g.s : 0, w: g.w, warn: g.warn, dur: g.dur, dmg: g.dmg }); return; }
      case 'spawn': for (let i = 0; i < g.n; i++) this.spawn(g.type, { x, y, move: 'chase', ang: DOWN + (i - (g.n - 1) / 2) * 0.8, turn: 1.1, spd: 8, free: true, h: 0 }); break;
    }
    this.sfx('eshoot', x);
  }
  stepBoss(b, dt) {
    const def = b.def, ph = def.phases[b.phase], v = this.view; if (b.leaving) { b.leaving += dt; b.vy = b.leaving * 26; b.y += b.vy * dt; b.sx = b.x; b.sy = b.y; if (b.y > v.top + 9) { b.dead = b.gone = true; this.emit('gone', { e: b }); } return; }
    if (b.flee && b.hp < b.flee * b.max && !(b.entering > 0)) return this.withdraw(b);
    if (b.entering > 0) { b.y = damp(b.y, b.ty, 1.6, dt); if (Math.abs(b.y - b.ty) < 0.35) { b.entering = 0; b.inv = false; b.wait = 0.5; if (def.enter) def.enter(b, this); this.emit('bossready', { e: b }); } b.sx = b.x; b.sy = b.y; return; }
    if (b.invT > 0) { b.invT -= dt; b.inv = true; } else b.inv = !!(ph.shielded && b.parts.some((q) => !q.dead && ph.shielded.includes(q.k)));
    this.stats.bossT += dt; if (!(b.stun > 0)) b.clk = (b.clk || 0) + dt; { if (b.poise) b.poise = Math.max(0, b.poise - dt * 0.004); } const px = b.x; const hw = Math.max(1, v.hw - b.r - 0.5);
    const mv = ph.mv ?? def.mv; if (mv) { // footwork: every captain of industry has their own
      const m = (b.mt = (b.mt || 0) + dt), y0 = (b.y0 ??= b.ty); b.shakeX = 0; b.spdY = 7;
      if (mv === 'eight') { b.tx = Math.sin(m * 0.55) * hw * 0.75; b.ty = y0 + Math.sin(m * 1.1) * 2.4; }
      else if (mv === 'orbit') { b.tx = Math.cos(m * 0.6) * hw * 0.6; b.ty = y0 - 1.4 + Math.sin(m * 0.6) * 3; }
      else if (mv === 'edges') { const n = Math.floor(m / 3.4); b.tx = (n % 2 ? 0.8 : -0.8) * hw; b.ty = y0 - (n % 4 > 1 ? 3.2 : 0); }
      else if (mv === 'charge') { const q = m % 9; if (q > 6 && q < 7) { b.shakeX = 1; b.ty = y0 + 1.4; b.tx = b.cx ?? (b.cx = this.p.x, this.emit('lane', { x: clamp(b.cx, -hw, hw), w: def.r * 0.9, t: 1.3 }), this.sfx('warn'), b.cx); } else if (q >= 7 && q < 7.9) { b.tx = b.cx ?? b.tx; b.ty = v.bot * 0.42; b.spdY = 24; } else { b.cx = null; b.ty = y0; } }
    }
    if (b.pin > 0) { // the King rolls
      b.pin -= dt; b.spin = (b.spin || 0) + dt * 11; b.x += b.pvx * dt; b.y += b.pvy * dt; let w = 0; if (Math.abs(b.x) > hw) { b.x = Math.sign(b.x) * hw; b.pvx *= -1; w = 1; } if (b.y > v.top - b.r || b.y < v.bot + b.r * 0.6) { b.y = clamp(b.y, v.bot + b.r * 0.6, v.top - b.r); b.pvy *= -1; w = 1; }
      if (w) { this.ring('kernel', b.x, b.y, 9, 6, this.r() * 6); this.shake = Math.max(this.shake, 0.6); this.emit('blast', { x: b.x, y: b.y - 1, R: 2.4, k: 'kinetic' }); this.sfx('boom', b.x); } b.sx = b.x; b.sy = b.y;
      if (def.phases && b.phase < def.phases.length - 1 && b.hp < b.max * ph.until) this.nextPhase(b); if (b.pin > 0) return; b.spin = 0; }
    if (def.swell) { b.fat = Math.min(1, (b.fat || 0) + dt / 11); const n = Math.ceil((b.hp / b.max) * 6); if (n < (b.cut ?? 6)) { b.cut = n; b.fat = 0; this.emit('peel', { e: b }); this.sfx('squish', b.x); this.ring('pea', b.x, b.y, 12, 6.5, this.r() * 6); for (const q of [-1, 1]) this.spawn('zuccling', { x: b.x + q * 2, y: b.y, move: 'hover', hx: q * this.r.range(0.45, 0.85) * v.hw, hy: this.r.range(0.05, 0.6) * v.top, hold: 14, free: true }); } b.scale = (def.big || BIG) * (0.85 + b.fat * 0.55); b.r = def.r * b.scale; }
    b.x += clamp((clamp(b.tx, -hw, hw) - b.x) * 2, -b.spdX, b.spdX) * dt; b.y += clamp((b.ty - b.y) * 2, -(b.spdY || 7), b.spdY || 7) * dt; b.vx2 = (b.x - px) / (dt || 1); b.sx = b.x; b.sy = b.y;
    if (def.phases && b.phase < def.phases.length - 1 && !def.gate && b.hp < b.max * ph.until) { this.nextPhase(b); return; }
    if (!b.script) b.script = ph.script(b, this); b.wait = (b.wait || 0) - dt * lerp(1, this.diff.rate, 0.6); let g = 0; while (b.wait <= 0 && g++ < 40) { const n = b.script.next(); if (n.done) { b.script = ph.script(b, this); b.wait += 0.2; } else b.wait += n.value || 0; }
  }

  /* ---------- projectiles ---------- */
  stepBullets(raw, dt) {
    const v = this.view, p = this.p;
    for (const b of this.pb) {
      b.t += raw; b.life -= raw;
      if (b.hom) { if (!b.tg || b.tg.dead || !this.hittable(b.tg)) { if (((b.id + (b.t * 60 | 0)) & 7) === 0 || !b.t0) { b.t0 = 1; b.tg = this.nearest(b.x, b.y, 24, 0, null, b.fore ? this.rears : null); } } const a = Math.atan2(b.vy, b.vx); let na = a; if (b.tg && b.t > 0.08) na = a + clamp(angDiff(a, Math.atan2(b.tg.sy - b.y, b.tg.sx - b.x)), -b.hom * raw, b.hom * raw); b.spd = Math.min(b.vmax, b.spd + b.acc * raw); b.vx = Math.cos(na) * b.spd; b.vy = Math.sin(na) * b.spd; b.a = na; }
      if (b.swing && b.t > 0.05) { const a = Math.atan2(b.vy, b.vx), na = a + clamp(angDiff(a, Math.PI / 2), -b.swing * raw, b.swing * raw); b.vx = Math.cos(na) * b.spd; b.vy = Math.sin(na) * b.spd; b.a = na; }
      if (b.cut || b.wilt) for (const q of this.eb) if (q.life > 0 && Math.abs(q.x - b.x) < b.r + (b.cut ? 0.25 : 0.6) && Math.abs(q.y - b.y) < b.r + (b.cut ? 0.25 : 0.6) && (b.cut || this.r() < raw * 1.6)) { q.life = 0; this.emit('fizz', { x: q.x, y: q.y, k: q.k }); if (b.cut && --b.cut <= 0) { b.cut = 0; break; } }
      if (b.grow) b.r += b.grow * raw; b.x += b.vx * raw; b.y += b.vy * raw; if (b.k === 'dust') { b.vx *= 0.97; b.vy = b.vy * 0.97 - 0.1; }
      if (b.bounce && Math.abs(b.x) > v.hw - 0.4) { b.x = Math.sign(b.x) * (v.hw - 0.4); b.vx *= -1; if (b.fall) b.dmg *= b.fall; if (--b.bounce < 0) b.life = 0; }
      if (b.bounce && b.y > v.top) { b.vy = -Math.abs(b.vy); b.bounce--; if (b.fall) b.dmg *= b.fall; }
      if (b.y > v.top + 1.5 || b.y < v.bot - 3 || Math.abs(b.x) > v.hw + 5) { b.life = 0; continue; }
      if (b.aura) { b.auT = (b.auT || 0) - raw; if (b.auT <= 0) { b.auT = b.tick; for (const e of this.enemies) if (this.hittable(e) && Math.hypot(e.sx - b.x, e.sy - b.y) < b.aura + e.r) { this.hurt(e, b.auraDmg * this._dm, 'rad'); e.rad = 1.5; if (this.r() < 0.3) this.emit('zap', { x0: b.x, y0: b.y, x1: e.sx, y1: e.sy, c: 3 }); } } }
      if (b.boomEnd && b.life <= 0) { this.blast(b.x, b.y, b.burst || b.splash, b.dmg2 || b.dmg, b.type, null, b.gmul); continue; }
      for (const e of this.enemies) {
        if (!this.hittable(e) || (b.groundOnly && !e.ground)) continue; const dx = e.sx - b.x, dy = e.sy - b.y, R = e.r + b.r;
        if (e.thorn && !b.grow) { for (const q of e.thorn) if (q.hp > 0 && Math.hypot(q.x - b.x, q.y - b.y) < 0.7 + b.r) { q.hp -= b.dmg; this.emit('ping', { x: q.x, y: q.y }); if (!b.pierce) b.life = 0; break; } if (b.life <= 0) break; }
        const hit = e.def.wide ? Math.abs(dx) < e.def.wide + b.r && Math.abs(dy) < e.r * 0.7 + b.r : dx * dx + dy * dy < R * R; if (!hit) continue;
        if (b.pierce) { b.h = b.h || {}; if (b.h[e.id] > this.pt) continue; b.h[e.id] = this.pt + (b.tick || 99); }
        this.hurt(e, b.dmg, b.type, b); if (b.burn) { e.burn = Math.max(e.burn, b.burn); e.burnT = 1.6; } if (b.cold && !e.frozen) { e.cold += b.cold; const need = e.boss ? 190 : 20 + e.max * (e === this.captain ? 0.12 : 0.26); if (e.cold > need) { e.frozen = e.boss || e === this.captain ? 1.1 : 2.2; e.cold = 0; this.emit('freeze', { e }); this.hurt(e, b.dmg * 5, 'frost'); if (e.dead) { b.life = 0; break; } } } if (b.rad) e.rad = 1.5;
        if (!b.grow || this.r() < 0.12) this.emit('hit', { x: b.x + dx * 0.4, y: b.y + dy * 0.4, k: b.k });
        if (b.splash) { this.blast(b.x, b.y, b.splash, b.dmg * 0.6, b.type, e, b.gmul); b.life = 0; if (b.frag) for (let i = 0; i < b.frag; i++) (this.frags = this.frags || []).push([b.x, b.y, b.a + (i ? 1 : -1) * 1.9, b.dmg * 0.3]); break; }
        if (b.pierce) { if (b.pierce < 90 && --b.pierce <= 0) { b.life = 0; break; } } else { b.life = 0; break; }
      }
    }
    if (this.frags && this.frags.length) { this._type = 'kinetic'; const dm = this._dm; this._dm = 1; for (const [x, y, a, d] of this.frags) this.shot('sting', x, y, a, 16, d, { r: 0.35, hom: 9, acc: 50, vmax: 36, life: 1, vs: 0.85 }); this._dm = dm; this.frags.length = 0; }
    this.pt = (this.pt || 0) + raw;
    const hb = this.st.tiers.E === 3 && Math.hypot(p.vx, p.vy) > this.st.speed * 0.6 ? this.st.hit * 0.57 : this.st.tiers.E > 0 && Math.abs(p.vx) > this.st.speed * 0.7 ? this.st.hit * 0.75 : this.st.hit;
    for (const b of this.eb) {
      b.t += dt; b.life -= dt;
      if (b.hom && b.t < b.homT) { const a = Math.atan2(b.vy, b.vx), na = a + clamp(angDiff(a, Math.atan2(p.y - b.y, p.x - b.x)), -b.hom * dt, b.hom * dt); b.vx = Math.cos(na) * b.spd; b.vy = Math.sin(na) * b.spd; b.a = na; }
      if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; } if (b.acc) { b.vx += Math.cos(b.a) * b.acc * dt; b.vy += Math.sin(b.a) * b.acc * dt; } if (b.curve) { const c = Math.cos(b.curve * dt), s = Math.sin(b.curve * dt), x = b.vx; b.vx = x * c - b.vy * s; b.vy = x * s + b.vy * c; b.a += b.curve * dt; }
      if (b.floaty != null) { b.vy += (-3.2 - b.vy) * dt * 0.9; b.vx += Math.sin(b.t * 2 + b.floaty) * dt * 4; } if (b.grav) b.vy -= b.grav * dt;
      if (b.wv) { const c = Math.cos(b.t * 7) * b.wv * dt; b.x -= Math.sin(b.a) * c; b.y += Math.cos(b.a) * c; } if (b.hang && b.t > b.hang.t) { b.a = Math.atan2(p.y - b.y, p.x - b.x); const q = b.hang.spd * this.diff.spd; b.vx = Math.cos(b.a) * q; b.vy = Math.sin(b.a) * q; b.drag = 0; b.hang = null; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); }
      if (b.dart && (b.dart -= dt) <= 0) { b.dart = 0; const q = b.spd * 1.5; b.vx = Math.cos(b.a) * q; b.vy = Math.sin(b.a) * q; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); }
      if (b.ret && b.t > b.ret) { b.life = b.ret * 1.02; b.ret = 0; b.vx *= -1; b.vy *= -1; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); }
      if (b.grow) b.r = BK[b.k].r * Math.min(2.1, 1 + b.t * b.grow);
      if (b.sett && b.t > b.sett) { if (!b.still) { b.still = 1; b.life = 2.6 + (b.id % 5) * 0.25; } const q = Math.exp(-2.6 * dt); b.vx = b.vx * q + Math.sin(b.t * 1.4 + b.id) * 0.9 * dt; b.vy = b.vy * q - 1.7 * dt; b.r = BK[b.k].r * 1.12; }
      if (b.dig != null) { const u = b.t - b.dig; if (u > 0 && u < 0.62 && !b.under) { b.under = 1; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } if (u > 0.62) { b.under = 0; b.dig = null; const w = Math.atan2(p.y - b.y, p.x - b.x), q = b.a + clamp(angDiff(b.a, w), -0.42, 0.42); b.a = q; b.vx = Math.cos(q) * b.spd; b.vy = Math.sin(q) * b.spd; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } }
      if (b.fuse && (b.fuse.t -= dt) <= 0) { b.life = 0; this.ring(b.fuse.k, b.x, b.y, b.fuse.n, b.fuse.spd, b.id); this.emit('pop', { x: b.x, y: b.y, k: b.k }); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.bnc && Math.abs(b.x) > v.hw - 0.3) { b.bnc--; b.x = Math.sign(b.x) * (v.hw - 0.3); b.vx *= -1; b.a = Math.atan2(b.vy, b.vx); this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } if (b.y < v.bot - 2 || b.y > v.top + 5 || Math.abs(b.x) > v.hw + 4) { b.life = 0; continue; }
      if (p.dead || b.under) continue; const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (p.dome > 0 && d < 3.1) { b.life = 0; this._type = 'kinetic'; this.shot('tracer', b.x, b.y, Math.atan2(-b.vy, -b.vx), 34, 14, {}); this.emit('fizz', { x: b.x, y: b.y, k: b.k }); continue; }
      if (d < b.r + hb) { if (this.damage(b.dmg, b.x, b.y, b.by)) { if (BK[b.k].sticky) p.sticky = 0.9; } b.life = 0; } else if (d < b.r + 1.25 && !b.gz) { b.gz = 1; this.stats.score += 5; this.stats.graze = (this.stats.graze || 0) + 1; if (this.st.nerve) { p.nerveN = Math.min(8, (p.nerveT > this.t ? p.nerveN : 0) + 1); p.nerveT = this.t + 3; p.shield = Math.min(this.st.shieldMax, p.shield + 1.6); p.energy = Math.min(this.st.energyMax, p.energy + 4); p.sp = Math.min(p.spMax, p.sp + 0.2); } p.sp = Math.min(p.spMax, p.sp + 0.12); if (p.shield > 0) p.shield = Math.min(this.st.shieldMax, p.shield + (this.st.bare ? 1.6 : 0.6)); this.emit('graze', { x: b.x, y: b.y }); }
    }
  }
  stepMisc(raw, dt) {
    const v = this.view, p = this.p;
    // enemy beams
    let j = 0; for (const b of this.ebeams) { b.t += dt; if (b.t > b.warn + b.dur || b.e.dead || b.e.gone) continue; if (b.e.frozen > 0) { b.t -= dt; } b.x = b.e.sx + b.ox; b.y = b.e.sy + b.oy; if (b.to) { if (b.to.dead || b.to.gone) continue; b.a = Math.atan2(b.to.sy - b.y, b.to.sx - b.x); b.len = Math.hypot(b.to.sx - b.x, b.to.sy - b.y); } b.on = b.t > b.warn; if (b.on) { if (!b.snd) { b.snd = 1; this.sfx('ebeam'); } b.a += b.rot * dt; const dx = p.x - b.x, dy = p.y - b.y, c = Math.cos(b.a), s = Math.sin(b.a), al = dx * c + dy * s, pe = Math.abs(-dx * s + dy * c); if (al > 0 && al < b.len && pe < b.w * 0.5 + 0.4 && !(b.next > this.t)) { b.next = this.t + 0.22; this.damage(b.dmg * 0.55, p.x, p.y, b.e.type); } } this.ebeams[j++] = b; } this.ebeams.length = j;
    const LB = this.lobs; this.lobs = []; for (const l of LB) { // a hit can clear the air half way through, so never write by index here
      l.t += dt; if (l.t >= l.T) { this.emit('splash', { x: l.x, y: l.y, R: l.rad, k: l.k }); if (Math.hypot(p.x - l.x, p.y - l.y) < l.rad + 0.35) this.damage(l.dmg, l.x, l.y, l.by); continue; } this.lobs.push(l); }
    if (this.wave) { const w = this.wave; w.y += w.spd * raw; for (const b of this.eb) if (b.y < w.y + 1 && b.y > w.y - 6) { b.life = 0; this.emit('fizz', { x: b.x, y: b.y, k: b.k }); } for (const e of this.enemies) if (!w.hit.has(e.id) && this.hittable(e) && e.sy < w.y + 1) { w.hit.add(e.id); this.hurt(e, w.dmg * this.st.dmg, 'fire'); e.burn = 10; e.burnT = 3; } if (w.y > v.top + 3) this.wave = null; }
    j = 0; for (const q of this.picks) { q.t += raw; const mag = this.magnet ? 99 : (q.k === 'secret' || q.k === 'note' ? 7 : this.st.magnet), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < mag && q.t > 0.25 && !p.dead) { const s = this.magnet ? 34 : 9 + 26 * (1 - d / mag); q.vx = damp(q.vx, (dx / d) * s, 12, raw); q.vy = damp(q.vy, (dy / d) * s, 12, raw); } else { q.vx = damp(q.vx, 0, 2.2, raw); q.vy = damp(q.vy, q.k === 'note' || q.k === 'secret' ? -1.8 : -3.6, 2.2, raw); } q.x = clamp(q.x + q.vx * raw, -v.hw + 0.5, v.hw - 0.5); q.y += q.vy * raw; if (d < 1.5 && !p.dead) { this.collect(q); continue; } if (q.y < v.bot - 1.5) continue; this.picks[j++] = q; } this.picks.length = j;
    j = 0; for (const b of this.balloons) { b.t += raw; const rise = sat(b.t / 1.2); b.y += (b.y < v.bot * 0.2 ? 0 : -1.4) * raw * rise; b.x += Math.sin(b.t * 1.7) * raw * 0.5; const d = Math.hypot(p.x - b.x, p.y - b.y); if (!p.dead && (d < 2.3 || (this.magnet && b.t > 0.6)) && b.t > 0.5) { this.stats.survivors += b.n; if (this.st.tiers.A > 1) this.repair(5); if (this.st.art === 'queen') { this.repair(9); p.shield = this.st.shieldMax; } this.stats.score += b.n * 100; this.emit('rescue', { x: b.x, y: b.y, n: b.n }); this.sfx('rescue'); continue; } if (b.t > 13) { this.emit('lost', { x: b.x, y: b.y }); continue; } this.balloons[j++] = b; } this.balloons.length = j;
  }
  collect(q) {
    const s = this.stats, p = this.p; if (q.k === 'repair') { this.repair(this.st.armorMax * 0.3); p.shield = Math.min(this.st.shieldMax, p.shield + 20); this.sfx('power'); } else if (q.k === 'fert') { p.fert = Math.min(2, p.fert + 1); p.energy = this.st.energyMax; this.sfx('power'); } else if (q.k === 'note') { s.notes.push(q.note); this.sfx('note'); } else if (q.k === 'secret') { s.secrets.push(q.v); this.sfx('note'); } else { s.res[q.k] = (s.res[q.k] || 0) + q.v; if (this.st.kitchen) this.repair(0.35 * q.v); if (this.st.tiers.Sh > 0) this.p.shield = Math.min(this.st.shieldMax, this.p.shield + 0.35 * Math.min(4, q.v)); this.sfx(q.k === 'uranium' ? 'uran' : 'coin'); }
    this.emit('pick', { k: q.k, v: q.v, x: q.x, y: q.y, note: q.note });
  }
}
Object.assign(Sim.prototype, RULES);
