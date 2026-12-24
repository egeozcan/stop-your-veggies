import * as THREE from 'three';
import '@fontsource/alfa-slab-one/latin-400.css'; import '@fontsource/barlow-condensed/latin-500.css'; import '@fontsource/barlow-condensed/latin-600.css'; import '@fontsource/barlow-condensed/latin-700.css'; import '@fontsource/special-elite/latin-400.css'; import '@fontsource/big-shoulders-stencil/latin-800.css';
import './ui/style.css';
import { Stage } from './render/stage.js';
import { View } from './render/view.js';
import { Diorama, dioTex } from './render/diorama.js';
import { Snaps } from './render/snaps.js';
import { COMMON_TEX, texFor } from './render/ground.js';
import { Input } from './core/input.js';
import { unlock, sfx, music, hush, duck } from './core/audio.js';
import { settings, saveSettings, newSave, load, store, bank } from './core/save.js';
import { measure, loadOf } from './sim/measure.js';
import { Sim } from './sim/sim.js';
import { FRONT, REAR, SIDE, COMBOS, WEAK, DMG_NAMES } from './sim/weapons.js';
import { LEVEL, WORLDS, isOpen, tempo } from './sim/levels.js';
import { computeStats, holdCost, afford, pay } from './sim/upgrades.js';
import { briefing, BRIEF, DEBRIEF, debrief, SCENES, NOTES, CHOICE, JARS, SUN, askFor } from './story/story.js';
import { Screens } from './ui/screens.js';
import { Hud } from './ui/hud.js';
import { damp } from './core/math.js';
const $ = (id) => document.getElementById(id), STEP = 1 / 60, url = new URLSearchParams(location.search);
const RANGE = { id: 'range', world: 'w1', name: 'Range', hp: 1, rate: 0.01, speed: 7, terrain: { shape: 'farm', seed: 31, river: 4, water: -2.6 }, look: { biome: 'farm', time: 'day' }, *script(L) { let i = 0; const q = { g: [], time: 9 }; for (;;) { L.hold(['onion', 'eggplant', 'corn'][i % 3], [i % 2 ? 0.45 : -0.45], { ...q, y: 0.62, hpX: 4 }); yield 1; L.line('radish', 5, { stag: 1, spd: 5, w: 0.8 }); yield 2.2; yield* L.stream('radish', 'sweep', 6, { gap: 0.25, mir: i % 2 }); yield 2.4; L.hold('tomato', [-0.5, 0, 0.5], { ...q, time: 6, stag: 1, y: 0.45, death: null }); yield 3.4; i++; } } };
class App {
  constructor() { this.mode = 'none'; this.last = 0; this.acc = 0; this.slow = 0; this.fade = 1; this.fadeT = 0; this.sfx = sfx; if (url.get('q')) { settings.quality = url.get('q'); settings.autoQ = false; } }
  async boot() {
    const st = (this.stage = new Stage($('c'), settings.quality)); st.onresize = () => this.resized(); this.input = new Input($('c'), st); this.ui = new Screens($('ui'), this); this.hud = new Hud($('hud'), this); this.snaps = new Snaps(st);
    addEventListener('resize', () => { clearTimeout(this.rz); this.rz = setTimeout(() => st.resize(), 120); }); document.addEventListener('visibilitychange', () => { hush(); if (document.hidden && this.mode === 'game') this.pause(); }); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, unlock, { passive: true }); const bar = $('bootbar'); await Promise.all([st.loadTextures([...COMMON_TEX, ...texFor('autumn')], (k) => { bar.style.width = 8 + k * 84 + '%'; }), document.fonts.ready]); { const p = { S: 1, st, buildPicks: View.prototype.buildPicks }; p.buildPicks(); this.snaps.pick = p.pick; for (const k in p.pick) st.scene.remove(p.pick[k]); } this.save = load();
    await this.toTitle(true); bar.style.width = '100%'; $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 600); requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  }
  /* ---------- scenes ---------- */
  drop() { if (this.view) this.view.dispose(); if (this.dio) this.dio.dispose(); this.view = this.dio = this.sim = null; this.stage.cam.clearViewOffset(); this.stage.layout(); this.mode = 'none'; this.input.on = false; document.body.style.cursor = ''; }
  async black(fn) { this.fadeT = 1; if (this.running) await new Promise((r) => setTimeout(r, 260)); this.fade = 1; await fn(); this.fadeT = 0; }
  async diorama(id) { const s = this.save; await this.black(async () => { await this.stage.loadTextures(texFor(dioTex(id))); this.drop(); this.dio = new Diorama(this.stage, id, s?.lo, s?.livery, s); this.mode = 'dio'; }); }
  async toTitle() { this.ui.clear(); this.hud.hide(); this.save = load(); music('title'); await this.diorama('title'); this.ui.title(); }
  async begin(diff) { this.save = newSave(diff); store(this.save); this.ui.clear(); await this.ui.intro(); this.ui.sel = '1-1'; this.ui.vb = null; await this.toHub('map'); }
  async play(s) { this.save = s; const open = Object.keys(LEVEL).filter((k) => isOpen(s, k) && !s.done[k] && !LEVEL[k].secret); this.ui.sel = open[0] || '7-3'; await this.toHub('map'); }
  async toHub(tab) { this.ui.clear(); this.hud.hide(); music('hangar'); duck(1); await this.black(async () => { await this.stage.loadTextures(texFor('farm')); this.drop(); }); this.ui.hub(tab); }
  /** live weapon range behind the workshop */
  range(on) {
    if (!on) { if (this.mode === 'range') this.drop(); return; } if (this.mode === 'range') return; this.drop(); const st = this.stage; st.view.hw = 9; const v = { hw: 9, top: 12.5, bot: -11 }; this.sim = new Sim({ level: RANGE, loadout: structuredClone(this.save.lo), view: v, seed: 4 }); this.view = new View(st, this.sim, { livery: this.save.livery, shake: 0.2, flash: 0.3 }); this.view.ground.update(0, true); this.mode = 'range'; this.dps = 0; const S = this.sim; S.damage = () => false; for (let i = 0; i < 200; i++) { S.step({ dx: 0, dy: 0, fire: true }); S.events.length = 0; }
  }
  refit(lo) { const V = this.view, S = this.sim; if (this.mode !== 'range') return; S.lo = lo; S.st = computeStats(lo); const p = S.p; p.side = [S.mkSide(lo.left, -1), S.mkSide(lo.right, 1)]; for (const s of p.side) if (s) s.y = p.y; p.energy = S.st.energyMax; p.spMax = S.st.spCd; p.sp = 0; p.orbit = 0; S.pb.length = 0; V.refit(this.save.livery); const foe = this.ui.nextArmy(), now = measure(this.save.lo, 9, foe, true); this.dps = measure(lo, 9, foe, true); this.dpsD = this.dps - now; }
  throttle(k) { if (this.sim) this.sim.lo.throttle = k; }
  frameRange(el) { this.rangeEl = el; this.placeRange(); }
  placeRange() { const el = this.rangeEl; if (this.mode !== 'range' || !el || !el.isConnected) return; const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, st = this.stage, vis = (2 * st.D * Math.tan((st.cam.fov * Math.PI) / 360)), px = H / vis, want = Math.max(Math.min(r.width / 21, r.height / 26), r.width / 30), k = Math.max(0.3, Math.min(1.6, want / px)), tall = r.height / (px * k), cy = tall > 22 ? 0 : (st.cam.clearViewOffset(), st.cam.updateMatrixWorld(), r.height / 2 - (st.portrait ? 4.3 : 3.1) * px * k - (innerWidth <= 560 && st.portrait ? 58 : 0) + (new THREE.Vector3(0, 0, -(st.portrait ? -6 : this.sim?.p.y ?? -6)).project(st.cam).y * H * k) / 2); st.cam.setViewOffset(W * k, H * k, (W * k) / 2 - (r.left + r.width / 2), (H * k) / 2 - (r.top + r.height / 2) - cy, W, H); }
  async sortie(id) {
    const L = LEVEL[id], s = this.save; this.level = id; const first = !s.seen['b' + id]; if (BRIEF[id].l && (first || !s.done[id])) await this.ui.talk(briefing(id, s)); s.seen['b' + id] = 1; this.load(id); store(s); await this.launch(id);
  }
  /** take a crate from the stores: paid once, good until the sector is won */
  load(id) { const s = this.save; if (!s.kit || s.kitFor === id) return; const c = holdCost(s.kit, +LEVEL[id].world?.[1] || 3); if (afford(s, c)) { pay(s, c); s.kitFor = id; } else s.kit = null; }
  async launch(id, retry, cp) {
    const L = LEVEL[id], s = this.save, W = WORLDS.find((w) => w.id === L.world); sfx('launch'); this.ui.clear(); music(L.mus.replace('2', '')); if (settings.autoQ && this.wantQ) { settings.quality = this.wantQ; this.wantQ = null; saveSettings(); this.setQuality(); }
    await this.black(async () => { await this.stage.loadTextures(texFor(L.look.biome)); this.drop(); this.start(L, cp); }); this.hud.toast(L.name, W.place); if (!cp && !retry && !L.secret) { const a = W.army, F = FRONT[s.lo.front], w = (WEAK[a] || {})[F.type] || 1; if (w < 0.8) this.hud.say('al', `Captain, ${F.name} is about ${Math.round((1 - w) * 100)} per cent less effective here. I would have mentioned it sooner, but you looked busy.`); const bk = Object.entries(s.bred || {}).find(([, n]) => n > 1); if (bk && !s.seen.bredTold) { s.seen.bredTold = 1; this.hud.say('sallow', `Captain, the ones you miss go to seed, and the seed remembers what you shot at it. They are breeding against ${DMG_NAMES[bk[0]].toLowerCase()} guns. Change your habits and they will lose the knack.`); } } this.avg = 16; this.nf = 0;
  }
  start(L, from) { const s = this.save, st = this.stage; st.resize(); this.sim = new Sim({ level: L, loadout: structuredClone(s.lo), difficulty: s.diff, view: { ...st.view }, seed: (Math.random() * 1e6) | 0, from, tempo: tempo(s.done, L.id), crew: s.crew, kit: s.kitFor === L.id ? s.kit : null, bred: s.bred }); this.sim.live = true; this.view = new View(st, this.sim, { livery: s.livery, shake: settings.shake, flash: settings.flash }); this.view.ground.update(0, true); this.hud.build(this.sim); this.input.reset(); this.input.on = true; this.mode = 'game'; this.paused = false; this.acc = 0; this.ended = false; if (matchMedia('(pointer: fine)').matches) document.body.style.cursor = 'crosshair'; this.warm(); }
  /** compile shaders and build enemy meshes behind the black, so nothing hitches mid-fight */
  warm() { try { this.stage.r.compile(this.stage.scene, this.stage.cam); } catch { /* optional */ } }
  pause() { if (this.mode !== 'game' || this.paused || this.sim.over) return; this.paused = true; this.input.on = false; duck(0.35); document.body.style.cursor = ''; this.ui.pause(); }
  resume() { if (!this.paused) return; this.paused = false; this.input.reset(); this.input.on = true; duck(1); this.view.opt.shake = settings.shake; this.view.shakeK = settings.shake; this.view.opt.flash = settings.flash; }
  async abandon() { this.paused = false; bank(this.save, this.sim, false); await this.toHub('map'); }
  async finish() {
    const S = this.sim, s = this.save, id = S.level.id; this.ended = true; this.input.on = false; document.body.style.cursor = ''; const won = S.over === 'win'; if (won && S.log?.length && !S.resumed) s.logs[id] = S.log.slice(-60); const b = bank(s, S, won); this.hud.hide(); duck(won ? 0.6 : 0.35);
    if (won) s.kit = s.kitFor = null; store(s); if (!won) { const r = await this.ui.dead(S, b); if (r === 'boss') return this.launch(id, true, S.cp); if (r === 'retry') return this.launch(id, true); return this.toHub(r); }
    await this.ui.results(S, b); if (b.first && DEBRIEF[id]) { this.ui.clear(); music('hangar'); duck(1); if (SCENES[id]) for (const [d, t] of SCENES[id]) if (!(await this.ui.panel(d, '', t))) break; this.ui.clear(); await this.diorama(+id[2] === 3 || id === '1-1' ? 'deck' : 'dock'); await this.ui.talk(debrief(id, s)); if (id === '4-3' && !s.lo.jars) await this.jars(); if (id === '6-3' && !s.lo.sun) await this.sun(); } const nx = (LEVEL[id].next || []).find((n) => !s.done[n] && isOpen(s, n)); if (nx) this.ui.sel = nx; else { const o = Object.keys(LEVEL).find((k) => isOpen(s, k) && !s.done[k] && !LEVEL[k].secret); if (o) this.ui.sel = o; } await this.toHub('map');
  }
  /** the last decision: the guns stop, the scene holds, and nobody is in a hurry */
  async decide() {
    const S = this.sim, s = this.save; this.ended = true; this.input.on = false; document.body.style.cursor = ''; this.hud.hide(); music('title'); duck(0.55); S.over = 'win'; if (S.log?.length && !S.resumed) s.logs[S.level.id] = S.log.slice(-60); const b = bank(s, S, true); s.kit = s.kitFor = null; store(s); this.ui.clear(); await this.diorama('open'); await this.ui.talk(CHOICE.l); const ok = this.canGraft();
    const k = await this.ui.decide(ok, `He asked for ${askFor(this.save).crew} people and ${askFor(this.save).notes} papers. He has ${s.crew} and ${s.notes.length}.`); sfx(k === 'graft' ? 'free' : 'emp'); await this.finale(k, S, b);
  }
  async jars() {
    const s = this.save; this.ui.clear(); music('title'); await this.diorama('jars'); await this.ui.talk(JARS.l); const k = await this.ui.fork('Nine thousand jars, Captain.', JARS, ['salt', 'kept']); this.ui.clear(); s.lo.jars = k; if (k === 'salt') { s.res.uranium = (s.res.uranium || 0) + 8; s.res.scrap = (s.res.scrap || 0) + 120; } store(s); sfx(k === 'kept' ? 'free' : 'emp'); if (k === 'salt') await this.diorama('jars:salted'); await this.ui.talk(JARS[k].l);
  }
  async sun() {
    const s = this.save, add = (r, n) => { s.res[r] = (s.res[r] || 0) + n; }; this.ui.clear(); music('title'); await this.diorama('sunset'); await this.ui.talk(SUN.l); const k = await this.ui.fork('Eleven minutes of light left, Captain.', SUN, ['cut', 'turned']); this.ui.clear(); s.lo.sun = k; if (k === 'cut') { add('uranium', 14); add('scrap', 160); } store(s); sfx(k === 'turned' ? 'free' : 'emp'); if (k === 'cut') await this.diorama('stump'); await this.ui.talk(SUN[k].l);
  }
  canGraft() { const s = this.save; return s.crew >= askFor(this.save).crew && s.notes.length >= askFor(this.save).notes; }
  async finale(k, S, b) { const s = this.save; if (!s.ends.includes(k)) s.ends.push(k); store(s); music(k === 'graft' ? 'title' : 'hangar'); await this.ui.ending(k); if (S) await this.ui.results(S, b); await this.toHub('map'); }
  setQuality() { const st = this.stage; st.setQuality(settings.quality); if (this.mode === 'range') this.placeRange(); }
  resized() { if (this.mode === 'game') { const S = this.sim; Object.assign(S.view, this.stage.view); this.hud.build(S); this.stage.updateSun(0, this.stage.portrait ? 34 : 40, this.stage.portrait ? -10 : -6); } else if (this.mode === 'range') this.placeRange(); if (this.ui && this.ui.key === 'hub') { clearTimeout(this.hz); this.hz = setTimeout(() => this.ui.key === 'hub' && !document.querySelector('.modal,.dlg') && this.ui.hub(), 160); } }
  /* ---------- view callbacks ---------- */
  hurt() { if (navigator.vibrate) try { navigator.vibrate(18); } catch { /* no */ } }
  bossDown(e) { this.save && (this.save.seen['b:' + e.type] = 1); this.hud.toast(`${e.def.name} is down`); duck(0.5); setTimeout(() => duck(1), 2600); }
  taunt(say, e) { const [w, t] = Array.isArray(say) ? say : [e.def.who || BOSSOF[e.def.army], say]; if (w) this.hud.say(w, t, true); else this.hud.toast('', t); }
  pick(e) { if (e.k === 'note') this.hud.toast('Paper recovered', NOTES[e.note] ? NOTES[e.note].h : ''); else if (e.k === 'secret') this.hud.toast('Coordinates found', 'A hidden sortie is on the map'); else if (e.k === 'fert') this.hud.toast('Fertiliser', 'Weapons up one level for this sortie'); else if (e.k === 'repair') this.hud.toast('Repairs'); }
  rescue(e) { this.resc = (this.resc || 0) + 1; }
  event(e) {
    switch (e.t) { case 'act': if (this.mode === 'game' && !this.save.seen['a:' + e.name]) { this.save.seen['a:' + e.name] = 1; const T = { thief: ['Sundew', 'That one is eating our salvage. Shoot it and it all comes back'], gust: ['Dandelion', 'It breathes in, then blows. Mind what is behind you'], wire: ['Live wire', 'Two mines, one wire. Take out either end'], dive: ['Cordyceps Sabre', 'It is coming down on you'], drum: ['Thresher', 'The drum is dragging you in'], timber: ['Timber!', 'Get out from under it'], scream: ['Guns locked', 'The scream does that. Keep your distance'], reap: ['Combine Harrowster', 'It takes the row you are in. Change rows. It keeps any salvage it runs over'], saws: ['Log Jam', 'It lets go of the saws. They bounce'], train: ['The 4:15', 'It runs on a track. Learn the track'], sub: ['Das Unterkraut', 'Two torpedoes each time it comes up. Lead them round, they run out'], wash: ['Rotor wash', 'The air under it pushes you down. Fight from the side'], posy: ['The Hydrangeable', 'There were bees in it'], graft: ['Grafted', 'It took the gun off its neighbour'] }[e.name]; if (T) this.hud.toast(T[0], T[1], true); } break;
      case 'checkpoint': if (this.mode === 'game') { this.hud.toast('Halfway beacon', 'If they get you now, you start again from here'); } break; case 'boat': this.hud.toast(e.ok ? 'The Second Helping is through' : 'The Second Helping is lost', e.ok ? '14 people freed. They left you a jar of pickles' : 'Her crew took to the boats', !e.ok); if (e.ok) this.sim.stats.notes.length < 9 && this.hud.say('radio', 'That\'s us clear, aeroplane. There\'s a jar of pickles with your name on it. We mean that as a compliment.'); break; case 'say2': this.hud.toast(e.text); break; case 'stagger': if (this.mode === 'game') { this.hud.toast('Staggered!'); if (!this.save.seen.stag) { this.save.seen.stag = 1; this.hud.say('tiller', 'It lost its footing! Heavy fire fills that yellow bar. *Bullets and rockets* fill it quickest.'); } } break; case 'banner': this.hud.toast(e.a, e.b, e.warn); break; case 'formation': this.hud.toast('The whole formation', 'Salvage bonus'); break; case 'sos': if (this.mode === 'game' && !this.save.seen.sos) { this.save.seen.sos = 1; this.hud.say('tiller', 'That big one\'s hurt, and it\'s calling for its friends!'); } break; case 'combo': if (this.mode === 'game' && !this.save.seen['c:' + e.k]) { this.save.seen['c:' + e.k] = 1; const c = COMBOS.find((q) => q.k === e.k); this.hud.say('tiller', `*${c.name}!* ${c.t}`); } break; case 'coat': this.hud.toast(e.name, { wood: 'Fire bites now', wet: 'Shock bites now', thorn: 'Frost bites now', flower: 'Blades and radiation bite now', fungi: 'Fire bites now' }[e.army]); break; case 'say': this.hud.say(e.who, e.text); break; case 'spawn': if (this.mode === 'game') { const k = e.e.type; if (!this.save.seen[k]) this.save.seen[k] = 1; } break; case 'warnrear': this.hud.toast('Behind you', '', true); break; case 'warncap': this.hud.toast('Officer inbound', '', true); music('boss'); break; case 'warnboss': this.hud.toast('Something large', 'Approaching from the north', true); if (this.level !== '7-3') music('boss'); break; case 'lowarmor': sfx('alarm'); if (!this.sim._low) { this.sim._low = 1; this.hud.say('tiller', 'Armour\'s nearly gone, Captain. *Dodge* something.'); } break; case 'laststand': this.hud.toast('Dead man\'s switch', '', true); break; case 'win': if (!this.sim.picked) this.hud.toast('Sector cleared'); break; case 'choice': this.decide(); break; case 'trait': { const c = { burst: ['Field burst', 'The coil went, and took the shots with it'], scram: ['Reactor scram', 'Reserve power. Fifteen seconds until the next'], patch: ['Resin patch', 'Hull sealed'] }[e.k]; if (this.mode === 'game' && (e.k === 'patch' || !this.save.seen['t:' + e.k])) { this.save.seen['t:' + e.k] = 1; this.hud.toast(...c); } break; } case 'leech': this.hud.toast('Reactor drained', '', true); break; case 'bare': this.hud.toast('Core exposed', '', true); break; }
  }
  /* ---------- loop ---------- */
  loop(now) {
    this.running = true; requestAnimationFrame((t) => this.loop(t)); let dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)); this.real = Math.min(0.5, (now - this.last) / 1000); this.last = now; if (Math.abs(dt - STEP) < 0.003) dt = STEP; this.tick(dt, now);
  }
  tick(dt) {
    const st = this.stage, S = this.sim; this.fade = this.fadeT > this.fade ? Math.min(1, this.fade + dt * 4.2) : Math.max(this.fadeT, this.fade - dt * 2.2); st.fin.fade.value = this.fade; if (this.fade >= 1 && this.mode === 'none') return;
    if (this.mode === 'game') {
      if (this.input.esc()) { this.input.end(); if (!this.paused && !S.over) { this.pause(); return; } } if (this.paused) { this.input.end(); return st.render(); }
      if (!this.ended) { const inp = this.bot ? this.bot(S) : this.input.read(S); this.acc += dt; let n = 0; while (this.acc >= STEP - 1e-5 && n++ < 4) { S.step(inp); inp.special = false; if (inp.dx === undefined) inp.dx = 0; this.acc -= STEP; } if (n >= 4) this.acc = 0; this.view.focus = settings.hitbox || inp.focus; } else { S.step({ dx: 0, dy: 0 }); }
      this.view.frame(dt, this); if (!this.ended) { this.hud.update(S, dt); if ((S.over === 'win' && S.endT > 3.4) || (S.over === 'dead' && S.endT > 2.4)) this.finish(); } st.render(); this.input.end(); this.auto(dt);
    } else if (this.mode === 'range') { const t = S.t, p = S.p; this.acc += dt; let n = 0; while (this.acc >= STEP - 1e-5 && n++ < 4) { S.step({ dx: Math.cos(t * 0.9) * 0.62, dy: Math.cos(t * 0.63) * 0.22 + (p.y < -7.5 ? 0.3 : p.y > -4.5 ? -0.3 : 0), fire: true, special: p.sp >= p.spMax, ptr: null }); this.acc -= STEP; if (S.eb.length) S.eb.length = 0; for (const e of S.enemies) e.free = true; S.picks.length = Math.min(S.picks.length, 30); } if (n >= 4) this.acc = 0; this.view.frame(dt, { sfx() {}, hurt() {}, bossDown() {}, taunt() {}, pick() {}, rescue() {}, event() {} }); st.render(); if ((this.mt = (this.mt || 0) + dt) > 0.2) { this.mt = 0; this.ui.meterUpdate(this.dps, loadOf(S.lo, S), S.st.energyRegen, this.dpsD); } }
    else if (this.mode === 'dio') { this.dio.frame(Math.max(dt, this.real || 0)); this.dio.render(); }
  }
  /** hold the frame rate: shrink the picture first, then drop a quality tier at the next take-off */
  auto(dt) { if (!settings.autoQ) return; this.nf++; if (this.nf < 90) return; this.avg += (dt * 1000 - this.avg) * 0.02; const st = this.stage; if (this.nf % 90 === 0) { const sc = st.scale || 1; if (this.avg > 21 && sc > 0.62) { st.scale = sc * 0.86; const v = { ...st.view }; st.resize(); this.avg = 17; if (st.scale < 0.76 && settings.quality !== 'low') this.wantQ = settings.quality === 'high' ? 'mid' : 'low'; } } }
}
const BOSSOF = { veg: 'cob', wood: 'oak', thorn: 'cactus', wet: 'madame', fungi: 'don', flower: 'queen', root: 'mother' };
const app = new App(); if (import.meta.env.DEV || url.has('debug')) window.__game = app;
app.boot().catch((e) => { console.error(e); $('bootmsg').textContent = 'Could not start: ' + (e.message || e) + '. This game needs WebGL 2.'; });
