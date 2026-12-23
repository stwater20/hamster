// Keyboard, mouse, touch and gamepad all end up in the same small state object.
const MAP = { KeyE: 'E', Enter: 'E', KeyR: 'R', KeyQ: 'Q', KeyF: 'F' };
export const isTouch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

export class Input {
  constructor(canvas, game, ui) {
    this.g = game; this.ui = ui; const I = this.i = game.input; I.touch = isTouch; const down = this.down = new Set(), typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    addEventListener('keydown', (e) => {
      if (!ui.playing || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape') { ui.escape(); return; } if (ui.blocking && !game.photo.on) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) return; down.add(e.code); if (MAP[e.code]) I.keys.add(MAP[e.code]); if (e.code === 'Space') game.photo.on ? ui.snap() : game.jump(); if (e.code === 'KeyC') this.cute(); if (e.code === 'KeyR' && !game.opt?.some((o) => o.key === 'R')) this.cute(); if (e.code === 'KeyP') ui.photo(!game.photo.on); if (e.code === 'KeyJ' || e.code === 'Tab') ui.open('journal'); this.axes();
    });
    addEventListener('keyup', (e) => { down.delete(e.code); if (MAP[e.code]) I.keys.delete(MAP[e.code]); this.axes(); }); addEventListener('blur', () => this.clear());
    // pointer: mouse drags the camera; on touch the left half is a floating stick
    const P = this.p = new Map(); this.stick = null; const st = ui.el.stick, kn = st.firstElementChild;
    canvas.addEventListener('pointerdown', (e) => { if (!ui.playing) return; canvas.setPointerCapture?.(e.pointerId); const left = e.pointerType !== 'mouse' && e.clientX < innerWidth * .46 && !game.photo.on && !this.stick; P.set(e.pointerId, { x: e.clientX, y: e.clientY, left }); if (left) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; st.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; st.classList.add('on'); } this.pinch = 0; });
    canvas.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (p.left) { const s = this.stick, R = 52; let x = e.clientX - s.x, y = e.clientY - s.y; const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l; } kn.style.transform = `translate(${x}px,${y}px)`; I.x = x / R; I.y = -y / R; if (l < 7) I.x = I.y = 0; return; }
      const free = [...P.values()].filter((q) => !q.left); if (free.length > 1) { const d = Math.hypot(free[0].x - free[1].x, free[0].y - free[1].y); if (this.pinch) this.zoom(this.pinch / d); this.pinch = d; return; } const k = e.pointerType === 'mouse' ? 1 : 1.5; I.look[0] += dx * k; I.look[1] += dy * k;
    });
    const up = (e) => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); this.pinch = 0; if (p.left) { this.stick = null; st.classList.remove('on'); kn.style.transform = ''; I.x = I.y = 0; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { if (!ui.playing) return; e.preventDefault(); this.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0022)); }, { passive: false }); canvas.addEventListener('contextmenu', (e) => ui.playing && e.preventDefault());
  }
  cute() { const g = this.g; g.cute = g.cute % 3 + 1; g.idleT = 0; }
  zoom(f) { const g = this.g; if (g.photo.on) g.photo.fov = Math.min(60, Math.max(12, g.photo.fov * f)); else g.cam.dist = Math.min(95, Math.max(17, g.cam.dist * f)); }
  clear() { this.down.clear(); this.i.keys.clear(); this.i.x = this.i.y = 0; this.i.run = false; }
  axes() { const d = this.down, h = (...k) => (k.some((c) => d.has(c)) ? 1 : 0); this.i.x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'); this.i.y = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown'); this.i.run = !!h('ShiftLeft', 'ShiftRight'); }
  poll(dt) {
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.mapping === 'standard'); if (!p || !this.ui.playing) return; const I = this.i, dz = (v) => (Math.abs(v) < .16 ? 0 : v), b = (k) => p.buttons[k]?.pressed, was = this.pb || {}, now = {}, x = dz(p.axes[0]), y = -dz(p.axes[1]);
    if (x || y || this.padMove) { I.x = x; I.y = y; this.padMove = !!(x || y); } if (b(7) || this.padRun) { I.run = !!b(7); this.padRun = b(7); } I.look[0] += dz(p.axes[2]) * dt * 620; I.look[1] += dz(p.axes[3]) * dt * 420;
    for (const [k, key] of [[2, 'E'], [3, 'R'], [1, 'Q'], [4, 'F']]) { now[k] = b(k); if (now[k] && !was[k]) I.keys.add(key); if (!now[k] && was[k]) I.keys.delete(key); } now[0] = b(0); if (now[0] && !was[0]) this.g.jump(); now[9] = b(9); if (now[9] && !was[9]) this.ui.escape(); now[8] = b(8); if (now[8] && !was[8]) this.ui.open('journal'); now[12] = b(12); if (now[12] && !was[12]) this.cute(); this.pb = now;
  }
}
