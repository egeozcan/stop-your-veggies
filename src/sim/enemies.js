// Enemy roster. hp is before level/difficulty scaling. `g` = guns, see fireGun() in sim.js.
// Enemy bullets: colour families are consistent so players can learn them.
export const BK = {
  pea:    { r: 0.36, dmg: 9,  c: 0x8dff3a, s: 0 }, juice:  { r: 0.36, dmg: 9,  c: 0xff4530, s: 0 }, kernel: { r: 0.36, dmg: 8,  c: 0xffd23a, s: 0 },
  popcorn:{ r: 0.6,  dmg: 11, c: 0xffc45a, s: 1 }, flame:  { r: 0.42, dmg: 10, c: 0xff8a1f, s: 0 }, needle: { r: 0.26, dmg: 9,  c: 0xeaff3c, s: 2 },
  spore:  { r: 0.42, dmg: 9,  c: 0xff4f9a, s: 3 }, acid:   { r: 0.45, dmg: 12, c: 0xc8ff20, s: 0 }, petal:  { r: 0.36, dmg: 9,  c: 0xff7ab8, s: 4 },
  seed:   { r: 0.3,  dmg: 9,  c: 0xff8a3a, s: 2 }, tracer: { r: 0.26, dmg: 8,  c: 0xff6ad8, s: 2 }, sap:    { r: 0.42, dmg: 8,  c: 0xff7a14, s: 0, sticky: 1 },
  star:   { r: 0.4,  dmg: 10, c: 0xff5c48, s: 5 }, void:   { r: 0.42, dmg: 11, c: 0xea8aff, s: 3 }, ice:    { r: 0.4,  dmg: 9,  c: 0xd08aff, s: 5 },
  big:    { r: 0.95, dmg: 18, c: 0xff5a3a, s: 1 }, chip:   { r: 0.32, dmg: 8,  c: 0xff9a3a, s: 2 },
};
/** How each army's shots fly. Vegetables shoot straight; nobody else does.
 *  wood: falls like a leaf. thorn: hangs a moment, then darts. wet: bubbles that swell. fungi: drifts to a stop and lingers.
 *  flower: curls. root: goes under, comes up somewhere closer. */
export const MANNER = {
  wood: { on: ['chip', 'seed', 'big'], set(b, S) { b.wv = (b.id % 2 ? 1 : -1) * 6; } },
  thorn: { on: ['needle', 'seed'], set(b) { b.dart = 0.42; b.vx *= 0.32; b.vy *= 0.32; } },
  wet: { on: ['acid', 'petal', 'ice', 'spore'], set(b) { b.grow = 0.42; b.bub = 1; b.vx *= 0.88; b.vy *= 0.88; } },
  fungi: { on: ['spore', 'void'], set(b, S) { b.sett = 0.95 + S.r() * 0.75; b.vx *= 1.12; b.vy *= 1.12; } },
  flower: { on: ['petal', 'star'], set(b, S) { b.curve = (Math.floor(S.t * 2.5) % 2 ? 1 : -1) * 0.4; } },
  root: { on: ['void', 'acid', 'petal'], set(b, S) { b.dig = 0.62 + (b.id % 3) * 0.06; } },
};
const E = {};
const add = (army, list) => { for (const [k, v] of Object.entries(list)) E[k] = { army, r: 1, score: 50, g: [], ...v }; };

add('veg', {
  combine:  { heavy: 1, hp: 1050, r: 2.5, score: 1200, drop: { scrap: 16, caps: 6, uranium: 0.5 }, g: [{ p: 'spray', n: 1, burst: 16, gap: 0.08, spread: 1.0, every: 5.4, first: 0.7, spd: 9.5, b: 'kernel' }, { p: 'aimed', n: 2, spread: 0.3, every: 2.7, first: 1.6, spd: 8, b: 'pea' }], name: 'Combine Harrowster' },
  beet:     { hp: 13, r: 0.95, score: 60, drop: { scrap: 0.7, caps: 0.3 }, move: 'skip', name: 'Skipping Beet' },
  radish:   { trait: 'scatter', hp: 7, r: 0.85, score: 30, drop: { scrap: 0.5 }, face: 'dir', name: 'Radish Interceptor' },
  carrot:   { hp: 14, r: 0.85, score: 60, drop: { scrap: 0.8 }, move: 'dive', face: 'dir', ram: 16, name: 'Carrot Missile' },
  peapod:   { habit: 'strafe', hp: 34, r: 1.25, score: 120, drop: { scrap: 1.6, caps: 0.5 }, g: [{ p: 'aimed', n: 1, burst: 5, gap: 0.11, every: 2.6, first: 0.9, spd: 11, b: 'pea' }], name: 'Pea Pod Gunship' },
  tomato:   { habit: 'advance', hp: 26, r: 1.2, score: 100, drop: { scrap: 1, caps: 0.8 }, g: [{ p: 'down', n: 1, every: 1.5, first: 0.6, spd: 7.5, b: 'juice' }], death: { p: 'ring', n: 9, spd: 6.5, b: 'juice' }, name: 'Tomato Bomber' },
  chili:    { hp: 18, r: 0.85, score: 110, drop: { caps: 1.5 }, face: 'dir', g: [{ p: 'face', n: 3, spread: 0.3, every: 1.5, first: 0.7, spd: 12, b: 'flame' }], trail: 'fire', name: 'Chili Strafer' },
  onion:    { habit: 'swing', hp: 72, r: 1.5, score: 220, drop: { scrap: 3, caps: 1 }, layers: 3, g: [{ p: 'aimed', n: 2, spread: 0.25, every: 1.9, first: 1, spd: 9, b: 'pea' }], name: 'Layered Onion' },
  corn:     { habit: 'stomp', hp: 110, r: 1.6, score: 300, drop: { scrap: 4, caps: 2 }, g: [{ p: 'spray', n: 1, burst: 14, gap: 0.07, spread: 1.1, every: 3, first: 1, spd: 11, b: 'kernel' }, { p: 'aimed', n: 1, every: 3, first: 2.5, spd: 6, b: 'popcorn', fuse: { t: 1.1, n: 8, k: 'kernel', spd: 7 } }], name: 'Corncob Rocketeer' },
  eggplant: { habit: 'plough', hp: 130, r: 1.8, score: 320, drop: { scrap: 5, caps: 1.5 }, g: [{ p: 'mine', every: 1.3, first: 0.5, spd: 3, b: 'void', fuse: { t: 1.7, n: 7, k: 'void', spd: 6.5 } }], name: 'Aubergine Heavy' },
  broccoli: { hp: 38, r: 1.35, score: 110, ground: true, drop: { scrap: 2 }, g: [{ p: 'aimed', n: 3, spread: 0.36, every: 2.2, first: 1, spd: 8.5, b: 'pea' }], name: 'Broccoli Flak' },
  cabbage:  { hp: 90, r: 1.6, score: 200, ground: true, drop: { scrap: 4, caps: 1 }, shutter: [1.7, 1.9], g: [{ p: 'ring', n: 12, every: 1.2, first: 0.3, spd: 7, b: 'pea', open: 1 }], name: 'Armoured Cabbage' },
  zuccling: { hp: 46, r: 1.3, score: 120, drop: { scrap: 2 }, g: [{ p: 'lead', n: 1, burst: 3, gap: 0.12, every: 2.2, first: 0.9, spd: 11, b: 'pea' }], name: 'Trimmed Zucchini' },
  zucchini: { hp: 30, r: 1.2, score: 90, drop: { scrap: 1.4 }, face: 'dir', g: [{ p: 'face', n: 1, burst: 3, gap: 0.1, every: 1.8, first: 0.6, spd: 12, b: 'pea' }], name: 'Zucchini' },
});
add('wood', {
  sawship:  { heavy: 1, hp: 820, r: 2.5, score: 1300, drop: { scrap: 14, resin: 10, uranium: 0.5 }, g: [{ p: 'lead', n: 1, burst: 3, gap: 0.3, every: 3.2, first: 1.2, spd: 8, b: 'big' }, { p: 'fan', n: 7, spread: 1.5, every: 2.6, first: 2, spd: 7.5, b: 'chip' }], name: 'Log Jam' },
  treefort: { heavy: 1, hp: 900, r: 2.6, score: 1500, drop: { scrap: 16, resin: 14, uranium: 0.6 }, g: [{ p: 'lob', n: 3, every: 2.9, first: 1.4, spread: 6, t: 1.3, rad: 2, dmg: 15, b: 'seed' }], name: 'Fort No Men' },
  sawblade: { hp: 34, r: 1.05, score: 90, drop: { scrap: 1 }, move: 'bounce', ram: 20, name: 'Loose Saw' },
  dogwood:  { hp: 15, r: 0.9, score: 70, drop: { scrap: 0.6, resin: 0.4 }, move: 'flank', face: 'dir', ram: 16, name: 'Dogwood Hound' },
  samara:   { trait: 'bomb', hp: 7, r: 0.8, score: 35, drop: { scrap: 0.4, resin: 0.25 }, spin: 9, name: 'Maple Samara' },
  leafbat:  { gait: 'flutter', hp: 4, r: 0.65, score: 20, drop: { resin: 0.18 }, face: 'dir', name: 'Leaf Swarm' },
  acorn:    { habit: 'bombrun', hp: 28, r: 1.05, score: 90, drop: { scrap: 1, resin: 0.7 }, g: [{ p: 'aimed', n: 1, every: 1.7, first: 0.8, spd: 9, b: 'seed' }, { p: 'mine', every: 2.8, first: 1.4, spd: 5, b: 'big', fuse: { t: 1.2, n: 8, k: 'chip', spd: 8 } }], name: 'Acorn Bomber' },
  pinecone: { habit: 'swing', hp: 62, r: 1.35, score: 200, drop: { scrap: 1.5, resin: 1.6 }, spin: 1.6, g: [{ p: 'spiral', n: 3, every: 0.17, first: 0.9, step: 0.24, spd: 7.2, b: 'chip' }], death: { p: 'ring', n: 14, spd: 9, b: 'chip' }, name: 'Pinecone Grenadier' },
  stump:    { hp: 60, r: 1.5, score: 150, ground: true, drop: { resin: 2, scrap: 1 }, g: [{ p: 'hem', burst: 6, gap: 0.15, every: 2.6, first: 1, spd: 11, spread: 0.3, b: 'seed', b2: 'sap' }], name: 'Stump Turret' },
  log:      { hp: 80, r: 1.4, score: 150, drop: { resin: 1.6, scrap: 1.4 }, move: 'ram', ram: 20, wide: 2.6, name: 'Battering Log' },
  mistletoe:{ habit: 'hide', hp: 44, r: 1.15, score: 240, drop: { resin: 1.8 }, heal: { r: 8, hps: 13 }, g: [], name: 'Mistletoe Medic' },
  spruce:   { hp: 48, r: 1.4, score: 140, ground: true, drop: { resin: 1.4, scrap: 1 }, g: [{ p: 'homing', n: 2, spread: 1.8, every: 3, first: 1.2, spd: 7, b: 'needle', hom: 1.5, homT: 1.6 }], name: 'Spruce Launcher' },
  birch:    { habit: 'stomp', hp: 150, r: 1.9, score: 380, drop: { resin: 4, scrap: 3 }, g: [{ p: 'helix', amp: 13, burst: 8, gap: 0.12, every: 2.6, first: 0.9, spd: 9, b: 'chip' }, { p: 'laser', every: 5, first: 2.6, warn: 0.9, dur: 0.7, w: 0.8, dmg: 20 }], name: 'Birch Artillery' },
});
add('thorn', {
  barricade: { hp: 400, r: 1.6, score: 300, drop: { scrap: 3, silica: 1 }, wallish: 1, ram: 20, name: 'Railroad Barricade' },
  nitro:    { hp: 9999, r: 1.35, score: 0, drop: {}, roll: true, ram: 16, name: 'Nitro' },
  ironhorse:{ heavy: 1, hp: 640, r: 2.4, score: 1400, face: 'dir', drop: { scrap: 14, silica: 10, uranium: 0.6 }, g: [{ p: 'aimed', n: 3, spread: 0.34, every: 1.9, first: 0.8, spd: 11, b: 'needle' }], name: 'The 4:15' },
  stage:    { heavy: 1, hp: 720, r: 2.4, score: 1600, face: 'dir', drop: { scrap: 16, silica: 14, uranium: 0.6 }, g: [{ p: 'aimed', n: 5, spread: 0.7, every: 2.1, first: 1.0, spd: 9.5, b: 'seed' }], name: 'The Overland Stage' },
  cholla:   { trait: 'stick', hp: 15, r: 0.9, score: 70, drop: { silica: 0.5, scrap: 0.4 }, move: 'leap', name: 'Jumping Cholla' },
  tumble:   { hp: 20, r: 1.15, score: 60, drop: { silica: 0.5, scrap: 0.5 }, move: 'bounce', roll: 1, name: 'Tumbleweed' },
  burr:     { gait: 'pounce', trait: 'stick', hp: 6, r: 0.7, score: 30, drop: { silica: 0.22 }, spin: 5, name: 'Burr' },
  cactus:   { hp: 55, r: 1.35, score: 130, ground: true, drop: { silica: 1.4, scrap: 1 }, g: [{ p: 'boomer', n: 5, spread: 0.3, every: 2.4, first: 0.9, spd: 14, b: 'needle' }], name: 'Cactus Emplacement' },
  barrel:   { habit: 'creep', hp: 48, r: 1.3, score: 150, drop: { silica: 1.6 }, inflate: { near: 5.2, t: 0.9 }, death: { p: 'ring', n: 18, spd: 9, b: 'needle' }, name: 'Barrel Cactus' },
  pear:     { habit: 'dash', hp: 80, r: 1.55, score: 240, drop: { silica: 2, scrap: 2 }, g: [{ p: 'lead', n: 2, spread: 0.14, burst: 3, gap: 0.2, every: 2.3, first: 0.8, spd: 10.5, b: 'needle' }], split: { type: 'paddle', n: 4 }, name: 'Prickly Pear Gunship' },
  paddle:   { hp: 9, r: 0.75, score: 40, drop: { silica: 0.3 }, spin: 6, move: 'chase', turn: 1.7, spd: 9, life: 5, name: 'Pear Paddle' },
  agave:    { habit: 'mirror', hp: 95, r: 1.6, score: 280, drop: { silica: 3, scrap: 2 }, g: [{ p: 'homing', n: 5, spread: 2.4, every: 3, first: 1, spd: 8, b: 'needle', hom: 1.9, homT: 1.3 }], name: 'Agave Launcher' },
  yucca:    { habit: 'peek', hp: 40, r: 1.2, score: 210, drop: { silica: 1.8 }, g: [{ p: 'laser', every: 3.2, first: 1.2, warn: 0.85, dur: 0.22, w: 0.45, dmg: 20, aim: 1 }], name: 'Yucca Sniper' },
  aloe:     { habit: 'hide', hp: 170, r: 1.8, score: 360, drop: { silica: 4, scrap: 3 }, heal: { r: 7, hps: 9 }, g: [{ p: 'spiral', n: 4, every: 0.2, first: 0.8, step: -0.2, spd: 6.8, b: 'acid' }], name: 'Aloe Matron' },
});
add('wet', {
  maw:      { hp: 9999, r: 2.2, score: 0, drop: {}, face: 'dir', ram: 17, name: 'The Youngest' },
  kelpsub:  { heavy: 1, habit: 'surface', hp: 760, r: 2.4, score: 1400, drop: { scrap: 14, spore: 6, silica: 6, uranium: 0.6 }, g: [{ p: 'mine', every: 2.6, first: 0.8, spd: 2.6, b: 'acid', fuse: { t: 1.5, n: 8, k: 'acid', spd: 6 } }, { p: 'aimed', n: 1, burst: 5, gap: 0.12, every: 2.3, first: 1.4, spd: 10, b: 'pea' }], name: 'Das Unterkraut' },
  duckweed: { hp: 13, r: 0.95, score: 55, drop: { spore: 0.25, silica: 0.2 }, move: 'raft', g: [{ p: 'down', n: 1, every: 5, first: 3, spd: 7, b: 'acid' }], name: 'Duckweed Raft' },
  nurse:    { hp: 95, r: 1.4, score: 260, drop: { spore: 2 }, spin: 0.6, g: [{ p: 'aimed', n: 1, every: 2.4, first: 1.6, spd: 7, b: 'acid' }], name: 'Water Lily Nurse' },
  midge:    { gait: 'dart', trait: 'leech', hp: 6, r: 0.6, score: 25, drop: { silica: 0.1, spore: 0.12 }, face: 'dir', name: 'Bladderwort Midge' },
  cattail:  { hp: 16, r: 0.8, score: 70, drop: { scrap: 0.7 }, move: 'dive', face: 'dir', ram: 18, trail: 'smoke', name: 'Cattail Torpedo' },
  flytrap:  { trait: 'stick', hp: 60, r: 1.35, score: 190, drop: { spore: 1.4, scrap: 1 }, move: 'chase', turn: 1.35, spd: 7.5, ram: 24, life: 9, face: 'dir', name: 'Flytrap Hunter' },
  pitcher:  { hp: 75, r: 1.45, score: 200, ground: true, drop: { spore: 1.4, scrap: 1.6 }, g: [{ p: 'lob', n: 3, every: 2.6, first: 0.7, spread: 5, t: 1.3, rad: 2.1, dmg: 17, b: 'acid' }], name: 'Pitcher Mortar' },
  sundew:   { habit: 'circle', hp: 70, r: 1.5, score: 220, drop: { spore: 1.8 }, spin: 0.7, g: [{ p: 'hang', n: 7, spread: 4.4, every: 3, first: 0.7, spd: 13, dash: 10, b: 'sap' }], name: 'Sundew' },
  lily:     { hp: 100, r: 1.8, score: 240, ground: true, water: true, drop: { spore: 1.6, silica: 1 }, g: [{ p: 'spawn', type: 'midge', n: 3, every: 2.7, first: 0.8 }], name: 'Lily Carrier' },
  lotus:    { habit: 'surface', hp: 190, r: 2, score: 420, drop: { spore: 3, silica: 2, scrap: 2 }, shutter: [1.4, 2.6], g: [{ p: 'ring', n: 16, every: 0.62, first: 0.2, spd: 6.4, b: 'petal', rot: 0.11, open: 1 }], name: 'War Lotus' },
  kelp:     { hp: 24, r: 0.95, score: 70, drop: { silica: 0.7 }, face: 'dir', g: [{ p: 'side', n: 1, every: 1.1, first: 0.5, spd: 7, b: 'acid' }], name: 'Kelp Eel' },
  urchin:   { habit: 'creep', hp: 45, r: 1.1, score: 130, drop: { silica: 1.4 }, spin: 1, death: { p: 'ring', n: 16, spd: 8, b: 'needle' }, name: 'Water Chestnut Mine' },
});
add('fungi', {
  hypha:    { hp: 8, r: 1.2, score: 30, drop: {}, wallish: 1, ram: 14, name: 'Connection' },
  mycheart: { hp: 330, r: 1.5, score: 700, drop: { spore: 2, scrap: 2 }, wallish: 1, ram: 18, name: 'Taproot of the Family' },
  capcopter:{ heavy: 1, hp: 700, r: 2.4, score: 1500, drop: { scrap: 14, spore: 12, uranium: 0.6 }, g: [{ p: 'aimed', n: 1, burst: 14, gap: 0.075, every: 3.1, first: 0.9, spd: 12.5, b: 'tracer' }, { p: 'fan', n: 6, spread: 2.2, every: 3.4, first: 2.2, spd: 6, b: 'spore' }], name: 'Made Man\'s Chopper' },
  houseband:{ heavy: 1, hp: 820, r: 2.6, score: 1700, drop: { scrap: 16, spore: 16, uranium: 0.6 }, g: [], name: 'Enoki Cokes & His Band' },
  earthstar:{ hp: 13, r: 0.95, score: 70, drop: { spore: 0.5, scrap: 0.3 }, move: 'toss', spin: 4, name: 'Earthstar' },
  sporeling:{ gait: 'bob', trait: 'haunt', hp: 7, r: 0.7, score: 30, drop: { spore: 0.25 }, name: 'Sporeling' },
  puffball: { habit: 'float', hp: 34, r: 1.25, score: 110, drop: { spore: 1.2 }, death: { p: 'cloud', n: 12, spd: 5, b: 'spore' }, name: 'Puffball' },
  parasol:  { habit: 'updraft', hp: 46, r: 1.45, score: 150, drop: { spore: 1.4, scrap: 0.6 }, g: [{ p: 'helix', burst: 9, gap: 0.12, every: 2.9, first: 1.2, spd: 8.5, b: 'spore' }], name: 'Parasol Trooper' },
  zombie:   { hp: 40, r: 1.25, score: 180, drop: { scrap: 2.6, spore: 0.6 }, face: 'dir', trail: 'smoke', g: [{ p: 'lead', n: 1, burst: 7, gap: 0.075, every: 2.2, first: 0.7, spd: 15, b: 'tracer' }], name: 'Cordyceps Sabre' },
  morel:    { habit: 'blink', hp: 64, r: 1.35, score: 260, drop: { spore: 2.2 }, cloak: [1.7, 1.7], g: [{ p: 'hang', n: 6, spread: 2.6, every: 1.9, first: 0.5, spd: 15, dash: 12, b: 'void', open: 1 }], name: 'Morel Assassin' },
  inkcap:   { hp: 85, r: 1.45, score: 240, ground: true, drop: { spore: 2, scrap: 1.4 }, g: [{ p: 'lob', n: 4, every: 2.4, first: 0.7, spread: 7, t: 1.4, rad: 2, dmg: 17, b: 'void' }], name: 'Ink Cap Battery' },
  bracket:  { hp: 60, r: 1.4, score: 160, ground: true, drop: { spore: 1.2, scrap: 1.8 }, g: [{ p: 'spray', n: 1, burst: 9, gap: 0.09, spread: 0.7, every: 2.5, first: 0.8, spd: 10, b: 'spore' }], name: 'Bracket Gun' },
  stinkhorn:{ habit: 'stalk', hp: 160, r: 1.7, score: 400, drop: { spore: 4, scrap: 3 }, g: [{ p: 'laser', every: 4.2, first: 1.4, warn: 0.9, dur: 1.2, w: 0.7, dmg: 18, sweep: 0.5 }, { p: 'spray', n: 2, burst: 7, gap: 0.12, spread: 2.2, every: 2.4, first: 0.8, spd: 7, b: 'spore' }], name: 'Stinkhorn Enforcer' },
});
add('flower', {
  bouquet:  { heavy: 1, hp: 1200, r: 2.6, score: 1600, drop: { scrap: 14, resin: 12, uranium: 0.6 }, g: [{ p: 'hedge', every: 4.2, first: 1.6, spd: 6.5, b: 'petal' }, { p: 'aimed', n: 3, spread: 0.36, burst: 2, gap: 0.2, every: 2.4, first: 0.8, spd: 9.5, b: 'star' }], name: 'The Hydrangeable' },
  clock:    { heavy: 1, hp: 1150, r: 2.7, score: 1800, drop: { scrap: 16, resin: 14, uranium: 0.6 }, g: [{ p: 'aimed', n: 3, spread: 0.4, every: 2.6, first: 1.2, spd: 8.5, b: 'star' }], name: 'The Floral Clock' },
  poppy:    { hp: 24, r: 1.05, score: 90, drop: { caps: 0.5, resin: 0.4 }, move: 'contra', g: [{ p: 'down', n: 1, every: 1.5, first: 0.8, spd: 7, b: 'petal' }], name: 'Contrary Poppy' },
  daisy:    { gait: 'waltz', trait: 'petal', hp: 9, r: 0.75, score: 35, drop: { resin: 0.12, caps: 0.12 }, spin: 5, name: 'Daisy Cutter' },
  bee:      { hp: 11, r: 0.75, score: 50, drop: { scrap: 0.8 }, face: 'dir', g: [{ p: 'face', n: 1, every: 1.5, first: 0.6, spd: 12, b: 'star' }], name: 'Press-ganged Bee' },
  rose:     { habit: 'duel', hp: 90, r: 1.35, score: 300, drop: { caps: 2, resin: 1.4 }, thorns: { n: 4, R: 2.3, hp: 12 }, g: [{ p: 'boomer', n: 7, spread: 0.24, every: 2.2, first: 0.9, spd: 15, b: 'petal' }], name: 'Rose Knight' },
  sunflower:{ habit: 'suncourse', hp: 130, r: 1.7, score: 380, drop: { resin: 2, silica: 2, scrap: 2 }, g: [{ p: 'laser', every: 3.8, first: 1.3, warn: 1, dur: 1.1, w: 1.0, dmg: 22, sweep: 0.35 }, { p: 'fan', n: 5, spread: 1.5, every: 1.9, first: 0.7, spd: 7.4, b: 'star' }], name: 'Sunflower Cannon' },
  dandelion:{ habit: 'float', hp: 30, r: 1.25, score: 120, drop: { silica: 0.8, spore: 0.4 }, death: { p: 'float', n: 11, spd: 4.4, b: 'star' }, g: [{ p: 'rand', n: 2, spread: 6.28, every: 1.3, first: 0.5, spd: 4.2, b: 'star' }], name: 'Dandelion Dropper' },
  tulip:    { hp: 80, r: 1.35, score: 200, ground: true, drop: { caps: 1.6, scrap: 1.6 }, shutter: [1.2, 1.7], g: [{ p: 'homing', n: 3, spread: 1, every: 0.9, first: 0.25, spd: 8, b: 'petal', hom: 1.7, homT: 1.4, open: 1 }], name: 'Tulip Silo' },
  orchid:   { habit: 'minuet', hp: 105, r: 1.5, score: 420, drop: { resin: 2, spore: 2 }, g: [{ p: 'spiral', n: 4, every: 0.13, burst: 9, gap: 0.09, first: 0.8, every2: 1.6, step: 0.13, spd: 7.6, b: 'petal' }], name: 'Orchid Duelist' },
  lavender: { hp: 26, r: 0.9, score: 80, drop: { resin: 0.6 }, face: 'dir', g: [{ p: 'side', n: 1, every: 0.8, first: 0.5, spd: 8, b: 'void' }], name: 'Lavender Lancer' },
  topiary:  { hp: 140, r: 1.7, score: 300, ground: true, drop: { resin: 2.4, scrap: 2.4 }, g: [{ p: 'hedge', every: 3.4, first: 0.9, spd: 7, b: 'pea' }, { p: 'lead', n: 1, burst: 3, gap: 0.12, every: 2, first: 1.6, spd: 12, b: 'seed' }], name: 'Topiary Guardian' },
});
add('root', {
  cradle:   { hp: 80, r: 1.6, score: 500, survivors: 1, drop: { scrap: 2, spore: 1 }, g: [{ p: 'aimed', n: 1, every: 2.6, first: 1.4, spd: 7, b: 'petal' }], name: 'The Cradle' },
  lullaby:  { hp: 95, r: 1.45, score: 420, drop: { spore: 2, resin: 1.4, uranium: 0.25 }, hush: { r: 7, T: 4 }, g: [{ p: 'ring', n: 11, every: 1.33, first: 0.5, spd: 6, b: 'petal', rot: 0.3 }], name: 'Lullaby' },
  hand:     { habit: 'grasp', hp: 150, r: 1.7, score: 480, ram: 20, drop: { scrap: 4, caps: 1.6, uranium: 0.3 }, name: 'Her Hand' },
  rootling: { gait: 'burrow', trait: 'regrow', hp: 10, r: 0.75, score: 40, drop: { scrap: 0.4, uranium: 0.03 }, face: 'dir', name: 'Rootling' },
  tendril:  { hp: 90, r: 1.4, score: 240, ground: true, drop: { resin: 1, spore: 1, uranium: 0.12 }, g: [{ p: 'hem', burst: 6, gap: 0.13, every: 2.3, first: 0.6, spd: 11, spread: 0.26, b: 'void' }], name: 'Grasping Tendril' },
  taproot:  { hp: 80, r: 1.4, score: 160, drop: { spore: 1.4, scrap: 1.6 }, move: 'ram', ram: 20, wide: 2.6, name: 'Loose Taproot' },
  mandrake: { habit: 'erupt', hp: 85, r: 1.3, score: 320, drop: { spore: 1.6, caps: 1.6, uranium: 0.2 }, g: [{ p: 'ring', n: 24, every: 2.8, first: 1.4, spd: 7.5, b: 'void', gapA: 0.9 }], scream: 1, name: 'Mandrake' },
  graft:    { habit: 'duel', hp: 170, r: 1.7, score: 460, drop: { scrap: 3, silica: 2, caps: 2, uranium: 0.35 }, g: [{ p: 'spiral', n: 3, every: 0.14, first: 0.8, step: 0.21, spd: 7.6, b: 'flame' }, { p: 'homing', n: 3, spread: 1.6, every: 3, first: 1.5, spd: 8, b: 'needle', hom: 1.7, homT: 1.4 }], name: 'Grafted Horror' },
  thresher: { habit: 'mow', hp: 230, r: 2.1, score: 560, drop: { scrap: 7, uranium: 0.4 }, shutter: [2.4, 2.2], g: [{ p: 'spray', n: 3, burst: 12, gap: 0.09, spread: 1.7, every: 4.6, first: 1, spd: 9.5, b: 'chip' }, { p: 'aimed', n: 3, spread: 0.4, every: 1.7, first: 0.4, spd: 10, b: 'juice', open: 1 }], name: 'Possessed Thresher' },
  moonvine: { habit: 'blink', cloak: [2.6, 1.3], hp: 95, r: 1.4, score: 380, drop: { spore: 2, silica: 1.6, uranium: 0.2 }, g: [{ p: 'ring', n: 16, every: 2.0, first: 0.7, spd: 6.4, b: 'star', rot: 0.2, open: 1 }, { p: 'homing', n: 2, spread: 1.2, every: 2.6, first: 1.2, spd: 7, b: 'petal', hom: 1.4, homT: 1.2, open: 1 }], name: 'Moonvine' },
  copycat:  { hp: 640, r: 1.7, score: 1500, drop: { scrap: 6, uranium: 1 }, move: 'copy', name: 'What She Thinks You Are' },
  mimic:    { mimic: 1, hp: 60, r: 1.35, score: 420, ram: 20, drop: { scrap: 5, spore: 1.5, uranium: 0.2 }, name: 'False Balloon' },
  worm:     { hp: 90, r: 1.35, score: 300, drop: { scrap: 3, uranium: 0.2 }, face: 'dir', g: [{ p: 'face', n: 3, spread: 0.6, every: 1.3, first: 0.6, spd: 10, b: 'acid' }], name: 'Taproot' },
  wormseg:  { hp: 42, r: 1.1, score: 90, drop: { scrap: 0.8 }, face: 'dir', g: [{ p: 'side', every: 3.2, first: 1.4, spd: 6.5, b: 'void' }], name: 'Taproot Segment' },
  seedship: { hp: 260, r: 2.2, score: 600, drop: { scrap: 6, resin: 3, uranium: 0.5 }, g: [{ p: 'spawn', type: 'rootling', n: 4, every: 3, first: 1 }, { p: 'fan', n: 9, spread: 1.8, every: 1.9, first: 0.8, spd: 8, b: 'seed' }], name: 'Seedship' },
});
// Structures: no army, they pay out.
add('veg', {
  bed:      { hp: 34, r: 1.7, score: 200, ground: true, struct: true, survivors: 1, drop: { scrap: 1 }, name: 'Human Bed' },
  crate:    { hp: 16, r: 1.1, score: 40, ground: true, struct: true, cache: 1, drop: { scrap: 4 }, name: 'Depot' },
  cell:     { hp: 70, r: 1.35, score: 400, survivors: 1, drop: { scrap: 2 }, wallish: true, name: 'Cell' },
  truck:    { hp: 100, r: 1.5, score: 260, ground: true, drop: { scrap: 7, caps: 1.5 }, boom: 1, g: [{ p: 'aimed', n: 1, every: 2.1, first: 1.4, spd: 8.5, b: 'pea' }], name: 'Silo Road Truck' },
  flaktruck: { hp: 140, r: 1.5, score: 380, ground: true, drop: { scrap: 9, caps: 2 }, boom: 1, g: [{ p: 'aimed', n: 3, spread: 0.5, burst: 3, gap: 0.2, every: 2.4, first: 1, spd: 9.5, b: 'pea' }], name: 'Flak Truck' },
  wagon:    { hp: 64, r: 1.5, score: 320, ground: true, survivors: 1, drop: { scrap: 4 }, name: 'Labour Wagon' },
  paywagon: { hp: 260, r: 1.9, score: 1500, ground: true, boom: 1, drop: { scrap: 46, caps: 12, uranium: 2 }, g: [{ p: 'ring', n: 12, every: 2.2, first: 1.2, spd: 7, b: 'pea' }, { p: 'aimed', n: 2, burst: 5, gap: 0.12, spread: 0.18, every: 2.8, first: 2, spd: 11, b: 'kernel' }], name: 'The Payroll' },
  stockade: { hp: 300, r: 2.1, score: 900, ground: true, struct: true, survivors: 3, drop: { resin: 6, scrap: 6 }, name: 'Stockade' },
  bunker:   { hp: 9999, r: 1.7, score: 0, ground: true, struct: true, name: 'Observation Bunker' },
  core:     { hp: 150, r: 2, score: 900, ground: true, struct: true, boom: 1, survivors: 1, drop: { scrap: 14 }, name: 'Hothouse' },
  silo:     { hp: 50, r: 1.6, score: 90, ground: true, struct: true, boom: 1, drop: { scrap: 5 }, name: 'Silo' },
  reactorcask: { hp: 60, r: 1.2, score: 200, ground: true, struct: true, boom: 1, drop: { uranium: 2 }, name: 'Buried Cask' },
  wall:     { hp: 45, r: 1.5, score: 40, drop: { scrap: 0.6 }, move: 'drift', wallish: 1, ram: 14, name: 'Bramble Wall' },
  xmas:     { habit: 'circle', hp: 95, r: 1.6, score: 300, drop: { resin: 2, silica: 2 }, g: [{ p: 'ring', n: 12, every: 1.6, first: 0.7, spd: 6.5, b: 'star', rot: 0.26 }, { p: 'aimed', n: 1, every: 1.3, first: 0.5, spd: 9, b: 'juice' }], name: 'Festive Fir' },
  bauble:   { hp: 14, r: 0.9, score: 60, drop: { silica: 0.5 }, spin: 1, death: { p: 'ring', n: 7, spd: 7, b: 'ice' }, name: 'Bauble Bomb' },
  sprout:   { hp: 12, r: 0.8, score: 50, drop: { scrap: 0.5, resin: 0.2 }, face: 'dir', g: [{ p: 'aimed', n: 1, every: 2.2, first: 0.9, spd: 9, b: 'pea' }], name: 'Brussels Sprout' },
});
add('fruit', {
  lemon:    { habit: 'dash', hp: 30, r: 1.1, score: 130, drop: { caps: 1.4 }, g: [{ p: 'rand', n: 3, spread: 1.6, every: 0.7, first: 0.6, spd: 8, b: 'acid' }], name: 'Bitter Lemon' },
  banana:   { hp: 20, r: 1, score: 110, drop: { silica: 1 }, spin: 7, name: 'Bananarang' },
  melon:    { habit: 'mirror', hp: 150, r: 1.9, score: 420, drop: { silica: 3, caps: 3, scrap: 3 }, g: [{ p: 'spray', n: 2, burst: 16, gap: 0.06, spread: 1.4, every: 3, first: 1, spd: 10, b: 'juice' }], death: { p: 'ring', n: 20, spd: 7, b: 'juice' }, name: 'Melon Mortar' },
  grapes:   { habit: 'strafe', hp: 95, r: 1.6, score: 300, drop: { silica: 2, caps: 2 }, g: [{ p: 'down', n: 3, spread: 0.5, burst: 2, gap: 0.3, every: 1.9, first: 0.7, spd: 8.5, b: 'void' }], split: { type: 'grape', n: 7 }, name: 'Grapes of Wrath' },
  grape:    { hp: 10, r: 0.6, score: 40, drop: { caps: 0.4 }, spin: 5, turn: 2.6, spd: 8, life: 7, name: 'Loose Grape' },
  cherry:   { hp: 16, r: 0.95, score: 90, drop: { caps: 0.8 }, trail: 'fire', death: { p: 'ring', n: 8, spd: 6.5, b: 'juice' }, name: 'Cherry Bombs' },
  grenadier:{ hp: 110, r: 1.5, score: 320, ground: true, drop: { silica: 2, scrap: 2 }, g: [{ p: 'lob', n: 3, every: 2.5, first: 0.6, spread: 6, t: 1.3, rad: 2.1, dmg: 16, b: 'seed' }], name: 'Pineapple Grenadier' },
});
export const ENEMIES = E;
export const RES = {
  scrap: { name: 'Scrap', c: '#c9d3da' }, resin: { name: 'Resin', c: '#ffab2e' }, caps: { name: 'Capsaicin', c: '#ff4a32' },
  silica: { name: 'Silica', c: '#66e0ff' }, spore: { name: 'Spores', c: '#ff6ad5' }, uranium: { name: 'Uranium', c: '#9bff3c' },
};
