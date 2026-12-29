// Everything flat: HUD, prompts, journal, settings, photo booth.
import { T, v3, clamp } from './gfx.js';
import { t, LI, LANG, FINDS, NOTES, nightText, stepText, findText, noteText } from './i18n.js';
import { roundName, nextLabel, trailBook, confirmRound } from './trailui.js';
import { chapters, badges } from './achievements.js';
import { slots, rewards, needsBadge, poses } from './outfit.js';
import { stamp } from './stamps.js';
import { COATS, portrait } from './hamster.js';
import { fresh, playerName } from './progress.js';
import { isTouch } from './input.js';
import { ic, starSvg, FACE, MV, TUBE, mv, bindMv } from './icons.js';
import { LifeUI } from './lifeui.js';
import { Life } from './life.js';
import { Film, filmBar } from './film.js';

const gift = b => b.id === 'sky' ? t('skyGift') : rewards[b.id] ? t('gearGift', t(rewards[b.id])) : '';
const h = (s) => { const d = document.createElement('template'); d.innerHTML = s.trim(); return d.content.firstElementChild; }, $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const KOFI = 'https://ko-fi.com/stwater20';
export class UI {
  constructor() {
    this.playing = false; this.panel = null; const tool = (a, i, k, key, x = '') => `<button data-a="${a}" aria-label="${t(k)}" title="${t(k)}">${ic(i)}${x}<kbd>${key}</kbd><span>${t(k)}</span></button>`;
    const root = this.root = h(`<div id="game" class="${isTouch ? 'touch' : 'mouse'}">
      <div class="hud" hidden><div class="me"><div class="disc"><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="v" cx="50" cy="50" r="46" pathLength="100"/></svg>${FACE}</div><div class="info"><p class="clk"><i></i><b></b></p><button class="obj" data-a="walk"><span></span><em></em></button><p class="far"></p><div class="pips" title="${t('cheek')}">${'<i></i>'.repeat(7)}</div></div></div>
      <div class="sky" aria-hidden="true"><svg viewBox="0 0 240 54"><path d="M12 44Q120-14 228 44"/><path class="gone" d="M12 44Q120-14 228 44" pathLength="100"/><g class="moon"><circle r="8"/><circle class="cut" r="7" cx="4" cy="-2.500"/></g></svg><b></b></div>
      <div class="human" title="${t('quietBar')}">${ic('bed')}<div>${'<i></i>'.repeat(9)}</div></div>
      <nav class="tools"><button data-a="auto" class="tx" aria-pressed="false" aria-label="${t('k_auto')}" title="${t('k_auto')}">${ic('auto')}<kbd>T</kbd><span>${t('auto')}</span></button><div class="more">${tool('film', 'film', 'film', 'M')}${tool('photo', 'cam', 'photo', 'P')}${tool('trail', 'mail', 'trail', 'L')}${tool('journal', 'book', 'journal', 'J', '<u></u>')}${tool('badges', 'medal', 'badges', 'H', '<u class="badge-dot"></u>')}${tool('settings', 'gear', 'settings', 'Esc')}</div><button class="open" data-a="more" aria-label="${t('menu')}">${ic('menu')}<u></u></button></nav>
      <div class="mark" aria-hidden="true">${starSvg}<i></i></div>
      <div class="hints" aria-hidden="true"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>${t('k_move')}</span><span><kbd>Shift</kbd>${t('k_run').replace(/[（(].*/, '')}</span><span><kbd>Space</kbd>${t('a_jump')}</span><span><kbd>${t('drag')}</kbd>${t('k_look')}</span><span><kbd>${t('clickG')}</kbd>${t('k_tap')}</span></div>
      <div class="acts"></div><div class="pad"><button class="go1" data-k="E"><span class="i">${ic('paw')}</span><span class="l"></span></button><button class="hop" aria-label="${t('a_jump')}">${ic('up')}</button><div class="sub"></div></div></div>
      ${filmBar(ic)}<div class="stick" aria-hidden="true"><b></b><i></i></div><p class="say" role="status"></p><div class="card" role="status"></div><div class="chap"><p></p><h2></h2><span></span></div><p class="cap" role="status"></p><div class="veil"><p></p></div><div class="booth" hidden></div><div class="end" hidden></div><div class="sheet" hidden role="dialog" aria-modal="true"></div></div>`); document.body.append(root);
    const q = (s) => $(s, root); this.el = { hud: q('.hud'), face: q('.hud .face'), clk: q('.sky b'), moon: q('.moon'), gone: q('.gone'), ring: q('.hud .ring .v'), nt: q('.hud .clk i'), tm: q('.hud .clk b'), obj: q('.obj'), far: q('.far'), pips: [...root.querySelectorAll('.pips i')], human: q('.human'), bars: [...root.querySelectorAll('.human i')], mark: q('.mark'), hints: q('.hints'), acts: q('.acts'), pad: q('.pad'), go1: q('.go1'), sub: q('.pad .sub'), stick: q('.stick'), say: q('.say'), card: q('.card'), chap: q('.chap'), cap: q('.cap'), veil: q('.veil'), booth: q('.booth'), end: q('.end'), sheet: q('.sheet'), auto: q('.hud [data-a=auto]'), tools: q('.hud .tools'), dots: [...root.querySelectorAll('.hud .tools u:not(.badge-dot)')] };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) { this.closeTools(); return; } const g = this.g, a = b.dataset.a; g.sound.ui(); this.buzz(); if (a === 'more') { b.setAttribute('aria-expanded', this.el.tools.classList.toggle('on')); return; } this.closeTools(); if (a === 'photo') this.photo(true); else if (a === 'film') this.film.start(); else if (a === 'filmoff') this.film.stop(); else if (a === 'fullscreen') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } else if (a === 'walk' && (g.S.done || g.trail.active)) this.open('trail'); else if (a === 'auto' || a === 'walk') g.auto.set(!g.auto.on); else this.open(a); });
    q('.hop').addEventListener('pointerdown', (e) => { e.preventDefault(); e.currentTarget.classList.add('dn'); this.buzz(); this.g.jump(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) q('.hop').addEventListener(k, (e) => e.currentTarget.classList.remove('dn'));
    const release = e => {
      const b = e.target.closest('[data-k]');
      if (b) { this.g.input.keys.delete(b.dataset.k); b.classList.remove('dn'); }
    };
    for (const area of [this.el.acts, this.el.pad]) {
      area.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-k]'), g = this.g;
        if (!b || g.mode !== 'play' || this.blocking) return;
        e.preventDefault();
        if (g.auto.on) g.auto.set(false);
        else if (g.auto.goal || g.auto.held) g.auto.stop();
        if (b === this.el.go1 && b.classList.contains('idle')) { this.input.cute(); return; }
        const op = g.options().find(o => o.key === b.dataset.k);
        if (!op) return;
        this.buzz();
        // A tap can start and end between frames. Dispatch one-shots now.
        if (!op.hold) { if (!g.act) g.begin(op); return; }
        b.setPointerCapture?.(e.pointerId); g.input.keys.add(op.key); b.classList.add('dn');
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(type, release);
      area.addEventListener('contextmenu', e => e.preventDefault());
    }
    if (isTouch) addEventListener('resize', () => { this.input?.clear(); this.layout(); });
    bindMv(root, () => this.g.sound.suspend(true)); this.lf = new LifeUI(this); this.hintT = 40;
    for (const disc of root.querySelectorAll('.me .disc')) {
      disc.append(h(`<button class="hanger" data-a="outfit" aria-label="${t('outfit')}" title="${t('outfit')} (G)">${ic('hanger')}</button>`));
    }
    this.queue = []; this.cardT = 0;
    this.el.sheet.addEventListener('keydown', ev => {
      if (ev.key !== 'Tab') return;
      const focusable = [...this.el.sheet.querySelectorAll('button:enabled,a[href],input:enabled')].filter(b => b.getClientRects().length);
      if (ev.shiftKey && document.activeElement === focusable[0]) { ev.preventDefault(); focusable.at(-1)?.focus(); }
      else if (!ev.shiftKey && document.activeElement === focusable.at(-1)) { ev.preventDefault(); focusable[0]?.focus(); }
    });
  }
  closeTools() {
    this.el.tools.classList.remove('on');
    $('.open', this.el.tools).setAttribute('aria-expanded','false');
  }
  get blocking() { return !!this.panel || !!this.g?.life?.done; }
  hud(v) { this.el.hud.hidden = !v || !!this.g?.life; }
  buzz(n = 9) { if (isTouch && this.g.S.set.buzz) navigator.vibrate?.(n); }
  autoState() { const on = this.g.auto.on; this.el.auto.setAttribute('aria-pressed', on); this.root.classList.toggle('autoing', on); this.pk = null; }
  /** Player choices that change the layout. */
  layout() { const s = this.g.S.set, r = this.root; r.classList.toggle('lefty', !!s.lefty); const scale = Math.min(s.size || 1, Math.max(.72, (innerWidth - 36) / 366), Math.max(.72, (innerHeight - 88) / 250));
    this.stickRadius = 54 * scale;
    r.style.setProperty('--bs', scale); r.classList.toggle('calm', !!s.calm); r.classList.toggle('nohints', !s.hints); }
  /* ─── small voices ─── */
  say(s, d = 3) { if (this.film?.on) return; const e = this.el.say; e.textContent = s; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), d * 1000); }
  toast(s) { this.push({ s }); } push(c) { if (this.film?.on) { if (c.c === 's') setTimeout(() => this.caption(c.s, 6), 400); return; } if (this.queue.length < 5) this.queue.push(c); }
  note(k) { const n = noteText(k); this.push({ k: t('newNote'), t: n.t, s: n.d, d: 6.5, c: 'n' }); this.el.dots.forEach((d) => d.classList.add('on')); }
  find(a, b) { this.push({ k: t('j_finds'), t: a, s: b, d: 5, c: 'f' }); }
  star(s, n) { this.push({ k: t('starN', n), s, d: 5, c: 's' }); }
  seeds(n) { if (n % 5 === 0 || n === 1) this.say(t('stashed', n), 1.6); }
  enter(c) { const e = this.el.chap, [p, h2, s] = e.children; p.textContent = c.k; h2.textContent = c.t; s.textContent = c.i; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.hud(true); clearTimeout(this.chT);
    this.chT = setTimeout(() => {
      e.classList.remove('on');
      const g = this.g;
      if (isTouch && !this.panel && !g.auto.on && !g.life && g.S.st.walk < 5 && !g.S.step && !g.S.night) this.say(t('phoneTip'), 4);
    }, isTouch ? 2350 : 3800); }
  step(g, flash) {
    const s = g.step, o = this.el.obj, [a, b] = o.children;
    const objective = g.unloadFirst ? 'stash' : g.refill ? 'stuff' : s?.[0];
    const txt = g.trail.active?.letter.place[LI] || (objective ? stepText(objective) : g.S.done ? t('trail') : '');
    o.classList.toggle('route', !!g.trail.active || g.S.done); if (a.textContent !== txt) { a.textContent = txt; o.classList.remove('new'); void o.offsetWidth; o.classList.add('new'); } b.textContent = g.trail.active || !s || s[1] < 2 ? '' : s[0] === 'wheel' ? `${Math.floor(g.S.prog)} / 60 m` : `${Math.floor(g.S.prog)} / ${s[1]}`; }
  caption(s, d) { const e = this.el.cap; e.textContent = s; e.classList.add('on'); clearTimeout(this.capT); this.capT = setTimeout(() => e.classList.remove('on'), d * 1000 - 500); }
  fade(v, s = '') { const e = this.el.veil; if (v) e.firstElementChild.textContent = s; e.classList.toggle('on', v); }
  prompts(o, act) {
    const pad = this.el.pad, current = act?.key;
    if (isTouch && act) {
      const b = pad.querySelector('[data-k="' + current + '"]');
      const progress = act.id === 'eat' ? 1 - (act.left ?? 1.5) / 1.5 :
        act.id === 'dig' ? (this.g.found1 ? 1 : this.g.dig1 / 14 || act.d / .12) :
        act.id === 'spit' ? act.d / .2 : act.t / ({drink: 1.7, sand: 2.2, stuff: .3}[act.id] || 1);
      b?.style.setProperty('--held', Math.round(100 * clamp(progress)) + '%');
    }
    const area = isTouch ? pad : this.el.acts;
    // Leave captured elements in place until the thumb is lifted.
    if (area.querySelector('.dn')) { this.pk = null; return; }
    const list = isTouch ? o : this.g.auto.on ? [] : o.filter(x => !x.quiet);
    const key = list.map(x => x.key + x.id + (x.quiet ? 'q' : '')).join() + (act?.id || '');
    if (key === this.pk) return;
    this.pk = key;
    if (isTouch) {
      const main = list.find(x => x.key === 'E'), b = this.el.go1;
      b.classList.toggle('idle', !main);
      b.classList.toggle('busy', !!act && current === 'E');
      $('.l', b).textContent = main?.label || '';
      const hold = x => x?.hold ? t('hold') : '';
      b.dataset.hold = hold(main);
      b.setAttribute('aria-label', (main?.label || t('a_cute')) + (main?.hold ? ' · ' + t('hold') : ''));
      this.el.sub.innerHTML = list.filter(x => x.key !== 'E').map(x =>
        `<button data-k="${x.key}" data-hold="${hold(x)}" class="k${x.key}${x.quiet ? ' q' : ''}">${x.label}</button>`).join('');
    } else {
      this.el.acts.innerHTML = list.map(x => `<button data-k="${x.key}" class="k${x.key}${act?.id === x.id ? ' busy' : ''}"><kbd>${x.key}</kbd><span>${x.label}</span>${x.hold ? `<small>${t('hold')}</small>` : ''}</button>`).join('');
    }
  }
  frame(g, dt) {
    const e = this.el, S = g.S; if (this.queue.length && this.cardT <= 0 && !this.panel && g.mode === 'play' && !g.photo.on && !g.film.on && !g.life?.card && !g.life?.away && !this.lf.busy && !e.chap.classList.contains('on')) { const c = this.queue.shift(); this.cardT = (c.d || 2) + .5; e.card.className = 'card on ' + (c.c || 'm'); e.card.innerHTML = `${c.stamp ? stamp(c.stamp) : ''}${c.k ? `<small>${esc(c.k)}</small>` : ''}${c.t ? `<b>${esc(c.t)}</b>` : ''}<span>${esc(c.s)}</span>`; clearTimeout(this.cdT); this.cdT = setTimeout(() => e.card.classList.remove('on'), (c.d || 2) * 1000); } this.cardT -= dt;
    if (g.mode === 'title' || g.life) { this.clockText(g); return; } this.clockText(g); const k = clamp((g.clock - 23 * 60) / 390), kq = Math.round(k * 200); if (kq !== this.kq) { this.kq = kq; const u = 1 - k, x = u * u * 12 + 2 * u * k * 120 + k * k * 228, y = u * u * 44 - 28 * u * k + k * k * 44; e.moon.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); e.gone.style.strokeDashoffset = 100 - k * 100; }
    const nn = S.done ? t('roundClear', roundName(S)) : S.round === 2 ? roundName(S) + ' · ' + t('night', S.night + 1) : `${t('night', S.night + 1)}　${nightText(S.night).t}`; if (nn !== this.ln) { this.ln = nn; e.nt.textContent = nn; }
    let L = 0, R = 0; g.cheek.forEach((c, i) => { i % 2 ? R++ : L++; }); const cs = g.cheek.map((c) => (c.star != null ? 's' : c.find ? 'f' : 'o')).join('');
    portrait(e.face, S.coat, 8, L, R, cs.includes('s'), S.gear);
    if (cs !== this.cs) { this.cs = cs; this.step(g); e.pips.forEach((p, i) => { p.className = cs[i] || ''; }); e.pips[0].parentNode.classList.toggle('on', !!cs); }
    const st = Math.round(g.stam * 50) * 2; if (st !== this.sm) { this.sm = st; e.ring.style.strokeDashoffset = 100 - st; e.ring.classList.toggle('low', st < 25); }
    const n = Math.round(clamp(g.noise) * 9), hu = g.human + n; if (hu !== this.hu) { this.hu = hu; e.human.className = 'human ' + g.human + (n > 0 || g.human !== 'sleep' ? ' on' : ''); e.bars.forEach((b, i) => b.classList.toggle('on', i < n)); }
    if ((this.dT = (this.dT || 0) - dt) < 0) { this.dT = .25; const q = g.guideTarget(), d = q ? Math.hypot(q.x - g.pos.x, q.y - g.pos.y, q.z - g.pos.z) : 0; e.far.textContent = d > 13 ? t('left', d >= 100 ? (d / 100).toFixed(1) + ' m' : Math.round(d / 5) * 5 + ' cm') : ''; }
    if (g.moving && !g.auto.on) this.hintT -= dt; else if (g.idleT > 14) this.hintT = Math.max(this.hintT, 6); e.hints.classList.toggle('on', this.hintT > 0 && !g.photo.on && !this.panel);
    // where to go next
    const M = e.mark, q = (S.set.guide || g.trail.active) && g.mode === 'play' && !g.photo.on && !this.panel ? g.guideTarget() : null; M.classList.toggle('route', !!g.trail.active); let show = false; if (q) { const d = Math.hypot(q.x - g.pos.x, q.z - g.pos.z) + Math.abs(q.y - g.pos.y) * .5; if (d > 13) { show = true; const p = v3(q.x, q.y + 7, q.z).project(g.camera), back = p.z > 1; let x = p.x, y = p.y; if (back) { x = -x; y = -y; } const edge = isTouch ? Math.min(.8, 1 - 88 / innerWidth) : .86;
    const k = Math.max(Math.abs(x) / edge, Math.abs(y) / (isTouch ? .49 : .74), .001), off = back || k > 1; if (off) { x /= k; y /= k; } M.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(.5 - y * .5) * innerHeight}px)`; M.style.setProperty('--a', Math.atan2(-y, x) + 'rad'); M.classList.toggle('off', off); } } M.classList.toggle('on', show);
  }
  clockText(g) { const m = Math.floor(g.clock), hh = Math.floor(m / 60) % 24, clk = `${String(hh).padStart(2, '0')}:${String(Math.floor(m % 60 / 5) * 5).padStart(2, '0')}`; if (clk !== this.lc) { this.lc = clk; this.el.clk.textContent = this.el.tm.textContent = clk; } }
  /** Start (or go back to) raising a hamster. */
  raise() { const g = this.g; g.auto.on = false; this.autoState(); g.life = new Life(g, this.lf); g.life.start(); this.hud(false); }
  /* ─── journal and settings share one sheet of paper ─── */
  escape() { if (this.film.on) this.film.stop(); else if (this.g.photo.on) this.photo(false); else if (this.panel) this.shut(); else if (this.lf.item) this.lf.closeShop(); else this.open('settings'); }
  open(k, tab) { if (this.film.on || !this.playing || this.g.photo.on || !this.el.end.hidden || this.g.life?.bye) return; if (k === 'trail' && (this.g.life || this.g.mode !== 'play')) return;
    if (k === 'journal' && this.g.life) k = 'album'; this.lf.closeShop(); this.el.chap.classList.remove('on'); if (this.panel === k && !tab) { this.shut(); return; } if (!this.panel) this.back = document.activeElement; this.panel = k; this.input?.clear(); const e = this.el.sheet; e.hidden = false; e.className = 'sheet ' + k; e.setAttribute('aria-label', t(k)); if (k === 'trail') { if (tab === 'again') confirmRound(this, () => this.shut()); else trailBook(this); } else if (k === 'album') $('.sv', this.shell(t('memo'), this.lf.albumBody())).onclick = () => this.lf.saveMemo(this.g.life.L); else if (k === 'journal') this.journal(tab || 'tonight'); else if (k === 'badges') this.badgeBook(); else if (k === 'outfit') this.outfit(); else this.settings(); requestAnimationFrame(() => e.classList.add('on')); }
  shut() { const e = this.el.sheet; e.classList.remove('on'); this.panel = null; setTimeout(() => { if (!this.panel) e.hidden = true; }, 220); this.back?.focus?.({ preventScroll: true }); }
  shell(title, body) { const e = this.el.sheet; e.innerHTML = `<div class="page"><header><h2>${title}</h2><button class="x" aria-label="${t('close')}">${ic('x')}</button></header>${body}</div>`; $('.x', e).onclick = () => this.shut(); e.onclick = (ev) => { if (ev.target === e) this.shut(); }; $('.x', e).focus({ preventScroll: true }); return e; }
  outfit() {
    const g = this.g, S = g.S, L = g.life?.L, gear = S.gear, poseNames = t('p_poses');
    const choose = (id, key) => {
      const lock = needsBadge(id);
      const b = lock && !S.badges.includes(lock) && badges.find(b => b.id === lock);
      const name = t(id || (key === 'mouth' ? 'emptyMouth' : 'gearOff'));
      return `<button data-slot="${key}" data-gear="${id}" ${b ? 'disabled' : ''}>${name}${b ? `<small>${b.title[LI]}</small>` : ''}</button>`;
    };
    const labels = [...t('gearSlot'), t('posing')];
    const e = this.shell(t('outfit'), `<div class="dressing">
      <div class="mirror">${FACE}</div>
      <div class="wardrobe">
        <div class="closet-tabs">${labels.map((name,i) => `<button data-part="${i}">${name}</button>`).join('')}</div>
        ${slots.map(([key,...items], i) =>
          `<fieldset aria-label="${labels[i]}">${['', ...items].map(id => choose(id,key)).join('')}</fieldset>`).join('')}
        <fieldset aria-label="${t('posing')}">${[0,7,8].map(i => `<button data-pose="${i}">${poseNames[i]}</button>`).join('')}</fieldset>
      </div></div><p class="hint">${t('outfitHelp')}</p>
      <footer><button class="btn go">${t('gearDone')}</button><button class="btn ghost clear">${t('gearNone')}</button><button class="btn ghost book-btn">${t('badges')}</button></footer>`);
    const tabs = [...e.querySelectorAll('[data-part]')];
    const show = i => {
      tabs.forEach((b,j) => b.setAttribute('aria-pressed', i === j));
      e.querySelectorAll('fieldset').forEach((f,j) => { f.hidden = i !== j; });
    };
    tabs.forEach((b,i) => { b.onclick = () => { show(i); g.sound.ui(); }; });
    show(0);
    const canvas = $('.mirror canvas', e);
    let pose = 0, time = 0;
    const paint = () => {
      if (!canvas.isConnected || this.panel !== 'outfit') return;
      portrait(canvas, L?.coat || S.coat, L ? L.m + L.t : 8, 0, 0, false, gear, poses[pose],
        S.set.calm ? 2 : [0,1,2,3,2,1][time++ % 6]);
    };
    const sync = () => {
      e.querySelectorAll('[data-gear]').forEach(b => b.setAttribute('aria-pressed', (gear[b.dataset.slot] || '') === b.dataset.gear));
      e.querySelectorAll('[data-pose]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pose === pose));
      paint();
    };
    const change = () => { g.sound.ui(); pose = 0; g.save(); sync(); };
    e.querySelectorAll('[data-gear]').forEach(b => { b.onclick = () => { gear[b.dataset.slot] = b.dataset.gear; change(); }; });
    e.querySelectorAll('[data-pose]').forEach(b => { b.onclick = () => { pose = +b.dataset.pose; g.sound.squeak(); sync(); }; });
    $('.clear', e).onclick = () => { for (const [key] of slots) delete gear[key]; change(); };
    $('.book-btn', e).onclick = () => this.open('badges');
    $('.go', e).onclick = () => {
      if (!L && pose) { g.auto.stop(); g.auto.on = false; this.autoState(); g.cute = pose === 7 ? 4 : 5; g.idleT = 0; }
      this.shut();
    };
    sync();
    const animate = () => {
      if (!canvas.isConnected || this.panel !== 'outfit') return;
      paint(); setTimeout(animate, 220);
    };
    if (!S.set.calm) setTimeout(animate, 220);
  }
  award(b) {
    this.badgePage = b.group;
    this.root.querySelectorAll('.tools .badge-dot').forEach(d => d.classList.add('on'));
    if (!this.film.on) this.queue.push({ k: t('earned'), t: b.title[LI], s: gift(b) || b.how[LI], c: 'award', stamp: b.id, d: 3.6 });
  }
  badgeBook() {
    const S = this.g.S, n = S.badges.length, all = badges.length, got = b => S.badges.includes(b.id);
    const groups = chapters.map((_, i) => badges.filter(b => b.group === i));
    const buttons = groups.map((list, i) => `<button data-group="${i}">${chapters[i][LI]} <small>${list.filter(got).length}/${list.length}</small></button>`).join('');
    const e = this.shell(t('badges'), `
      <div class="badge-cover"><div><span>${t(n === all ? 'allBadges' : 'stamps')}</span>
        <strong>${n}<small> / ${all}</small></strong>
        <div aria-hidden="true">${'<i class="lit"></i>'.repeat(n)}${'<i></i>'.repeat(all - n)}</div>
      </div></div>
      <div class="badge-groups">${buttons}</div>
      <ul class="stamps" aria-live="polite"></ul>
      <p class="badge-foot">${t('savedBadges')}</p>`);
    const row = b => {
      const on = got(b), secret = !on && b.hint, count = Math.min(b.goal, Math.floor(b.value(S)));
      const status = on ? `<small>✓ ${t('gotBadge')}</small>` : b.goal === 1 ? '' :
        `<small><progress value="${count}" max="${b.goal}"></progress> ${count} / ${b.goal}</small>`;
      return `<li class="${on ? 'earned' : 'waiting'}"><div class="stamp">${stamp(secret ? 'secret' : b.id)}</div>
        <div><b>${secret ? t('secret') : b.title[LI]}</b>
        <p>${(secret || b.how)[LI]}</p>${status}${gift(b) ? `<small class="reward">${gift(b)}</small>` : ''}</div></li>`;
    };
    const tabs = e.querySelectorAll('[data-group]');
    const show = i => {
      this.badgePage = i;
      tabs.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
      $('.stamps', e).innerHTML = groups[i].map(row).join('');
      this.queue = this.queue.filter(c => !groups[i].some(b => b.id === c.stamp));
    };
    tabs.forEach((button, i) => { button.onclick = () => { this.g.sound.ui(); show(i); }; });
    this.root.querySelectorAll('.tools .badge-dot').forEach(d => d.classList.remove('on'));
    show(this.badgePage ?? (this.g.life ? 3 : 0));
  }
  journal(tab) {
    const S = this.g.S, tabs = ['tonight', 'finds', 'notes', 'stats'], nK = Object.keys(NOTES), fK = Object.keys(FINDS); if (tab === 'notes') this.el.dots.forEach((d) => d.classList.remove('on')); let b = '';
    if (tab === 'tonight') b = `<ol class="nights">${Array.from({ length: 7 }, (_, i) => { const got = S.stars.includes(i), now = !S.done && S.night === i, see = got || now || i < S.night; return `<li class="${got ? 'got' : ''}${now ? ' now' : ''}">${starSvg}<div><small>${t('night', i + 1)}</small><b>${see ? esc(nightText(i).t) : '· · ·'}</b>${now ? `<p>${esc(stepText(this.g.step?.[0] || 'sleep'))}</p>` : ''}</div></li>`; }).join('')}</ol>`;
    if (tab === 'tonight') b = `<button class="mail-link" data-a="trail">${stamp('letters')}<span>${roundName(S)} · ${t('trail')}</span><small>${S.mail.length}/${S.round * 3} ›</small></button>` + b;
    if (tab === 'finds') b = `<ul class="finds">${fK.map((k) => { const on = S.finds.includes(k), f = findText(k); return `<li class="${on ? '' : 'no'}"><img alt="" src="${this.thumb(k)}"><b>${on ? esc(f[0]) : '？'}</b><span>${on ? esc(f[1]) : t('locked')}</span></li>`; }).join('')}</ul>`;
    if (tab === 'notes') b = `<ul class="notes">${nK.map((k) => { const on = S.notes.includes(k), n = noteText(k); return on ? `<li><b>${esc(n.t)}</b><p>${esc(n.d)}</p><a href="${n.u}" target="_blank" rel="noopener">${t('src')}：${esc(n.s)}</a></li>` : `<li class="no"><span>${t('lockedNote', esc(n.how))}</span></li>`; }).join('')}</ul><p class="more"><a href="${LANG === 'zh' ? '' : '/' + LANG}/care/" target="_blank">${t('careLink')}</a></p>`;
    if (tab === 'stats') { const s = S.st, km = (v) => (v >= 1000 ? (v / 1000).toFixed(2) + ' km' : Math.floor(v) + ' m'); b = `<dl class="stats">${[['st_wheel', km(s.wheel)], ['st_walk', km(s.walk / 100)], ['st_seeds', t('grains', S.seeds)], ['st_eat', t('grains', s.eat)], ['st_nights', t('nightsN', S.days)], ['st_woken', t('times', s.woken)]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>${this.coats()}`; }
    const cnt = { finds: ` ${S.finds.length}/${fK.length}`, notes: ` ${S.notes.length}/${nK.length}` }, e = this.shell(t('journal'), `<div class="tabs" role="tablist">${tabs.map((k) => `<button role="tab" aria-selected="${k === tab}" data-t="${k}">${t('j_' + k)}<i>${cnt[k] || ''}</i></button>`).join('')}</div><div class="body">${b}</div>`); e.querySelectorAll('[data-t]').forEach((q) => { q.onclick = () => { this.g.sound.ui(); this.journal(q.dataset.t); }; }); this.bindCoats(e, () => this.journal('stats'));
  }
  coats() { const S = this.g.S, N = t('coats'), now = this.g.life ? this.g.life.L.coat : S.coat; return `<h3>${t('coat')}</h3><div class="coats">${Object.keys(COATS).map((k) => { const lock = k === 'night' && !S.badges.includes('sky'); return `<button data-c="${k}" aria-pressed="${now === k}" ${lock ? 'disabled' : ''} title="${lock ? t('coatLock') : N[k]}">${FACE}${N[k]}</button>`; }).join('')}</div>${S.badges.includes('sky') ? '' : `<p class="hint">${t('coatLock')}</p>`}`; }
  bindCoats(e, re) { e.querySelectorAll('button[data-c]').forEach((b) => { portrait(b.querySelector('canvas'), b.dataset.c); b.onclick = () => { const g = this.g; if (g.life) { g.life.L.coat = b.dataset.c; g.life.aq = -1; } else g.S.coat = b.dataset.c; g.ham.setCoat(b.dataset.c); g.sound.squeak(); g.save(); re(); }; }); }
  settings() {
    const g = this.g, S = g.S, s = S.set, seg = (k, o) => `<div class="seg" data-s="${k}">${o.map(([v, l]) => `<button aria-pressed="${String(s[k]) === String(v)}" data-v="${v}">${l}</button>`).join('')}</div>`, tog = (k, l) => `<label class="tog"><span>${t(l)}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`, rng = (k, l, a, b) => `<label class="rng"><span>${t(l)}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step=".05" value="${s[k]}"></label>`;
    const keys = isTouch ? [['stick', 'k_move'], ['stickF', 'k_run'], ['tapG', 'k_tap'], ['dragR', 'k_look'], ['dbl', 'k_re'], ['pinch', 'k_zoom']] : [['W A S D', 'k_move'], ['Shift', 'k_run'], ['Space', 'a_jump'], ['clickG', 'k_tap'], ['drag', 'k_look'], ['V', 'k_re'], ['wheelK', 'k_zoom'], ['E', 'k_act'], ['Q', 'k_spit'], ['F', 'k_dig'], ['C', 'k_cute'], ['T', 'k_auto'], ['M', 'k_film'], ['P', 'k_photo'], ['J', 'k_journal'], ['H', 'badges'], ['G', 'outfit'], ['L', 'trail']];
    const nm = g.life ? g.life.L.name : S.name; const e = this.shell(t('settings'), `<div class="body"><div class="two"><section><button class="btn ghost manage-save">${t(g.slot.issue ? 'unsaved' : 'saves')}</button><label class="nm"><span>${t('s_name')}</span><input type="text" maxlength="12" value="${esc(nm)}"></label><p class="lb">${t('s_gfx')}</p>${seg('q', [['auto', t('s_auto')], [2, t('s_hi')], [1, t('s_mid')], [0, t('s_lo')]])}<p class="hint rl" hidden><a href="">${t('reload')}</a></p>${rng('vol', 's_vol', 0, 1)}${tog('music', 's_music')}${tog('sfx', 's_sfx')}${rng('sens', 's_sens', .3, 2.2)}${tog('inv', 's_inv')}${tog('guide', 's_guide')}${tog('calm', 's_calm')}${tog('quiet', 's_calmNoise')}${isTouch ? '' : tog('hints', 's_hints')}${tog('tap', 's_tap')}${isTouch ? `<h3>${t('s_ctrl')}</h3>${rng('size', 's_size', .8, 1.3)}${tog('lefty', 's_lefty')}${navigator.vibrate ? tog('buzz', 's_buzz') : ''}` : ''}</section>
      <section><h3>${t('keys')}</h3><dl class="keys">${keys.map(([a, b]) => `<div><dt><kbd>${/^[a-z]/.test(a) ? t(a) : a}</kbd></dt><dd>${t(b)}</dd></div>`).join('')}</dl><p class="hint">${t('pad')}：${t('padInfo')}</p>${this.coats()}</section></div>
      <footer><button class="btn go">${t(g.life ? 'viewTanji' : 'resume')}</button><button class="btn ghost home">${t('toTitle')}</button>${g.life ? '' : `<button class="btn ghost rs">${t('s_reset')}</button>`}<a class="seed" href="${KOFI}" target="_blank" rel="noopener">${t('donate')}</a></footer></div>`);
    e.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => { const k = b.parentNode.dataset.s; s[k] = b.dataset.v === 'auto' ? 'auto' : +b.dataset.v; g.save(); b.parentNode.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); $('.rl', e).hidden = false; }; });
    e.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { s[i.dataset.k] = i.type === 'checkbox' ? i.checked : +i.value; if (i.dataset.k === 'music') g.sound.musicOn = i.checked; if (i.dataset.k === 'sfx') g.sound.sfxOn = i.checked; if (i.dataset.k === 'vol') g.sound.vol = +i.value; g.sound.apply(); this.layout(); g.save(); }; }); $('.nm input', e).oninput = (ev) => { const v = playerName(ev.target.value.trim()) || fresh().name; if (g.life) g.life.L.name = v; else S.name = v; g.save(); };
    $('.manage-save', e).onclick = () => this.saves.show();
    $('.go', e).onclick = () => this.shut();
    $('.home', e).onclick = () => { if (g.save()) location.reload(); else this.saves.show(true); };
    const rs = $('.rs', e); if (rs) rs.onclick = (ev) => { ev.target.outerHTML = `<span class="ask">${t('s_resetQ')}<button class="btn warn y">${t('yes')}</button><button class="btn ghost n">${t('no')}</button></span>`; $('.y', e).onclick = () => { const f = fresh(); Object.assign(f, { set: s, name: S.name, money: S.money, room: S.room, own: S.own, life: S.life, past: S.past, badges: S.badges, gear: S.gear, round: S.round, mail: S.mail, coat: S.coat }); g.auto.on = false; this.autoState(); g.S = f; g.ham.setCoat(f.coat); this.shut(); g.beginNight(); }; $('.n', e).onclick = () => this.settings(); }; this.bindCoats(e, () => { const y = $('.page', e).scrollTop; this.settings(); $('.page', e).scrollTop = y; });
  }
  /** Real 3D thumbnails, rendered once from the same meshes that lie on the floor. */
  thumb(id) {
    this.th ??= {}; if (this.th[id]) return this.th[id]; const g = this.g, r = g.renderer, N = 200, rt = this.rt ??= new T.WebGLRenderTarget(N, N, { samples: 4, colorSpace: T.SRGBColorSpace }), s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 60), o = g.finds.find((f) => f.id_ === id).clone(); o.visible = true; o.position.set(0, 0, 0); o.scale.setScalar(1); o.rotation.set(0, .6, 0); s.add(o); s.environment = g.scene.environment; s.environmentIntensity = 1.6; const k = new T.DirectionalLight('#fff1dc', 6.5); k.position.set(-3, 6, 5); s.add(k, new T.HemisphereLight('#fff6ea', '#c9a88a', 3.2));
    const b = new T.Box3().setFromObject(o), m = b.getCenter(v3()), R = b.getSize(v3()).length(); c.position.set(m.x, m.y + R * 1.12, m.z + R * 1.6); c.lookAt(m); const a = r.getClearAlpha(), col = r.getClearColor(new T.Color()).clone(); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(s, c); const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(null); r.setClearColor(col, a);
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = ((N - 1 - j) * N + i) * 4, q = (j * N + i) * 4; for (let n = 0; n < 3; n++) im.data[q + n] = 255 * Math.pow(px[p + n] / 255, 1 / 2.2); im.data[q + 3] = px[p + 3]; } x.putImageData(im, 0, 0); return (this.th[id] = cv.toDataURL());
  }
  /* ─── photo booth ─── */
  photo(on) {
    const g = this.g; if (on && (g.mode !== 'play' || this.panel || g.life?.card || g.life?.bye || this.lf.item)) return; if (on) g.auto.stop(); this.input?.clear(); g.photo.on = on; const b = this.el.booth; b.hidden = !on; if (g.life) this.lf.root.hidden = on; else this.hud(!on); g.cute = 0; if (!on) { g.post.mOut.uniforms.uLook.value = 0; g.snap = true; b.innerHTML = ''; return; } g.photo.fov = 34; g.photo.pose = 0; g.cam.dist0 = g.cam.dist;
    const P = t('p_poses'), L = t('p_looks'), row = (k, a, c) => `<div class="row" data-r="${k}">${a.map((x, i) => `<button aria-pressed="${i === c}" data-i="${i}">${x}</button>`).join('')}</div>`; b.innerHTML = `<button class="x" aria-label="${t('close')}">${ic('x')}</button><div class="deck">${row('pose', P, 0)}<div class="mid"><label><span>${t('p_blur')}</span><input type="range" min="0" max="1.8" step=".05" value="${g.photo.blur}"></label><button class="shot" aria-label="${t('p_snap')}"></button>${row('look', L, g.photo.look)}</div></div>`; g.post.mOut.uniforms.uLook.value = g.photo.look;
    $('.x', b).onclick = () => this.photo(false); $('input', b).oninput = (e) => { g.photo.blur = +e.target.value; }; $('.shot', b).onclick = () => this.snap(); b.querySelectorAll('.row button').forEach((q) => { q.onclick = () => { const k = q.parentNode.dataset.r; g.photo[k] = +q.dataset.i; if (k === 'look') g.post.mOut.uniforms.uLook.value = g.photo.look; q.parentNode.querySelectorAll('button').forEach((z) => z.setAttribute('aria-pressed', z === q)); }; });
  }
  snap() {
    const g = this.g, b = this.el.booth; if ($('.print', b)) return; g.sound.shutter(); const src = g.capture(), w = 1200, m = 44, port = src.width < src.height, ih = Math.round((w - m * 2) * (port ? 1.2 : .7)), c = document.createElement('canvas'); c.width = w; c.height = ih + m + 150; const x = c.getContext('2d'); x.fillStyle = '#f7f1e4'; x.fillRect(0, 0, w, c.height); const iw = w - m * 2, k = Math.max(iw / src.width, ih / src.height), cw = iw / k, ch = ih / k; x.drawImage(src, (src.width - cw) / 2, (src.height - ch) / 2, cw, ch, m, m, iw, ih); x.fillStyle = '#3a3230'; x.font = '46px Cubic, "PingFang TC", sans-serif'; x.textBaseline = 'middle'; x.fillText(`${g.life ? g.life.L.name : g.S.name}　${g.life ? t('months', g.life.L.m) : this.ln}　${this.lc}`, m + 6, ih + m + 78); x.fillStyle = '#9b8d7c'; x.font = '27px Cubic, sans-serif'; x.textAlign = 'right'; x.fillText('hamster.sectools.tw', w - m - 6, ih + m + 80);
    const p = h(`<div class="print"><img alt="${t('photo')}" src="${c.toDataURL('image/jpeg', .92)}"><div><button class="btn sv">${t('p_save')}</button>${navigator.canShare ? `<button class="btn ghost sh">${t('p_share')}</button>` : ''}<button class="btn ghost ag">${t('p_again')}</button></div></div>`); b.append(p);
    if (!g.life && g.byFire && poses[g.photo.pose] === 'sleep') g.save('nap');
    const file = (f) => c.toBlob((z) => (z ? f(z) : this.say(t('saveFail'))), 'image/png'), name = `hamster-${Date.now().toString(36)}.png`;
    $('.sv', p).onclick = () => file((z) => { const a = document.createElement('a'); a.href = URL.createObjectURL(z); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); const sh = $('.sh', p); if (sh) sh.onclick = () => file((z) => { const f = new File([z], name, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else this.shareLink(); }); $('.ag', p).onclick = () => p.remove();
  }
  shareLink() { const url = location.origin + location.pathname, text = t('shareText'); if (navigator.share) navigator.share({ title: document.title, text, url }).catch(() => {}); else navigator.clipboard?.writeText(`${text} ${url}`).then(() => this.say(t('copied'))); }
  credits(g) {
    const movie = this.film.solo; this.film.stop(true);
    this.el.cap.classList.remove('on'); const e = this.el.end; e.hidden = false; e.innerHTML = `<div class="pagein">${starSvg}<h2>${t('end_t')}</h2><p>${t(g.S.round === 2 ? 'end2' : 'end_p')}</p><nav>${movie ? '' : `<button class="btn ghost again">${nextLabel(g.S)}</button>`}<button class="btn go">${t(movie ? 'toTitle' : 'end_free')}</button><button class="btn ghost sh">${t('share')}</button></nav><section class="mvs"><div><h3>${t('mvT')}</h3><p>${t('mvP')}</p><p><a class="seed" href="${TUBE}" target="_blank" rel="noopener">${t('mvMore')}</a></p></div>${mv(MV.run, t('mvPlay'))}</section><a class="seed" href="${KOFI}" target="_blank" rel="noopener">${t('donate')}</a></div>`; e.className = 'end book'; requestAnimationFrame(() => e.classList.add('on')); $('.sh', e).onclick = () => this.shareLink(); const leave = again => { if (movie) { location.reload(); return; } e.classList.remove('on'); g.sound.suspend(false); this.fade(true); setTimeout(() => { e.hidden = true; e.innerHTML = ''; e.className = 'end'; g.S.stars = [0, 1, 2, 3, 4, 5, 6]; this.fade(false); g.auto.on = false; this.autoState(); g.beginNight();
      if (again) this.open('trail', 'again');
    }, 700); };
    $('.go', e).onclick = () => leave(false);
    if (!movie) $('.again',e).onclick = () => leave(true);
  }
}
