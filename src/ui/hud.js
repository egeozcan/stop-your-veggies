// Cockpit: enamel consoles either side on wide screens, slim bars on phones held upright.
import { h, rich, fmt } from './dom.js';
import { faceFor, WHO } from '../story/story.js';
import { RES_KEYS } from '../core/save.js';
import { FRONT, REAR, SIDE, SPECIAL, WEAK, DMG_NAMES } from '../sim/weapons.js';
import { KIT } from '../sim/upgrades.js';
import { DIFF } from '../sim/sim.js';
import { clamp } from '../core/math.js';
import { voice } from '../core/audio.js';
export class Hud {
  constructor(root, app) { this.root = root; this.app = app; this.q = []; this.cur = null; this.v = {}; }
  build(S) {
    const army = { 1: 'veg', 2: 'wood', 3: 'thorn', 4: 'wet', 5: 'fungi', 6: 'flower', 7: 'root', s1: 'veg', s2: 'wood', s3: 'fruit' }[S.level.id[0] === 's' ? S.level.id : S.level.id[0]];
    const g = (k) => this.app.snaps.get(k), lo = S.lo, touch = matchMedia('(pointer: coarse)').matches, W = innerWidth, st = this.app.stage; const half = 14.6 * st.aspect, cw = st.portrait ? 0 : clamp(((half - (st.view.lim || 16) - 0.2) / half) * W * 0.5, 0, 290); const port = cw < 118, slim = cw < 185; this.root.className = (port ? 'port ' : cw < 185 ? 'slim ' : '') + (innerHeight < 520 ? 'tight ' : '') + (touch ? 'touch' : ''); this.root.style.setProperty('--cw', (port ? 0 : cw) + 'px'); this.port = port; const tight = innerHeight < 520;
    const i = (c) => h('i.' + c); const T = (l, c) => h('div', h('div.tube', (this['g' + c] = i(c))), l); const loot = h('div.loot', RES_KEYS.map((k) => { const n = h('b', '0'); this['r' + k] = n; return h('span', h('img', { src: g('res:' + k), alt: k }), n); }));
    const wp = [[FRONT, lo.front], [REAR, lo.rear], [SIDE, lo.left], [SIDE, lo.right]].filter((x) => x[1]).map(([t, id]) => h('div', { style: 'display:flex;justify-content:space-between;gap:6px;font:600 16px/1.2 var(--ff)' }, h('span', t[id].name), h('b', { style: 'color:var(--must)' }, 'L' + (lo.levels[id] || 1))));
    const sp = lo.special, use = (e) => { e.preventDefault(); this.app.input.sp = true; };
    this.radio = h('div.radio', { role: 'status' }, (this.rimg = h('img', { alt: '' })), h('div', (this.rn = h('b')), (this.rt = h('p')))); const wideL = !port && cw > 160, radL = wideL || (!port && tight);
    this.root.replaceChildren(...[
      h('div.con.L', h('div', h('div.hl', 'Score'), (this.sc = h('div.hs', '0'))), (this.chn = h('div.ch')), radL ? this.mkBoss() : null, radL ? this.mkGoal() : null, h('div.lootb', h('div.hl', { style: 'margin-bottom:5px' }, 'Salvage'), loot), h('div', { style: 'display:flex;gap:6px;align-items:baseline;font:700 19px var(--ff);color:var(--sky)' }, (this.ppl = h('b', '0')), 'rescued'), wideL && innerHeight >= 680 ? h('div.photo', { 'aria-hidden': 'true' }, h('img', { src: g('who:teddy'), alt: '' }), h('span', 'Teddy, county fair, 1960')) : null, wideL && innerHeight >= 600 ? h('div.sect', h('div.hl', 'Sector'), h('b', S.level.name), WEAK[army] ? h('span', 'Weak to ', h('em', Object.entries(WEAK[army]).filter(([, v]) => v > 1.05).sort((a, b) => b[1] - a[1]).map(([k]) => DMG_NAMES[k].toLowerCase()).join(', '))) : null, h('span', DIFF[this.app.save?.diff]?.name || ''), S.kits.length ? h('span', 'On board ', h('em', S.kits.map((q) => KIT[q].name).join(', '))) : null) : null, h('div', { style: 'flex:1' }), radL ? this.radio : null),
      h('div.con.R', h('div.gz', T(slim ? 'Pwr' : 'Reactor', 'en'), T(slim ? 'Shd' : 'Shield', 'sh'), T(slim ? 'Arm' : 'Armour', 'ar')), tight ? null : h('div', h('div.hl', { style: 'margin-bottom:5px' }, 'Fitted'), wp), sp ? (this.spc = h('button.spc', { type: 'button', 'aria-label': 'Special weapon', onpointerdown: use }, (this.spf = h('i.f')), h('img', { src: g('n:' + sp), alt: '' }), h('span', SPECIAL[sp].name, h('small', touch ? (slim ? '2nd finger' : 'Tap, or second finger') : 'X or right mouse')))) : null),
      h('div.top', h('div.hb', h('div', (this.bsh = i('sh'))), h('div', (this.bar = i('ar'))), h('div.e', (this.ben = i('en')))), h('div', (this.sc2 = h('div.hs', '0')), (this.ch2 = h('div.ch'))), port ? h('div.mini', h('span.pp', '☻ ', (this.ppl2 = h('b', '0'))), RES_KEYS.map((k) => { const n = h('b', '0'), e = h('span', { hidden: true }, h('img', { src: g('res:' + k), alt: k }), n); this['m' + k] = [e, n]; return e; })) : null),
      h('button.pz', { type: 'button', 'aria-label': 'Pause', onclick: () => this.app.pause() }, '❚❚'), radL ? null : this.mkBoss(), radL ? null : this.mkGoal(), (this.toastEl = h('div.toast', { role: 'status' })), sp ? (this.spb = h('button.spb', { type: 'button', 'aria-label': 'Special weapon', onpointerdown: use }, (this.spf2 = h('i.f')), h('img', { src: g('n:' + sp), alt: '' }))) : null, radL ? null : this.radio].filter(Boolean));
    if (!sp) this.spc = this.spb = null; this.root.hidden = false; this.v = {}; this.q = []; this.cur = null; if (touch && !port && this.spb) this.spb.hidden = true;
  }
  /** long lines on a short console: first clear the salvage list away, then set the type smaller */
  fit() {
    const c = this.radio.parentElement; this.root.classList.remove('cram'); this.rt.style.fontSize = ''; if (!c.classList.contains('con')) return; const over = () => c.scrollHeight > c.clientHeight + 1 || this.radio.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom - 4;
    if (over()) this.root.classList.add('cram'); for (let z = 17; z >= 12 && over(); z--) this.rt.style.fontSize = z + 'px';
  }
  mkBoss() { return (this.bossEl = h('div.bossb', { hidden: true }, (this.bn = h('b')), (this.bt = h('small')), h('div.b', (this.bb = h('i'))), (this.pb = h('div.po', (this.pf = h('i')), h('span', 'Stagger'))), (this.br = h('em', '')))); }
  /** what this sortie wants, when it wants something */
  mkGoal() { return (this.goEl = h('div.goalb', { hidden: true }, h('div', (this.gn = h('span')), (this.gt = h('b'))), h('div.b', (this.gb = h('i'))))); }
  hide() { this.root.hidden = true; this.root.replaceChildren(); }
  set(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  /** good news goes to the edge of the field, out of the way of the flying */
  tag(t, sub) { const p = this.toastEl?.parentElement; if (!p) return; const e = h('div.tag', { role: 'status', html: '' }); e.innerHTML = `<b>${rich(t)}</b>` + (sub ? `<small>${rich(sub)}</small>` : ''); this.tagEl?.remove(); this.tagEl = e; p.append(e); e.onanimationend = () => e.remove(); }
  /** something is coming up from under: say so down there, small, where the eye has to go anyway */
  rear() { this.toast('▼ Behind you ▼', '', true); this.toastEl?.classList.add('rear'); }
  toast(t, sub, warn) { const e = this.toastEl; if (!e) return; e.innerHTML = rich(t) + (sub ? `<small>${rich(sub)}</small>` : ''); e.className = 'toast' + (warn ? ' warn' : ''); void e.offsetWidth; e.classList.add('on'); }
  say(who, text, now) { if (now) { this.q.length = 0; this.cur = null; } if (this.q.length > 7) this.q.shift(); this.q.push([who, text, now ? 9 : 0]); }
  /** a story line waits for a lull, but not for long */
  busy(S, dt) { const q = this.q[0]; if (q[2] > (['al', 'player', 'teddy', 'sallow', 'mother'].includes(q[0]) ? 9 : 5) || S.over || (S.eb.length < 14 && S.threat() < 6)) return false; q[2] += dt; return true; }
  update(S, dt) {
    const p = S.p, st = S.st, s = S.stats, sx = (e, v) => { e.style.transform = `scaleX(${v})`; }, sy = (e, v) => { e.style.transform = `scaleY(${v})`; }; const R = (v) => Math.round(clamp(v, 0, 1) * 200) / 200, a = R(p.armor / st.armorMax), sh = R(p.shield / st.shieldMax), en = R(p.energy / st.energyMax);
    this.set('a', a, (v) => { sy(this.gar, v); sx(this.bar, v); this.root.classList.toggle('low', v < 0.3); }); this.set('s', sh, (v) => { sy(this.gsh, v); sx(this.bsh, v); }); this.set('e', en, (v) => { sy(this.gen, v); sx(this.ben, v); });
    this.set('sc', s.score, (v) => { const t = fmt(v); this.sc.textContent = t; this.sc2.textContent = t; }); this.set('c', s.chain > 2 ? s.chain : 0, (v) => { const t = v ? `×${(1 + Math.min(v, 60) / 20).toFixed(1)} chain ${v}` : ''; this.chn.textContent = t; this.ch2.textContent = t; }); this.set('pp', s.survivors, (v) => { this.ppl.textContent = v; if (this.port) this.ppl2.textContent = v; }); for (const k of RES_KEYS) this.set('r' + k, s.res[k] || 0, (v) => { this['r' + k].textContent = v; if (this.port) { this['m' + k][0].hidden = !v; this['m' + k][1].textContent = v; } });
    if (this.spc) this.set('sp', Math.round((p.sp / p.spMax) * 100), (v) => { sx(this.spf, v / 100); sy(this.spf2, v / 100); this.spc.classList.toggle('rdy', v >= 100); this.spb.classList.toggle('rdy', v >= 100); });
    const b = S.boss || (S.captain && !S.captain.dead ? S.captain : S.heavy && !S.heavy.dead ? S.heavy : null); this.set('b', b && !b.dead ? b.id : 0, (v) => { this.bossEl.hidden = !v; this.root.classList.toggle('bossing', !!v); this.pb.hidden = !!(b && b.def.heavy); if (v) { this.bn.textContent = b.def.name; this.bt.textContent = b.def.title; } }); if (b) { this.set('bh', R(b.hp / b.max), (v) => sx(this.bb, v)); this.set('po', R((b.poise || 0) / (0.13 * (1 + 0.16 * (b.reels || 0)))), (v) => sx(this.pf, v)); this.set('br', b.reel > S.t ? 1 : b.inv && !b.entering ? 2 : b.shut ? 3 : b.dig > S.t ? 4 : 0, (v) => { this.bossEl.classList.toggle('br', v === 2 || v === 3); this.bossEl.classList.toggle('reel', v === 1); this.bossEl.classList.toggle('dig', v === 4); this.br.textContent = ['', 'Reeling! Let it have everything', 'Untouchable', 'Shut tight', 'Dug in: extra damage pays in salvage'][v]; }); }
    const G = S.goal && !(b && !b.dead) ? S.goal : null; this.set('go', G ? G.name : '', (v) => { this.goEl.hidden = !v; this.gn.textContent = v; }); if (G) { const [t, k, bad] = G.f(); this.set('gt', t, (v) => { this.gt.textContent = v; }); this.set('gk', R(k), (v) => sx(this.gb, v)); this.set('gx', !!bad, (v) => this.goEl.classList.toggle('bad', v)); }
    if (this.cur) { this.cur.t -= dt; if (this.cur.t <= 0) { this.cur = null; this.radio.classList.remove('on'); this.root.classList.remove('talking', 'cram'); this.gap = 0.3; } } else if ((this.gap = (this.gap || 0) - dt) <= 0 && this.q.length && !this.busy(S, dt)) { const [w, t] = this.q.shift(), W = WHO[w] || WHO.radio; this.rimg.src = this.app.snaps.get('who:' + (WHO[w] ? faceFor(w, t) : 'radio')); this.rn.textContent = W.s; this.rn.style.color = W.c; this.rt.innerHTML = rich(t); this.radio.classList.add('on'); this.root.classList.add('talking'); this.fit(); (S.log = S.log || []).push([WHO[w] ? w : 'radio', t]); this.cur = { t: Math.max(3.2, 1.5 + t.length * 0.06) }; this.app.sfx('squelch'); voice(w, t); }
  }
}
