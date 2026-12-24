// Local save. One campaign, plus settings that outlive it.
import { KEY } from '../story/story.js';
import { newLoadout } from '../sim/upgrades.js';
const K = 'syv.save.1', KS = 'syv.set.1';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const RES_KEYS = ['scrap', 'resin', 'caps', 'silica', 'spore', 'uranium'];
export function newSave(diff = 'perennial') { return { v: 1, diff, lo: newLoadout(), res: Object.fromEntries(RES_KEYS.map((k) => [k, 0])), crew: 0, done: {}, best: {}, secrets: [], notes: [], seen: {}, logs: {}, time: 0, score: 0, livery: 'cream', bred: {}, ends: [], kit: null, kitFor: null }; }
export const load = () => { const s = get(K); return s && s.v === 1 && s.lo ? { ...newSave(s.diff), ...s } : null; };
export const store = (s) => put(K, s);
export const wipe = () => { try { localStorage.removeItem(K); } catch { /* private mode */ } };
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const settings = { music: 0.7, sfx: 0.8, shake: 1, flash: 1, quality: touch ? 'mid' : 'high', autoQ: true, autofire: true, sens: 1.25, hitbox: touch, text: 1, ...(get(KS) || {}) };
export const saveSettings = () => put(KS, settings);
/** How well it was flown, out of a hundred: what you killed, what you let hit you, how long you kept a chain, and whether you had to come back for another go. Harder settings are worth a little more. */
const EDGE = { seedling: -8, perennial: 0, hardy: 5, invasive: 8, monoculture: 12 };
export function grade(sim, diff, falls = 0) {
  const st = sim.stats, u = (v) => Math.max(0, Math.min(1, v)), pool = sim.st.armorMax + sim.st.shieldMax, n = Math.max(1, st.spawned);
  const kill = Math.round(38 * u((st.kills / n - 0.45) / 0.5)), skin = Math.round(34 * u(1.12 - st.dmgTaken / (pool * 2.2))), chain = Math.round(16 * u(st.best / Math.min(150, n * 0.4))), clean = Math.max(0, 12 - 6 * (falls + (sim.resumed ? 1 : 0))), edge = EDGE[diff] || 0;
  return { kill, skin, chain, clean, edge, total: Math.max(0, kill + skin + chain + clean + edge) };
}
const BONUS = [[90, 0.3], [76, 0.15]];
/** the survivors of a sortie seed the next one: whatever did most of the killing stops working quite so well */
export function breed(save, by) { const top = Object.entries(by || {}).filter((a) => a[0] !== 'mould').sort((a, b) => b[1] - a[1])[0]?.[0]; if (!top) return null; const B = (save.bred = save.bred || {}); for (const k of Object.keys(B)) if (k !== top && --B[k] <= 0) delete B[k]; B[top] = Math.min(3, (B[top] || 0) + 1); return top; }
/** Bank a finished sortie. A lost sortie brings home three fifths; a replay of a cleared level finds the field half picked over. */
export function bank(save, sim, won) {
  const st = sim.stats, id = sim.level.id, falls = (save.falls ||= {})[id] || 0, G = grade(sim, save.diff, falls), plus = won ? (BONUS.find((b) => G.total >= b[0]) || [0, 0])[1] : 0, k = (won ? 1 + plus : 0.6) * (save.done[id] ? 0.6 : 1), got = {}; if (won) { delete save.falls[id]; breed(save, st.by); } else if (sim.over) save.falls[id] = falls + 1; for (const r of RES_KEYS) { const n = Math.floor((st.res[r] || 0) * k); if (n) { save.res[r] += n; got[r] = n; } }
  const b = (save.best[id] = save.best[id] || { crew: 0, score: 0, kill: 0, rank: null }); let crew = 0; if (won) { crew = Math.max(0, st.survivors - b.crew); b.crew = Math.max(b.crew, st.survivors); save.crew += crew; }
  const key = won && KEY[id]; let found = false; if (key && !save.notes.includes(key) && !st.notes.includes(key)) { st.notes.push(key); found = true; }
  const fresh = st.notes.filter((n) => !save.notes.includes(n)); save.notes.push(...fresh); const sec = st.secrets.filter((n) => !save.secrets.includes(n)); save.secrets.push(...sec); const ratio = st.spawned ? st.kills / st.spawned : 1; save.time += sim.t; const first = won && !save.done[id];
  if (won) { save.done[id] = 1; b.score = Math.max(b.score, st.score); b.kill = Math.max(b.kill, ratio); save.score = Object.values(save.best).reduce((a, c) => a + c.score, 0); } store(save); return { G, plus, got, crew, fresh, sec, ratio, first, found };
}
