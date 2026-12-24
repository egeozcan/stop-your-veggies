// Five more sorties that stop being sorties for a while. Each one is a rule the player has not met before and will not meet again.
import { TAU, clamp } from '../core/math.js';
const DOWN = -Math.PI / 2;

export function finales({ S, L, hw, top, bot, up, until, say, banner, piece }) {
  return {
    /* ---- 2-3: the oak shuts the canopy. What light there is, moves ---- */
    *canopy(T = 36) {
      yield* piece(function* () {
        say('oak', 'Too... bright. Let us... close the shutters.'); banner('The canopy closes', 'Stay in the light. It burns them, and the dark will eat your shields'); S.sfx('wind'); const W = hw(), t0 = S.t, two = W > 11, P = (two ? [[-0.4, -0.25, 0], [0.4, 0.35, 2.4]] : [[0, -0.2, 0]]).map(([x, y, ph]) => ({ x: x * W, y: y * top(), r: 4.6, ph })); S.shade = { k: 0, pools: P }; let cold = 0, out = 0, w = 0, tick = 0;
        L.goal('Sunlight', () => [cold > 0 ? 'Get back in the light' : 'Warm enough', clamp(1 - (S.t - t0) / T, 0, 1), cold > 0]);
        while (S.t - t0 < T && !S.over) {
          const t = S.t - t0, u = Math.min(1, t / 2.2), end = Math.min(1, (T - t) / 1.6); S.shade.k = Math.min(u, end); const p = S.p;
          for (const q of P) { const a = t * 0.34 + q.ph; q.tx = Math.sin(a) * W * 0.62; q.ty = top() * -0.12 + Math.sin(a * 1.7 + 1) * top() * 0.42; q.x += clamp(q.tx - q.x, -0.24, 0.24); q.y += clamp(q.ty - q.y, -0.24, 0.24); q.r = (two ? 4.7 : 4.3) - 1.1 * Math.min(1, t / T); }
          S.hint = P.reduce((b, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? q : b));
          for (const e of S.enemies) if (up(e) && !e.ground && P.some((q) => Math.hypot(q.x - e.sx, q.y - e.sy) < q.r + e.r * 0.5)) { e.weak = Math.max(e.weak || 0, S.t + 0.12); }
          const lit = P.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < q.r + 0.35); if (lit || u < 1 || p.dead) { cold = Math.max(0, cold - 0.1); if (lit) p.shield = Math.min(S.st.shieldMax, p.shield + 0.06); } else { cold = Math.min(1.2, cold + 0.05); out += 0.05; if (cold > 0.45 && S.t > tick) { tick = S.t + 0.42; S._by = 'oak'; S.damage(6.5 * S.dmgK, p.x, p.y, 'oak'); S.emit('chill', { e: { sx: p.x, sy: p.y, r: 1 } }); } }
          if (t > w) { const k = Math.round(w / 2.6); w += 2.6; if (t < T - 3.2) S.fork([() => L.stream('leafbat', 'S', 16, { gap: 0.1, spd: 14, both: true }), () => L.dives('samara', 12, 0.14), function* () { L.hold('pinecone', [-0.6, 0, 0.6], { stag: 1, time: 9 }); }, () => L.stream('leafbat', 'spiral', 18, { gap: 0.09, spd: 14 }), function* () { L.hold('acorn', [-0.6, 0, 0.6], { stag: 1, time: 8 }); }][k % 5]()); }
          yield 0.05;
        }
        S.shade = S.hint = null; if (S.over) return; if (out < 4) { S.stats.score += 3000; banner('Daylight', 'He blinks first'); say('oak', 'You... lean toward it. Like us.'); L.gift('fert', 0); } else say('player', 'I grew up afraid of the dark. Nobody told me it was *mutual*.'); yield* until(1.2);
      });
    },

    /* ---- 3-3: you cannot break the barricade. You can persuade a barrel to ---- */
    *nitro(T = 48) {
      yield* piece(function* () {
        const sp = S.speedT; S.speedT = 2; say('cactus', 'That there\'s railroad steel, Captain. Shoot it all day if you\'re lonesome.'); banner('The barricade', 'Your guns cannot break it. Nitro can. Shoot the barrel and it rolls');
        const G = 3.1, n = Math.max(4, Math.floor((hw() * 1.86) / G)), y = top() * 0.56, wall = []; for (let i = 0; i < n; i++) wall.push(S.spawn('barricade', { x: (i - (n - 1) / 2) * G, y: top() + 3 + (i % 2) * 0.4, move: 'fn', inv: true, free: true, fn: (e, t) => { e.y = Math.max(y, top() + 3 - t * 5); e.ang = DOWN; } }));
        const guns = (n > 6 ? [-0.62, 0, 0.62] : [-0.5, 0.5]).map((x) => S.spawn('cactus', { x: x * hw() * 1.18, dgs: -2, hpX: 0.8 })); void guns; const t0 = S.t; let bar = null, next = S.t + 2.2, told = 0, vol = S.t + 5; const left = () => wall.filter(up).length;
        L.goal('Barricade', () => [`${n - left()} of ${n} down`, 1 - left() / n]);
        const boom = (e) => { if (!up(e)) return; e.dead = e.gone = true; S.emit('blast', { x: e.x, y: e.y, R: 5.6, k: 'fire' }); S.sfx('boom2', e.x); S.shake = Math.max(S.shake, 0.9); for (const q of wall) if (up(q) && Math.abs(q.sx - e.x) < 4.5 && Math.abs(q.sy - e.y) < 4.2) { q.inv = false; S.hurt(q, 1e6, 'fire'); } S.blast(e.x, e.y, 5, 60 * S.hpMul, 'fire', e); if (Math.hypot(S.p.x - e.x, S.p.y - e.y) < 3.6) { S._by = 'nitro'; S.damage(24 * S.dmgK, e.x, e.y, 'nitro'); } };
        while (left() && S.t - t0 < T && !S.over) {
          if (!up(bar) && S.t > next) {
            const gap = wall.filter(up), g = gap[S.r.int(0, gap.length - 1)], x0 = clamp((g ? g.x : 0) + S.r.sign() * S.r.range(2, 5), -hw() + 2, hw() - 2); bar = S.spawn('nitro', { x: x0, y: y - 4.4, bx: 0, by: -3.4, seed: 0, inv: true, free: true, move: 'fn', push: 1, fn: (e, t, d) => {
              const k = Math.exp(-0.9 * d); e.bx *= k; e.by = e.by * k - 2.6 * d; e.bx = clamp(e.bx, -9, 9); e.by = clamp(e.by, -4, 12); e.x += e.bx * d; e.y += e.by * d; e.roll += (e.by * d) / 1.1; e.vx2 = e.bx; if (Math.abs(e.x) > hw() - 1.3) { e.x = Math.sign(e.x) * (hw() - 1.3); e.bx *= -0.7; }
              if (wall.some((q) => up(q) && Math.abs(q.sx - e.x) < 2.2 && Math.abs(q.sy - e.y) < 1.9)) boom(e); else if (e.y < bot() + 1.6) boom(e); else if (e.y > top() + 1) { e.dead = e.gone = true; } } });
            next = S.t + 1.7; if (!told++) S.emit('formation', { x: bar.x, y: bar.y });
          } if (up(bar)) { S.hint = { x: bar.x, y: Math.min(bar.y - 6, bot() + 7), r: 1.4 }; next = S.t + 1.5; } else S.hint = null;
          if (S.t > vol) { vol = S.t + 3.4; const w = wall.filter(up); if (w.length) { const c = w[S.r.int(0, w.length - 1)]; S._by = 'barricade'; for (const q of w) if (Math.abs(q.x - c.x) < G * 1.6) S.fan('needle', q.sx, q.sy - 1, DOWN, 2, 0.34, 7.5); S.sfx('eshoot', c.x); } }
          yield 0.05;
        }
        S.hint = null; S.speedT = sp; if (up(bar)) boom(bar); if (S.over) return;
        if (!left()) { S.stats.score += 3000; banner('Right through', 'He will want that railroad back'); S.drop('silica', 5, 0, top() * 0.4); S.drop('scrap', 6, 2, top() * 0.4); L.gift('fert', 0); say('player', 'Teddy and I did this with a tin can and a dam. Same feeling.'); } else { for (const q of wall) if (up(q)) { q.fn = (e, t, d) => { e.y += 7 * d; }; } say('cactus', 'Told you. *Railroad* steel.'); } yield* until(1.6);
      });
    },

    /* ---- 4-1: the chef's youngest eats whatever is put in front of him ---- */
    *feeding(T = 46) {
      yield* piece(function* () {
        const n = hw() > 11 ? 4 : 3, W = () => hw() - 2; say('madame', 'My youngest! He will eat *anything* that is put in front of him. He has not learned about family.'); banner('Feeding time', 'Nothing hurts him, and his cousins wear armour. Stand so they are between you and his mouth'); const t0 = S.t; let ate = 0, food = [], waves = 0; const all = n * 3;
        L.goal('Fed', () => [`${ate} of ${all}`, ate / all]); const serve = () => { waves++; food = Array.from({ length: n }, (_, i) => S.spawn('urchin', { x: ((i - (n - 1) / 2) / n) * 2 * W(), y: top() + 3 + i * 0.6, inv: true, free: true, move: 'hover', hx: ((i - (n - 1) / 2) / n) * 1.9 * W(), hy: top() * (i % 2 ? 0.12 : 0.5), strafe: 1.6, hold: 60, scale: 1.25, gx: [{ p: 'ring', n: 7, every: 3.4, first: 1.6 + i * 0.7, spd: 6, b: 'juice' }] })); };
        serve(); yield* until(1.6); let st = 'stalk', c = 0, dir = DOWN, bit = 0, full = 0, cx = S.r.sign();
        const maw = S.spawn('maw', { x: cx * (hw() + 3), y: top() * 0.8, inv: true, free: true, move: 'fn', scale: 1.15, fn: (e, t, d) => {
          const p = S.p; c += d; e.chew = Math.max(0, (e.chew || 0) - d);
          if (st === 'stalk') { const a = Math.atan2(e.y - p.y, e.x - p.x) + cx * d * 0.9, R = 12.5, tx = clamp(p.x + Math.cos(a) * R, -W(), W()), ty = clamp(p.y + Math.sin(a) * R, bot() + 3, top() - 2), k = Math.min(1, 2.6 * d); e.x += (tx - e.x) * k; e.y += (ty - e.y) * k; e.ang = Math.atan2(p.y - e.y, p.x - e.x); e.gape = 0.2; if (c > (full ? 9 : 1.8)) { st = 'aim'; c = 0; S.sfx('warn', e.x); dir = e.ang; } }
          else if (st === 'aim') { if (c < 0.4) dir = Math.atan2(p.y - e.y, p.x - e.x); e.ang = dir; e.gape = Math.min(1, c * 2); e.shakeX = 1; e.line = { a: dir, u: c / 1.05 }; if (c > 1.05) { st = 'lunge'; c = 0; bit = 0; e.shakeX = 0; e.line = null; S.sfx('dive', e.x); } }
          else if (st === 'lunge') {
            e.x += Math.cos(dir) * 31 * d; e.y += Math.sin(dir) * 31 * d; e.ang = dir; e.gape = 1; for (const f of food) if (up(f) && Math.hypot(f.sx - e.x, f.sy - e.y) < 3) { f.inv = false; S.hurt(f, 1e6, 'blade'); ate++; bit++; e.chew = 1; S.stats.score += 600; S.sfx('squish', e.x); S.emit('torn', { e: f }); S.drop('spore', 2, f.sx, f.sy); }
            if (Math.abs(e.x) > hw() + 1 || e.y > top() + 1 || e.y < bot() - 0.5 || c > 0.95) { st = bit ? 'chew' : 'stalk'; c = bit ? 0 : -0.4; cx *= -1; } }
          else { e.gape = 0.5 + 0.5 * Math.sin(c * 22); e.x = clamp(e.x, -W(), W()); e.y = clamp(e.y, bot() + 3, top() - 2); if (c > 1.1) { st = 'stalk'; c = 0; } }
        } });
        while (ate < all && S.t - t0 < T && !S.over) { const live = food.filter(up); if (!live.length && waves < 3) { yield* until(0.8); serve(); banner(waves > 2 ? 'Dessert' : 'Second helping', 'He is still hungry'); } let b = null, bd = 1e9; for (const f of live) { const d = Math.hypot(f.sx - S.p.x, f.sy - S.p.y); if (d < bd) { bd = d; b = f; } } if (b && st !== 'lunge') { const a = Math.atan2(b.sy - maw.y, b.sx - maw.x); S.hint = { x: clamp(b.sx + Math.cos(a) * 5, -W(), W()), y: clamp(b.sy + Math.sin(a) * 5, bot() + 2, top() - 3), r: 0.8 }; } else S.hint = null; yield 0.05; }
        S.hint = null; if (S.over) return; for (const f of food) if (up(f)) { f.inv = false; f.hold = 0; } maw.shakeX = 0; maw.line = null; maw.fn = (e, t, d) => { e.ang = Math.PI / 2; e.gape = 0; e.y += 9 * d; };
        if (ate >= all) { S.stats.score += 3000; banner('Full', 'He has gone to lie down'); say('madame', 'He ate the *staff?* ...With what sauce?'); L.gift('fert', 0); S.drop('silica', 4, 0, top() * 0.4); S.drop('scrap', 6, 2, top() * 0.4); } else say('player', 'Good boy. Go home. *Go home*.'); yield* until(1.4);
      });
    },

    /* ---- 5-3: what hangs from a thread falls when you cut the thread ---- */
    *colony(T = 50) {
      yield* piece(function* () {
        const D = 2.55, C = Math.max(5, Math.floor((hw() * 1.9) / D)), key = (c, r) => c + ',' + r, at = (c, r) => [(c - (C - 1) / 2 + (r & 1 ? 0.5 : 0)) * D, top() - (hw() < 11 ? 4.6 : 2.6) - r * D * 0.86], N = new Map(), nb = (c, r) => { const o = r & 1; return [[c - 1, r], [c + 1, r], [c - 1 + o, r - 1], [c + o, r - 1], [c - 1 + o, r + 1], [c + o, r + 1]]; }; let cut = 0, best = 0;
        say('don', 'Everybody\'s connected in this town, Captain. Go ahead. Pull a string.'); banner('The connections', 'It all hangs from the roots at the top. Cut it high and the rest falls'); const cell = (c, r, heart) => { const [x, y] = at(c, r); if (c < 0 || c >= C || N.has(key(c, r)) || Math.abs(x) > hw() - 0.9) return null; const e = S.spawn(heart ? 'mycheart' : 'hypha', { x, y, free: true, move: 'fn', gift: null, fn: (q, t) => { q.x = x + Math.sin(S.t * 1.1 + r * 0.5) * 0.12 * r; q.y = y; q.lift = 0; } }); e.c = c; e.row = r; e.heart = heart; N.set(key(c, r), e); return e; };
        const hs = C > 7 ? [1, C >> 1, C - 2] : [1, C - 2]; const H = hs.map((c) => cell(c, 0, 1)); for (const c of hs) for (const [a, b] of nb(c, 0)) if (b >= 0) { cell(a, b); for (const [q, w] of nb(a, b)) if (w === 2) cell(q, w); } const t0 = S.t; let grow = S.t + 0.3, shoot = S.t + 2.5;
        L.goal('The connections', () => [`${H.filter(up).length} root${H.filter(up).length === 1 ? '' : 's'} left`, H.reduce((s, h) => s + (up(h) ? h.hp / h.max : 0), 0) / H.length]);
        while (H.some(up) && S.t - t0 < T && !S.over) {
          for (const [k, e] of N) if (!up(e)) N.delete(k); const seen = new Set(), Q = H.filter(up), W = []; for (const h of Q) seen.add(key(h.c, h.row)); while (Q.length) { const e = Q.shift(); for (const [a, b] of nb(e.c, e.row)) { const k = key(a, b), q = N.get(k); if (q && !seen.has(k)) { seen.add(k); Q.push(q); W.push([e, q]); } } } S.web = W;
          let drop = 0; for (const [k, e] of N) if (!seen.has(k)) { N.delete(k); drop++; const v = S.r.range(-3, 3); let s = 0; e.fn = (q, t, d) => { s += 26 * d; q.y -= s * d; q.x += v * d; q.roll += 4 * d; if (q.y < bot() + 1) { q.dead = q.gone = true; } }; e.gx = []; e.guns = []; e.hp = Math.min(e.hp, 1); S.after(0.15 + drop * 0.07, () => { if (up(e)) S.hurt(e, 1e6, 'fire'); }); } if (drop) { cut += drop; S.stats.score += drop * drop * 40; if (drop > best) best = drop; if (drop > 3) { S.sfx('boom2'); S.shake = Math.max(S.shake, 0.4); S.emit('pop', { x: 0, y: 0, k: 'spore' }); banner(`${drop} disconnected`, drop > 8 ? 'Somebody is going to have to make some calls' : 'Cut it higher'); } }
          if (S.t > grow && N.size < 52) { grow = S.t + 0.52; const F = [...N.values()].filter(up); for (let i = 0; i < 2 && F.length; i++) { const e = F[S.r.int(0, F.length - 1)], O = nb(e.c, e.row).filter(([a, b]) => b >= 0 && b >= e.row && b < Math.floor((top() * 1.45) / (D * 0.86)) && !N.has(key(a, b))); if (O.length) cell(...O[S.r.int(0, O.length - 1)]); } }
          if (S.t > shoot) { shoot = S.t + 1.0; const F = [...N.values()].filter((e) => up(e) && e.sy > S.p.y + 3); F.sort((a, b) => a.sy - b.sy); for (const e of F.slice(0, 3)) { S._by = 'hypha'; S.fan('spore', e.sx, e.sy - 0.7, S.aim(e.sx, e.sy), 2, 0.3, 7); } if (F.length) S.sfx('eshoot', F[0].sx); }
          { let b = null; for (const h of H) if (up(h) && (!b || Math.abs(h.sx - S.p.x) < Math.abs(b.sx - S.p.x))) b = h; S.hint = b && { x: b.sx, y: bot() * 0.5 }; } yield 0.1;
        }
        S.web = S.hint = null; if (S.over) return; const won = !H.some(up); for (const e of N.values()) if (up(e)) { if (won) S.hurt(e, 1e6, 'fire'); else e.fn = (q, t, d) => { q.y += 8 * d; }; }
        if (won) { S.stats.score += 3000; banner('Disconnected', `${cut} let go at once`); say('don', 'You got no idea who you just hung up on.'); L.gift('fert', 0); S.drop('spore', 6, 0, top() * 0.4); S.drop('scrap', 6, 2, top() * 0.4); } else say('don', 'See? Family. Always somebody holdin\' on to somebody.'); yield* until(1.5);
      });
    },

    /* ---- 6-3: the last dance at Versailles. They leave together or they do not leave ---- */
    *couples(T = 52) {
      yield* piece(function* () {
        say('queen', 'Our court has sworn never to be parted. It is *binding*. We had it notarised.'); banner('Till death', 'Kill one and the other brings it back. Both, or neither'); const three = hw() > 11, K = three ? ['rose', 'orchid', 'rose'] : ['rose', 'orchid'], J = three ? ['orchid', 'rose', 'dandelion'] : ['orchid', 'rose'], t0 = S.t; let gone = 0;
        const place = (i) => { const a = (S.t - t0) * 0.42 + (i / K.length) * TAU; return [Math.cos(a) * hw() * 0.5, top() * 0.36 + Math.sin(a) * top() * 0.26]; }; const mk = (P, s, hp) => { const e = S.spawn(s < 0 ? P.k : P.j, { x: s * hw(), y: top() + 3, free: true, move: 'fn', gift: null, hpX: 2.5, gx: [s < 0 ? { p: 'aimed', n: 3, spread: 0.6, every: 3.3, first: 1.6, spd: 8, b: 'petal' } : { p: 'ring', n: 8, every: 4.4, first: 2.4, spd: 6, b: 'star' }], fn: (q, t, d) => { const [cx, cy] = place(P.i), a = S.t * 1.25 + P.i * 2 + (s > 0 ? Math.PI : 0), R = 2.5 + 1.5 * (0.5 + 0.5 * Math.sin(S.t * 0.8 + P.i * 2)), tx = cx + Math.cos(a) * R, ty = cy + Math.sin(a) * R * 0.8, k = Math.min(1, 3 * d); q.vx2 = (tx - q.x) * 3; q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; } }); if (hp) { const o = P.e[0] === undefined ? null : P.e[s < 0 ? 1 : 0]; if (o) { e.x = o.x; e.y = o.y; } e.hp = e.max * hp; } P.e[s < 0 ? 0 : 1] = e; return e; };
        const pairs = K.map((k, i) => { const P = { k, j: J[i], i, e: [], t: 0 }; mk(P, -1); mk(P, 1); return P; }); S.pairs = pairs; const alone = () => pairs.filter((P) => !P.gone && P.t > 0);
        L.goal('Couples', () => { const a = alone()[0]; return [a ? `Alone ${a.t.toFixed(1)}` : `${gone} of ${pairs.length} parted`, a ? a.t / 3.6 : gone / pairs.length, !!a]; });
        while (gone < pairs.length && S.t - t0 < T && !S.over) {
          for (const P of pairs) { if (P.gone) continue; const [a, b] = P.e, ua = up(a), ub = up(b); if (!ua && !ub) { P.gone = 1; gone++; S.stats.score += 1200; S.sfx('power'); S.drop('resin', 3, a.sx, a.sy); S.drop('caps', 3, b.sx, b.sy); banner('Together', gone < pairs.length ? 'One couple fewer for the last waltz' : 'The floor is empty'); } else if (ua !== ub) { const o = ua ? a : b; if (!P.t) { P.t = 3.6; S.sfx('warn', o.sx); S.emit('sos', { e: o }); } P.t -= 0.05; S.hint = { x: o.sx, y: bot() * 0.45, r: 1.2 }; if (P.t <= 0) { P.t = 0; const q = mk(P, ua ? 1 : -1, 0.65); q.age = 1; S.emit('heal', { x0: o.sx, y0: o.sy, x1: q.x, y1: q.y }); S.emit('pop', { x: q.x, y: q.y, k: 'petal' }); S.sfx('shield', q.x); S._by = o.type; S.ring('petal', q.x, q.y, 14, 6, S.r() * 6); S.hint = null; } } else P.t = 0; }
          if (!alone().length) S.hint = null; yield 0.05;
        }
        S.pairs = S.hint = null; if (S.over) return; if (gone >= pairs.length) { S.stats.score += 3000; say('queen', 'They were to have been married in the *spring*.'); L.gift('fert', 0); } else { for (const P of pairs) for (const e of P.e) if (up(e)) e.fn = (q, t, d) => { q.y += 9 * d; }; say('queen', 'You see? One cannot simply *part* people, little fly.'); } yield* until(1.4);
      });
    },
  };
}
