// Level scripts. yield n = wait n seconds; yield 'clear' = wait for airborne enemies; yield 'boss' = wait for the boss.
// `look` is consumed by the renderer only.
const T = (shape, o) => ({ shape, ...o });
export const WORLDS = [
  { id: 'w1', n: 1, name: 'The Vegetable Front', place: 'Nebraska', army: 'veg', lat: 41, lon: -99, col: '#e8b23a' },
  { id: 'w2', n: 2, name: 'The Canopy', place: 'Cascade Range', army: 'wood', lat: 47, lon: -121, col: '#d4702a' },
  { id: 'w3', n: 3, name: 'The Thorn Legion', place: 'Nevada Test Site', army: 'thorn', lat: 34, lon: -115, col: '#e59a5b' },
  { id: 'w4', n: 4, name: 'The Mire', place: 'Gulf of Mexico', army: 'wet', lat: 28, lon: -90, col: '#7fae3a' },
  { id: 'w5', n: 5, name: 'The Rot', place: 'New York', army: 'fungi', lat: 41, lon: -73, col: '#d26ad8' },
  { id: 'w6', n: 6, name: 'The Flower Court', place: 'Versailles', army: 'flower', lat: 48, lon: 2, col: '#ff8fb0' },
  { id: 'w7', n: 7, name: 'Garden No. 9', place: 'Harrow, Nebraska', army: 'root', lat: 39, lon: -103, col: '#9b6bff' },
];
export const LEVELS = [
/* ================= WORLD 1 ================= */
{ id: '1-1', world: 'w1', name: 'Breadbasket', next: ['1-2'], hp: 0.95, rate: 0.8, speed: 6, mus: 'veg', terrain: T('farm', { seed: 11, river: 4, water: -2.6 }), look: { biome: 'farm', time: 'dawn' },
  *script(L, S) {
    yield 1; L.say('tiller', 'You\'re over Nebraska, Captain. Radishes first. They always send radishes first.');
    yield 2; yield* L.stream('radish', 'S', 6); yield 1.6; yield* L.stream('radish', 'S', 6, { mir: true }); yield 1.6;
    L.g('crate', [-0.4, 0.5]); yield* L.stream('radish', 'sweep', 7); yield 1.4; L.vee('radish', 5, { x: 0.4 }); yield 2.6; L.hold('peapod', [-0.4], { time: 8 }); yield 1.5; yield* L.stream('radish', 'loop', 6); yield 2;
    L.say('al', 'Statistically, Captain, most vegetables do not shoot. We appear to be outside the sample.');
    L.beds([-0.55]); yield 1; yield* L.dives('carrot', 3, 0.7); yield 2.6; L.hold('peapod', [-0.45, 0.45], { time: 9 }); yield 3; yield* L.dives('carrot', 3, 0.5, { track: true }); yield 2.5;
    L.g('broccoli', [-0.6, 0.6]); L.gift('fert', 0.05); yield 2.5; yield* L.stream('radish', 'cross', 7); yield* L.stream('radish', 'cross', 7, { mir: true }); yield 1.6;
    L.hold('tomato', [-0.55, 0, 0.55], { stag: 1, time: 7 }); yield 5; yield* L.reprise('veg', 3, 0);  L.note('n1', -0.3); yield* L.stream('radish', 'zig', 9, { gap: 0.18 }); yield 2;
    L.beds([0.5], 'broccoli'); L.say('tiller', 'People in those beds. Break the frame and scoop up the balloon.'); yield 2.4; L.vee('carrot', 0); yield* L.dives('carrot', 5, 0.35); yield 3;
    L.g('silo', [-0.5, -0.3]); L.g('broccoli', [-0.42]); L.hold('peapod', [0.5, 0.1], { time: 8, stag: 1 }); yield 4; yield* L.stream('radish', 'U', 8, { both: true }); yield 2.6;
    L.secret('s1', 0.88, 'silo'); L.line('tomato', 4, { w: 0.6, spd: 4.5 }); yield 4.5; yield* L.behind('radish', 8); yield 2.5;
    L.hold('chili', [-0.2, 0.2], { time: 5 }); L.g('crate', [0.3]); yield 3; L.beds([-0.3]); yield* L.dives('carrot', 6, 0.3, { track: true }); yield 2;
    L.escort('onion', 'radish', 6); yield 6; L.hold('peapod', [-0.6, 0.6], { time: 7 }); yield 5; yield* L.stream('radish', 'spiral', 12, { gap: 0.16 }); yield* L.reprise('veg', 2, 3); yield 'clear'; yield 1;
  } },
{ id: '1-2', world: 'w1', name: 'Silo Road', next: ['1-3'], hp: 1.05, rate: 0.9, speed: 7, mus: 'veg', terrain: T('farm', { seed: 23, crater: 0.1 }), look: { biome: 'farm', time: 'golden' },
  *script(L, S) {
    yield 1.5; L.vee('radish', 7); yield 2; L.g('silo', [-0.55, -0.35, 0.4]); L.g('broccoli', [-0.45, 0.55]); yield 2; yield* L.stream('chili', 'sweep', 4, { gap: 0.5, spd: 12 }); yield 2;
    L.say('al', 'Silos contain grain dust. Grain dust is a fuel. This is not advice. It is a hint.'); L.g('silo', [0.2, 0.36]); L.g('cabbage', [0.28]); yield 3;
    yield* L.dives('carrot', 6, 0.3); yield 2; L.hold('tomato', [-0.7, -0.25, 0.25, 0.7], { stag: 1, time: 7 }); yield 5; L.beds([-0.5, 0.55], 'broccoli'); yield 1.5; yield* L.stream('radish', 'hook', 8, { both: true }); yield 3;
    L.hold('corn', [0], { time: 11 }); yield 3; yield* L.dives('carrot', 4, 0.6, { track: true }); yield 5; L.gift('repair', -0.1); yield* L.stream('chili', 'loop', 5, { gap: 0.35 }); yield 2.4;
    L.g('cabbage', [-0.4, 0.4]); L.g('silo', [0]); yield 2; L.hold('peapod', [-0.7, -0.35, 0.35, 0.7], { stag: 1, time: 8 }); yield 6.5; yield* L.behind('radish', 9, { path: 'riseC', both: true }); yield 3; yield* L.reprise('veg', 3, 2); 
    L.note('n2', 0.5); L.escort('onion', 'radish', 6, { x: -0.4 }); L.escort('onion', 'radish', 6, { x: 0.4 }); yield 7; L.beds([0.2]); yield* L.dives('carrot', 8, 0.22); yield 2.5; L.gift('fert', 0.3);
    L.hold('eggplant', [0], { time: 9, strafe: 0.5 }); yield 3; yield* L.stream('chili', 'cross', 4, { gap: 0.4 }); yield 5; yield* L.reprise('veg', 2, 5); yield 'clear';
    L.say('tiller', 'Something orange and very large on the road. Is that... is that a *face*?'); yield 1.5; L.boss('jack'); yield 'boss'; yield 1.5;
  } },
{ id: '1-3', world: 'w1', name: 'Cob\'s Parade', next: ['2-1', '3-1'], hp: 1.15, rate: 0.95, speed: 6.5, mus: 'veg2', terrain: T('farm', { seed: 37, crater: 0.32, ember: 1 }), look: { biome: 'farm', time: 'burning' },
  *script(L, S) {
    yield 1.2; L.say('cob', 'ATTEN-SHUN! Rows! I want ROWS! We were raised in rows!'); yield 1.5; L.line('radish', 9); yield 1.1; L.line('radish', 8, { w: 0.7 }); yield 1.1; L.line('radish', 9); yield 2.5; L.hold('peapod', [-0.6, -0.2, 0.2, 0.6], { time: 6 }); L.hold('peapod', [-0.6, -0.2, 0.2, 0.6], { time: 6 }); yield 6;
    L.g('cabbage', [-0.5, 0, 0.5]); yield 2; yield* L.stream('chili', 'S', 5, { both: true, gap: 0.4 }); yield 3; L.hold('corn', [-0.45, 0.45], { time: 9 }); yield 4; yield* L.dives('carrot', 6, 0.35, { track: true }); yield 4;
    L.beds([-0.6, 0.6], 'cabbage'); L.line('tomato', 5, { spd: 4 }); yield 4; yield* L.stream('radish', 'spiral', 14, { gap: 0.13 }); yield 2.5; L.gift('fert', -0.3); yield* L.reprise('veg', 3, 4);  L.note('n3', 0.3);
    L.hold('eggplant', [-0.5, 0.5], { time: 9, strafe: 0.3 }); yield 5; yield* L.behind('chili', 5, { gap: 0.4 }); yield 4; L.line('carrot', 0); yield* L.dives('carrot', 9, 0.18); yield 2.6;
    L.beds([0]); L.g('broccoli', [-0.3, 0.3, 0.6, -0.6]); L.escort('corn', 'radish', 8, { time: 9 }); yield 8; L.gift('repair', 0); yield* L.reprise('veg', 2, 7); yield 'clear'; L.say('cob', 'So YOU\'RE the harvest. I expected something with more blades.'); yield 2; L.boss('cob'); yield 'boss'; yield 2;
  } },
/* ================= WORLD 2 ================= */
{ id: '2-1', world: 'w2', name: 'Leaf Fall', next: ['2-2'], hp: 1.35, rate: 0.95, speed: 6.5, mus: 'wood', terrain: T('hills', { seed: 41, amp: 7, river: 4, water: -2.8 }), look: { biome: 'autumn', time: 'day' },
  *script(L, S) {
    yield 1.4; yield* L.rain('samara', 14, 0.17, { spd: 7, sway: 4 }); yield 1.6; L.say('sallow', 'The Canopy think slowly. What you are fighting now they decided last spring.'); L.hold('acorn', [-0.5, 0.5], { time: 7 }); yield 3.5;
    yield* L.stream('leafbat', 'S', 14, { gap: 0.1, spd: 15 }); yield 1.4; L.g('stump', [-0.5, 0.35]); yield* L.stream('leafbat', 'S', 14, { gap: 0.1, spd: 15, mir: true }); yield 2; L.hold('pinecone', [0], { time: 8 }); yield 5;
    L.beds([0.55], 'stump'); yield* L.rain('samara', 12, 0.2, { sway: 5 }); yield 1; L.hold('acorn', [-0.7, -0.25, 0.25, 0.7], { stag: 1, time: 7 }); yield 5.5; yield* L.logs([-0.5, 0.5, 0]); yield 2.4; yield* L.logs(['p', -0.7, 0.7]); yield 2;
    L.gift('fert', 0.4); L.hold('mistletoe', [0], { y: 0.7, time: 11 }); L.hold('acorn', [-0.35, 0.35], { time: 10 }); L.say('tiller', 'White berries is a medic. Medics first. It\'s not nice, but it\'s first.'); yield 6; yield* L.stream('leafbat', 'loop', 16, { gap: 0.09, spd: 16 }); yield 2; yield* L.reprise('wood', 3, 0); 
    L.note('n4', -0.5); L.g('spruce', [-0.6, 0.6]); L.beds([-0.2]); yield 2; L.hold('pinecone', [-0.5, 0.5], { time: 8, stag: 1 }); yield 5; yield* L.behind('leafbat', 14, { gap: 0.1, both: true, spd: 15 }); yield 3;
    yield* L.rain('samara', 26, 0.09, { spd: 10, sway: 5 }); yield 2; L.gift('repair', 0.1); L.hold('birch', [0], { time: 13, strafe: 0.4 }); yield 5; yield* L.stream('samara', 'sweep', 8, { both: true }); yield 6; L.beds([0.4]); L.g('stump', [0.1, 0.65]); yield* L.logs([-0.8, -0.4, 0, 0.4, 0.8], 0.28); yield* L.reprise('wood', 2, 3); yield 'clear'; yield 1;
  } },
{ id: '2-2', world: 'w2', name: 'Timberline', next: ['2-3'], hp: 1.5, rate: 1, speed: 11, mus: 'wood', terrain: T('hills', { seed: 53, amp: 12 }), look: { biome: 'snow', time: 'cold', weather: 'snow' },
  *script(L, S) {
    yield 1.4; L.say('al', 'Elevation nine thousand feet. Temperature: brisk. Falling timber: continuous.'); yield* L.logs([-0.6, 0.6], 0.5); yield 1; yield* L.logs(['p', 0], 0.4); yield 1.2; L.g('spruce', [-0.5, 0.5, 0]); yield 2; yield* L.stream('samara', 'zig', 10, { gap: 0.16 }); yield 1.6;
    yield* L.logs([-0.85, -0.45, 0, 0.45], 0.22); yield 1.4; L.hold('acorn', [-0.5, 0, 0.5], { stag: 1, time: 7 }); yield 4; yield* L.logs(['p', 'p', 'p'], 0.6); yield 1.4; L.beds([-0.5, 0.5], 'spruce'); yield 2.4; L.hold('pinecone', [-0.6, 0.6], { time: 8 }); L.hold('mistletoe', [0], { y: 0.72, time: 9 }); yield 6;
    L.gift('fert', 0); yield* L.stream('leafbat', 'cross', 16, { gap: 0.09, both: true, spd: 16 }); yield 2; L.wall(0.4); yield 1.7; L.wall(-0.4); yield 1.7; L.wall(0.1); yield 2.6; L.hold('birch', [-0.5, 0.5], { time: 11, strafe: 0.1 }); yield 5; yield* L.logs(['p', 0], 1); yield 5; yield* L.reprise('wood', 3, 2); 
    L.note('n5', 0.2); L.g('spruce', [-0.7, -0.25, 0.25, 0.7]); L.secret('s2', -0.85, 'spruce'); yield 2.6; yield* L.behind('samara', 12, { both: true, gap: 0.16 }); yield 2; yield* L.rain('acorn', 6, 0.6, { spd: 5, sway: 0 }); yield 2; L.gift('repair', -0.2); L.beds([0.1]);
    for (let i = 0; i < 4; i++) { L.wall([0.5, -0.1, -0.6, 0][i], { spd: 7, gapW: 3.4 }); yield 0.9; yield* L.logs([[0.5, -0.1, -0.6, 0][i]], 0.1); yield 1; } yield* L.reprise('wood', 2, 5); yield 'clear'; L.say('tiller', 'Big echo. Big, round, *scaly* echo.'); yield 1.4; L.boss('cone'); yield 'boss'; yield 1.5;
  } },
{ id: '2-3', world: 'w2', name: 'The Old Growth', next: ['4-1'], hp: 1.6, rate: 1, speed: 5.5, mus: 'wood2', terrain: T('hills', { seed: 67, amp: 5, river: 3, water: -2.6 }), look: { biome: 'forest', time: 'mist' },
  *script(L, S) {
    yield 1.6; L.say('oak', 'I heard... an engine... Was it Tuesday?... No matter. You are here now.'); yield 1; L.hold('mistletoe', [-0.5, 0.5], { y: 0.7, time: 12 }); L.hold('pinecone', [-0.3, 0.3], { time: 11 }); yield 6; yield* L.stream('leafbat', 'spiral', 22, { gap: 0.08, spd: 15 }); yield 3;
    L.g('stump', [-0.6, -0.2, 0.2, 0.6]); L.hold('acorn', [-0.6, 0.6], { time: 8 }); yield 4; yield* L.logs(['p', -0.5, 0.5], 0.4); yield 3; L.beds([-0.5], 'stump'); L.hold('birch', [0.4], { time: 10 }); yield 3; yield* L.dives('samara', 0); yield* L.rain('samara', 16, 0.13, { sway: 6 }); yield 3;
    L.gift('fert', -0.4); yield* L.behind('leafbat', 20, { path: 'riseC', both: true, gap: 0.09 }); yield 2; L.wall(0); yield 1.4; L.hold('pinecone', [-0.6, 0, 0.6], { stag: 1, time: 9 }); yield 7; yield* L.reprise('wood', 3, 4);  L.note('n6', 0.55); L.beds([0.45, -0.1], 'spruce'); yield 2;
    L.escort('birch', 'samara', 9, { time: 11, R: 4.4 }); L.hold('mistletoe', [-0.6], { y: 0.75, time: 11 }); yield 8; yield* L.logs([-0.8, 0.8, -0.5, 0.5, -0.2, 0.2], 0.24); yield 2.4; L.gift('repair', 0.2); yield* L.reprise('wood', 2, 7); yield 'clear'; L.say('oak', 'Hush now... the winter is long... and you are so... very... short.'); yield 2.4; L.boss('oak'); yield 'boss'; yield 2;
  } },
/* ================= WORLD 3 ================= */
{ id: '3-1', world: 'w3', name: 'High Noon', next: ['3-2'], hp: 1.35, rate: 0.95, speed: 7.5, mus: 'thorn', terrain: T('canyon', { seed: 71 }), look: { biome: 'canyon', time: 'noon' },
  *script(L, S) {
    yield 1.4; yield* L.stream('burr', 'S', 10, { gap: 0.15 }); yield 1.4; L.one('tumble', { x: -0.6 }); L.one('tumble', { x: 0.6 }); yield 2; L.g('cactus', [-0.4, 0.4]); L.say('cactus', 'Afternoon, stranger. We don\'t get many... animals.'); yield 2.6; L.hold('pear', [0], { time: 9 }); yield 5;
    yield* L.stream('burr', 'hook', 9, { both: true, gap: 0.17 }); yield 2; L.hold('yucca', [-0.65, 0.65], { y: 0.72, time: 10 }); L.say('al', 'Thin red line means a yucca is thinking about you.'); yield 5; for (let i = 0; i < 4; i++) { L.one('tumble', { x: (i - 1.5) * 0.5 }); yield 0.4; } yield 3;
    L.beds([-0.45], 'cactus'); L.gift('fert', 0.35); L.hold('barrel', [-0.4, 0, 0.4], { time: 9, strafe: 0.3 }); yield 5; yield* L.behind('burr', 12, { gap: 0.14 }); yield 2.6; L.hold('agave', [0], { time: 10 }); L.g('cactus', [-0.7, 0.7]); yield 6; yield* L.reprise('thorn', 3, 0); 
    L.note('n7', 0.1); L.hold('pear', [-0.5, 0.5], { time: 9, stag: 1 }); yield 6; yield* L.rain('burr', 24, 0.1, { spd: 11 }); yield 1.6; L.beds([0.5, 0], 'cactus'); L.hold('yucca', [-0.8, 0, 0.8], { y: 0.78, time: 9 }); yield 4; for (let i = 0; i < 5; i++) { L.one('tumble', { x: S.r.range(-0.8, 0.8) }); yield 0.5; } yield 3; L.gift('repair', -0.3);
    L.escort('aloe', 'burr', 8, { time: 12, R: 4 }); yield 6; yield* L.rain('barrel', 5, 0.7, { spd: 5, sway: 1 }); yield* L.reprise('thorn', 2, 3); yield 'clear'; yield 1;
  } },
{ id: '3-2', world: 'w3', name: 'Doom Town', next: ['3-3'], hp: 1.5, rate: 1, speed: 6.5, mus: 'thorn', terrain: T('flats', { seed: 83, ember: 0.8 }), look: { biome: 'salt', time: 'fallout', weather: 'ash' },
  *script(L, S) {
    yield 1.6; L.say('sallow', 'Yucca Flat. They built a little town here to see what we would do to it. Mannequins at the dinner table.'); L.g('reactorcask', [0.3]); yield 2; L.hold('barrel', [-0.6, -0.2, 0.2, 0.6], { stag: 1, time: 8, strafe: 0.2 }); yield 5; yield* L.stream('burr', 'zig', 12, { gap: 0.14 }); yield 2;
    L.g('cactus', [-0.6, -0.1, 0.5]); L.hold('yucca', [0], { y: 0.75, time: 9 }); yield 3.4; for (let i = 0; i < 4; i++) { L.one('tumble', { x: i % 2 ? 0.8 : -0.8 }); yield 0.7; } yield 2; L.hold('agave', [-0.5, 0.5], { time: 10 }); yield 6.5; L.beds([-0.3, 0.3], 'cactus'); L.g('reactorcask', [-0.65]); yield 2.4;
    yield* L.rain('barrel', 8, 0.5, { spd: 5.5, sway: 1.5 }); yield 3; L.gift('fert', 0.2); L.wall(-0.3); yield 1.6; L.wall(0.3); yield 1.6; L.wall(-0.1); yield 2.4; L.hold('pear', [-0.6, 0, 0.6], { stag: 1, time: 10 }); yield 7; yield* L.behind('burr', 14, { path: 'riseC', both: true, gap: 0.13 }); yield 2.6; yield* L.reprise('thorn', 3, 2); 
    L.note('n8', -0.45); L.hold('aloe', [0], { time: 12 }); L.hold('yucca', [-0.75, 0.75], { y: 0.78, time: 11 }); yield 8; L.g('reactorcask', [0.55, 0.7]); L.g('cactus', [0.3, 0.8]); L.beds([-0.5]); yield 2; yield* L.stream('burr', 'spiral', 16, { gap: 0.1 }); yield 2.4; L.gift('repair', 0.1); yield* L.reprise('thorn', 2, 5); yield 'clear'; L.say('al', 'That agave has been flowering for ninety-nine years and eleven months. I have a bad feeling about the date.'); yield 2; L.boss('century'); yield 'boss'; yield 1.5;
  } },
{ id: '3-3', world: 'w3', name: 'Spine Ridge', next: ['4-1'], hp: 1.6, rate: 1.05, speed: 9.5, mus: 'thorn2', terrain: T('dunes', { seed: 97 }), look: { biome: 'dunes', time: 'dust', weather: 'sand' },
  *script(L, S) {
    yield 1.4; L.say('tiller', 'Sandstorm. I\'ve got you on radar as a smudge. You\'re my favourite smudge.'); yield* L.rain('tumble', 7, 0.45, { move: 'bounce' }); yield 2.4; L.hold('yucca', [-0.7, -0.25, 0.25, 0.7], { y: 0.76, time: 9 }); yield 6; yield* L.stream('burr', 'boomer', 12, { gap: 0.14, both: true }); yield 2.2;
    L.g('cactus', [-0.6, 0, 0.6]); L.hold('agave', [0], { time: 9 }); yield 5; L.beds([0.5, -0.5], 'cactus'); yield* L.rain('barrel', 7, 0.45, { spd: 7, sway: 2 }); yield 3; L.gift('fert', -0.2); L.escort('pear', 'burr', 7, { x: -0.45, time: 10 }); L.escort('pear', 'burr', 7, { x: 0.45, time: 10 }); yield 8;
    yield* L.behind('tumble', 6, { path: 'rise', gap: 0.4, both: true }); yield 3; L.hold('aloe', [-0.5, 0.5], { time: 12, stag: 1 }); yield 5; yield* L.rain('tumble', 6, 0.5, { move: 'bounce' }); yield 5; yield* L.reprise('thorn', 3, 4);  L.note('n9', 0.4); L.beds([0.05]); L.hold('yucca', [-0.85, -0.5, 0.5, 0.85], { y: 0.8, time: 8 }); L.hold('barrel', [-0.2, 0.2], { time: 7, strafe: 0.5 }); yield 7;
    L.gift('repair', 0.15); yield* L.reprise('thorn', 2, 7); yield 'clear'; L.say('cactus', 'Nothin\' personal, Captain. I\'m just not a people person.'); yield 2.2; L.boss('sheriff'); yield 'boss'; yield 2;
  } },
/* ================= WORLD 4 ================= */
{ id: '4-1', world: 'w4', name: 'Bayou Teeth', next: ['4-2'], hp: 1.85, rate: 1, speed: 6, mus: 'wet', terrain: T('swamp', { seed: 101, water: -1.3 }), look: { biome: 'swamp', time: 'humid', weather: 'motes' },
  *script(L, S) {
    yield 1.5; yield* L.stream('midge', 'S', 14, { gap: 0.1, both: true }); yield 1.8; L.g('pitcher', [-0.4]); L.say('al', 'Green circles on the ground are where the acid will be. I recommend being elsewhere.'); yield 3; L.one('flytrap', { x: -0.6 }); L.one('flytrap', { x: 0.6 }); yield 4;
    L.hold('sundew', [0], { time: 10 }); yield 4; yield* L.dives('cattail', 6, 0.35, { track: true }); yield 2.4; L.g('lily', [-0.4, 0.4]); L.beds([0.1], 'pitcher'); yield 4; L.hold('sundew', [-0.5, 0.5], { time: 9 }); yield* L.stream('midge', 'loop', 16, { gap: 0.09 }); yield 4;
    L.gift('fert', 0.3); for (let i = 0; i < 4; i++) { L.one('flytrap', { x: (i - 1.5) * 0.5 }); yield 0.6; } yield 5; L.g('pitcher', [-0.6, 0, 0.6]); L.hold('lotus', [0], { time: 12 }); yield 7; yield* L.behind('cattail', 8, { path: 'riseC', both: true, gap: 0.25 }); yield 3; yield* L.reprise('wet', 3, 0);  L.note('n10', -0.2);
    L.beds([-0.5, 0.5], 'lily'); L.hold('urchin', [-0.6, -0.2, 0.2, 0.6], { stag: 1, time: 9, strafe: 0.15 }); yield 6; yield* L.dives('cattail', 10, 0.2); yield 2; L.gift('repair', 0); L.hold('lotus', [-0.5, 0.5], { time: 12, stag: 1 }); yield 4; for (let i = 0; i < 3; i++) { L.one('flytrap', { x: (i - 1) * 0.8 }); yield 0.8; } yield 6; yield* L.reprise('wet', 2, 3); yield 'clear'; yield 1;
  } },
{ id: '4-2', world: 'w4', name: 'The Sargasso', next: ['4-3'], hp: 2.0, rate: 1.05, speed: 8, mus: 'wet', terrain: T('ocean', { seed: 113, water: -3.2 }), look: { biome: 'ocean', time: 'storm', weather: 'rain' },
  *script(L, S) {
    yield 1.5; L.say('tiller', 'Open water. No roots. Oh, who am I kidding, there\'s *kelp*.'); yield* L.stream('kelp', 'S', 7, { gap: 0.2, spd: 11 }); yield 1.6; yield* L.stream('kelp', 'S', 7, { gap: 0.2, spd: 11, mir: true }); yield 2; L.line('urchin', 5, { spd: 5, w: 0.8, stag: 1 }); yield 3; L.g('lily', [-0.5, 0.5]); yield 2; yield* L.dives('cattail', 7, 0.3, { track: true }); yield 3;
    yield* L.stream('kelp', 'zig', 12, { gap: 0.16, spd: 13 }); yield 1; L.line('urchin', 6, { spd: 5.5, stag: 1 }); yield 1.8; L.line('urchin', 5, { spd: 5.5, w: 0.65 }); yield 3.4; L.hold('sundew', [-0.6, 0, 0.6], { stag: 1, time: 10 }); yield 7; L.beds([0.3], 'lily'); L.gift('fert', -0.3); yield* L.behind('kelp', 10, { path: 'riseC', both: true, gap: 0.2 }); yield 3.4;
    L.hold('lotus', [-0.45, 0.45], { time: 12 }); yield 3; yield* L.dives('cattail', 6, 0.5, { track: true }); yield 6; yield* L.reprise('wet', 3, 2);  L.note('n11', 0.4); L.beds([-0.4]); yield* L.stream('kelp', 'spiral', 18, { gap: 0.12 }); yield 2.4; L.wall(0.2, { type: 'urchin', spd: 5 }); yield 2.4; L.wall(-0.3, { type: 'urchin', spd: 5 }); yield 4;
    L.g('lily', [-0.6, 0, 0.6]); L.hold('sundew', [-0.3, 0.3], { time: 8 }); yield 6; L.gift('repair', 0.2); yield* L.reprise('wet', 2, 5); yield 'clear'; L.say('al', 'There is a warship ahead. It is... folding itself.'); yield 1.8; L.boss('lotusq'); yield 'boss'; yield 1.6;
  } },
{ id: '4-3', world: 'w4', name: 'Dinner Service', next: ['5-1', '6-1'], hp: 2.15, rate: 1.05, speed: 5.5, mus: 'wet2', terrain: T('swamp', { seed: 127, water: -1.1 }), look: { biome: 'swamp', time: 'night', weather: 'fireflies' },
  *script(L, S) {
    yield 1.4; L.say('madame', 'Bonsoir, Captain! Table for one? We shall begin with something *small*.'); yield 1.4; yield* L.stream('midge', 'cross', 18, { gap: 0.08, both: true, spd: 15 }); yield 1; yield* L.rain('midge', 24, 0.08, { spd: 11 }); yield 2; L.g('pitcher', [-0.5, 0.5]); yield 2.4;
    L.say('madame', 'The soup!'); L.g('pitcher', [-0.7, -0.25, 0.25, 0.7]); L.hold('sundew', [0], { time: 9 }); yield 4; L.g('pitcher', [0]); yield* L.stream('kelp', 'hook', 9, { both: true, gap: 0.2 }); yield 4; L.beds([-0.55, 0.55], 'pitcher'); L.gift('fert', 0); yield 2;
    L.say('madame', 'Fish course. I am told you are *technically* fish.'); yield* L.dives('cattail', 12, 0.22); yield 2; L.hold('urchin', [-0.7, -0.35, 0.35, 0.7], { time: 8 }); yield 5; yield* L.reprise('wet', 3, 4);  L.note('n12', -0.6); yield* L.behind('cattail', 9, { both: true, gap: 0.25 }); yield 3;
    L.say('madame', 'And the main. Do not play with it.'); for (let k = 0; k < 2; k++) { for (let i = 0; i < 4; i++) { L.one('flytrap', { x: (i - 1.5) * 0.52 }); yield 0.3; } yield 4; } L.hold('lotus', [-0.5, 0.5], { time: 12 }); L.beds([0.1]); yield 9; L.gift('repair', 0.3); yield* L.reprise('wet', 2, 7); yield 'clear'; L.say('madame', 'Dessert, Captain. It is *you*.'); yield 2; L.boss('madame'); yield 'boss'; yield 2;
  } },
/* ================= WORLD 5 ================= */
{ id: '5-1', world: 'w5', name: 'Downtown Compost', next: ['5-2'], hp: 2.3, rate: 1.05, speed: 6.5, mus: 'rot', terrain: T('city', { seed: 131 }), look: { biome: 'city', time: 'overcast', weather: 'spores' },
  *script(L, S) {
    yield 1.4; L.say('sallow', 'Strictly speaking, fungi are not plants.'); yield 1.2; L.say('tiller', 'Strictly speaking, Doc, they\'re *shooting* at her.'); yield* L.rain('sporeling', 18, 0.12, { spd: 8, sway: 3 }); yield 1.8; L.hold('parasol', [-0.5, 0.5], { time: 9 }); yield 4.4; yield* L.stream('zombie', 'sweep', 3, { gap: 0.6, spd: 15 }); yield 3;
    L.g('bracket', [-0.55, 0.55]); L.hold('puffball', [-0.6, -0.2, 0.2, 0.6], { stag: 1, time: 8, strafe: 0.2 }); yield 6; L.beds([0.2], 'bracket'); yield* L.stream('sporeling', 'spiral', 18, { gap: 0.1 }); yield 2; L.g('inkcap', [-0.4, 0.4]); L.hold('parasol', [0], { time: 9 }); yield 5; yield* L.behind('zombie', 4, { gap: 0.55, spd: 14 }); yield 3.4;
    L.gift('fert', 0.3); L.hold('morel', [-0.4, 0.4], { time: 11, strafe: 0.4 }); L.say('al', 'It is not gone, Captain. It is merely being rude.'); yield 8; yield* L.rain('puffball', 9, 0.4, { spd: 5, sway: 2 }); yield 2.4; yield* L.reprise('fungi', 3, 0);  L.note('n13', -0.3); L.g('bracket', [-0.7, 0, 0.7]); L.beds([-0.35, 0.5], 'inkcap'); yield 2; yield* L.stream('zombie', 'loop', 4, { gap: 0.5, both: true, spd: 14 }); yield 5;
    L.escort('stinkhorn', 'sporeling', 9, { time: 13, R: 4.2 }); yield 8; L.gift('repair', -0.1); L.hold('parasol', [-0.7, -0.25, 0.25, 0.7], { stag: 1, time: 9 }); yield 5; yield* L.dives('sporeling', 0); yield* L.reprise('fungi', 2, 3); yield 'clear'; yield 1;
  } },
{ id: '5-2', world: 'w5', name: 'The Family Business', next: ['5-3'], hp: 2.5, rate: 1.1, speed: 7.5, mus: 'rot', terrain: T('city', { seed: 139 }), look: { biome: 'city', time: 'neon', weather: 'spores' },
  *script(L, S) {
    yield 1.4; L.say('don', 'You\'re flyin\' through my neighbourhood, sweetheart. There\'s a toll.'); yield 1.4; L.hold('morel', [-0.6, 0, 0.6], { time: 10, strafe: 0.3 }); yield 7; yield* L.stream('zombie', 'cross', 4, { gap: 0.45, both: true, spd: 16 }); yield 3.4; L.g('bracket', [-0.6, -0.2, 0.2, 0.6]); yield 2.4; yield* L.rain('puffball', 8, 0.35, { spd: 6 }); yield 2.4;
    L.hold('stinkhorn', [0], { time: 11, strafe: 0.5 }); yield 6; L.beds([-0.5, 0.5], 'bracket'); yield* L.behind('sporeling', 20, { both: true, gap: 0.09, path: 'riseC' }); yield 2.6; L.gift('fert', -0.35); L.g('inkcap', [-0.55, 0, 0.55]); L.hold('parasol', [-0.4, 0.4], { time: 9 }); yield 7;
    yield* L.stream('zombie', 'U', 5, { gap: 0.4, both: true, spd: 15 }); yield 4; yield* L.reprise('fungi', 3, 2);  L.note('n14', 0.5); L.hold('morel', [-0.75, -0.25, 0.25, 0.75], { time: 11, stag: 1 }); yield 8; L.wall(0.35); yield 1.6; L.wall(-0.35); yield 1.6; yield* L.stream('sporeling', 'zig', 22, { gap: 0.08 }); L.beds([0]); yield 2.4;
    L.hold('stinkhorn', [-0.5, 0.5], { time: 12 }); yield 9; L.secret('s3', 0.9, 'inkcap'); L.gift('repair', 0.1); yield* L.reprise('fungi', 2, 5); yield 'clear'; L.say('tiller', 'That\'s a B-52. I *built* that B-52. What did they do to you, Mary...'); yield 2; L.boss('fort'); yield 'boss'; yield 1.6;
  } },
{ id: '5-3', world: 'w5', name: 'Shroom Cloud', next: ['7-1?'], hp: 2.6, rate: 1.1, speed: 6, mus: 'rot2', terrain: T('city', { seed: 149 }), look: { biome: 'city', time: 'toxic', weather: 'spores' },
  *script(L, S) {
    yield 1.4; yield* L.rain('puffball', 12, 0.28, { spd: 6, sway: 3 }); yield 2; L.hold('parasol', [-0.65, -0.22, 0.22, 0.65], { stag: 1, time: 9 }); yield 6; yield* L.stream('zombie', 'S', 5, { gap: 0.4, both: true, spd: 15 }); yield 4; L.g('inkcap', [-0.6, -0.2, 0.2, 0.6]); L.hold('morel', [0], { time: 9, strafe: 0.6 }); yield 6;
    L.beds([-0.45, 0.45], 'bracket'); L.gift('fert', 0.1); yield* L.behind('zombie', 6, { gap: 0.4, spd: 15, path: 'rise', both: true }); yield 4; L.hold('stinkhorn', [-0.55, 0.55], { time: 12 }); L.hold('parasol', [0], { time: 10 }); yield 10; yield* L.reprise('fungi', 3, 4);  L.note('n15', -0.5); yield* L.stream('sporeling', 'spiral', 26, { gap: 0.07, spd: 16 }); yield 2;
    L.hold('morel', [-0.7, -0.35, 0.35, 0.7], { time: 10 }); yield* L.rain('puffball', 8, 0.5, { spd: 5 }); yield 5; L.beds([0.2]); L.gift('repair', 0); yield* L.reprise('fungi', 2, 7); yield 'clear'; L.say('don', 'I respect the hustle. I do. Now I\'m gonna make you an offer you can\'t *inhale*.'); yield 2.2; L.boss('don'); yield 'boss'; yield 2;
  } },
/* ================= WORLD 6 ================= */
{ id: '6-1', world: 'w6', name: 'Parterre', next: ['6-2'], hp: 2.35, rate: 1.05, speed: 6.5, mus: 'flower', terrain: T('garden', { seed: 151, water: -1 }), look: { biome: 'garden', time: 'day', weather: 'petals' },
  *script(L, S) {
    yield 1.4; L.say('queen', 'An aeroplane. In *my* garden. During the *minuet*.'); yield* L.stream('daisy', 'U', 9, { both: true, gap: 0.16 }); yield 2; L.hold('dandelion', [-0.5, 0.5], { time: 9 }); yield 4; yield* L.stream('bee', 'hook', 6, { both: true, gap: 0.25 }); yield 3; L.g('tulip', [-0.5, 0.5]); yield 2; L.hold('rose', [0], { time: 11 }); yield 6;
    L.beds([-0.35, 0.35], 'topiary'); yield* L.stream('lavender', 'S', 7, { both: true, gap: 0.22 }); yield 3; L.hold('dandelion', [-0.7, -0.25, 0.25, 0.7], { stag: 1, time: 9 }); yield 6; L.gift('fert', 0); L.hold('sunflower', [0], { time: 12, strafe: 0 }); yield 4; yield* L.stream('daisy', 'cross', 10, { both: true, gap: 0.14 }); yield 6;
    L.say('al', 'The bees are being coerced, Captain. I can hear them. They are counting. It is very sad.'); yield* L.behind('bee', 8, { both: true, gap: 0.25 }); yield 4; yield* L.reprise('flower', 3, 0);  L.note('n16', 0.3); L.hold('rose', [-0.5, 0.5], { time: 12 }); yield 9; L.g('topiary', [-0.4, 0.4]); L.g('tulip', [0]); L.beds([-0.7, 0.7]); yield 3;
    L.hold('orchid', [0], { time: 12, strafe: 0.5 }); yield 5; yield* L.rain('daisy', 24, 0.09, { spd: 11, sway: 4 }); yield 5; L.gift('repair', -0.2); L.hold('sunflower', [-0.55, 0.55], { time: 12, strafe: 0 }); yield 11; yield* L.reprise('flower', 2, 3); yield 'clear'; yield 1;
  } },
{ id: '6-2', world: 'w6', name: 'Hall of Glass', next: ['6-3'], hp: 2.55, rate: 1.1, speed: 7.5, mus: 'flower', terrain: T('garden', { seed: 163, water: -1 }), look: { biome: 'glass', time: 'pink', weather: 'petals' },
  *script(L, S) {
    yield 1.4; L.hold('orchid', [-0.45, 0.45], { time: 10, strafe: 0.2 }); yield 7; yield* L.stream('lavender', 'zig', 12, { gap: 0.16 }); yield 2; L.g('tulip', [-0.6, 0, 0.6]); yield* L.stream('bee', 'loop', 8, { both: true, gap: 0.22, spd: 15 }); yield 3.4; L.hold('sunflower', [-0.6, 0.6], { time: 11, strafe: 0 }); L.hold('dandelion', [0], { time: 9 }); yield 9;
    L.beds([0], 'topiary'); L.gift('fert', 0.45); L.escort('rose', 'daisy', 7, { x: -0.45, time: 11, R: 4 }); L.escort('rose', 'daisy', 7, { x: 0.45, time: 11, R: 4 }); yield 9; yield* L.behind('lavender', 10, { both: true, gap: 0.18, path: 'riseC' }); yield 3; L.wall(0.3, { type: 'dandelion', spd: 4.5 }); yield 4; yield* L.reprise('flower', 3, 2); 
    L.note('n17', -0.4); L.hold('orchid', [-0.6, 0, 0.6], { stag: 1, time: 12 }); yield 10; L.g('topiary', [-0.6, 0.6]); L.beds([-0.3, 0.3], 'tulip'); yield* L.stream('daisy', 'spiral', 26, { gap: 0.08, spd: 16 }); yield 3; L.gift('repair', 0.1); yield* L.reprise('flower', 2, 5); yield 'clear'; L.say('queen', 'Chevalier. Remove the insect.'); yield 1.8; L.boss('noir'); yield 'boss'; yield 1.6;
  } },
{ id: '6-3', world: 'w6', name: 'The Sun Queen', next: ['7-1?'], hp: 2.65, rate: 1.1, speed: 5.5, mus: 'flower2', terrain: T('garden', { seed: 173, water: -1 }), look: { biome: 'garden', time: 'sunset', weather: 'petals' },
  *script(L, S) {
    yield 1.4; yield* L.stream('bee', 'S', 9, { both: true, gap: 0.2 }); yield 2; L.hold('sunflower', [0], { time: 12, strafe: 0 }); L.hold('rose', [-0.55, 0.55], { time: 12 }); yield 10; yield* L.stream('lavender', 'U', 10, { both: true, gap: 0.17 }); yield 3; L.g('topiary', [-0.5, 0.5]); L.g('tulip', [-0.2, 0.2]); L.beds([-0.7, 0.7]); L.hold('dandelion', [-0.5, 0, 0.5], { time: 9 }); yield 7;
    L.gift('fert', -0.15); L.hold('orchid', [-0.5, 0.5], { time: 12 }); yield 4; yield* L.behind('bee', 10, { both: true, gap: 0.2 }); yield 6; yield* L.reprise('flower', 3, 4);  L.note('n18', 0.55); yield* L.rain('daisy', 34, 0.07, { spd: 12, sway: 5 }); yield 2; L.hold('sunflower', [-0.65, 0.65], { time: 13, strafe: 0 }); L.hold('orchid', [0], { time: 12, strafe: 0.4 }); L.beds([0]); yield 12;
    L.gift('repair', 0); yield* L.reprise('flower', 2, 7); yield 'clear'; L.say('queen', 'You burned my fields, my forests and my chef. Very well. I shall receive you *myself*.'); yield 2.4; L.boss('queen'); yield 'boss'; yield 2;
  } },
/* ================= WORLD 7 ================= */
{ id: '7-1', world: 'w7', name: 'Ring Roads', next: ['7-2'], hp: 3.0, rate: 1.1, speed: 7, mus: 'root', terrain: T('rings', { seed: 181 }), look: { biome: 'rings', time: 'violet', weather: 'embers' },
  *script(L, S) {
    yield 1.5; L.say('mother', 'you have come a very long way to be planted.'); yield 1.5; yield* L.stream('rootling', 'S', 12, { both: true, gap: 0.14 }); yield 2; L.g('tendril', [-0.5, 0.5]); L.hold('corn', [0], { time: 9 }); yield 5; L.hold('mandrake', [0], { time: 10 }); yield 5; yield* L.dives('carrot', 10, 0.2, { track: true }); yield 2;
    L.beds([-0.6, -0.2, 0.2, 0.6], 'tendril'); L.say('sallow', 'Those beds are the first ones. Those people have been there since April of \'61.'); L.hold('graft', [0], { time: 12 }); yield 9; yield* L.behind('rootling', 16, { both: true, gap: 0.12, path: 'riseC' }); yield 3; L.gift('fert', 0.2); L.hold('pinecone', [-0.6, 0.6], { time: 9 }); L.hold('pear', [0], { time: 9 }); yield 7;
    yield* L.logs(['p', -0.6, 0.6, 'p'], 0.4); yield 2; yield* L.reprise('root', 3, 0);  L.note('n19', -0.25); L.hold('mandrake', [-0.5, 0.5], { time: 11, stag: 1 }); yield 8; yield* L.stream('zombie', 'U', 5, { both: true, gap: 0.35, spd: 16 }); yield 4; L.hold('seedship', [0], { time: 14 }); L.g('tendril', [-0.6, 0.6]); yield 11; L.beds([0.4, -0.4]); L.hold('orchid', [-0.5, 0.5], { time: 10 }); yield 8; L.gift('repair', 0); yield* L.reprise('root', 2, 3); yield 'clear'; L.say('tiller', 'Whatever that is, it\'s wearing chains. Human-sized chains.'); yield 1.8; L.boss('warden'); yield 'boss'; yield 1.6;
  } },
{ id: '7-2', world: 'w7', name: 'The Descent', next: ['7-3'], hp: 3.2, rate: 1.15, speed: 13, mus: 'root', terrain: T('roots', { seed: 191 }), look: { biome: 'roots', time: 'deep', weather: 'embers' },
  *script(L, S) {
    yield 1.4; L.say('al', 'Captain, there is something in my case I should tell you about. After. I will tell you after.'); L.wall(0.3, { spd: 9, gapW: 3.6 }); yield 1.4; L.wall(-0.2, { spd: 9, gapW: 3.6 }); yield 1.4; L.wall(-0.6, { spd: 9, gapW: 3.6 }); yield 2.4; yield* L.stream('rootling', 'zig', 18, { gap: 0.1, spd: 17 }); yield 2; L.g('tendril', [-0.6, 0, 0.6]); L.hold('mandrake', [0], { time: 9 }); yield 6;
    yield* L.dives('cattail', 8, 0.25, { track: true }); yield 2; L.hold('graft', [-0.5, 0.5], { time: 12 }); yield 9; L.beds([-0.4, 0.4], 'tendril'); L.gift('fert', 0); for (let i = 0; i < 5; i++) { const g = Math.sin(i * 1.9) * 0.65; L.wall(g, { spd: 10, gapW: 3.3 }); yield 1.25; } yield 1.4; yield* L.behind('rootling', 20, { both: true, gap: 0.1 }); yield 2.6;
    L.hold('stinkhorn', [0], { time: 11 }); L.hold('morel', [-0.6, 0.6], { time: 10 }); yield 9; yield* L.reprise('root', 3, 2);  L.note('n20', 0.3); L.hold('seedship', [-0.4, 0.4], { time: 13, stag: 1 }); yield 11; yield* L.rain('barrel', 8, 0.35, { spd: 8, sway: 2 }); yield 2; L.beds([0]); L.gift('repair', 0.1); L.hold('mandrake', [-0.6, 0.6], { time: 11 }); L.hold('graft', [0], { time: 12 }); yield 11;
    for (let i = 0; i < 6; i++) { L.wall(Math.cos(i * 2.3) * 0.6, { spd: 11, gapW: 3.3 }); yield 1.05; } yield* L.reprise('root', 2, 5); yield 'clear'; yield 1.2;
  } },
{ id: '7-3', world: 'w7', name: 'Mother', next: [], hp: 3.4, rate: 1.1, speed: 4, mus: 'mother', terrain: T('roots', { seed: 199 }), look: { biome: 'roots', time: 'heart', weather: 'embers' },
  *script(L, S) {
    yield 2; L.say('mother', 'little plane. little captain. little cutting. all my lost things, home by supper.'); yield 2; L.g('tendril', [-0.6, 0.6]); yield* L.stream('rootling', 'spiral', 20, { gap: 0.1 }); yield 3; L.hold('graft', [-0.45, 0.45], { time: 12 }); yield 9; L.gift('fert', 0); L.hold('mandrake', [0], { time: 10 }); L.g('tendril', [-0.4, 0.4]); yield 7; L.beds([0]); yield* L.behind('rootling', 16, { both: true, gap: 0.12 }); yield 3; L.hold('seedship', [0], { time: 12 }); yield 9; L.gift('repair', -0.1); L.gift('fert', 0.1); yield* L.reprise('root', 2, 7); yield 'clear';
    L.say('al', 'Captain. Whatever she says about me next, it is true. I would like to have told you first.'); yield 3; L.boss('mother'); yield 'boss'; yield 2.4;
  } },
/* ================= SECRETS ================= */
{ id: 's1', secret: true, world: 'w1', name: 'Zucchini Season', next: [], hp: 1.3, rate: 0.85, loot: 1.5, speed: 7, mus: 'veg', terrain: T('farm', { seed: 211 }), look: { biome: 'farm', time: 'noon' },
  *script(L, S) {
    yield 1.2; L.say('tiller', 'My neighbour planted *two*. Two zucchini plants, Captain. This is August.'); yield 1; for (const p of ['S', 'cross', 'loop', 'sweep']) { yield* L.stream('zucchini', p, 7, { gap: 0.2 }); yield 1.4; } L.g('crate', [-0.6, -0.3, 0, 0.3, 0.6]); L.line('zucchini', 8, { spd: 5 }); yield 3; L.vee('zucchini', 9); yield 4; L.gift('fert', 0); yield* L.behind('zucchini', 10, { both: true }); yield 4;
    L.say('al', 'I have run out of recipes.'); L.g('crate', [-0.5, 0.5]); yield* L.stream('zucchini', 'zig', 16, { gap: 0.14 }); yield 2; yield* L.stream('zucchini', 'spiral', 18, { gap: 0.12 }); yield 3; L.g('crate', [-0.7, -0.4, 0.4, 0.7]); yield* L.rain('zucchini', 20, 0.16, { spd: 7 }); yield 4; L.gift('repair', 0); yield* L.reprise('veg', 2, 9); yield 'clear'; L.boss('zucc'); yield 'boss'; yield 1.5;
  } },
{ id: 's2', secret: true, world: 'w2', name: 'Silent Night', next: [], hp: 1.65, rate: 0.95, loot: 1.5, speed: 6, mus: 'xmas', terrain: T('hills', { seed: 223, amp: 6, river: 4, water: -2.8 }), look: { biome: 'xmas', time: 'starry', weather: 'snow' },
  *script(L, S) {
    yield 1.5; L.say('al', 'The calendar insists on it, Captain. Season\'s greetings. Incoming.'); yield* L.rain('bauble', 10, 0.35, { spd: 5, sway: 2 }); yield 2; L.hold('xmas', [0], { time: 10 }); yield 6; yield* L.stream('sprout', 'S', 9, { both: true, gap: 0.2 }); yield 3; L.g('crate', [-0.5, 0, 0.5]); L.hold('xmas', [-0.5, 0.5], { time: 11 }); yield 8; L.gift('fert', 0.2); yield* L.stream('sprout', 'loop', 12, { gap: 0.15 }); yield 3;
    L.line('bauble', 7, { spd: 5, stag: 1 }); yield 3; L.beds([-0.4, 0.4]); yield* L.logs([-0.6, 0.6, 'p'], 0.4); yield 2.6; L.hold('xmas', [-0.65, 0, 0.65], { stag: 1, time: 12 }); yield 10; yield* L.behind('sprout', 14, { both: true, gap: 0.16 }); yield 4; L.g('crate', [-0.7, -0.35, 0.35, 0.7]); L.gift('repair', 0); yield* L.reprise('wood', 2, 9); yield 'clear'; L.boss('tannen'); yield 'boss'; yield 1.6;
  } },
{ id: 's3', secret: true, world: 'w5', name: 'Fruit Punch', next: [], hp: 2.6, rate: 1.05, loot: 1.6, speed: 7.5, mus: 'flower', terrain: T('ocean', { seed: 227, water: -3.8 }), look: { biome: 'tropic', time: 'day' },
  *script(L, S) {
    yield 1.4; L.say('pine', 'WE are not with THEM. We are FRUIT. We hate you for our OWN reasons.'); yield 1.4; yield* L.stream('banana', 'boomer', 8, { both: true, gap: 0.3, spd: 16 }); yield 3; L.hold('lemon', [-0.6, -0.2, 0.2, 0.6], { stag: 1, time: 9 }); yield 6; L.g('crate', [-0.3, 0.3]); L.hold('melon', [0], { time: 12 }); yield 8; yield* L.rain('banana', 14, 0.25, { spd: 8, sway: 6 }); yield 3; L.gift('fert', 0);
    L.hold('tomato', [-0.7, -0.35, 0.35, 0.7], { time: 7, hpX: 2 }); L.say('tiller', 'The tomatoes switched sides! They finally decided what they are!'); yield 5; L.hold('melon', [-0.5, 0.5], { time: 12 }); yield 9; yield* L.behind('lemon', 6, { both: true, gap: 0.5 }); yield 5; yield* L.stream('banana', 'zig', 16, { gap: 0.16 }); yield 3; L.gift('repair', 0.1); yield* L.reprise('fungi', 2, 9); yield 'clear'; L.boss('pine'); yield 'boss'; yield 1.6;
  } },
];
export const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
/** Campaign graph: which levels are open given a save. World 7 needs both the Rot and the Court cleared. */
export function isOpen(save, id) {
  const d = save.done; if (d[id]) return true; if (id === '1-1') return true; if (LEVEL[id].secret) return (save.secrets || []).includes(id);
  if (id === '4-1') return !!(d['2-3'] && d['3-3']); if (id === '7-1') return !!(d['5-3'] && d['6-3']); if (id === '2-1' || id === '3-1') return !!d['1-3']; if (id === '5-1' || id === '6-1') return !!d['4-3'];
  const [w, n] = id.split('-').map(Number); return !!d[`${w}-${n - 1}`];
}
