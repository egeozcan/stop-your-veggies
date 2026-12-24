// Runs the drawing code for every level without a screen. The pictures go nowhere, but anything the
// simulation asks for that the view cannot draw (a missing field, an unknown shot, no model) is an error here.
globalThis.innerWidth = 1280; globalThis.innerHeight = 720; const later = globalThis.setTimeout; globalThis.setTimeout = (f) => { queue.push(f); return 0; }; const queue = [];
const { View, MODELS } = await import('../src/render/view.js'); const { Sim } = await import('../src/sim/sim.js'); const { LEVELS } = await import('../src/sim/levels.js'); const { ENEMIES } = await import('../src/sim/enemies.js'); const { newLoadout } = await import('../src/sim/upgrades.js'); const { botInput } = await import('../src/sim/autopilot.js');
/** agrees to everything */
const yes = () => new Proxy(function () {}, { get: (o, k) => (k in o ? o[k] : k === Symbol.toPrimitive ? () => 0 : k === 'then' || k === Symbol.iterator ? undefined : (o[k] = yes())), set: (o, k, v) => { o[k] = v; return true; }, apply: () => yes(), construct: () => yes() });
let bad = 0; const seen = new Set(), fail = (l, w) => { if (!seen.has(w)) { seen.add(w); console.log(`${l}: ${w}`); bad++; } };
for (const k in ENEMIES) if (!MODELS[k]) fail('models', 'nothing to draw for ' + k);
const FR = ['pulse', 'rockets', 'arc', 'saw', 'frost', 'gamma', 'flame', 'lance', 'vulcan', 'rocksalt'];
LEVELS.forEach((L, n) => {
  const lo = newLoadout(), f = FR[n % FR.length]; lo.front = f; lo.levels[f] = 3 + (n % 4); lo.rear = 'tail'; lo.levels.tail = 3; lo.left = 'gnat'; lo.levels.gnat = 3; const S = new Sim({ level: L, loadout: lo, seed: 3 + n });
  const v = Object.create(View.prototype); Object.assign(v, { S, fx: yes(), st: yes(), shots: yes(), marks: yes(), beams: yes(), mats: yes(), shieldM: yes(), opt: {}, zaps: [], lanes: [], shelves: [], cks: [], chN: 0, t: 0, fl: 0, objs: new Map(), pool: {}, hitT: 0, boomL: 0 });
  v.oops = (err, what) => fail(L.id, `${what}: ${err.message}`); const kinds = new Set(); let inp = {}, i = 0;
  while (S.t < 420 && !(S.over && S.endT > 2)) {
    if (i % 4 === 0) inp = botInput(S, 1); i++; S.step({ ...inp }); S.p.armor = 1e5; if (S.events.length) v.events(yes()); while (queue.length) try { queue.shift()(); } catch (e) { fail(L.id, 'later: ' + e.message); }
    for (const l of S.lobs) kinds.add(l.k); for (const b of S.eb) kinds.add(b.k);
  }
  for (const k of kinds) if (!View.knows(k)) fail(L.id, 'no such shot: ' + k); if (S.over !== 'win') fail(L.id, 'did not finish: ' + S.over);
});
globalThis.setTimeout = later; console.log(bad ? `${bad} things cannot be drawn` : 'everything can be drawn'); process.exit(bad ? 1 : 0);
