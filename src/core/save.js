// Local save. One campaign, plus settings that outlive it.
import { KEY } from '../story/story.js';
import { newLoadout } from '../sim/upgrades.js';
const K = 'syv.save.1', KS = 'syv.set.1';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const RES_KEYS = ['scrap', 'resin', 'caps', 'silica', 'spore', 'uranium'];
export function newSave(diff = 'perennial') { return { v: 1, diff, lo: newLoadout(), res: Object.fromEntries(RES_KEYS.map((k) => [k, 0])), crew: 0, done: {}, best: {}, secrets: [], notes: [], seen: {}, logs: {}, time: 0, score: 0, livery: 'cream', ends: [], kit: null, kitFor: null }; }
export const load = () => { const s = get(K); return s && s.v === 1 && s.lo ? { ...newSave(s.diff), ...s } : null; };
export const store = (s) => put(K, s);
export const wipe = () => { try { localStorage.removeItem(K); } catch { /* private mode */ } };
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const settings = { music: 0.7, sfx: 0.8, shake: 1, flash: 1, quality: touch ? 'mid' : 'high', autoQ: true, autofire: true, sens: 1.25, hitbox: touch, text: 1, ...(get(KS) || {}) };
export const saveSettings = () => put(KS, settings);
/** Bank a finished sortie. A lost sortie brings home two fifths; a replay of a cleared level finds the field half picked over. */
export function bank(save, sim, won) {
  const st = sim.stats, id = sim.level.id, k = (won ? 1 : 0.4) * (save.done[id] ? 0.6 : 1), got = {}; for (const r of RES_KEYS) { const n = Math.floor((st.res[r] || 0) * k); if (n) { save.res[r] += n; got[r] = n; } }
  const b = (save.best[id] = save.best[id] || { crew: 0, score: 0, kill: 0, rank: null }); let crew = 0; if (won) { crew = Math.max(0, st.survivors - b.crew); b.crew = Math.max(b.crew, st.survivors); save.crew += crew; }
  const key = won && KEY[id]; let found = false; if (key && !save.notes.includes(key) && !st.notes.includes(key)) { st.notes.push(key); found = true; }
  const fresh = st.notes.filter((n) => !save.notes.includes(n)); save.notes.push(...fresh); const sec = st.secrets.filter((n) => !save.secrets.includes(n)); save.secrets.push(...sec); const ratio = st.spawned ? st.kills / st.spawned : 1; save.time += sim.t; const first = won && !save.done[id];
  if (won) { save.done[id] = 1; b.score = Math.max(b.score, st.score); b.kill = Math.max(b.kill, ratio); save.score = Object.values(save.best).reduce((a, c) => a + c.score, 0); } store(save); return { got, crew, fresh, sec, ratio, first, found };
}
