// Tanji's own will: walks to places, plays the story when asked, and lives a whole life in raise mode.
import { v3, clamp, wrapAngle } from './gfx.js';
import { SPOT, CAGE } from './world.js';
import { Nav } from './nav.js';
import { t } from './i18n.js';

const DOES = { drink: 'drink', eat: 'eat', stuff: 'stuff', stash: 'spit', home: 'spit', home4: 'spit', home7: 'spit', sleep: 'sleep', wheel: 'wheel', sand: 'sand', enter: 'enter', robot: 'robot', all: 'all', give: 'give', corn: 'corn' };
/** Where to stand for each thing, so the right prompt shows up. */
const STAND = { drink: v3(-66, 26, -131), sand: v3(-57, 25, -94), wheel: v3(-134, 27, -121), nest: v3(-96, 24, -130), give: v3(131, 46, 78) };

export class Auto {
  constructor(game) { this.g = game; this.nav = new Nav(game.P, (x, z, y) => (y < 1 && !(Math.abs(x + 25) < 75 && Math.abs(z) < 48) ? .6 : 0)); this.on = false; this.goal = null; this.path = null; this.held = null; this.wait = 0; this.hold = 0; this.lost = 0; this.after = null; }
  set(v) { if (this.on === v) return; if (v && this.g.trail.active) this.g.trail.track(null); this.on = v; this.stop(); this.g.ui.say(t(v ? 'autoOn' : 'autoOff'), 3); this.g.ui.autoState(); }
  stop() { this.goal = this.path = this.after = null; this.nav.job = null; this.hold = 0; this.press(null); this.g.steer = null; this.g.input.x = this.wheeling ? 0 : this.g.input.x; this.wheeling = false; this.lost = 0; this.roam = null; }
  press(k) { if (this.held === k) return; const K = this.g.input.keys; if (this.held) K.delete(this.held); if (k) K.add(k); this.held = k; }
  /** Walk to a point; after(game) runs on arrival. */
  go(p, { tol = 4, run = false, after = null, tap = false } = {}) { this.press(null); this.goal = { p: p.clone(), tol, run, tap }; this.after = after; this.path = null; this.nav.start(this.g.pos, p, tol, tap); this.lost = 0; }
  arrived(p, tol) { const q = this.g.pos; return Math.hypot(p.x - q.x, p.z - q.z) < tol && Math.abs(p.y - q.y) < 9; }

  /** Runs before movement each frame. */
  step(dt) {
    const g = this.g, I = g.input;
    // Blur and rotation clear physical controls, including simulated holds.
    if (this.held) I.keys.add(this.held);
    g.steer = null; if (!g.life && !this.wheeling && Math.hypot(I.x, I.y) > .25) { if (this.on) this.set(false); else if (this.goal) this.stop(); return; } if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0 || !this.held) { this.hold = 0; this.press(null); } return; } if (this.wait > 0) { this.wait -= dt; if (!this.goal) return; }
    if (this.goal) this.walk(dt); else if (g.life) g.life.think(dt, this); else if (this.on) this.story(dt);
  }
  walk(dt) {
    const g = this.g, G = this.goal, p = g.pos; if (!g.grounded && !this.path) return;
    if (!this.path) { const r = this.nav.think(); if (r === undefined) return; if (!r) { this.fail(); return; } this.path = r; this.i = 1; this.seg = 0; this.best = 1e9; if (r.length < 2) { this.finish(); return; } }
    if (this.arrived(G.p, G.tol) || this.i >= this.path.length) { this.finish(); return; }
    const n = this.path[this.i], dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), last = this.i === this.path.length - 1; if (d < (n.up || last ? 1.8 : 2.8) && (!n.up || p.y > n.y - 1.5)) { this.i++; this.seg = 0; this.best = 1e9; return; }
    if (d < this.best - .25) { this.best = d; this.seg = 0; } else this.seg += dt;
    if (n.gap && g.grounded) { if (Math.abs(wrapAngle(Math.atan2(dx, dz) - g.face)) < .25) g.jump(); else { g.steer = { x: dx, z: dz, slow: true, turn: true }; return; } } else if (n.up && g.grounded && p.y < n.y - 2.4 && d < 6.5) { if (Math.abs(wrapAngle(Math.atan2(dx, dz) - g.face)) < .5) g.jump(); } else if (this.seg > .7 && g.grounded && p.y > -1) g.jump();
    if (this.seg > 1.5) { if (++this.lost > 4) { this.fail(); return; } this.path = null; this.nav.start(p, G.p, G.tol, G.tap); return; }
    const home = p.y > 8 && p.x < CAGE.x1; g.steer = { x: dx, z: dz, run: G.run && (home && !g.film.on || g.mat === 'rug') && d > 3, m: g.film.on && home ? .72 : 0 };
  }
  finish() { const f = this.after, G = this.goal; this.goal = this.path = this.after = null; this.lost = 0; if (f) f(this.g); else if (G?.tap) this.use(); }
  fail() { const G = this.goal; this.goal = this.path = this.after = null; this.g.input.tapFx = 0; if (this.g.life) { this.g.life.act = null; return; } if (this.on && ++this.miss > 3) { this.miss = 0; this.set(false); this.g.ui.say(t('autoLost'), 4); } else if (this.g.trail.active) this.g.ui.say(t('trailLost'), 4); else if (G?.tap) this.wait = .1; else this.wait = .5; }
  /** After walking to a tapped spot, do the obvious thing there once. */
  use() { const g = this.g, L = g.options(), o = L.find((q) => q.key === 'E' && !q.hold && q.id !== 'sleep'); if (o) { g.begin(o); return; } const p = g.pos, near = (s, r) => Math.hypot(p.x - s.x, p.z - s.z) < r, h = L.find((q) => q.key === 'E' && (q.id === 'drink' || q.id === 'sand' || q.id === 'stuff' && near(SPOT.bowl, 10))); if (h) { this.press('E'); this.hold = h.id === 'stuff' ? 2.2 : 2.6; } }

  story(dt) {
    const g = this.g, S = g.S, p = g.pos, id = g.step?.[0], film = g.film.on; if (id !== this.beat) { this.beat = id; if (!g.wh.on && g.grounded && id !== 'ride') { this.press(null); this.wait = film ? 2.4 : .5; if (film) g.cute = ['star', 'home', 'desk', 'rug', 'under', 'bed'].some((k) => id?.startsWith(k)) ? 2 : Math.random() < .4 ? 1 : 0; return; } } const opt = g.opt || [], has = (k) => opt.find((o) => o.id === k); this.miss ??= 0;
    if (g.human === 'awake' && p.y < 24 && !g.hidden()) { this.press(null); return; }
    if (g.wh.on) { if (id === 'wheel') { g.input.x = 1; this.wheeling = true; } else { g.input.x = 0; this.wheeling = false; if (g.world.wheelV < 2.5) g.leaveWheel(); } return; }
    // The manual Q prompt also appears outdoors when the cheeks are full.
    // Autoplay must only unload in the nest, or it drops and re-takes a star.
    if (g.act?.id === 'spit' && this.home() && this.held === 'Q' && g.cheek.length) return;
    if (g.unloadFirst || g.full && !id) {
      if (this.home()) return this.press('Q');
      return this.go(g.waypoint(STAND.nest), { tol: 3.4, run: true });
    }
    if (g.act) { const want = id === 'star1' ? (g.found1 ? '' : 'dig') : DOES[id]; if (g.act.id === want && !(want === 'spit' && !g.cheek.length) || id === 'stash' && g.act.id === 'stuff' && this.held === 'E' && g.cheek.length < 6) return; this.press(null); return; }
    this.press(null); if (!id) { this.wander(); return; }
    const star = id.startsWith('star'), n = S.night, go = (q, o) => this.go(q, o), hold = (o) => { if (o) this.press(o.key); return !!o; };
    if (star) { if (has('star')) return hold(has('star')); if (id === 'star1' && !g.found1) { const s = g.world.starMesh[0].position, a = Math.atan2(s.x - p.x, s.z - p.z), d = Math.hypot(s.x - p.x, s.z - p.z); if (d > 6.5) return go(s, { tol: 5.5 }); if (Math.abs(wrapAngle(a - g.face)) > .5) { g.steer = { x: s.x - p.x, z: s.z - p.z, slow: true }; return; } this.press('F'); return; } }
    if (id === 'ride') { const b = g.world.bot.position, dx = b.x - p.x, dz = b.z - p.z; if (p.y < 7) return go(v3(b.x, 9, b.z), { tol: 9 }); if (Math.hypot(dx, dz) > 6) g.steer = { x: dx, z: dz, slow: true }; return; }
    if (DOES[id] === 'spit') { if (!g.cheek.length && !g.carry) { const q = this.aim(); if (id === 'stash') { if (has('stuff')) return hold(has('stuff')); return go(SPOT.bowl, { tol: 8.5 }); } if (q) return go(q, { tol: 6 }); return; } if (this.home()) return this.press('Q'); }
    const want = DOES[id], o = has(want); if (want !== 'spit' && o && !o.quiet && (want !== 'wheel' || !g.wh.on)) return hold(o); if (want === 'spit' || want === 'sleep' || want === 'all') { if (this.home()) return; const q = this.aim(); return go(p.y > 40 && q ? q : STAND.nest, { tol: 3.4, run: true }); }
    const q = STAND[id] && (this.inCage() || id === 'give' && p.y > 36) ? STAND[id] : this.aim(); if (!q) { this.wait = .4; return; }
    if (this.arrived(q, 3.2)) { this.nudge = (this.nudge || 0) + dt; if (this.nudge > 1.2) { this.nudge = 0; const a = Math.random() * 6.28; go(v3(q.x + Math.cos(a) * 6, q.y, q.z + Math.sin(a) * 6), { tol: 3 }); } else g.steer = { x: Math.sin(g.face), z: Math.cos(g.face), slow: true }; return; }
    // Cross a doorway before applying the interaction radius of the final prop.
    // At walking speed a wide radius can stop Tanji on the wrong side of the gate.
    const crossing = p.z < CAGE.z0 || (this.inCage() && q.x >= CAGE.x1);
    const tol = { eat: 8.5, stuff: 8.5, enter: 3.5, robot: 8, corn: 7 }[id] || (star ? 5 : 3);
    go(q, { tol: crossing ? 2.6 : tol, run: true });
  }
  /** The story's next waypoint, brought down to whatever is under it. */
  aim() { const g = this.g, q = g.target(); return q && v3(q.x, g.P.ground(q.x, q.z, q.y + 1).y, q.z); }
  inCage() { const p = this.g.pos; return p.x < CAGE.x1 && p.z < CAGE.z1 && p.y > 8; }
  home() { const p = this.g.pos; return Math.abs(p.x + 100) < 13 && p.z < -119 && p.z > -142 && p.y > 15 && p.y < 34; }
  /** After the ending: pick up whatever is still lying around, or simply look at things. */
  wander() {
    const g = this.g, o = (g.opt || []).find((q) => q.id === 'find'); if (o) { this.press('E'); return; } if (g.cheek.length && this.home()) { this.press('Q'); return; } if (g.cheek.some((c) => c.find)) return this.go(this.inCage() ? STAND.nest : g.pos.x < 40 && g.pos.y < 25 ? v3(-40, 25, -110) : v3(28, 1, -110), { tol: 3.4 });
    const left = g.finds.filter((f) => !g.S.finds.includes(f.id_) && f.position.y < 12), q = left.length ? left[(Math.random() * left.length) | 0].position : v3(-20 + Math.random() * 60, 1, -40 + Math.random() * 60); this.go(q, { tol: 5 }); this.wait = 1.5;
  }
}
