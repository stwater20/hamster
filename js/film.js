// Movie mode: nobody at the controls. Tanji acts, this file picks the shots.
import { v3, clamp, lerp, damp, wrapAngle, smooth } from './gfx.js';
import { t, tx } from './i18n.js';
import { FILM } from './words.js';
import { fresh } from './progress.js';

/** yaw is measured from where Tanji faces; D distance, dol how far the camera drifts during the shot. */
const SHOTS = {
  lead: { yaw: .42, pit: .13, D: 34, fov: 32, dol: -5, follow: 1.1 }, side: { yaw: 1.5, pit: .1, D: 38, fov: 30, dol: 4, follow: 1.4 }, sideR: { yaw: -1.4, pit: .16, D: 34, fov: 32, dol: -4, follow: 1.4 }, chase: { yaw: Math.PI - .25, pit: .22, D: 30, fov: 42, dol: 4, follow: 2.2 }, high: { yaw: 2.4, pit: .95, D: 72, fov: 34, dol: 10, follow: .3 },
  close: { yaw: .55, pit: .1, D: 24, fov: 26, dol: -4, follow: .5 }, closeR: { yaw: -.62, pit: .14, D: 25, fov: 26, dol: -3, follow: .5 }, face: { yaw: .16, pit: .08, D: 23, fov: 24, dol: 3, follow: .8 }, push: { yaw: .9, pit: .22, D: 44, fov: 30, dol: -16, follow: .4 }, orbit: { yaw: .2, pit: .2, D: 36, fov: 32, dol: 0, follow: 0, spin: .12 }, fixed: { fix: true, fov: 34 },
  top: { abs: .35, pit: 1.12, D: 42, fov: 32, dol: -8, follow: 0 }, topR: { abs: -.3, pit: 1.28, D: 50, fov: 30, dol: 6, follow: 0 }, wheel: { abs: .12, pit: .1, D: 54, fov: 32, dol: -10, follow: 0, wh: 1 }, wheelL: { abs: -.45, pit: .3, D: 48, fov: 34, dol: 6, follow: 0, wh: 1 }, wheelC: { abs: .12, pit: .02, D: 36, fov: 28, dol: -4, follow: 0, wh: 1 },
};
const MENU = { wheel: ['wheel', 'wheelL', 'wheelC'], nest: ['top', 'topR'], act: ['close', 'closeR', 'face', 'push'], move: ['lead', 'fixed', 'side', 'chase', 'fixed', 'sideR', 'high'], still: ['close', 'orbit', 'push', 'high'] };

export class Film {
  constructor(game, ui) { this.g = game; this.ui = ui; this.on = false; this.solo = false; this.tgt = v3(); this.pos = v3(); this.bag = {}; this.step = ''; }
  toggle() { this.on ? this.stop() : this.start(); }
  /** solo: play the whole story from the first night on a copy, so nobody's own progress moves. */
  start(solo) {
    const g = this.g, ui = this.ui, life = g.life;
    if (this.on || g.photo.on || (!solo && g.mode !== 'play') || life?.bye || life?.done || life?.L.fresh) return;
    if (life?.card || life?.away) { ui.lf.note(t('finishFirst')); return; }
    ui.lf.closeShop();
    if (ui.panel) ui.shut();
    ui.input.clear();
    this.on = true;
    g.trail.reset();
    ui.root.dataset.film = '1';
    if (solo) {
      const k = g.S, f = fresh();
      Object.assign(f, { set: k.set, name: k.name, coat: k.coat, gear: k.gear, room: k.room, own: k.own, money: k.money });
      this.solo = true;
      g.S = f;
    }
    if (life) {
      this.wasWide = life.wide;
      life.wide = false;
    } else {
      this.wasAuto = g.auto.on;
      g.auto.stop();
      g.auto.on = true;
      ui.autoState();
    }
    this.shot = null;
    this.step = '';
    this.peek(3.5);
    navigator.wakeLock?.request('screen').then((w) => { if (this.on) this.lock = w; else w.release(); }).catch(() => {});
  }
  stop(end) {
    const g = this.g, ui = this.ui;
    if (!this.on) return;
    this.on = false;
    g.trail.reset();
    this.lock?.release?.().catch?.(() => {});
    this.lock = null;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    delete ui.root.dataset.film;
    clearTimeout(this.pt);
    ui.root.classList.remove('peek');
    ui.el.cap.classList.remove('on');
    if (this.solo && !end) { location.reload(); return; }
    ui.input.clear();
    if (g.life) {
      g.life.wide = this.wasWide;
      if (!end) ui.lf.leaveFilm();
      ui.lf.sync();
    } else {
      ui.step(g);
      g.auto.stop();
      g.auto.on = !end && this.wasAuto;
      ui.autoState();
    }
    g.cam.yaw = g.face + Math.PI;
    g.cam.pit = .3;
    g.cam.cur = g.cam.dist;
    g.snap = true;
  }
  /** Show the way out for a moment. */
  peek(s = 2.6) { const r = this.ui.root; r.classList.add('peek'); clearTimeout(this.pt); this.pt = setTimeout(() => r.classList.remove('peek'), s * 1000); }
  narrate(dt) { const g = this.g, id = g.life ? '' : g.step?.[0] || ''; if (id !== this.step) { this.step = id; this.say = FILM[id] ? (g.S.step === 0 ? 5.6 : 1.5) : 0; } if (this.say > 0 && (this.say -= dt) <= 0) this.ui.caption(tx(FILM[id]), 5); }
  scene() { const g = this.g; if (g.wh.on) return 'wheel'; if (g.mode === 'sleep' || g.underRoof) return 'nest'; const a = g.act || g.life?.act; if (a && !g.moving) return 'act'; return g.moving ? 'move' : 'still'; }
  ray(d, D) { const p = this.tgt; return this.g.P.ray(p.x, p.y, p.z, d.x, d.y, d.z, D); }
  dir(yaw, pit, out = v3()) { return out.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); }
  pick(sc) {
    const g = this.g, p = g.pos, bag = this.bag[sc]?.length ? this.bag[sc] : (this.bag[sc] = MENU[sc].slice().sort(() => Math.random() - .5)); let best = null, bs = -1; for (let i = 0; i < bag.length; i++) {
      const k = bag[i], s = SHOTS[k]; if (s.fix) { const f = g.face, a = f + (Math.random() < .5 ? 1 : -1) * (.35 + Math.random() * .4), r = 46 + Math.random() * 34, q = v3(clamp(p.x + Math.sin(a) * r, -168, 168), 0, clamp(p.z + Math.cos(a) * r, -138, 138)); q.y = Math.max(p.y + 5 + Math.random() * 12, g.P.ground(q.x, q.z, p.y + 14, 2, 2).y + 4); const d = q.clone().sub(this.tgt), L = d.length(); if (L < 24 || g.P.blocked(q.x, q.z, q.y - 2, 5) || this.ray(d.multiplyScalar(1 / L), L) < L - 1.5) continue; bag.splice(i, 1); return { k, s, pos: q, len: 6.5 }; }
      const yaw = s.abs ?? g.face + s.yaw, free = this.ray(this.dir(yaw, s.pit), s.D + 2), sc2 = free / s.D; if (sc2 >= .97) { bag.splice(i, 1); return { k, s, yaw, len: 5 + Math.random() * 3 }; } if (sc2 > bs) { bs = sc2; best = { k, s, yaw, len: 4 }; }
    }
    bag.length = 0; if (bs < .55) for (let a = 0; a < 8; a++) for (const pit of [.35, .8]) { const yaw = g.face + a * .8, f = this.ray(this.dir(yaw, pit), 40); if (f / 40 > bs) { bs = f / 40; best = { k: 'free', s: { yaw: a * .8, pit, D: 38, fov: 38, dol: 0, follow: .2 }, yaw, len: 4 }; } } return best;
  }
  /** Takes over the camera while a film is running. */
  camera(dt) {
    const g = this.g, C = g.camera; if (!this.on || g.photo.on || g.mode === 'title' || g.mode === 'end' || g.life?.bye || g.life?.away || g.life?.shotNow) return false; this.narrate(dt); g.input.look[0] = g.input.look[1] = 0; const port = innerWidth < innerHeight * .9, z = g.life?.size || 1, w = g.wh.on ? g.world.wheelC : g.pos, band = Math.min(1, innerWidth / 2.35 / innerHeight), room = port ? 1.1 : 1 / Math.pow(band, .85), up = /stand|happy|eat|groom/.test(g.life?.pose || '') || g.cute || g.happy > 0 ? 2.2 : 0, ty = g.wh.on ? w.y - (port && !g.wh.loop ? g.world.wheelR * .62 : 3) : g.pos.y + (4 + up) * z, sc = this.scene(); let S = this.shot;
    const cut = !S || g.snap || S.t > S.len || S.bad > .16 || S.sc !== sc && (S.t > 2.4 || sc === 'nest' || S.sc === 'nest' || S.sc === 'wheel'); if (cut) { this.tgt.set(w.x, ty, w.z); S = this.shot = this.pick(sc); S.t = 0; S.bad = 0; S.sc = sc; S.hard = true; g.snap = false; }
    S.t += dt; const s = S.s, e = smooth(0, 1, S.t / S.len), k = S.hard ? 1 : 1 - Math.exp(-dt * 7);
    // On a narrow screen the animal runs off-centre in the wheel.
    const trackRunner = port && g.wh.on && !g.wh.loop;
    const focusX = trackRunner ? g.pos.x : w.x;
    this.tgt.x += (focusX - this.tgt.x) * k; this.tgt.z += (w.z - this.tgt.z) * k; this.tgt.y += (ty - this.tgt.y) * (S.hard ? 1 : 1 - Math.exp(-dt * 4)); const T = this.tgt; let fov = s.fov * (port ? 1.34 : 1), dist;
    if (s.fix) { C.position.copy(S.pos); dist = C.position.distanceTo(T); const d = T.clone().sub(S.pos).multiplyScalar(-1 / dist); S.bad = this.ray(d, dist) < dist - 2 ? S.bad + dt : 0; if (dist < 15 || dist > 150) S.bad = 9; fov = clamp(1900 / dist, 15, 40) * (port ? 1.3 : 1); if (S.hard) S.fov = fov; fov = S.fov = damp(S.fov, fov, 1.2, dt); }
    else { if (s.follow) S.yaw += wrapAngle(g.face + s.yaw - S.yaw) * (1 - Math.exp(-dt * s.follow)); if (s.spin) S.yaw += dt * s.spin; const D = (s.D + s.dol * e) * lerp(.7, 1, z) * room, d = this.dir(S.yaw, s.pit), f = Math.max(9, this.ray(d, D + 1) - 1); S.bad = f < D * .6 ? S.bad + dt : 0; S.D = S.hard ? Math.min(D, f) : damp(S.D, Math.min(D, f), f < S.D ? 14 : 2, dt); C.position.set(T.x + d.x * S.D, Math.max(1.4, T.y + d.y * S.D), T.z + d.z * S.D); dist = S.D; }
    // Portrait close-ups need enough horizontal space for both cheeks.
    if (port) {
      const width = g.wh.on && g.wh.loop ? g.world.wheelR + 6 : 7.5 * z;
      const fit = 2 * Math.atan(width / (dist * C.aspect)) * 180 / Math.PI;
      fov = Math.max(fov, Math.min(fit, 72));
    }
    S.hard = false; C.up.set(0, 1, 0); C.lookAt(T); if (Math.abs(C.fov - fov) > .02) { C.fov = fov; C.updateProjectionMatrix(); } g.post.focus.value.set(dist - 1.5, dist < 30 ? 6 : 12, dist < 30 ? 1.15 : .75, 0); return true;
  }
}
export const filmBar = (icons) => `<div class="fbar"><button data-a="fullscreen" aria-label="${t('full2')}" title="${t('full2')}">${icons('look')}</button><button data-a="filmoff" class="tx" aria-label="${t('filmOff')}">${icons('x')}<span>${t('filmOff')}</span></button></div><div class="bars" aria-hidden="true"><i></i><i></i></div>`;
