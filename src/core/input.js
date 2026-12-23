// Keyboard, mouse, touch and gamepad folded into one intent per frame.
import { settings } from './save.js';
export class Input {
  constructor(el, stage) {
    this.k = new Set(); this.stage = stage; this.mode = 'key'; this.sp = false; this.ptr = null; this.touch = null; this.fireHeld = false; this.dx = 0; this.dy = 0; this.on = false; this.press = new Set();
    addEventListener('keydown', (e) => { if (e.repeat) return; if (this.on && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); this.k.add(e.code); this.press.add(e.code); if (/Arrow|Key[WASD]$/.test(e.code)) this.mode = 'key'; });
    addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.fireHeld = false; });
    el.addEventListener('pointerdown', (e) => { if (!this.on) return; if (e.pointerType === 'touch') { e.preventDefault(); if (this.touch) { this.sp = true; return; } this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.mode = 'touch'; } else { this.mode = 'mouse'; this.move(e); if (e.button === 2) this.sp = true; else this.fireHeld = true; } });
    addEventListener('pointermove', (e) => { if (!this.on) return; if (e.pointerType === 'touch') { const t = this.touch; if (!t || t.id !== e.pointerId) return; const k = this.unit() * settings.sens; this.dx += (e.clientX - t.x) * k; this.dy -= (e.clientY - t.y) * k; t.x = e.clientX; t.y = e.clientY; } else if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { this.mode = 'mouse'; this.move(e); } });
    const up = (e) => { if (e.pointerType === 'touch') { if (this.touch && this.touch.id === e.pointerId) this.touch = null; } else if (e.button !== 2) this.fireHeld = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  unit() { const v = this.stage; return (2 * v.D * Math.tan((v.cam.fov * Math.PI) / 360)) / innerHeight; }
  move(e) { this.mouse = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }; }
  reset() { this.ptr = null; this.touch = null; this.sp = false; this.dx = this.dy = 0; this.press.clear(); this.fireHeld = false; }
  /** one intent for the coming sim steps */
  read(S) {
    const k = this.k, h = (...c) => c.some((x) => k.has(x)), p = S.p, v = S.view; const o = { dx: 0, dy: 0, ptr: null, fire: settings.autofire, special: false, focus: false };
    o.dx = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA') ? 1 : 0); o.dy = (h('ArrowUp', 'KeyW') ? 1 : 0) - (h('ArrowDown', 'KeyS') ? 1 : 0); if (h('Space', 'KeyZ', 'KeyJ')) o.fire = true; if (this.press.has('KeyX') || this.press.has('KeyK') || this.press.has('KeyE')) o.special = true; if (h('ShiftLeft', 'ShiftRight')) o.focus = true;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null; if (gp) { const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, d = Math.hypot(ax, ay); const B = (i) => gp.buttons[i]?.pressed; if (d > 0.18) { const m = Math.min(1, (d - 0.18) / 0.72) / d; o.dx = ax * m; o.dy = -ay * m; this.mode = 'pad'; } if (B(12)) o.dy = 1; if (B(13)) o.dy = -1; if (B(14)) o.dx = -1; if (B(15)) o.dx = 1; if (B(0) || B(7)) o.fire = true; if (B(1) || B(2) || B(5)) { if (!this.gs) o.special = true; this.gs = true; } else this.gs = false; if (B(4) || B(6)) o.focus = true; if (B(9)) { if (!this.gp9) this.press.add('Escape'); this.gp9 = true; } else this.gp9 = false; }
    if (this.mode === 'mouse' && this.mouse && !o.dx && !o.dy) { const q = this.stage.unproject(this.mouse.x, this.mouse.y); o.ptr = { x: Math.max(-v.hw + 0.9, Math.min(v.hw - 0.9, q.x)), y: Math.max(v.bot + 1.4, Math.min(v.top - 2, q.y)) }; if (this.fireHeld) o.fire = true; }
    if (this.mode === 'touch') { this.ptr = this.ptr || { x: p.x, y: p.y }; if (!this.touch) { this.ptr.x = p.x; this.ptr.y = p.y; } this.ptr.x = Math.max(-v.hw + 0.9, Math.min(v.hw - 0.9, this.ptr.x + this.dx)); this.ptr.y = Math.max(v.bot + 1.4, Math.min(v.top - 2, this.ptr.y + this.dy)); if (this.touch) o.ptr = { ...this.ptr }; o.fire = o.fire || !!this.touch; }
    if (this.sp) o.special = true; this.sp = false; this.dx = this.dy = 0; return o;
  }
  esc() { const r = this.press.has('Escape') || this.press.has('KeyP'); return r; }
  end() { this.press.clear(); }
}
