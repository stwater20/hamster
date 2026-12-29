// Keyboard, mouse, touch and gamepad all end up in the same small state object.
// Camera looks along -Z at yaw zero. Positive stick X points to screen right.
export const movementYaw = (right, forward, yaw) => yaw + Math.atan2(right, -forward);
const MAP = { KeyE: 'E', Enter: 'E', KeyR: 'R', KeyQ: 'Q', KeyF: 'F' };
export const isTouch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

export class Input {
  constructor(canvas, game, ui) {
    this.g = game; this.ui = ui; const I = this.i = game.input; I.touch = isTouch; const down = this.down = new Set(), typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    addEventListener('keydown', (e) => {
      if (!ui.playing || ui.saves?.modal.open || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape') { ui.escape(); return; } if (game.film.on) { if (e.code === 'KeyM' && !e.repeat) game.film.stop(); else game.film.peek(); return; } if (ui.blocking && !game.photo.on) return; const onButton = e.target.closest?.('button,a') && (e.code === 'Space' || e.code === 'Enter'); if (onButton) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; down.add(e.code);
      if (e.code === 'KeyL' && !game.life) { ui.open('trail'); return; } if (e.code === 'KeyG') { ui.open('outfit'); return; } if (e.code === 'KeyH') { ui.open('badges'); return; } if (e.code === 'KeyM') { game.film.start(); return; } if (e.code === 'KeyP') { ui.photo(!game.photo.on); return; } if (e.code === 'KeyJ' || e.code === 'Tab') { ui.open('journal'); return; } if (e.code === 'Space' && game.photo.on) { ui.snap(); return; } if (game.life) { if (e.code === 'KeyT') ui.lf.auto(); return; }
      if (e.code === 'KeyT') game.auto.set(!game.auto.on); if (MAP[e.code]) { if (game.auto.on) game.auto.set(false); game.auto.goal && game.auto.stop(); I.keys.add(MAP[e.code]); } if (e.code === 'Space') game.jump(); if (e.code === 'KeyV') this.recentre(); if (e.code === 'KeyC') this.cute(); if (e.code === 'KeyR' && !game.opt?.some((o) => o.key === 'R')) this.cute(); this.axes();
    });
    addEventListener('keyup', (e) => { down.delete(e.code); if (MAP[e.code]) I.keys.delete(MAP[e.code]); this.axes(); }); addEventListener('blur', () => this.clear());
    // pointer: mouse drags the camera; on touch one half is a stick that follows the thumb. A short tap walks there.
    const P = this.p = new Map(); this.stick = null; const st = ui.el.stick, kn = st.lastElementChild; this.last = 0;
    const stickSide = (e) => { const f = e.clientX / innerWidth, s = game.S.set.lefty ? 1 - f : f; return s < .5 && e.clientY > innerHeight * .3; };
    canvas.addEventListener('pointerdown', (e) => {
      if (!ui.playing) return; canvas.setPointerCapture?.(e.pointerId); const touch = e.pointerType !== 'mouse', left = touch && !game.film.on && !game.life && !game.photo.on && !this.stick && stickSide(e); P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), left, far: 0 }); this.pinch = 0; ui.closeTools(); ui.lf.closeTools(); document.activeElement?.blur?.();
      if (left) this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, live: false };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (game.film.on && e.pointerType === 'mouse') game.film.peek(); const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.x0, p.y - p.y0));
      if (p.left) {
        const s = this.stick, R = ui.stickRadius || 54; let x = e.clientX - s.x, y = e.clientY - s.y; let l = Math.hypot(x, y); if (!s.live) { if (l < 6) return; s.live = true; st.classList.add('on'); }
        if (l > R * 1.55) { const k = 1 - R * 1.55 / l; s.x += x * k; s.y += y * k; x = e.clientX - s.x; y = e.clientY - s.y; l = R * 1.55; } st.style.transform = `translate(${s.x}px,${s.y}px)`; const m = Math.min(1, l / R); if (l > R) { x *= R / l; y *= R / l; } kn.style.transform = `translate(${x}px,${y}px)`;
        const run = l > R * (I.push ? .98 : 1.18); if (run !== !!I.push) { I.push = run; st.classList.toggle('run', run); ui.buzz(run ? 14 : 5); } const g = m < .14 ? 0 : Math.pow((m - .14) / .86, .8) / m; I.x = x / R * g; I.y = -y / R * g; return;
      }
      const free = [...P.values()].filter((q) => !q.left); if (free.length > 1) { const d = Math.hypot(free[0].x - free[1].x, free[0].y - free[1].y); if (this.pinch) this.zoom(this.pinch / d); this.pinch = d; p.far = 99; return; } if (p.far < 5) return; const k = e.pointerType === 'mouse' ? 1 : 1.45; I.look[0] += dx * k; I.look[1] += dy * k;
    });
    const up = (e) => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); this.pinch = 0; if (p.left) { this.stick = null; st.classList.remove('on', 'run'); st.style.transform = kn.style.transform = ''; I.x = I.y = 0; I.push = false; }
      const now = performance.now(); if (e.type !== 'pointerup' || p.far > 9 || now - p.t > 300 || e.button > 0 || game.photo.on) return; if (game.film.on) { game.film.peek(); return; } if (now - this.last < 320 && !p.left) { this.last = 0; if (!game.life) { game.auto.stop(); this.recentre(); } return; } this.last = now; game.tap(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { if (!ui.playing) return; e.preventDefault(); this.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0022)); }, { passive: false }); canvas.addEventListener('contextmenu', (e) => ui.playing && e.preventDefault());
    for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, (e) => ui.playing && e.preventDefault());
  }
  recentre() { const c = this.g.cam; c.re = 1; c.man = 0; }
  cute() { const g = this.g; g.cute = g.cute % 5 + 1; g.idleT = 0; }
  zoom(f) { const g = this.g; if (g.photo.on) g.photo.fov = Math.min(60, Math.max(12, g.photo.fov * f)); else if (g.life) g.life.zoom(f); else g.cam.dist = Math.min(95, Math.max(17, g.cam.dist * f)); }
  clear() {
    this.last = 0; this.down.clear(); this.i.keys.clear(); this.i.used?.clear();
    this.i.x = this.i.y = 0; this.i.run = this.i.push = false;
    this.i.look.fill(0); this.ui.el.pad.querySelectorAll('.dn').forEach(b => b.classList.remove('dn'));
    this.p.clear(); this.stick = null; this.pinch = 0;
    const pad = this.ui.el.stick;
    pad.classList.remove('on', 'run'); pad.style.transform = pad.lastElementChild.style.transform = '';
  }
  axes() { const d = this.down, h = (...k) => (k.some((c) => d.has(c)) ? 1 : 0); this.i.x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'); this.i.y = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown'); this.i.run = !!h('ShiftLeft', 'ShiftRight'); }
  poll(dt) {
    const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.mapping === 'standard'); if (!p || !this.ui.playing) return; const I = this.i, dz = (v) => (Math.abs(v) < .16 ? 0 : v), b = (k) => p.buttons[k]?.pressed, was = this.pb || {}, now = {}, x = dz(p.axes[0]), y = -dz(p.axes[1]);
    // Ignore held controls when returning from a panel or a film.
    if (this.g.film.on || this.ui.blocking || this.g.photo.on || this.g.life) {
      this.pb = p.buttons.map(button => button.pressed);
      if (b(9) && !was[9]) this.ui.escape();
      else if (!this.g.film.on && !this.ui.blocking && !this.g.photo.on) {
        I.look[0] += dz(p.axes[2]) * dt * 620;
        I.look[1] += dz(p.axes[3]) * dt * 420;
        if (b(8) && !was[8]) this.ui.open('journal');
        else if (b(5) && !was[5]) this.ui.lf.auto();
      }
      return;
    }
    if (x || y || this.padMove) { I.x = x; I.y = y; this.padMove = !!(x || y); } if (b(7) || this.padRun) { I.run = !!b(7); this.padRun = b(7); } I.look[0] += dz(p.axes[2]) * dt * 620; I.look[1] += dz(p.axes[3]) * dt * 420;
    for (const [k, key] of [[2, 'E'], [3, 'R'], [1, 'Q'], [4, 'F']]) { now[k] = b(k); if (now[k] && !was[k]) I.keys.add(key); if (!now[k] && was[k]) I.keys.delete(key); } const hit = (k, f) => { now[k] = b(k); if (now[k] && !was[k]) f(); }; hit(0, () => this.g.jump()); hit(9, () => this.ui.escape()); hit(8, () => this.ui.open('journal')); hit(12, () => this.cute()); hit(11, () => this.recentre()); hit(5, () => this.g.auto.set(!this.g.auto.on)); this.pb = now;
  }
}
