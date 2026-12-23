// Cockpit: enamel consoles either side on wide screens, slim bars on phones held upright.
import { h, rich, fmt } from './dom.js';
import { WHO } from '../story/story.js';
import { RES_KEYS } from '../core/save.js';
import { FRONT, REAR, SIDE, SPECIAL } from '../sim/weapons.js';
import { clamp } from '../core/math.js';
export class Hud {
  constructor(root, app) { this.root = root; this.app = app; this.q = []; this.cur = null; this.v = {}; }
  build(S) {
    const g = (k) => this.app.snaps.get(k), lo = S.lo, touch = matchMedia('(pointer: coarse)').matches, W = innerWidth, st = this.app.stage; const half = 14.6 * st.aspect, cw = st.portrait ? 0 : clamp(((half - 16.2) / half) * W * 0.5, 0, 290); const port = cw < 118, slim = cw < 185; this.root.className = (port ? 'port ' : cw < 185 ? 'slim ' : '') + (innerHeight < 520 ? 'tight ' : '') + (touch ? 'touch' : ''); this.root.style.setProperty('--cw', (port ? 0 : cw) + 'px'); this.port = port; const tight = innerHeight < 520;
    const i = (c) => h('i.' + c); const T = (l, c) => h('div', h('div.tube', (this['g' + c] = i(c))), l); const loot = h('div.loot', RES_KEYS.map((k) => { const n = h('b', '0'); this['r' + k] = n; return h('span', h('img', { src: g('res:' + k), alt: k }), n); }));
    const wp = [[FRONT, lo.front], [REAR, lo.rear], [SIDE, lo.left], [SIDE, lo.right]].filter((x) => x[1]).map(([t, id]) => h('div', { style: 'display:flex;justify-content:space-between;gap:6px;font:600 16px/1.2 var(--ff)' }, h('span', t[id].name), h('b', { style: 'color:var(--must)' }, 'L' + (lo.levels[id] || 1))));
    const sp = lo.special, use = (e) => { e.preventDefault(); this.app.input.sp = true; };
    this.radio = h('div.radio', { role: 'status' }, (this.rimg = h('img', { alt: '' })), h('div', (this.rn = h('b')), (this.rt = h('p')))); const wideL = !port && cw > 160;
    this.root.replaceChildren(
      h('div.con.L', h('div', h('div.hl', 'Score'), (this.sc = h('div.hs', '0'))), (this.chn = h('div.ch')), h('div', h('div.hl', { style: 'margin-bottom:5px' }, 'Salvage'), loot), h('div', { style: 'display:flex;gap:6px;align-items:baseline;font:700 19px var(--ff);color:var(--sky)' }, (this.ppl = h('b', '0')), 'rescued'), h('div', { style: 'flex:1' }), wideL ? this.radio : null),
      h('div.con.R', h('div.gz', T(slim ? 'Pwr' : 'Reactor', 'en'), T(slim ? 'Shd' : 'Shield', 'sh'), T(slim ? 'Arm' : 'Armour', 'ar')), tight ? null : h('div', h('div.hl', { style: 'margin-bottom:5px' }, 'Fitted'), wp), sp ? (this.spc = h('button.spc', { type: 'button', 'aria-label': 'Special weapon', onpointerdown: use }, (this.spf = h('i.f')), h('img', { src: g('n:' + sp), alt: '' }), h('span', SPECIAL[sp].name, h('small', touch ? 'Tap, or second finger' : 'X or right mouse')))) : null),
      h('div.top', h('div.hb', h('div', (this.bsh = i('sh'))), h('div', (this.bar = i('ar'))), h('div.e', (this.ben = i('en')))), h('div', (this.sc2 = h('div.hs', '0')), (this.ch2 = h('div.ch'))), port ? h('div.mini', h('span.pp', '☻ ', (this.ppl2 = h('b', '0'))), RES_KEYS.map((k) => { const n = h('b', '0'), e = h('span', { hidden: true }, h('img', { src: g('res:' + k), alt: k }), n); this['m' + k] = [e, n]; return e; })) : null),
      h('button.pz', { type: 'button', 'aria-label': 'Pause', onclick: () => this.app.pause() }, '❚❚'), (this.bossEl = h('div.bossb', { hidden: true }, (this.bn = h('b')), (this.bt = h('small')), h('div.b', (this.bb = h('i'))))), (this.toastEl = h('div.toast', { role: 'status' })), sp ? (this.spb = h('button.spb', { type: 'button', 'aria-label': 'Special weapon', onpointerdown: use }, (this.spf2 = h('i.f')), h('img', { src: g('n:' + sp), alt: '' }))) : null, wideL ? null : this.radio);
    if (!sp) this.spc = this.spb = null; this.root.hidden = false; this.v = {}; this.q = []; this.cur = null; if (touch && !port && this.spb) this.spb.hidden = true;
  }
  hide() { this.root.hidden = true; this.root.replaceChildren(); }
  set(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  toast(t, sub, warn) { const e = this.toastEl; if (!e) return; e.innerHTML = rich(t) + (sub ? `<small>${rich(sub)}</small>` : ''); e.className = 'toast' + (warn ? ' warn' : ''); void e.offsetWidth; e.classList.add('on'); }
  /** labels that float over the two marks of the last decision */
  choice(S) { this.cho = S.choice.o.map((o) => { const e = h('div.cho', h('b', o.k === 'winter' ? 'Winterkill' : 'Graft'), h('span', o.k === 'winter' ? 'Drop the core. Every green thing dies tonight.' : o.lock ? 'Al is not ready' : 'Plant Al in the heart. He will not come back out.'), h('div.b', h('i'))); if (o.lock) e.classList.add('lock'); this.root.append(e); return [o, e, e.querySelector('i')]; }); this.toast('She is open', 'Hold the plane over one of the marks'); }
  endChoice() { for (const [, e] of this.cho || []) e.remove(); this.cho = null; }
  say(who, text, now) { if (now) { this.q.length = 0; this.cur = null; } if (this.q.length > 7) this.q.shift(); this.q.push([who, text]); }
  update(S, dt) {
    const p = S.p, st = S.st, s = S.stats, sx = (e, v) => { e.style.transform = `scaleX(${v})`; }, sy = (e, v) => { e.style.transform = `scaleY(${v})`; }; const R = (v) => Math.round(clamp(v, 0, 1) * 200) / 200, a = R(p.armor / st.armorMax), sh = R(p.shield / st.shieldMax), en = R(p.energy / st.energyMax);
    this.set('a', a, (v) => { sy(this.gar, v); sx(this.bar, v); this.root.classList.toggle('low', v < 0.3); }); this.set('s', sh, (v) => { sy(this.gsh, v); sx(this.bsh, v); }); this.set('e', en, (v) => { sy(this.gen, v); sx(this.ben, v); });
    this.set('sc', s.score, (v) => { const t = fmt(v); this.sc.textContent = t; this.sc2.textContent = t; }); this.set('c', s.chain > 2 ? s.chain : 0, (v) => { const t = v ? `×${(1 + Math.min(v, 60) / 20).toFixed(1)} chain ${v}` : ''; this.chn.textContent = t; this.ch2.textContent = t; }); this.set('pp', s.survivors, (v) => { this.ppl.textContent = v; if (this.port) this.ppl2.textContent = v; }); for (const k of RES_KEYS) this.set('r' + k, s.res[k] || 0, (v) => { this['r' + k].textContent = v; if (this.port) { this['m' + k][0].hidden = !v; this['m' + k][1].textContent = v; } });
    if (this.spc) this.set('sp', Math.round((p.sp / p.spMax) * 100), (v) => { sx(this.spf, v / 100); sy(this.spf2, v / 100); this.spc.classList.toggle('rdy', v >= 100); this.spb.classList.toggle('rdy', v >= 100); });
    const b = S.boss || (S.captain && !S.captain.dead ? S.captain : null); this.set('b', b && !b.dead ? b.id : 0, (v) => { this.bossEl.hidden = !v; if (v) { this.bn.textContent = b.def.name; this.bt.textContent = b.def.title; } }); if (b) this.set('bh', R(b.hp / b.max), (v) => sx(this.bb, v));
    if (this.cho) for (const [o, e, b] of this.cho) { const q = this.app.stage.project(o.x, o.y - o.r - 0.6); const y = innerHeight < 520 ? innerHeight - e.offsetHeight - 6 : q.y; const hw = e.offsetWidth / 2 + 6; e.style.transform = `translate(${clamp(q.x, hw, innerWidth - hw)}px,${y}px) translateX(-50%)`; sx(b, o.v); }
    if (this.cur) { this.cur.t -= dt; if (this.cur.t <= 0) { this.cur = null; this.radio.classList.remove('on'); this.root.classList.remove('talking'); this.gap = 0.3; } } else if ((this.gap = (this.gap || 0) - dt) <= 0 && this.q.length) { const [w, t] = this.q.shift(), W = WHO[w] || WHO.radio; this.rimg.src = this.app.snaps.get('who:' + (WHO[w] ? w : 'radio')); this.rn.textContent = W.s; this.rn.style.color = W.c; this.rt.innerHTML = rich(t); this.radio.classList.add('on'); this.root.classList.add('talking'); this.cur = { t: Math.max(2.8, 1.2 + t.length * 0.052) }; this.app.sfx('squelch'); }
  }
}
