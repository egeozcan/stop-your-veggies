// Player armament. Every entry: name, blurb, dmg type, rate(l) seconds, cost(l) energy per shot, fire(S,p,l).
// Levels run 1..5 bought in the tree; "fertilizer" pickups can push a run to 7.
import { TAU, clamp } from '../core/math.js';
const U = Math.PI / 2;

/** Damage type multipliers per army. The briefing shows these, so loadouts matter. */
export const WEAK = {
  veg:    { blade: 1.43, kinetic: 1.22, fire: 1.11, rad: 0.79 },
  wood:   { fire: 1.54, blade: 1.36, kinetic: 0.83, shock: 0.62 },
  thorn:  { frost: 1.68, kinetic: 1.22, rad: 1.11, shock: 0.83, fire: 0.57, blade: 0.79 },
  wet:    { shock: 1.72, frost: 1.32, fire: 0.57, kinetic: 0.83 },
  fungi:  { fire: 1.58, shock: 1.36, kinetic: 0.79, rad: 0.53 },
  flower: { blade: 1.65, rad: 1.43, frost: 1.25, kinetic: 0.87, fire: 0.79 },
  root:   { rad: 1.47, fire: 1.2, kinetic: 1.18, shock: 1.1, blade: 1.11, frost: 0.68 },
  fruit:  { blade: 1.43, kinetic: 1.22, frost: 1.22, shock: 0.79, rad: 0.79 },
};
/** two kinds of harm on one plant: the first primes it, the second sets it off */
export const COMBOS = [
  { k: 'flashover', name: 'Flashover', a: 'fire', b: 'shock', t: 'Shock a burning plant and it goes off like a grease fire.' },
  { k: 'meltdown', name: 'Meltdown', a: 'rad', b: 'fire', t: 'Set light to an irradiated plant and it melts down.' },
  { k: 'conduct', name: 'Conductor', a: 'frost', b: 'shock', t: 'Shock a chilled plant and it passes the current to four more.' },
  { k: 'crack', name: 'Black Ice', a: 'frost', b: 'blade', t: 'Cut a chilled plant and it splits, frozen or not.' },
  { k: 'mulch', name: 'Rich Mulch', a: 'rad', b: 'blade', t: 'Finish an irradiated plant with a blade and it drops extra salvage.' },
];
export const DMG_NAMES = { kinetic: 'Ballistic', blade: 'Blade', fire: 'Fire', frost: 'Frost', shock: 'Shock', rad: 'Radiation' };
export const ARMY_NAMES = { veg: 'Vegetable', wood: 'Timber', thorn: 'Thorn', wet: 'Marsh', fungi: 'Fungal', flower: 'Floral', root: 'Root', fruit: 'Fruit' };

/** from this level a nose gun is in full bloom: a different shape, not just a bigger number. A sack of fertiliser can get you there early */
export const BLOOM_AT = 5;
export const BLOOM = {
  pulse: ['Combine', 'The middle of the row fuses into one great bolt that goes straight through.'], vulcan: ['Topiary Garden', 'Two more barrels rake the flanks with gold tracer.'], rocksalt: ['Salt Lick', 'Every shell throws three solid blocks ahead of the spray.'],
  rockets: ['Second Swarm', 'Every rocket that lands lets two stingers out.'], saw: ['Mother of Blades', 'The middle blade is the size of a tractor wheel.'], flame: ['Prairie Fire', 'Two more tongues lick out to the sides.'],
  arc: ['Three-Phase', 'Lightning from both wingtips as well as the nose.'], frost: ['Snowfall', 'Every third volley sends a snowflake the size of a window. It freezes whatever it goes through.'],
  lance: ['Three Suns', 'Two thinner rays burn beside the first.'], gamma: ['Chain Reaction', 'The orbs burst when they reach the top of the sky.'],
};
export const FRONT = {
  pulse: { name: 'Twin Pulse Cannon', type: 'kinetic', stat: [3, 3, 5], blurb: 'Factory standard. Points forward, asks no questions.', rate: () => 0.125, cost: (l) => 0.8 + l * 0.22,
    fire(S, p, l) { const n = Math.min(1 + l, 6), d = [4.6, 4.9, 5.3, 6.1, 7.4, 9.7, 11][l - 1]; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; if (l >= BLOOM_AT && Math.abs(o) < 1) continue; S.shot('pulse', p.x + o * 0.62, p.y + 1.4 - Math.abs(o) * 0.22, U - o * (l > 3 ? 0.03 : 0), 46, d, { r: 0.4 }); } if (l >= BLOOM_AT) S.shot('pulse', p.x, p.y + 1.9, U, 46, d * 2.5, { r: 0.85, pierce: 3, vs: 1.9 }); S.sfx('pulse'); } },
  vulcan: { name: 'Hedgetrimmer Vulcan', type: 'kinetic', stat: [3, 4, 4], blurb: 'Six barrels of topiary. Sweeps a widening fan.', rate: (l) => 0.055 - l * 0.002, cost: (l) => 0.48 + l * 0.11,
    fire(S, p, l) { const k = p.n++, sw = 0.09 + l * 0.035; for (const s of [-1, 1]) S.shot('tracer', p.x + s * 0.55, p.y + 1.2, U + Math.sin(k * 0.55) * sw * s + S.r.range(-0.025, 0.025), 54, 3 + l * 0.6 + Math.max(0, l - 3) * 0.55, { r: 0.33 }); if (l >= 3) S.shot('tracer', p.x, p.y + 1.6, U + S.r.range(-sw, sw), 54, 3 + l * 0.6 + Math.max(0, l - 3) * 0.55, { r: 0.33 }); if (l >= BLOOM_AT && k % 2) for (const s of [-1, 1]) S.shot('tracer', p.x + s * 1.5, p.y + 0.6, U - s * (0.1 + 0.2 * Math.abs(Math.sin(k * 0.21))), 54, 5.5 + l * 1.0, { r: 0.42, vs: 1.45, tint: [1.2, 0.62, 0.1] }); if (k % 2 === 0) S.sfx('vulcan'); } },
  rocksalt: { name: 'Rock Salt Scattergun', type: 'kinetic', stat: [5, 5, 2], blurb: 'Old farm remedy. Devastating at conversational distance.', rate: (l) => 0.42 - l * 0.012, cost: (l) => 4.1 + l * 0.8,
    fire(S, p, l) { const n = 9 + l * 3; for (let i = 0; i < n; i++) { const a = U + ((i + 0.5) / n - 0.5) * (0.62 + l * 0.05) + S.r.range(-0.03, 0.03); S.shot('salt', p.x + Math.cos(a) * 0.4, p.y + 1.3, a, S.r.range(38, 52), 4.5 + l * 0.56 + Math.max(0, l - 3) * 0.3, { r: 0.33, life: S.r.range(0.32, 0.46) }); } if (l >= BLOOM_AT) for (const s of [-1, 0, 1]) S.shot('block', p.x + s * 0.8, p.y + 1.5, U - s * 0.16, 40, 17 + l * 2, { r: 0.8, life: 0.8, pierce: 3 }); p.recoil = 1; S.sfx('salt'); } },
  flame: { name: 'Slash & Burn', type: 'fire', stat: [5, 3, 1], blurb: 'Traditional agricultural practice. Burns through whole ranks.', rate: () => 0.045, cost: (l) => 0.48 + l * 0.1,
    fire(S, p, l) { const w = 0.1 + l * 0.022; for (let i = 0; i < 1 + (S.r() < (l - 1) * 0.22 ? 1 : 0); i++) S.shot('flame', p.x + S.r.range(-0.2, 0.2), p.y + 1.5, U + S.r.range(-w, w), 25 + S.r.range(-2, 5) + l, 1.4 + l * 0.215 + Math.max(0, l - 3) * 0.3 + (l >= BLOOM_AT ? 0.15 : 0), { r: 0.55, grow: 2.6 + l * 0.18, life: 0.6 + l * 0.04, pierce: 99, burn: 2 + l, tick: 0.12 }); if (l >= BLOOM_AT && p.n % 2) for (const s of [-1, 1]) S.shot('flame', p.x + s * 0.5, p.y + 1.1, U - s * (0.42 + 0.12 * Math.sin(p.n * 0.13)), 24, 1.1 + l * 0.18, { r: 0.5, grow: 2.4, life: 0.52, pierce: 99, burn: 2 + l, tick: 0.12 }); if (p.n++ % 3 === 0) S.sfx('flame'); } },
  saw: { name: 'Mulcher Blades', type: 'blade', stat: [4, 4, 4], blurb: 'Lawn-tractor blades that ricochet off the edge of the fight.', rate: (l) => 0.5 - l * 0.02, cost: (l) => 4.6 + l * 1.25,
    fire(S, p, l) { const n = l < 2 ? 1 : l < 4 ? 2 : 3; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, G = l >= BLOOM_AT && !o ? 1 : 0; S.shot('saw', p.x + o * (l >= BLOOM_AT ? 1.9 : 1.1), p.y + 1.3 + G, U - o * (0.34 / n), 24, (6.6 + l * 0.7 + (l < 2 ? 2.5 : 0) + Math.max(0, l - 3) * 0.75) * (G ? 1.7 : 1), { r: G ? 1.55 : 0.8, vs: G ? 2 : 1, pierce: 6 + l * 2, tick: 0.085, bounce: 1 + (l >> 2), fall: 0.55, life: 2.2 }); } S.sfx('saw'); } },
  arc: { name: 'Arc Weeder', type: 'shock', stat: [3, 5, 3], blurb: 'Finds its own target, then finds that target\'s friends.', rate: (l) => 0.2 - l * 0.006, cost: (l) => 1.7 + l * 0.52,
    fire(S, p, l) { S.arc(p.x, p.y + 1.5, 10.2 + l * 2.7 + Math.max(0, l - 3) * 4 + (l < BLOOM_AT ? 4 : 0), 2 + l, 13.5 + l * 1.05, U, 1.05); if (l >= BLOOM_AT) for (const s of [-1, 1]) S.arc(p.x + s * 1.7, p.y + 0.3, 6 + l * 1.5, 2, 12 + l * 1.4, U - s * 0.45, 0.8); S.sfx('arc'); } },
  lance: { name: 'Drought Lance', type: 'fire', stat: [5, 1, 5], blurb: 'A continuous beam of July. The white core dries up a few shots a second, and every one of them costs you reactor.', beam: true, cost: (l) => 14.5 + l * 4,
    beamDef: (l) => ({ w: 0.5 + l * 0.1, dps: 152 + l * 33 + Math.max(0, l - 3) * 8, burn: 3 + l, dry: 0.7, rays: l >= BLOOM_AT ? 0.34 : 0 }) },
  rockets: { name: 'Locust Rockets', type: 'kinetic', stat: [4, 4, 3], blurb: 'Small, hungry and biblical. Homes on anything green.', rate: (l) => 0.34 - l * 0.012, cost: (l) => 2.7 + l * 0.65,
    fire(S, p, l) { const n = 1 + l; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; S.shot('rocket', p.x + o * 0.5, p.y + 0.6, U - o * 0.34, 15, [15, 16, 16.5, 16.5, 14.2, 15.2, 16.2][l - 1], { r: 0.4, hom: 3.1, acc: 42, vmax: 38, splash: 1.7 + l * 0.12, life: 2.2, frag: l >= BLOOM_AT ? 2 : 0 }); } S.sfx('rocket'); } },
  frost: { name: 'First Frost', type: 'frost', stat: [3, 3, 4], blurb: 'Slows, then stops. Frozen targets take +50% damage and shatter over their neighbours.', rate: (l) => 0.17 - l * 0.006, cost: (l) => 1.3 + l * 0.4,
    fire(S, p, l) { const n = l < 2 ? 1 : l < 5 ? 3 : 5; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; S.shot('ice', p.x + o * 0.4, p.y + 1.5, U - o * 0.11, 40, [15, 12.5, 15, 17, 13.6, 15.2, 16.4][l - 1], { r: 0.42, cold: n > 1 ? 8 : 13, pierce: l > 2 ? 1 : 0 }); } if (l >= BLOOM_AT && p.n++ % 3 === 0) S.shot('ice', p.x, p.y + 1.9, U, 30, 32 + l * 4, { r: 1, cold: 26, pierce: 5, vs: 2.7 }); S.sfx('ice'); } },
  gamma: { name: 'Gamma Repeater', type: 'rad', stat: [5, 4, 3], blurb: 'What woke them up can put them down. Orbs irradiate everything near.', rate: (l) => 0.62 - l * 0.02, cost: (l) => 5.8 + l * 1.6,
    fire(S, p, l) { const n = l < 4 ? 1 : 2; for (let i = 0; i < n; i++) S.shot('gamma', p.x + (n > 1 ? (i - 0.5) * 2 : 0), p.y + 1.6, U + (n > 1 ? (0.5 - i) * 0.12 : 0), 15, 7 + l * 1.6, { r: 0.75, aura: 3.6 + l * 0.35, tick: 0.12, auraDmg: (S.lo.ribbon === 'gamma' ? 1.25 : 1) * (2.7 + l * 0.56) * (l < 4 ? 1.4 : l < BLOOM_AT ? 1.0 : 0.8) / (n > 1 ? 1.5 : 1), rad: 1, pierce: 99, ...(l >= BLOOM_AT ? { life: Math.max(0.7, (S.view.top * 0.62 - p.y) / 15), boomEnd: true, burst: 6, dmg2: (22 + l * 5) * (S._dm || 1), vs: 1.3 } : { life: 2.6 }) }); S.sfx('gamma'); } },
};
export const REAR = {
  tail: { name: 'Tail Gun', type: 'kinetic', blurb: 'A swivel mount. Follows whatever is nearest, on any side but dead ahead.', rate: () => 0.16, cost: (l) => 0.5 + l * 0.12, fire(S, p, l) { const n = Math.min(l, 3) + 1; let a = -U, bd = 15; for (const e of S.enemies) if (S.hittable(e)) { const dx = e.sx - p.x, dy = e.sy - p.y, d = Math.hypot(dx, dy); if (d < bd && !(dy > 0 && Math.abs(dx) < dy * 0.45)) { bd = d; a = Math.atan2(dy, dx); } } p.tailA = a; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; S.shot('brass', p.x + Math.cos(a) * 1.1 - Math.sin(a) * o * 0.4, p.y + Math.sin(a) * 1.1 + Math.cos(a) * o * 0.4, a + o * 0.09, 44, 4.2 + l * 1.15, { r: 0.35 }); } } },
  shears: { name: 'Side Shears', type: 'blade', blurb: 'Crescent blades, port and starboard, that swing round to the front. They cut shots out of the air on the way.', rate: (l) => 0.32 - l * 0.015, cost: (l) => 1.2 + l * 0.32, fire(S, p, l) { for (const s of [-1, 1]) for (let i = 0; i < (l > 2 ? 2 : 1); i++) S.shot('crescent', p.x + s, p.y + 0.2, (s > 0 ? 0 : Math.PI) + s * (l > 2 ? (i ? 0.32 : -0.06) : 0.12), 30, 11 + l * 2.9, { r: 0.75, pierce: 3 + l, cut: i ? 0 : 1, swing: 4.6 }); S.sfx('shear'); } },
  backburn: { name: 'Backburner', type: 'fire', blurb: 'Vents reactor heat aft. Makes you noticeably faster, and burns up what is chasing you.', rate: () => 0.05, cost: (l) => 0.12 + l * 0.05, fire(S, p, l) { S.shot('flame', p.x + S.r.range(-0.3, 0.3), p.y - 1.4, -U + S.r.range(-0.2, 0.2), 20, 3.4 + l * 1.2, { r: 0.6, grow: 4, life: 0.46 + l * 0.05, pierce: 99, burn: 3 + l, tick: 0.12, wilt: 1 }); } },
  slug: { name: 'Slug Pellets', type: 'kinetic', blurb: 'Drops proximity mines that crawl toward warmth.', rate: (l) => 0.75 - l * 0.05, cost: (l) => 2 + l * 0.4, fire(S, p, l) { S.shot('mine', p.x + S.r.range(-0.4, 0.4), p.y - 1.2, -U + S.r.range(-0.7, 0.7), 8, 30 + l * 11, { r: 0.7, hom: 3, vmax: 15, acc: 5, splash: 2.6 + l * 0.22, life: 5 }); } },
  duster: { name: 'Crop Duster', type: 'rad', blurb: 'Trails a herbicide cloud. Fly over them, not at them. Shots that drift into the cloud wilt.', rate: (l) => 0.16 - l * 0.006, cost: (l) => 0.4 + l * 0.1, fire(S, p, l) { for (const s of [-1, 1]) S.shot('dust', p.x + s * 1.3, p.y - 0.6, -U + S.r.range(-0.3, 0.3) + s * 0.25, 4, 3.6 + l * 1.1, { r: 0.9, grow: 2.1, life: 2.2 + l * 0.14, pierce: 99, tick: 0.2, rad: 1, wilt: 1 }); } },
  scythe: { name: 'Orbit Scythes', type: 'blade', blurb: 'Blades on a leash. Cuts plants and swats their bullets.', orbit: true, cost: (l) => 3.6 + l * 1.3, orbDef: (l) => ({ n: 1 + (l > 2) + (l > 4), R: 2.9 + l * 0.12, dmg: 5 + l * 1.5, spd: 3.6 + l * 0.2 }) },
};
export const SIDE = {
  gnat: { name: 'Gnat Drone', type: 'kinetic', blurb: 'A spare gun with opinions.', rate: () => 0.18, cost: (l) => 0.35 + l * 0.1, fire(S, d, l) { S.shot('sting', d.x, d.y + 0.6, U, 48, 4 + l * 1.7, { r: 0.35 }); } },
  wasp: { name: 'Wasp Pod', type: 'kinetic', blurb: 'Bursts of stinger missiles, reloads itself.', rate: (l) => 1.8 - l * 0.1, cost: (l) => 2.6 + l * 0.6, fire(S, d, l) { for (let i = 0; i < 1 + l; i++) S.shot('rocket', d.x, d.y, U + (i - l / 2) * 0.4, 13, 7 + l * 1.1, { r: 0.4, hom: 6, acc: 40, vmax: 36, splash: 1.5, life: 2.2 }); S.sfx('rocket'); } },
  firefly: { name: 'Firefly', type: 'fire', blurb: 'Lights up the nearest target with a hot little beam.', rate: () => 0.1, cost: (l) => 0.35 + l * 0.12, fire(S, d, l) { S.zap(d, 11 + l, 2.6 + l * 0.75); } },
  mole: { name: 'Mole Bomber', type: 'kinetic', blurb: 'Carpet-bombs ground targets. Triple damage to anything rooted.', rate: (l) => 0.6 - l * 0.04, cost: (l) => 1 + l * 0.25, fire(S, d, l) { S.shot('bomb', d.x, d.y + 1.5, U, 11, 9 + l * 3.2, { r: 0.6, groundOnly: true, splash: 2.4, life: 0.75, boomEnd: true, gmul: 3 }); } },
  ladybug: { name: 'Ladybird', type: 'blade', blurb: 'Snaps up the shot that was about to hit you, then needs a moment to chew.', rate: (l) => 2.3 - l * 0.2, cost: (l) => 0.7 + l * 0.12, fire(S, d, l) { return S.intercept(d, 4.2 + l * 0.35, l > 4 ? 2 : 1); } },
  scarecrow: { name: 'Scarecrow Decoy', type: 'kinetic', blurb: 'Two aimed shots in five go to him instead. He has never complained.', rate: () => 0.5, cost: () => 0.4, wide: 3.6, decoy: true, fire(S, d, l) { S.shot('tracer', d.x, d.y + 0.6, U, 44, 3 + l * 1.2, { r: 0.35 }); } },
  stag: { name: 'Stag Cannon', type: 'kinetic', blurb: 'Two seconds of silence, then an argument-ending slug.', rate: (l) => 1.9 - l * 0.09, cost: (l) => 3 + l * 0.7, fire(S, d, l) { S.shot('slug', d.x, d.y + 0.9, U, 52, 30 + l * 13, { r: 0.8, pierce: 2 + l }); S.sfx('slug'); } },
  honeybee: { name: 'Honeybee', blurb: 'A defector. Patches your hull while nobody is shooting at it, up to half.', rate: () => 1, cost: (l) => 0.6, fire(S, d, l) { return S.patch(0.5 + l * 0.25); } },
};
export const SPECIAL = {
  burn: { name: 'Controlled Burn', cd: 24, blurb: 'A wall of fire rolls up the field, erasing bullets.', use(S, p) { S.wave = { y: p.y, spd: 26, kind: 'fire', dmg: 120, hit: new Set() }; S.sfx('burnwave'); S.emit('special', { k: 'burn' }); } },
  blackout: { name: 'Blackout', cd: 24, blurb: 'EMP. Clears the air and stuns every plant for 2.5 s.', use(S, p) { S.clearBullets(true); for (const e of S.enemies) { e.stun = Math.max(e.stun || 0, e.boss ? 2 : 2.5); S.hurt(e, 40, 'shock'); } S.emit('special', { k: 'blackout' }); S.sfx('emp'); } },
  slow: { name: 'Slow Season', cd: 28, blurb: 'Everything but you runs at a third speed for 6 s.', use(S, p) { S.slowT = 6; S.emit('special', { k: 'slow' }); S.sfx('slowmo'); } },
  greenhouse: { name: 'Greenhouse', cd: 26, blurb: 'A dome for 4.5 s. Bullets that hit it go home.', use(S, p) { p.dome = 4.5; S.emit('special', { k: 'dome' }); S.sfx('dome'); } },
  plague: { name: 'Locust Plague', cd: 26, blurb: 'Thirty rockets, all at once, all annoyed.', use(S, p) { for (let i = 0; i < 30; i++) S.shot('rocket', p.x, p.y, (i / 30) * TAU, 13, 24 * S.st.dmg, { r: 0.45, hom: 7, acc: 38, vmax: 36, splash: 2, life: 3.4 }); S.emit('special', { k: 'plague' }); S.sfx('rocket'); } },
  winter: { name: 'Little Winter', cd: 34, blurb: 'Freezes the entire field solid for 4 s. Bring something sharp.', use(S, p) { S.clearBullets(true); for (const e of S.enemies) { e.frozen = Math.max(e.frozen || 0, e.boss ? 3 : 4); S.hurt(e, 30, 'frost'); } S.emit('special', { k: 'winter' }); S.sfx('winter'); } },
};
/**
 * Modifications: two per nose gun, unlocked at level 3. Both can be owned, one can be fitted.
 * `shot` rewrites each projectile as it leaves the barrel; `rate`/`cost` scale the gun; `beam` rewrites the beam.
 */
const twin = (S, k, p, a, spd, dmg, o) => { for (const s of [-1, 1]) S.shot(k, p.x + s * 0.8, p.y + 0.6, U - s * a, spd, dmg, { ...o }); };
export const MODS = {
  pulse:    { a: { name: 'Overbore', blurb: 'Slow, heavy bolts that punch through two targets.', rate: 1.5, shot: (o) => { o.dmg *= 1.75; o.pierce = 2; o.r *= 1.4; o.vs = 1.55; } }, b: { name: 'Crop Rows', blurb: 'Adds a pair of raking side streams.', cost: 1.35, extra: (S, p, l) => twin(S, 'pulse', p, 0.42, 44, 4 + l * 0.3, { r: 0.4 }) } },
  vulcan:   { a: { name: 'Depleted Rounds', blurb: 'Every bullet passes through its first target.', shot: (o) => { o.pierce = 2; o.dmg *= 0.92; o.tint = [0.5, 1, 0.35]; } }, b: { name: 'Lead Pollinators', blurb: 'Tracers bend toward the nearest plant. Nothing is wasted.', shot: (o) => { o.hom = 2.6; o.acc = 0; o.vmax = 54; o.dmg *= 0.97; o.tint = [1, 0.4, 0.75]; } } },
  rocksalt: { a: { name: 'Goose Choke', blurb: 'Tight pattern, twice the reach.', shot: (o) => { o.life *= 2.1; o.a = U + (o.a - U) * 0.42; } }, b: { name: 'Dragon\'s Breath', blurb: 'The salt is on fire. Counts as fire damage.', shot: (o) => { o.type = 'fire'; o.burn = 12; o.tint = [1, 0.36, 0.05]; } } },
  rockets:  { a: { name: 'Cluster Heads', blurb: 'Fat blasts for fat formations.', shot: (o) => { o.splash *= 1.8; o.dmg *= 0.88; o.vs = 1.25; } }, b: { name: 'Javelin', blurb: 'Half the rockets, no patience, terrible dents.', rate: 1.5, shot: (o) => { o.dmg *= 2; o.hom *= 0.5; o.vmax = 58; o.acc = 90; o.vs = 1.7; } } },
  saw:      { a: { name: 'Prodigal Blades', blurb: 'Two more ricochets, and they keep their edge.', cost: 1.2, shot: (o) => { o.bounce += 2; o.fall = 0.8; o.pierce += 5; o.life += 1.4; } }, b: { name: 'Widowmaker', blurb: 'One size of blade: too big. Fires slower.', rate: 1.6, shot: (o) => { o.r *= 1.7; o.dmg *= 1.6; o.vs = 1.7; } } },
  flame:    { a: { name: 'Blue Flame', blurb: 'Hot, narrow and long.', cost: 1.2, shot: (o) => { o.grow *= 0.35; o.dmg *= 1.7; o.life *= 1.45; o.a = U + (o.a - U) * 0.35; o.tint = [0.25, 0.5, 1]; } }, b: { name: 'Napalm', blurb: 'Sticks. Things keep burning long after you leave.', shot: (o) => { o.burn *= 4; o.dmg *= 0.65; o.grow *= 1.5; } } },
  arc:      { a: { name: 'Party Line', blurb: 'Four more jumps per bolt.', arc: { jumps: 4, dmg: 1 } }, b: { name: 'Stun Coil', blurb: 'What it touches forgets what it was doing.', cost: 1.15, arc: { stun: 0.4, dmg: 0.95 } } },
  frost:    { a: { name: 'Black Ice', blurb: 'Freezes in half the time.', shot: (o) => { o.cold *= 2.1; o.dmg *= 0.95; } }, b: { name: 'Hailstones', blurb: 'Big ice. Bruises first, chills second.', rate: 1.35, shot: (o) => { o.dmg *= 1.6; o.cold *= 0.6; o.r *= 1.4; o.vs = 1.6; } } },
  lance:    { a: { name: 'Heatwave', blurb: 'Twice the width, less bite.', beam: { w: 2.1, dps: 0.7, dry: 0.5 } }, b: { name: 'Burning Glass', blurb: 'A needle of noon. Drinks even more.', cost: 1.25, beam: { w: 0.65, dps: 1.45 } } },
  gamma:    { a: { name: 'Half-Life', blurb: 'Orbs crawl, and stay.', shot: (o) => { o.spd *= 0.5; o.life *= 1.9; } }, b: { name: 'Critical Mass', blurb: 'A wider, meaner glow.', cost: 1.35, shot: (o) => { o.aura *= 1.4; o.auraDmg *= 1.25; o.vs = 1.35; } } },
};
// Reactor strain, tuned in one place. Each level asks for less than it gives, so tuning a gun always pays.
export const DRAW = 1.24, SLOPE = 0.43; for (const T of [FRONT, REAR, SIDE]) for (const w of Object.values(T)) { const c = w.cost; w.cost = (l) => c(1 + (l - 1) * SLOPE) * DRAW; }
export const SLOTS = { front: FRONT, rear: REAR, left: SIDE, right: SIDE, special: SPECIAL };
