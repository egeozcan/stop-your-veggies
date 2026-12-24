// The middle of a sortie, when it stops being a sortie: one fight per world with a rule nobody has explained yet.
import { TAU, clamp } from '../core/math.js';
import { finales } from './finales.js';
const DOWN = -Math.PI / 2;

export function setpieces(S, L) {
  const hw = () => S.view.hw, top = () => S.view.top, bot = () => S.view.bot, up = (e) => e && !e.dead && !e.gone;
  /** real seconds: the director may not hurry a set piece along */
  const until = function* (T, f) { const t0 = S.t; while (S.t - t0 < T && !S.over && !(f && f())) yield 0.05; };
  const say = (who, t) => S.emit('say', { who, text: t }), banner = (a, b, warn) => S.emit('banner', { a, b, warn });
  /** nothing else turns up while f runs, and the line under the score is put back afterwards */
  const piece = function* (f) { if (S.ffwd) return; S.quiet = 1; yield* until(4, () => S.threat() < 1.2); yield* f(); L.goal(); S.quiet = 0; S.still = 0; S.p.jam = 0; };

  return {
    /* ---- 1-3: the drum major. While he keeps time they are a wall. Without him they are vegetables ---- */
    *parade(rows = 5) {
      yield* piece(function* () {
        const m = L.one('corn', { move: 'hover', hx: 0, hy: 0.76, strafe: 0.3 * hw(), hold: 60, hpX: 5, scale: 1.2, gx: [] });
        banner('The drum major', 'They march to his beat. Stop the beat'); say('cob', 'BAND! Show the animal what *together* looks like!'); L.goal('Drum major', () => [up(m) ? 'In step' : 'Out of step', up(m) ? m.hp / m.max : 0]);
        const men = [], G = 2.7, n = Math.max(5, Math.floor((hw() * 1.7) / G)), t0 = S.t; let beat = 0, made = 0;
        while (up(m) && !S.over && S.t - t0 < 46) {
          if (made < rows && beat % 4 === 0) { made++; for (let i = 0; i < n; i++) men.push(S.spawn('radish', { x: (i - (n - 1) / 2) * G, y: top() + 2.4, vy: -0.01, hpX: 2.6, col: i, gift: null })); }
          const live = men.filter(up); if (made >= rows && live.length < 3) made = 0;
          for (const e of live) e.vy = -9.5; S.sfx(beat % 4 ? 'pop' : 'boom', 0); S.shake = Math.max(S.shake, 0.12); yield 0.16; for (const e of live) e.vy = -0.01; yield 0.2;
          if (beat % 2) for (const e of live) if ((e.col + (beat >> 1)) % 3 === 0 && e.sy > S.p.y + 3) { S._by = 'radish'; S.bullet('pea', e.sx, e.sy - 0.6, DOWN, 8.5); }
          beat++; yield 0.36;
        }
        for (const e of men) if (up(e)) { e.vy = S.r.range(6, 13); e.vx = S.r.range(-7, 7); e.hp = Math.min(e.hp, 1); if (S.r() < 0.5) S.drop('scrap', 1, e.sx, e.sy); }
        if (!up(m)) { banner('Out of step', 'Run them down'); say('cob', 'ROWS! *ROWS!* ...Oh, for pity\'s sake.'); L.gift('fert', 0); } yield* until(3);
      });
    },

    /* ---- 2-1: birches come down like trees. So choose where ---- */
    *stockades(n = 4) {
      yield* piece(function* () {
        let got = 0, out = 0; banner('Stockades', 'Bullets bounce off. A falling birch does not'); say('tiller', 'That timber\'s a foot thick. Fell a birch on it, Captain. They come down straight.'); L.goal('Stockades', () => [`${got} of ${n} crushed`, got / n]);
        for (let r = 0; r < n / 2; r++) {
          const pens = L.g('stockade', [-0.52, 0.52], { inv: true }); out += 2; for (const e of pens) e.h += 1.7, e.crush = () => { got++; S.stats.score += 1500; };
          const T0 = S.t, sp = S.speedT; while (S.t - T0 < 17 && pens.some((e) => up(e) && e.sy > bot() * 0.45)) { if (S.enemies.filter((e) => up(e) && e.type === 'birch').length < 1) { L.hold('birch', [S.r.sign() * 0.5], { y: 0.8, time: 14, strafe: 0.62, enter: null, hpX: 0.6, gx: [{ p: 'helix', amp: 13, burst: 6, gap: 0.12, every: 2.8, first: 1.2, spd: 8, b: 'chip' }] }); if (S.r() < 0.45) S.fork(L.rain('samara', 5, 0.25, { spd: 7, sway: 4 })); } if (pens[0].sy < top() * 0.45) S.speedT = 2.2; yield 0.3; } S.speedT = sp;
        }
        if (got >= n) { banner('Timber', 'All of them out. The trees will be talking about this for a century'); L.gift('fert', 0); } else if (got) say('player', 'Mind your heads down there. It\'s raining trees.'); yield* until(1);
      });
    },

    /* ---- 3-1: high noon. Nobody fires before the bell ---- */
    *showdown(rounds = 3) {
      yield* piece(function* () {
        say('cactus', 'We do this proper out here. Nobody draws before the bell.'); S.speedT = 2; let won = 0, k = 0; L.goal('High noon', () => [k ? `Draw ${k} of ${rounds}` : 'Wait', won / rounds]); yield* until(1.4);
        for (k = 1; k <= rounds && !S.over; k++) {
          const xs = [[0], [-0.45, 0.45], [-0.6, 0, 0.6]][Math.min(2, k - 1)], G = xs.map((x) => S.spawn('yucca', { x: x * hw(), y: top() + 3, move: 'hover', hx: x * hw(), hy: top() * 0.66, strafe: 0, hold: 60, scale: 1.5, hpX: 6, gx: [], inv: true })); yield* until(1.5);
          for (let d = 0; d < 4 && G.some(up) && !S.over; d++) {
            const T = 2.3 - k * 0.2 - Math.min(d, 2) * 0.15, t0 = S.t; for (const g of G) if (up(g)) { g.inv = true; g.stun = 0; } banner('Steady', d ? 'Again' : 'Not before the bell. Then *move*'); const B = G.filter(up).map((g, i) => { S._by = 'yucca'; return Object.assign(S.laser(g, { a: S.aim(g.sx, g.sy), warn: T, dur: 0.3, w: 0.6, dmg: 24 }), { off: i }); }); let tick = 9;
            while (S.t - t0 < T - 0.05 && !S.over) { const u = T - (S.t - t0); S.p.jam = 0.2; if (u > 0.42) for (const b of B) if (up(b.e)) b.a = Math.atan2(S.p.y - b.e.sy, S.p.x + (b.off % 2 ? S.p.vx * 0.25 : 0) - b.e.sx); if (Math.ceil(u * 2) < tick) { tick = Math.ceil(u * 2); S.sfx('ui'); } yield 0.03; }
            S.p.jam = 0; S.sfx('clang'); banner('Draw', 'They are reloading. Now'); for (const g of G) if (up(g)) { g.inv = false; g.weak = S.t + 3; g.stun = 2.6; } yield* until(3 - k * 0.15, () => !G.some(up));
          }
          if (!G.some(up)) { won++; S.drop('silica', 4, 0, top() * 0.5); S.drop('scrap', 5, 0, top() * 0.5); } else for (const g of G) { g.inv = false; g.hold = 0; }
          yield* until(0.7);
        }
        S.speedT = S.speed0; say('cactus', won === rounds ? 'Well, I\'ll be. Leave the badges, take the glass. You earned it.' : 'You\'re quick. You ain\'t *tidy*, but you\'re quick.'); if (won === rounds) L.gift('fert', 0);
      });
    },

    /* ---- 4-3: dinner. She notices what you leave on the plate ---- */
    *course(name, secs, cook, line) {
      if (S.ffwd) return; S.quiet = 1; if (line) say('madame', line); const was = new Set(S.enemies), t0 = S.t; let done = 0; S.fork((function* () { yield* cook(); done = 1; })()); const left = () => S.enemies.filter((e) => up(e) && !was.has(e) && !e.def.struct && !e.noteCrate && e.type !== 'crate').length; let bad = 0;
      L.goal(name, () => [done ? (left() ? `${left()} left on the plate` : 'Clean plate') : 'Being served', clamp(1 - (S.t - t0) / secs, 0, 1), secs - (S.t - t0) < 5]); yield* until(secs, () => done && !left()); if (S.over) return; bad = left(); S.course = (S.course || 0) + 1;
      if (!bad) { S.clean = (S.clean || 0) + 1; banner('Clean plate', 'The kitchen sends its regards'); S.sfx('power'); S.drop('spore', 3, 0, top() * 0.4); S.drop('silica', 2, 2, top() * 0.4); S.drop('scrap', 5, -2, top() * 0.4); }
      else { say('madame', ['You did not *finish*. It comes back until you do.', 'In my house one does not push the food *about*.', 'Leftovers, Captain, are an *insult*. Here is the insult.'][S.course % 3]); for (const e of S.enemies) if (up(e) && !was.has(e) && !e.ground && !e.def.struct) { e.hp = Math.min(e.max * 1.3, e.hp + e.max * 0.6); e.hold = (e.hold || 0) + 3; } for (const x of [-0.6, 0.6]) L.one('flytrap', { x }); }
      L.goal(); S.quiet = 0; yield* until(1.6);
    },

    /* ---- 5-1: West 84th ---- */
    *awning(T = 42) {
      yield* piece(function* () {
        const R = { k: 'roof', x: 0, y: top() + 11, hp: 100, t: 0, w: 1, hit: 0, id: ++S.pid }; S.allies.push(R); const v0 = S.speedT; yield* until(8, () => R.y < top() * 0.25); S.speedT = 0; S.speed = 0;
        banner('West 84th', 'Keep them off the roof'); say('player', 'Red awning. Somebody\'s on the roof. She\'s got... is that *hairspray*?'); const t0 = S.t; L.goal('The red awning', () => [R.hp > 0 ? `Hold ${Math.max(0, Math.ceil(T - (S.t - t0)))}` : 'Overrun', Math.max(0, R.hp / 100), R.hp < 40]);
        let i = 0, told = 0; const climb = (a, type, spd) => { const x = clamp(R.x + Math.cos(a) * 24, -hw() - 2, hw() + 2), y = clamp(R.y + Math.sin(a) * 24, bot() + 4, top() + 2.5), d = Math.hypot(R.x - x, R.y - y); S.spawn(type, { x, y, vx: ((R.x - x) / d) * spd, vy: ((R.y - y) / d) * spd || -0.01, move: 'drift', gift: null, climb: 1, hpX: type === 'sporeling' ? 1.4 : 0.8, ...(type === 'sporeling' ? {} : { gx: [] }) }); };
        while (S.t - t0 < T && R.hp > 0 && !S.over) {
          const u = (S.t - t0) / T, a = Math.PI * (0.02 + 0.96 * ((i * 0.618) % 1)); for (let q = 0; q < 3; q++) climb(a + (q - 1) * 0.1, 'sporeling', 5.2 + u * 2.4); if (i % 4 === 3) climb(Math.PI * (0.15 + 0.7 * S.r()), 'puffball', 3.4);
          if (i === 6 || i === 15) L.hold('parasol', [i > 9 ? 0.55 : -0.55], { y: 0.7, time: 9 }); if (i === 11) S.fork(L.stream('zombie', 'sweep', 3, { gap: 0.6, spd: 14, both: true })); if (i === 19) L.hold('morel', [-0.6, 0.6], { y: 0.72, time: 9 });
          if (!told && u > 0.45) { told = 1; say('tiller', 'Captain, why have you stopped? ...Captain. What *colour* is that awning?'); } i++; yield* until(1.25 - u * 0.35, () => R.hp <= 0);
        }
        const ok = R.hp > 0 && !S.over; for (const e of S.enemies) if (up(e) && e.climb) { e.climb = 0; S.hurt(e, 999, 'fire'); }
        if (ok) { R.safe = 1; S.stats.survivors += 9; S.stats.score += 3000; S.sfx('horn'); banner('West 84th holds', 'Nine people on the roof. One of them is still swinging'); say('player', 'She\'s waving. Red shirt. Built like a sergeant.'); say('tiller', '...Hold still a second, Captain. I have something in my eye.'); S.drop('spore', 6, R.x, R.y); S.drop('caps', 6, R.x, R.y); S.drop('uranium', 2, R.x, R.y); }
        else if (!S.over) { say('player', 'They\'re over the parapet. She\'s got everybody down the fire escape. She\'s still *swinging*.'); } yield* until(1.4); S.speedT = v0; yield* until(2);
      });
    },

    /* ---- 6-1: un, deux, trois, soleil ---- */
    *statues(rounds = 6) {
      yield* piece(function* () {
        say('queen', 'A game, little fly. When our ladies *look*, you are a statue.'); const xs = hw() > 11 ? [-0.55, 0, 0.55] : [-0.5, 0.5], F = xs.map((x) => S.spawn('sunflower', { x: x * hw(), y: top() + 3, move: 'hover', hx: x * hw(), hy: top() * 0.72, strafe: 0, hold: 90, hpX: 2.4, gx: [], inv: true, open: 0 })); let look = 0; const live = () => F.filter(up);
        L.goal('Grandmother\'s footsteps', () => [look ? 'Stand still' : 'Move', live().reduce((s, e) => s + e.hp / e.max, 0) / F.length, look]); yield* until(1.8);
        for (let r = 0; r < rounds && live().length && !S.over; r++) {
          const walk = 2.7 - Math.min(r, 4) * 0.12, t0 = S.t; look = 0; S.still = 0; for (const f of live()) { f.inv = true; f.open = 0; }
          let k = 0; while (S.t - t0 < walk) { if (S.t - t0 < walk - 1.05) { const L0 = live(), f = L0[k++ % Math.max(1, L0.length)]; if (f) { S._by = 'sunflower'; const a = S.aim(f.sx, f.sy); for (let i = -3; i <= 3; i++) S.bullet('star', f.sx, f.sy - 1, a + i * 0.24, 10.5); S.sfx('eshoot', f.sx); } } yield 0.42; }
          S.sfx('siren'); banner('They are looking', 'Be a statue. Shoot, but do not move', 1); S.still = 0.35; yield* until(0.38); for (const b of S.eb) if (b.k === 'star') { b.life = 0; S.emit('fizz', { x: b.x, y: b.y, k: b.k }); } look = 1; S.still = 1; for (const f of live()) { f.inv = false; f.open = 1; }
          const t1 = S.t; let mv = 0, shot = 0; while (S.t - t1 < 2.4 && live().length && !S.over) { mv = Math.hypot(S.p.vx, S.p.vy) > 3.2 ? mv + 0.05 : 0; if (mv > 0.12 && S.t > shot) { shot = S.t + 0.9; mv = 0; for (const f of live()) { S._by = 'sunflower'; S.laser(f, { a: Math.atan2(S.p.y - f.sy, S.p.x - f.sx), warn: 0.3, dur: 0.35, w: 0.7, dmg: 20 }); } say('queen', 'I *saw* that.'); } yield 0.05; }
        }
        S.still = 0; look = 0; for (const f of live()) { f.inv = false; f.hold = 0; } if (!live().length) { banner('Your turn', 'The ladies have lost'); L.gift('fert', 0); say('player', 'Teddy always cheated at this. He breathed.'); } yield* until(1);
      });
    },

    /* ---- 7-1: the night waterer knows where the valves are ---- */
    *valves(n = 4) {
      const lines = ['Wren, it\'s me. I did the watering here, remember? I can reach the main from my Bed. Valve one, *now*.', 'Valve two. It\'s well water. Forty degrees. They hate it.', 'Three. Mind the thresher, it thaws first.', 'That\'s the last one I can reach. You\'re doing fine. You always did fly like you were late.'];
      if (S.ffwd) return; for (let i = 0; i < n && !S.over; i++) {
        yield* until(i ? 13 : 1); yield* until(6, () => S.threat() > 4); if (S.boss || S.captain || S.over) return; say('teddy', lines[i % lines.length]); yield* until(1.3); banner(`Valve ${i + 1}`, 'Teddy has the water on. They are frozen stiff'); S.sfx('wind'); S.sfx('shield'); S.emit('sprinklers', {});
        for (const e of S.enemies) if (up(e) && !e.boss && !e.isPart && !e.inv && !e.def.struct && e.sy < top() + 2) { e.frozen = Math.max(e.frozen, 3.2); S.emit('chill', { e }); } for (const b of S.eb) { b.life = 0; S.emit('fizz', { x: b.x, y: b.y, k: b.k }); }
      }
    },
    ...finales({ S, L, hw, top, bot, up, until, say, banner, piece }),
  };
}
