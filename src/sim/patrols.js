// Nobody leaves an army's sky empty. When the script takes a breath, a mixed patrol of whoever lives here wanders in.
const N = { gift: null };
export const PATROLS = {
  veg: [
    function* (L, x) { L.vee('radish', 7, { x, spd: 9, ...N }); L.hold('tomato', [x], { time: 6, ...N }); yield 0; },
    function* (L, x) { L.escort('peapod', 'radish', 6, { x, time: 6 }); yield 1; yield* L.dives('carrot', 3, 0.3, { track: true }); },
  ],
  wood: [
    function* (L, x) { L.escort('acorn', 'samara', 7, { x, time: 7 }); yield 0.8; yield* L.stream('leafbat', 'S', 12, { gap: 0.09, spd: 16, mir: x > 0 }); },
    function* (L, x) { L.vee('samara', 9, { x, spd: 7.5, sway: 1.5, ...N }); yield 0.7; L.hold('pinecone', [-x, x], { time: 7 }); yield 0.8; yield* L.pack(4, x > 0 ? 1 : -1); },
    function* (L, x) { L.hold('acorn', [-0.6, 0.6], { time: 6, stag: 1 }); yield 0.4; yield* L.stream('leafbat', 'loop', 14, { gap: 0.08, spd: 15, mir: x > 0 }); yield 0.3; yield* L.dives('samara', 6, 0.12); },
    function* (L, x) { L.line('leafbat', 9, { spd: 8, stag: 1, ...N }); yield 0.6; L.hold('birch', [x], { time: 8 }); yield 0.6; yield* L.pack(3, x > 0 ? -1 : 1); },
  ],
  thorn: [
    function* (L, x) { L.escort('pear', 'paddle', 5, { x, time: 7 }); yield 1; yield* L.leapers(4, 0.2); },
    function* (L, x) { L.hold('agave', [x], { time: 7 }); yield 0.6; yield* L.stream('burr', 'zig', 10, { gap: 0.11, spd: 14, mir: x > 0 }); yield* L.leapers(3, 0.2); },
    function* (L, x) { L.vee('burr', 7, { x, spd: 8, ...N }); yield 0.6; L.hold('yucca', [-0.75, 0.75], { time: 7 }); yield 0.5; yield* L.dives('paddle', 4, 0.2); },
  ],
  wet: [
    function* (L, x) { L.raft(6, 2); yield 0.8; L.hold('sundew', [x], { time: 7 }); yield 0.6; yield* L.stream('midge', 'S', 14, { gap: 0.08, spd: 15, mir: x > 0 }); },
    function* (L, x) { L.escort('lotus', 'midge', 9, { x, time: 9 }); yield 1; yield* L.dives('cattail', 4, 0.3, { track: true }); },
    function* (L, x) { L.vee('midge', 9, { x, spd: 8, sway: 1.4, ...N }); yield 0.5; L.one('flytrap', { x: -x }); yield 0.5; L.hold('urchin', [-0.6, 0.6], { time: 7, stag: 1 }); yield 0.7; yield* L.stream('kelp', 'S', 6, { gap: 0.2, mir: x < 0 }); },
    function* (L, x) { L.hold('sundew', [-0.55, 0.55], { time: 7, stag: 1 }); yield 0.7; yield* L.stream('midge', 'spiral', 16, { gap: 0.07, spd: 15 }); yield 0.4; yield* L.dives('cattail', 3, 0.35); },
  ],
  fungi: [
    function* (L, x) { L.escort('parasol', 'sporeling', 7, { x, time: 7 }); yield 1; yield* L.toss(4, 0.25); },
    function* (L, x) { L.vee('sporeling', 9, { x, spd: 8, sway: 1.3, ...N }); yield 0.5; L.hold('morel', [-x], { time: 7 }); yield 0.7; L.hold('puffball', [-0.65, 0.65], { time: 7, stag: 1 }); yield 0; },
    function* (L, x) { L.hold('puffball', [-0.6, 0, 0.6], { time: 6, stag: 1 }); yield 0.8; yield* L.stream('zombie', 'sweep', 3, { gap: 0.5, mir: x > 0 }); yield* L.stream('sporeling', 'zig', 10, { gap: 0.09, spd: 15 }); },
  ],
  flower: [
    function* (L, x) { L.escort('dandelion', 'bee', 7, { x, time: 7 }); yield 0.8; L.contra([-0.7, 0, 0.7]); yield 0; },
    function* (L, x) { L.vee('daisy', 7, { x, spd: 8, ...N }); yield 0.7; yield* L.stream('lavender', 'S', 5, { gap: 0.2, mir: x > 0 }); yield* L.stream('bee', 'loop', 9, { gap: 0.09, spd: 16 }); },
  ],
  root: [
    function* (L, x) { L.vee('rootling', 7, { x, spd: 9, ...N }); yield 0.7; L.hold('moonvine', [-x], { time: 7 }); yield 0; },
    function* (L, x) { L.escort('mandrake', 'rootling', 6, { x, time: 7 }); yield 1; yield* L.stream('rootling', 'zig', 8, { gap: 0.1, spd: 15, mir: x > 0 }); },
  ],
};
/** seconds between patrols, by world: the middle of the war has the most sky to fill */
export const BEAT = { 2: 6.5, 3: 9, 4: 6, 5: 8, 6: 11, 7: 13 };
