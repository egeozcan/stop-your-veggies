import { sfx } from '../core/audio.js';
/** tiny hyperscript: h('div.a.b', {onclick, attr}, ...children) */
export function h(tag, a, ...ch) {
  const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' '); if (a instanceof Node || typeof a === 'string' || typeof a === 'number' || Array.isArray(a)) { ch.unshift(a); a = null; }
  if (a) for (const [k, v] of Object.entries(a)) { if (v == null) continue; if (k.startsWith('aria-')) { e.setAttribute(k, String(v)); continue; } if (v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const [p, q] of Object.entries(v)) e.style.setProperty(p, q); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of ch.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); return e;
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** script text: *stress* becomes <em> */
export const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
export const btn = (label, fn, cls = '', a = {}) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', onclick: (e) => { e.stopPropagation(); sfx('ui'); fn(e); }, ...a }, label);
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
