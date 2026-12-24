// The research tree. Nodes cost materials; tiers also need freed people to build them.
import { FRONT, REAR, SIDE, SPECIAL, MODS } from './weapons.js';
export const TIER_CREW = [0, 0, 12, 40, 75, 130];
const W = (slot, id, tier, col, row, req, res) => ({ id, slot, tier, col, row, req, res, kind: 'weapon' });
const Y = (id, tier, col, row, req, cost, name, blurb, extra) => ({ id, slot: 'sys', tier, col, row, req, cost, kind: 'system', name, blurb, ...extra });
export const NODES = [
  // front: col 0..4 left to right, row 0..4
  W('front', 'pulse', 0, 0, 2, [], null),
  W('front', 'vulcan', 1, 1, 1, ['pulse'], ['caps']), W('front', 'rocksalt', 1, 1, 3, ['pulse'], ['resin']),
  W('front', 'rockets', 2, 2, 0, ['vulcan'], ['caps', 'resin']), W('front', 'saw', 2, 2, 2, ['vulcan', 'rocksalt'], ['silica']), W('front', 'flame', 2, 2, 4, ['rocksalt'], ['resin', 'caps']),
  W('front', 'arc', 3, 3, 1, ['rockets', 'saw'], ['silica', 'caps']), W('front', 'frost', 3, 3, 3, ['saw', 'flame'], ['silica', 'resin']),
  W('front', 'lance', 4, 4, 1, ['arc'], ['silica', 'uranium']), W('front', 'gamma', 4, 4, 3, ['frost'], ['spore', 'uranium']),
  // rear
  W('rear', 'tail', 1, 0, 1, [], ['caps']), W('rear', 'shears', 1, 0, 3, [], ['resin']),
  W('rear', 'slug', 2, 1, 0, ['tail'], ['resin']), W('rear', 'backburn', 2, 1, 2, ['tail', 'shears'], ['caps']), W('rear', 'duster', 3, 2, 1, ['slug', 'backburn'], ['silica', 'caps']), W('rear', 'scythe', 3, 2, 3, ['shears', 'backburn'], ['silica']),
  // wingmen
  W('side', 'gnat', 1, 0, 1, [], []), W('side', 'mole', 1, 0, 3, [], ['resin']), W('side', 'wasp', 2, 1, 0, ['gnat'], ['caps']), W('side', 'scarecrow', 2, 1, 2, ['gnat', 'mole'], ['resin']), W('side', 'ladybug', 2, 1, 4, ['mole'], ['silica']),
  W('side', 'firefly', 3, 2, 1, ['wasp', 'scarecrow'], ['silica', 'caps']), W('side', 'stag', 3, 2, 3, ['scarecrow', 'ladybug'], ['resin', 'silica']), W('side', 'honeybee', 4, 3, 2, ['firefly', 'stag'], ['spore', 'uranium']),
  // specials
  W('special', 'burn', 0, 0, 2, [], null), W('special', 'blackout', 2, 1, 1, ['burn'], ['silica']), W('special', 'plague', 2, 1, 3, ['burn'], ['caps']), W('special', 'slow', 3, 2, 0, ['blackout'], ['spore']), W('special', 'greenhouse', 3, 2, 2, ['blackout', 'plague'], ['silica', 'resin']), W('special', 'winter', 4, 3, 1, ['slow', 'greenhouse'], ['silica', 'uranium']),
  // systems
  // airframe: the first choice in the shop, and the one you can see from the ground
  Y('swept', 1, 0, 0, [], { scrap: 45, caps: 8 }, 'Swallow Wings', 'Swept and short. 16% faster and a smaller thing to hit, with 10 less armour.', { fork: 'wing', rival: 'glide' }), Y('glide', 1, 1, 0, [], { scrap: 45, caps: 8 }, 'Barn Door Wings', 'Long and straight, with a gun on each tip and 12 more armour. 10% slower and easier to hit.', { fork: 'wing', rival: 'swept' }),
  Y('snap', 2, 2, 0, ['swept', 'glide'], { scrap: 80, silica: 14 }, 'Snap Coil', 'The shield starts to recharge half a second after a hit. It holds a fifth less.', { fork: 'coil', rival: 'mirror' }), Y('mirror', 2, 3, 0, ['swept', 'glide'], { scrap: 80, resin: 14 }, 'Looking-Glass Coil', 'Whatever hits the shield goes back to the nearest plant with interest.', { fork: 'coil', rival: 'snap' }),
  Y('reactor1', 1, 0, 1, [], { scrap: 45 }, 'Reactor Mk II', 'New control rods. +30% output. When it is nearly dry it runs hot and fills faster.'), Y('reactor2', 2, 1, 1, ['reactor1'], { scrap: 100, silica: 14, uranium: 2 }, 'Reactor Mk III', '+30% output, bigger capacitor. Firing the special also puts half of it back.'), Y('reactor3', 3, 2, 1, ['reactor2'], { scrap: 190, silica: 80, uranium: 7 }, 'Reactor Mk IV', '+28% output. And when it runs dry it scrams: 60% back at once, every 15 seconds.'),
  Y('breeder', 4, 3, 1, ['reactor3'], { scrap: 220, spore: 130, uranium: 14 }, 'Breeder Core', 'For a second after every kill the guns run free and 15% faster. Keep them coming.', { fork: 'core', rival: 'fast' }), Y('fast', 4, 4, 1, ['reactor3'], { scrap: 220, caps: 110, uranium: 14 }, 'Fast Neutron Core', '+25% damage while energy is above 70%. Let go of the trigger, then hit hard.', { fork: 'core', rival: 'breeder' }),
  Y('shield1', 1, 0, 2, [], { scrap: 40 }, 'Field Coil II', 'Shield +12. Scooping up salvage tops it up.'), Y('shield2', 2, 1, 2, ['shield1'], { scrap: 90, silica: 18 }, 'Field Coil III', 'Shield +12, faster recharge. When it comes back up to full it pushes the nearest shots away.'), Y('shield3', 3, 2, 2, ['shield2'], { scrap: 170, silica: 90, uranium: 4 }, 'Field Coil IV', 'Shield +14. When it breaks, it bursts and takes the shots around you with it.'),
  Y('thornmail', 4, 3, 2, ['shield3'], { scrap: 200, resin: 120, uranium: 9 }, 'Bramble Field', 'Every hit on your shield fires a ring of shrapnel.', { fork: 'hullfork', rival: 'laststand' }), Y('laststand', 4, 4, 2, ['shield3'], { scrap: 200, spore: 120, uranium: 12 }, 'Dead Man\'s Switch', 'Once per sortie, survive the killing blow, with a fifth of a hull and no shield.', { fork: 'hullfork', rival: 'thornmail' }),
  Y('armor1', 1, 0, 3, [], { scrap: 50 }, 'Steel Cladding', 'Armour +14. Bumping into things hurts about half as much.'), Y('armor2', 2, 1, 3, ['armor1'], { scrap: 110, resin: 18 }, 'Titanium Ribs', 'Armour +14. Everyone you scoop up lends a hand: each balloon mends 5.'), Y('armor3', 3, 2, 3, ['armor2'], { scrap: 210, resin: 110, uranium: 6 }, 'Depleted Plate', 'Armour +14. It soaks half of whatever a heavy hit has over 12.'), Y('kitchen', 4, 3, 3, ['armor3'], { scrap: 160, resin: 90, spore: 80, uranium: 6 }, 'Field Smelter', 'Materials you scoop up patch the hull.'),
  Y('engine1', 1, 0, 4, [], { scrap: 35 }, 'Tuned Ramjet', 'Speed +12%. In a hard bank you are a quarter smaller to hit.'), Y('engine2', 2, 1, 4, ['engine1'], { scrap: 85, caps: 18 }, 'Afterburners', 'Speed +14%. Fly hard and you leave fire behind you.'), Y('engine3', 3, 2, 4, ['engine2'], { scrap: 160, caps: 80, uranium: 4 }, 'Vectored Thrust', 'Speed +14%. While you are moving fast, half the near things miss.'), Y('gun1', 3, 3, 4, ['engine2'], { scrap: 180, caps: 70, silica: 60, uranium: 5 }, 'Gunnery Computer', 'It aims. Shots bend towards the nearest plant. Fire rate +10%, damage +8%.'),
  Y('magnet1', 1, 0, 5, [], { scrap: 30 }, 'Salvage Magnet', 'Scoop up materials from further away.'), Y('magnet2', 2, 1, 5, ['magnet1'], { scrap: 80, silica: 10 }, 'Harvester Rig', 'Much larger magnet. +15% materials.'), Y('geiger', 3, 2, 5, ['magnet2'], { scrap: 140, spore: 70, uranium: 3 }, 'Geiger Compass', 'Marks hidden caches on the ground. +20% materials.', { fork: 'rig', rival: 'spcool' }), Y('spcool', 3, 3, 5, ['magnet2'], { scrap: 160, spore: 60, resin: 60, uranium: 4 }, 'Heavy Capacitors', 'Specials recharge 30% faster, and every kill takes a quarter of a second off.', { fork: 'rig', rival: 'geiger' }),
  // flying style: two early either/or choices that change how the plane wants to be flown
  Y('nerve', 2, 0, 6, [], { scrap: 60, resin: 16 }, 'Crop-Duster\'s Nerve', 'Near misses refill reactor, shield and special, and each adds 3% damage for three seconds, up to 24%. Fly close.', { fork: 'style', rival: 'rhythm' }), Y('rhythm', 2, 1, 6, [], { scrap: 60, caps: 16 }, 'Harvest Rhythm', 'Each kill in a chain adds 1% damage, up to 40%, and every fourth mends the shield. A hit halves the chain.', { fork: 'style', rival: 'nerve' }),
  Y('prow', 3, 2, 6, ['nerve', 'rhythm'], { scrap: 130, resin: 60, uranium: 2 }, 'Combine Prow', 'A toothed prow. Ram things: you take a third, they take the harvest.', { fork: 'hands', rival: 'valve' }), Y('valve', 3, 3, 6, ['nerve', 'rhythm'], { scrap: 130, silica: 60, uranium: 2 }, 'Overflow Valve', 'While the shield is above four fifths, every gun fires 25% faster and costs a third less.', { fork: 'hands', rival: 'prow' }),
  // how much hull there is, and what is done with it
  Y('bare', 2, 0, 9, [], { scrap: 70, caps: 16 }, 'Stripped Hull', 'Everything that is not holding a wing on comes off: 15% less armour. Guns hit 16% harder, 8% faster in the air, and every plant you shoot down puts a piece of shield back, at once.', { fork: 'hull', rival: 'belt' }), Y('belt', 2, 1, 9, [], { scrap: 70, resin: 16 }, 'Armoured Belt', 'Boiler plate around the cockpit. While the shield is down, everything that reaches the hull does 30% less. 7% slower.', { fork: 'hull', rival: 'bare' }),
  Y('amber', 4, 2, 9, ['bare', 'belt'], { scrap: 220, resin: 320, uranium: 6 }, 'Amber Glazing', 'When the shield breaks, every plant near you is caught in amber for two seconds, and cracks easily. Every nine seconds.', { fork: 'gland', rival: 'mould' }), Y('mould', 4, 3, 9, ['bare', 'belt'], { scrap: 220, spore: 320, uranium: 6 }, 'Friendly Mould', 'What you shoot down passes something on to the nearest plant. It dies of it, and passes it on.', { fork: 'gland', rival: 'amber' }),
  // nose art: one painting at a time, paid for in plain scrap
  Y('shark', 2, 0, 7, [], { scrap: 240 }, 'Shark Mouth', 'Guns hit 30% harder on anything within a few plane lengths of the teeth.', { fork: 'art' }),
  Y('clover', 2, 1, 7, [], { scrap: 280 }, 'Lucky Clover', 'A quarter more salvage from everything that drops any.', { fork: 'art' }),
  Y('eight', 3, 2, 7, [], { scrap: 360 }, 'Eight Ball', 'Every eighth plant you shoot down goes off like a bomb.', { fork: 'art' }),
  Y('checker', 3, 3, 7, [], { scrap: 360 }, 'Checkerboard', 'The special recharges in two thirds of the time.', { fork: 'art' }),
  Y('stripes', 3, 0, 8, [], { scrap: 400 }, 'Invasion Stripes', 'Wingmen hit 40% harder. They like to be told apart.', { fork: 'art' }),
  Y('flames', 3, 1, 8, [], { scrap: 400 }, 'Hot-Rod Flames', 'Whatever you set alight burns twice as long and half again as hot.', { fork: 'art' }),
  Y('queen', 4, 2, 8, [], { scrap: 480 }, 'The Corn Queen', 'Every group you pick up patches the hull and fills the shield.', { fork: 'art' }),
  Y('wolf', 4, 3, 8, [], { scrap: 560 }, 'Wolf Head', 'Officers and bosses stagger 40% sooner.', { fork: 'art' }),

];
/** Stores: one crate from the hold, paid for in the stuff that piles up there. Lasts until the sector is won. */
export const KIT = {
  patch: { name: 'Resin Patch', res: 'resin', n: 40, blurb: 'The first time the hull drops below a third, it seals itself and gives back 40%.', fit() {} },
  brass: { name: 'Hot Brass', res: 'caps', n: 40, blurb: 'Guns hit 12% harder.', fit() {} },
  lens: { name: 'Ground Lens', res: 'silica', n: 40, blurb: 'Shield +30, and it comes back sooner.', fit(st) { st.shieldMax += 30; st.shieldWait *= 0.7; } },
  culture: { name: 'Spore Culture', res: 'spore', n: 40, blurb: 'You start with the special ready, and it recharges 35% faster.', fit(st) { st.spCd *= 0.65; } },
  rod: { name: 'Hot Rod', res: 'uranium', n: 3, blurb: 'Reactor +35%, guns fire 10% faster. The hull runs warm: a fifth weaker.', fit(st) { st.energyRegen *= 1.35; st.rate *= 0.9; st.armorMax = Math.round(st.armorMax * 0.8); } },
};
export const kitCost = (k, w) => ({ [KIT[k].res]: Math.round(KIT[k].n * (k === 'rod' ? 1 : 0.7 + w * 0.3 + Math.max(0, w - 4) * 0.25)) });
/** the hold: one crate, or two once the bay doors are widened after the Mire. Kept as 'patch' or 'patch+brass' */
export const kitList = (k) => (k || '').split('+').filter((q) => KIT[q]);
export const holdSize = (done) => (done['4-3'] ? 2 : 1);
export const holdCost = (k, w) => Object.assign({}, ...kitList(k).map((q) => kitCost(q, w)));
export const NODE = Object.fromEntries(NODES.map((n) => [n.id, n]));
export const TABLES = { front: FRONT, rear: REAR, side: SIDE, special: SPECIAL };
export const defOf = (n) => (n.kind === 'weapon' ? TABLES[n.slot][n.id] : n);
const U0 = [0, 45, 80, 130, 190], U1 = [0, 12, 40, 84, 140], SM = { front: 1, rear: 0.75, side: 0.8, special: 0.8 };
export function unlockCost(n) {
  if (n.kind === 'system') return n.cost; if (!n.res) return {}; const c = { scrap: Math.round(U0[n.tier] * SM[n.slot]) };
  n.res.forEach((r) => { c[r] = r === 'uranium' ? 8 : Math.round((U1[n.tier] * SM[n.slot]) / Math.max(1, n.res.filter((q) => q !== 'uranium').length)); }); return c;
}
const L0 = [0, 0, 32, 62, 110, 260, 520], L1 = [0, 0, 10, 34, 92, 240, 480];
export const MAXLV = 6;
/** a modification costs the gun's own exotics; owned as 'gun+a' / 'gun+b' */
export function modCost(n) { const rs = (n.res || ['caps']).filter((r) => r !== 'uranium' && r !== 'scrap'); return { scrap: 40 + n.tier * 15, ...Object.fromEntries((rs.length ? rs : ['caps']).map((r) => [r, Math.round((45 + n.tier * 14) / Math.max(1, rs.length))])), uranium: 1 + n.tier }; }
/** forks: two systems compete for one mount. Owning both lets you swap; only one works at a time. */
export const forkOn = (lo, id) => { const n = NODE[id]; if (!lo.owned.includes(id)) return false; if (!n.fork) return true; return lo[n.fork] ? lo[n.fork] === id : n.fork === 'art' ? false : !lo.owned.includes(n.rival) || id < n.rival; };
export { MODS };
/** a shop that has already tuned one gun this far does the next one for less */
export const knowHow = (n, to, lo) => !!lo && lo.owned.some((id) => id !== n.id && NODE[id]?.kind === 'weapon' && NODE[id].slot === n.slot && (lo.levels[id] || 1) >= to);
export function levelCost(n, to, lo) {
  if (knowHow(n, to, lo)) { const c = levelCost(n, to); for (const k in c) c[k] = Math.max(1, Math.round(c[k] * 0.5)); return c; }
  const k = SM[n.slot] * (0.85 + n.tier * 0.09), c = { scrap: Math.round(L0[to] * k) }; const rs = (n.res && n.res.length ? n.res : ['scrap']).filter((r) => r !== 'uranium' && r !== 'scrap');
  if (n.id === 'pulse') c.caps = Math.round(L1[to] * 0.7); rs.forEach((r) => { c[r] = Math.round((L1[to] * k) / rs.length); }); if (to >= 5 && !c.spore) { c.scrap = Math.round(c.scrap * 0.7); c.spore = Math.round(L1[to] * k * 0.5); } if (to === 6) c.uranium = 8 + n.tier * 2; else if (to === 5) c.uranium = 3 + n.tier; else if (to === 4 && n.tier > 2) c.uranium = 2; return c;
}
export const newLoadout = () => ({ front: 'pulse', rear: null, left: null, right: null, special: 'burn', throttle: 0, mods: {}, levels: { pulse: 1, burn: 1 }, owned: ['pulse', 'burn'] });
export function computeStats(lo) {
  const f = (id) => (lo.owned.includes(id) && lo.refit?.[id]) || '', fR = f('reactor1'), fS = f('shield1'), fA = f('armor1'), h = (id) => forkOn(lo, id), n = (p) => [1, 2, 3].filter((i) => h(p + i)).length; const R = n('reactor'), Sh = n('shield'), A = n('armor'), E = n('engine');
  return {
    energyMax: Math.round((60 + R * 22) * (fR === 'a' ? 0.8 : fR === 'b' ? 1.6 : 1)), energyRegen: 16.5 * [1.16, 1.44, 1.88, 2.3][R] * (fR === 'a' ? 1.22 : fR === 'b' ? 0.88 : 1), shieldMax: Math.round((52 + [0, 12, 24, 38][Sh]) * (h('snap') ? 0.8 : 1) * (fS === 'a' ? 1.34 : fS === 'b' ? 0.8 : 1)), shieldRegen: (3.4 + Sh * 1.9) * (fS === 'b' ? 1.6 : 1), shieldWait: (h('snap') ? 0.5 : [2.6, 2.6, 2.3, 1.7][Sh]) * (fS === 'b' ? 0.65 : 1) + (fS === 'a' ? 1 : 0), scales: fA === 'b', fR, fS, fA,
    armorMax: Math.round((92 + [0, 14, 28, 42][A] + (fA === 'a' ? 24 : fA === 'b' ? -10 : 0) + (h('glide') ? 12 : h('swept') ? -10 : 0) + (lo.sun === 'cut' ? 16 : 0)) * (h('bare') ? 0.85 : 1)), bare: h('bare'), belt: h('belt'), amber: h('amber'), mould: h('mould'), hit: h('swept') ? 0.32 : h('glide') ? 0.5 : 0.42, swept: h('swept'), glide: h('glide'), snap: h('snap'), mirror: h('mirror'), speed: 16.5 * [1, 1.12, 1.26, 1.4][E] * (lo.rear === 'backburn' ? 1.12 : 1) * (1 - A * 0.015) * (fA === 'a' ? 0.92 : 1) * (h('swept') ? 1.16 : h('glide') ? 0.9 : 1) * (h('bare') ? 1.08 : h('belt') ? 0.93 : 1), dmg: (h('gun1') ? 1.08 : 1) * (h('bare') ? 1.16 : 1) * (lo.jars === 'salt' ? 1.05 : 1), rate: h('gun1') ? 0.9 : 1, magnet: 3.2 + (h('magnet1') ? 2.6 : 0) + (h('magnet2') ? 4.5 : 0),
    art: h(lo.art || 'shark') ? lo.art : null, loot: 1 + (h('clover') ? 0.25 : 0) + (h('magnet2') ? 0.15 : 0) + (h('geiger') ? 0.2 : 0), lead: h('gun1'), spcool: h('spcool'), breeder: h('breeder'), fast: h('fast'), nerve: h('nerve'), rhythm: h('rhythm'), prow: h('prow'), valve: h('valve'), thornmail: h('thornmail'), lastStand: h('laststand'), kitchen: h('kitchen'), geiger: h('geiger'), chain: 0, rescue: 0, spCd: (SPECIAL[lo.special]?.cd || 25) * (h('spcool') ? 0.7 : 1) * (h('checker') ? 0.67 : 1), tiers: { R, Sh, A, E },
  };
}
export function canUnlock(save, n) { // -> null if ok, else reason
  if (save.lo.owned.includes(n.id)) return 'owned'; if (n.req.length && !n.req.some((r) => save.lo.owned.includes(r))) return 'req'; if ((save.crew || 0) < TIER_CREW[n.tier]) return 'crew'; return afford(save, unlockCost(n)) ? null : 'cost';
}
export const afford = (save, c) => Object.entries(c).every(([k, v]) => (save.res[k] || 0) >= v);
/** the barter hatch: three of whatever you have too much of, for one of what you are short of (uranium: twelve) */
export function barter(save, c) {
  let need = 0; for (const [k, v] of Object.entries(c)) { const d = v - (save.res[k] || 0); if (d > 0) need += d * (k === 'scrap' ? 1 : k === 'uranium' ? 12 : 3); } if (!need) return null;
  const give = {}; for (const [k, n] of ['scrap', 'resin', 'caps', 'silica', 'spore'].map((k) => [k, (save.res[k] || 0) - (c[k] || 0)]).sort((a, b) => b[1] - a[1])) { const q = Math.min(need, Math.max(0, n)); if (q) { give[k] = q; need -= q; } if (!need) return give; } return null;
}
/** the Blue Ribbon: one gun on the whole plane may wear it, and moving it costs the lot again */
export const RIBBON = 1.25, ribbonCost = (n) => ({ scrap: 620, spore: 170, uranium: 18, ...(n.res?.find((r) => r !== 'spore' && r !== 'uranium') ? { [n.res.find((r) => r !== 'spore' && r !== 'uranium')]: 120 } : { caps: 120 }) });
export const swap = (save, c, give) => { for (const [k, v] of Object.entries(give)) save.res[k] -= v; for (const [k, v] of Object.entries(c)) if ((save.res[k] || 0) < v) save.res[k] = v; };
export const pay = (save, c) => { for (const [k, v] of Object.entries(c)) save.res[k] -= v; };
/** refits: the same machine, bolted together one way or the other. Open from the first step of each line, and free to change on the deck */
export const REFIT = {
  reactor1: { a: { name: 'Long Rods', blurb: '22% more output, but a fifth less in the tank. For guns that never stop.' }, b: { name: 'Deep Pool', blurb: 'Holds 60% more, fills 12% slower. For guns that hit in bursts.' } },
  shield1: { a: { name: 'Hard Field', blurb: 'A third more shield. It waits another second before it comes back.' }, b: { name: 'Quick Field', blurb: 'A fifth less shield. It comes back sooner, and 60% faster.' } },
  armor1: { a: { name: 'Slab Sides', blurb: '24 more armour. 8% slower.' }, b: { name: 'Seed Scales', blurb: '10 less armour. Every seven seconds, the next hit on the hull glances off.' } },
};
/** how the reactor is run: a standing order from the workshop, free to change */
export const THROTTLE = [[-1, 'Shields first', 'Shields recharge 70% faster, sooner after a hit, and never wait for the reactor. Guns fire 13% slower.'], [0, 'Balanced', 'Shields slow down when the reactor runs low, and stop when it is empty.'], [1, 'Red line', 'Guns fire 30% faster and the reactor gives 25% more. The field coils only hold three quarters of a shield.']];
