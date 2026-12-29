// Everything flat in life mode: bringing one home, care, work, shopping, the vet and the memoir.
import { clamp } from './gfx.js';
import { playerName } from './progress.js';
import { t, tx, fill, money, LI, EVT } from './i18n.js';
import { WORDS } from './words.js';
import { UPS, ZONES } from './decor.js';
import { ic, FACE, MV, TUBE, mv, starSvg } from './icons.js';
import { STAGE, KIT, MUST, KINDS, JOBS, SUP, ILL } from './life.js';
import { portrait } from './hamster.js';

const h = (s) => { const d = document.createElement('template'); d.innerHTML = s.trim(); return d.content.firstElementChild; }, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), next = (e) => requestAnimationFrame(() => e.classList.add('on'));
const NEED = [['bowl', 'feed'], ['water', 'water'], ['clean', 'clean'], ['fit', 'fit'], ['bond', 'bond']], CARE = ['feed', 'water', 'clean', 'treat', 'hand', 'vet'], STOCK = { feed: 'food', clean: 'bed', treat: 'corn' }, SW = { blanket: ['#6d5a4a', '#f3a3b6'], wheel: ['#d5a56f', '#8fcfb6', '#25336e'], nest: ['#7a4a2a', '#f3bd2b', '#ffdf7a'], bedding: ['#cbb89a', '#f4f0ea', '#cfc2ea'], garden: ['#cbb89a', '#86603c', '#7fe0c6'], light: ['#3a4260', '#ffc46b', '#fff0c8'], photos: ['#8a8279', '#d9a878'], wall: ['#8f877c', '#8db68f', '#eeb4a4', '#7f92d4'], rug: ['#1c5b5e', '#e0c79c', '#8f3246'], plant: ['#8a8279', '#4f8d53', '#77ad60'], corn: ['#8a8279', '#ffcb46'] };

export class LifeUI {
  constructor(ui) {
    this.ui = ui; const root = this.root = h(`<div class="lf" hidden><div class="me"><div class="disc"><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="v" cx="50" cy="50" r="46" pathLength="100"/></svg>${FACE}</div><div class="info"><p class="clk"><b><span></span> <span></span></b><i></i></p><p class="do"></p><div class="line" aria-hidden="true"><u></u>${STAGE.slice(1).map((m) => `<s style="left:${m / 30 * 100}%"></s>`).join('')}</div></div></div>
      <ul class="needs">${NEED.map(([k, i]) => `<li data-n="${k}"><span>${ic(i)}</span><b>${t('n_' + k)}</b><i></i></li>`).join('')}</ul>
      <nav class="tools"><button data-l="auto" class="tx" aria-label="${t('careToggle')}" title="${t('careToggle')}" aria-pressed="false">${ic('auto')}<span>${t('auto')}</span></button><button data-l="speed" class="tx" aria-label="${t('speed')}" title="${t('speed')}"><span>1×</span></button><div class="more"><button data-l="wide" aria-label="${t('viewRoom')}" title="${t('viewRoom')}">${ic('eye')}<span>${t('viewRoom')}</span></button><button data-l="film" aria-label="${t('film')}" title="${t('film')}">${ic('film')}<span>${t('film')}</span></button><button data-l="shoot" aria-label="${t('photo')}" title="${t('photo')}">${ic('cam')}<span>${t('photo')}</span></button><button data-l="album" aria-label="${t('album')}" title="${t('album')}">${ic('book')}<span>${t('album')}</span></button><button data-a="badges" aria-label="${t('badges')}" title="${t('badges')}">${ic('medal')}<u class="badge-dot"></u><span>${t('badges')}</span></button><button data-l="menu" aria-label="${t('settings')}" title="${t('settings')}">${ic('gear')}<span>${t('settings')}</span></button></div><button class="open" data-l="more" aria-expanded="false" aria-label="${t('menu')}">${ic('menu')}</button></nav>
      <div class="dock">${CARE.map((k) => `<button data-c="${k}">${ic(k)}<span>${t('c_' + k)}</span>${STOCK[k] ? '<em></em>' : ''}</button>`).join('')}<button class="up" data-l="room">${ic('shop')}<span>${t('store')}</span><em></em></button></div>
      <p class="tip" role="status"></p><div class="shop" hidden></div><div class="gig" hidden></div><div class="ask" hidden></div></div>`);
    ui.root.insertBefore(root, ui.el.say); const q = (s) => root.querySelector(s); this.e = { name: q('.clk b span'), m: q('.clk b span:last-child'), st: q('.clk i'), doing: q('.do'), line: q('.line u'), ring: q('.ring .v'), face: q('.face'), tip: q('.tip'), ask: q('.ask'), shop: q('.shop'), gig: q('.gig'), tools: q('.tools'), sh: q('.up em'), up: q('.up'), vet: q('[data-c=vet]'), auto: q('[data-l=auto]'), sp: q('[data-l=speed] span'), wide: q('[data-l=wide]'), st_: Object.fromEntries(Object.entries(STOCK).map(([k, s]) => [s, q(`[data-c=${k}] em`)])), need: Object.fromEntries(NEED.map(([k]) => [k, q(`[data-n=${k}]`)])) };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-c],[data-l]'); if (!b || !this.life) { this.closeTools(); return; } ui.g.sound.ui(); ui.buzz(); if (b.dataset.l !== 'more') this.closeTools(); if (b.dataset.c) this.life.care(b.dataset.c); else this[b.dataset.l](); });
  }
  get life() { return this.ui.g.life; }
  get S() { return this.ui.g.S; }
  get filming() { return !!this.ui.root.dataset.film; }
  get busy() { return !!this.item || !!this.ui.panel || !!this.pic; }
  show(v) { this.closeTools(); this.root.hidden = !v; if (!v) { this.closeShop(); this.shutAsk(true); this.e.gig.hidden = true; } else { this.ui.hud(false); this.sync(); } }
  /* ─── buttons ─── */
  setTools(open) {
    this.e.tools.classList.toggle('on', open);
    this.e.tools.querySelector('.open').setAttribute('aria-expanded', open);
  }
  more() { this.setTools(!this.e.tools.classList.contains('on')); }
  closeTools() { if (this.e.tools.classList.contains('on')) this.setTools(false); }
  auto() { const L = this.life.L; if (L.fresh) return; L.auto = !L.auto; this.life.v.st = 0; this.life.v.man = 0; this.note(t(L.auto ? 'autoCare' : 'autoCareOff')); this.sync(); this.arm(); this.ui.g.save(); }
  speed() { const L = this.life.L; L.speed = { 1: 3, 3: 0, 0: 1 }[L.speed] ?? 1; this.sync(); this.ui.g.save(); }
  wide() { const l = this.life; l.wide = !l.wide; l.v.man = 0; if (l.wide) { l.v.yaw = .62; l.v.pit = .26; } else { l.v.yaw = .22; l.v.pit = .3; } this.sync(); }
  shoot() { this.ui.photo(true); } menu() { this.ui.open('settings'); } album() { this.ui.open('album'); } film() { this.ui.film.toggle(); }
  room() { this.item ? this.closeShop() : this.openShop(this.lastItem || 'sup'); }
  sync() { const L = this.life?.L; if (!L) return; const e = this.e; e.auto.setAttribute('aria-pressed', L.auto); e.sp.textContent = L.speed ? L.speed + '×' : '❚❚'; e.sp.parentNode.classList.toggle('off', !L.speed); e.wide.classList.toggle('in', this.life.wide); e.wide.title = t(this.life.wide ? 'viewTanji' : 'viewRoom'); e.wide.setAttribute('aria-label', e.wide.title); e.wide.lastElementChild.textContent = e.wide.title; }
  pulse() { const u = this.e.up; u.classList.remove('hey'); void u.offsetWidth; u.classList.add('hey'); this.lastItem = 'sup'; }
  /* ─── small voices ─── */
  note(s, d = 3.6) { if (this.filming) return this.ui.caption(s, d + .8); const e = this.e.tip; e.textContent = s; e.classList.add('on'); clearTimeout(this.nt); this.nt = setTimeout(() => e.classList.remove('on'), d * 1000); }
  toast(s) { if (!this.filming) this.ui.push({ s }); }
  frame(dt) {
    const l = this.life, L = l.L, e = this.e; if ((this.ft = (this.ft || 0) - dt) > 0) return; this.ft = .2; this.root.classList.toggle('out', !!l.away); e.name.textContent = L.name; e.m.textContent = t('months', L.m); e.st.textContent = `${t('stages')[l.stage]} ${l.grams} g`; const sick = L.ill && !l.sickAt, d = sick && !l.asleep ? t('notWell') : t('doing')[l.doing]; if (e.doing.textContent !== d) e.doing.textContent = d; e.doing.classList.toggle('bad', !!sick); e.vet.classList.toggle('hey', !!sick); e.line.style.width = clamp((L.m + (L.frozen ? 0 : L.t)) / 30) * 100 + '%'; e.ring.style.strokeDashoffset = 100 - L.health; e.ring.classList.toggle('low', L.health < 45); e.sh.textContent = money(this.S.money).replace('NT$', ''); e.sh.classList.toggle('no', this.S.money < 0); for (const k in e.st_) { e.st_[k].textContent = L[k]; e.st_[k].classList.toggle('no', !L[k]); }
    for (const [k] of NEED) { const n = e.need[k]; n.style.setProperty('--n', L[k] / 100); n.classList.toggle('low', L[k] < 25); }
    portrait(e.face, L.coat, L.m + L.t, 0, 0, false, this.S.gear);
  }
  photo(img, cap, m) { const p = this.pic = h(`<figure class="snap"><img src="${img}" alt=""><figcaption>${esc(cap)}<small>${t('months', m)}</small></figcaption></figure>`); this.root.append(p); next(p); const end = () => { if (this.pic !== p) return; this.pic = null; p.classList.remove('on'); setTimeout(() => p.remove(), 500); }; p.onclick = end; setTimeout(end, 5200); }
  /* ─── slips of paper ─── */
  slip(html, cls = '') { const e = this.e.ask; this.closeTools(); this.closeShop(); this.pending = null; clearTimeout(this.hide_); this.pick = null; e.inert = false; e.hidden = false; e.innerHTML = `<div class="slip ${cls}">${html}</div>`; next(e); return e; }
  shutAsk(now) { const e = this.e.ask; this.pending = null; e.inert = true; e.classList.remove('on'); this.pick = null; if (this.life && !now) this.life.dismiss(); clearTimeout(this.hide_); this.hide_ = setTimeout(() => { e.hidden = true; e.innerHTML = ''; }, now ? 0 : 260); }
  // Advance decisions with the game. A hidden tab or a paused game must not
  // answer a question, start a shift or pay the vet on the player's behalf.
  later(seconds, run, resume) { this.pending = { seconds, run, resume }; }
  tickDecision(dt) {
    const task = this.pending;
    if (!task || (task.seconds -= dt) > 0) return;
    this.pending = null;
    task.run();
  }
  leaveFilm() {
    const task = this.pending;
    this.pending = null;
    task?.resume?.();
  }
  arm(ms = 6500) {
    const L = this.life?.L;
    this.pending = null;
    if (L?.auto && !L.fresh && this.pick) this.later(ms / 1000, () => this.pick(0));
  }
  opts(e, list) { let hit; e.querySelectorAll('[data-o]').forEach((n) => { n.onclick = () => { if (hit) return; hit = true; this.ui.g.sound.ui(); this.ui.buzz(); list(+n.dataset.o); }; }); }
  ask(id, ev) {
    const [, , q, a, b, src] = ev, o = Math.random() < .5 ? [[b, 1], [a, 0]] : [[a, 0], [b, 1]];
    if (this.filming) {
      this.ui.caption(tx(q), 5.4);
      this.later(5.6, () => {
        this.ui.caption(this.life.answer(0), 6);
        const finish = () => { this.life.card = null; };
        this.later(5.2, finish, finish);
      }, () => this.ask(id, ev));
      return;
    }
    const e = this.slip(`<p>${esc(tx(q))}</p><div class="opts">${o.map(([x, i]) => `<button data-o="${i}">${esc(tx(x[0]))}</button>`).join('')}</div>`), pick = (i) => { const s = this.life.answer(i); this.ui.g.sound[i ? 'spit' : 'find'](); this.after(esc(s), src ? `<small>${t('src')}：${src}</small>` : ''); }; this.opts(e, pick); this.pick = pick; this.arm();
  }
  after(s, x = '', then) { const e = this.slip(`<p>${s}</p>${x}<button class="btn go">${t('next')}</button>`), go = () => { this.shutAsk(); then?.(); }; e.querySelector('.go').onclick = go; this.pick = go; this.arm(5600); }
  choice() {
    // This choice changes the pet's future, even when the player is watching a film.
    if (this.filming) this.ui.film.stop();
    const l = this.life; l.card = 'stay'; const pick = (i) => { const L = l.L; delete L.ending; if (i) { L.frozen = true; this.note(t('stayed'), 5); } else L.last = true; this.shutAsk(); this.ui.g.save(); };
    const e = this.slip(`<p>${t('staySoon')}</p><h3>${t('stayQ')}</h3><div class="opts tall"><button data-o="1"><b>${t('stayHere')}</b><span>${t('stayHereSub')}</span></button><button data-o="0"><b>${t('stayOn')}</b><span>${t('stayOnSub')}</span></button></div>`, 'big'); this.opts(e, pick);
  }
  /* ─── the day job ─── */
  day() {
    const l = this.life, L = l.L, [a, b] = JOBS[L.job], mid = Math.round((a + b) / 200) * 100, pick = (i) => { const k = ['work', 'over', 'home'][i]; this.shutAsk(); l.job(k); }; if (this.filming) { pick(L.m % 5 === 0 ? 2 : 0); return; }
    const e = this.slip(`<p>${t('dayT')}</p><h3>${t('dayQ')}</h3><div class="opts tall three"><button data-o="0"><b>${t('d_work')}</b><span>${t('jobs')[L.job][0]}<br>${t('about', money(mid))}</span></button><button data-o="1"><b>${t('d_over')}</b><span>${t('d_overSub')}<br>${t('about', money(mid * 1.5))}</span></button><button data-o="2"><b>${t('d_home')}</b><span>${t('d_homeSub')}</span></button></div><p class="bal">${coin}${money(this.S.money)}</p>`, 'big early'); this.opts(e, pick); this.pick = () => pick(this.S.money > 9000 && L.m % 3 === 0 ? 2 : 0); this.arm(4200);
  }
  /** Three quick taps while Tanji sleeps at home. */
  gig(job) {
    const e = this.e.gig, A = this.life.away, L = this.life.L; let n = 0, sum = 0, v = 0, dir = 1, z = 0, sp = 0, raf = 0, last = performance.now(), stop = false; e.hidden = false; e.className = 'gig ' + job; e.innerHTML = `<p>${t('gig')[job]}</p><button class="play" aria-label="${t('gig')[job]}"><span class="g"><i></i><u></u></span></button><div class="dots"><s></s><s></s><s></s></div><b class="res"></b><button class="skip">${t('skip')}</button>`; next(e); const G = e.querySelector('.g'), res = e.querySelector('.res'), dots = e.querySelectorAll('s');
    const round = () => { v = 0; dir = 1; stop = false; z = job === 'night' ? .5 : job === 'code' ? .82 : .58 + Math.random() * .26; sp = .62 + n * .16 + Math.random() * .1; G.style.setProperty('--z', z); res.textContent = ''; }, done = () => { cancelAnimationFrame(raf); if (this.life?.away === A) { A.score = n ? sum / 3 : .5; A.busy = false; } e.classList.remove('on'); setTimeout(() => { e.hidden = true; e.innerHTML = ''; }, 260); };
    const hit = () => { if (stop || n > 2) return; stop = true; const d = Math.abs(v - z), r = d < .035 ? 2 : d < .1 ? 1 : 0; sum += [.25, .7, 1][r]; dots[n].className = 'r' + r; res.textContent = t('gigR')[r]; this.ui.g.sound[r === 2 ? 'star' : r ? 'find' : 'spit'](); this.ui.buzz(); n++; setTimeout(n > 2 ? done : round, 700); };
    const f = (now) => { if (e.hidden || this.life?.away !== A) { cancelAnimationFrame(raf); return; } raf = requestAnimationFrame(f); const dt = Math.min(.05, (now - last) / 1000); last = now; if (this.ui.panel) return; if (!stop) { v += dir * sp * dt; if (v > 1) { v = 1; dir = -1; } if (v < 0) { v = 0; dir = 1; } if (L.auto && Math.abs(v - z) < .06 && Math.random() < .5) hit(); } G.style.setProperty('--v', v); }; round(); raf = requestAnimationFrame(f); this.hit = hit;
    e.querySelector('.play').addEventListener('pointerdown', (q) => { q.preventDefault(); hit(); }); e.querySelector('.play').addEventListener('keydown', (q) => { if (q.code === 'Space' || q.code === 'Enter') { q.preventDefault(); if (!q.repeat) hit(); } }); e.querySelector('.play').focus({ preventScroll: true }); e.querySelector('.skip').onclick = done;
  }
  /* ─── the vet ─── */
  sick(id) {
    const s = fill(t('ills')[id][0]); if (this.filming) {
      this.ui.caption(s, 5);
      this.later(5.2, () => { this.life.ask('vet'); }, () => this.sick(id));
      return;
    }
    const pick = (i) => { if (i) { this.shutAsk(); this.note(t('notWell')); } else { this.life.ask('vet'); } }, e = this.slip(`<p>${esc(s)}</p><div class="opts"><button data-o="0">${t('v_go')}</button><button data-o="1">${t('v_wait')}</button></div>`); this.opts(e, pick); this.pick = pick; this.arm();
  }
  clinic(rush) {
    const l = this.life, L = l.L, S = this.S, id = L.ill?.id, x = id && t('ills')[id], fee = Math.round((id ? ILL[id][2] : 300) * (rush ? 1.4 : 1) / 10) * 10, kg = t(L.kg > 5 ? 'w_hi' : L.kg < -4 ? 'w_lo' : 'w_ok'), old = id === 'lump', fin = (soft) => { const owe = S.money < fee; l.cure(soft, rush); this.ui.g.sound.done(); if (id) this.after(esc(fill(soft ? t('v_softR') : x[3])), owe ? `<small>${t('v_owe')}</small>` : ''); else this.shutAsk(); };
    if (this.filming) {
      this.ui.caption(fill(id ? x[1] : t('v_rush')), 6.4);
      this.later(6.6, () => {
        l.cure(false, rush);
        if (id) this.ui.caption(fill(x[3]), 5.4);
        l.card = null;
      }, () => this.clinic(rush));
      return;
    }
    const row = (k, v) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`, e = this.slip(`<h3>${t('v_slip')}<span>${esc(L.name)}　${t('months', L.m)}</span></h3><dl>${id || rush ? row('v_sign', esc(rush ? t('v_rush') : fill(x[0]))) : ''}${row('v_find', esc(id ? fill(x[1]) : fill(t('v_fine'), l.grams, kg)))}${id ? row('v_do', esc(x[2])) : ''}${row('v_fee', `<b>${money(fee)}</b>　<small>${coin}${money(S.money)}</small>`)}</dl><div class="opts">${id ? `<button data-o="0">${esc(x[2])}</button>${old ? `<button data-o="1">${esc(fill(t('v_soft')))}</button>` : ''}` : `<button data-o="0">${t(rush ? 'v_home' : 'v_check')}</button>`}${rush || old ? '' : `<button data-o="2" class="q">${t('v_later')}</button>`}</div>`, 'big vet'), pick = (i) => (i === 2 ? this.shutAsk() : fin(i === 1)); this.opts(e, pick); this.pick = pick; this.arm(7500);
  }
  /* ─── from the very start ─── */
  adopt() {
    const l = this.life, L = l.L, g = this.ui.g, S = g.S; this.root.classList.add('adopting'); let kind = Math.max(0, KINDS.indexOf(L.coat)), pack = new Set(['food']); const base = L.name, budget = Math.max(3000, S.money);
    const from = () => { const e = this.slip(`<h3>${t('ad_from')}</h3><div class="opts tall"><button data-o="0"><b>${t('ad_shel')}</b><span>${t('ad_shelSub')}</span></button><button data-o="1"><b>${t('ad_shop')}　${money(450)}</b><span>${t('ad_shopSub')}</span></button></div>`, 'big low'); this.opts(e, (i) => { L.from = i ? 'shop' : 'shel'; choose(); }); };
    const choose = () => {
      const k = KINDS[kind], K = t('kinds')[k], e = this.slip(`<p>${t('ad_pick')}</p><div class="turn"><button class="pv" aria-label="${t('prev')}">‹</button><div><h3>${K[0]}</h3><p>${K[1]}</p></div><button class="nx" aria-label="${t('nextOne')}">›</button></div><label class="nm"><span>${t('ad_name')}</span><input type="text" maxlength="12" value="${esc(L.name)}"></label><button class="btn go">${esc(fill(t('ad_this'), L.name))}</button>`, 'big low'), q = (s) => e.querySelector(s), spin = (d) => { g.sound.squeak(); kind = (kind + d + KINDS.length) % KINDS.length; L.coat = KINDS[kind]; g.ham.setCoat(L.coat); l.aq = -1; choose(); }; L.coat = k; g.ham.setCoat(k); l.aq = -1; q('.pv').onclick = () => spin(-1); q('.nx').onclick = () => spin(1); q('input').oninput = (v) => { L.name = playerName(v.target.value.trim()) || base; q('.go').textContent = fill(t('ad_this'), L.name); }; q('.go').onclick = () => { g.sound.ui(); basket(); };
    };
    const basket = () => {
      const N = t('kit'), cost = () => [...pack].reduce((a, k) => a + KIT[k], L.from === 'shop' ? 450 : 0), e = this.slip(`<h3>${t('ad_list')}</h3><p>${t('ad_listSub', money(budget))}</p><div class="kit">${Object.keys(KIT).map((k) => `<label><input type="checkbox" value="${k}" ${pack.has(k) ? 'checked' : ''}><span>${N[k]}</span><em>${money(KIT[k])}</em></label>`).join('')}</div><button class="btn go"></button>`, 'big'), go = e.querySelector('.go'), up = () => { go.textContent = `${t('ad_pay')}　${money(cost())}`; }; up(); e.querySelectorAll('input').forEach((i) => { i.onchange = () => { g.sound.ui(); i.checked ? pack.add(i.value) : pack.delete(i.value); up(); }; });
      go.onclick = () => { const W = t('kitWhy'), fix = [...MUST.filter((k) => !pack.has(k)), ...Object.keys(KIT).filter((k) => pack.has(k) && !MUST.includes(k))]; g.sound.find(); const e2 = this.slip(`<h3>${fix.length ? t('ad_fix') : t('ad_ok')}</h3>${fix.length ? `<ul class="fix">${fix.map((k) => `<li class="${MUST.includes(k) ? 'add' : 'cut'}"><b>${N[k]}</b><span>${W[k]}</span></li>`).join('')}</ul>` : ''}<button class="btn go">${t('next')}</button>`, 'big'); e2.querySelector('.go').onclick = () => { job(); }; };
    };
    const job = () => { const J = t('jobs'), e = this.slip(`<h3>${t('ad_job')}</h3><div class="opts tall three">${Object.keys(JOBS).map((k, i) => `<button data-o="${i}"><b>${J[k][0]}</b><span>${J[k][1]}</span></button>`).join('')}</div>`, 'big'); this.opts(e, (i) => { L.job = Object.keys(JOBS)[i]; home(); }); };
    const home = () => { this.shutAsk(); this.ui.fade(true); setTimeout(() => {
      // Charge once, only when the adoption is actually complete.
      if (!L.spent) {
        S.money = budget;
        l.pay(-MUST.reduce((a, k) => a + KIT[k], L.from === 'shop' ? 450 : 0));
      }
      L.food = 4; L.bed = 3; L.corn = 3;
      const T = { tanji: { kg: 1 }, sable: { fit: 62 }, pearl: { bond: 8 }, robo: { bond: 12, fit: 55 } }[L.coat] || {}; Object.assign(L, T); L.fresh = false; l.note_('home', { from: L.from, g: l.grams }); this.root.classList.remove('adopting'); l.start(); this.ui.fade(false); this.ui.enter({ k: t('months', 1), t: L.name, i: tx(WORDS.snaps.arrive) }); this.root.hidden = false; this.ui.hud(false); g.save(); }, 700); }; from();
  }
  /* ─── shop ─── */
  openShop(id) { const l = this.life; if (!l || l.card || l.bye || l.away || l.L.fresh) return; this.item = this.lastItem = id; this.try_ = null; l.focusOn(id === 'sup' ? null : id); clearTimeout(this.shT); this.e.shop.hidden = false; this.root.classList.add('shopping'); this.drawShop(); next(this.e.shop); }
  closeShop() { if (!this.item) return; const g = this.ui.g; if (this.item !== 'sup') g.decor.set(this.item, g.S.room[this.item] || 0); this.item = null; if (g.life) g.life.focusOn(null); this.root.classList.remove('shopping'); this.e.shop.classList.remove('on'); this.shT = setTimeout(() => { if (!this.item) this.e.shop.hidden = true; }, 300); }
  owned(id) { return this.S.own?.[id] || [0]; }
  drawShop() {
    const g = this.ui.g, S = g.S, l = this.life, L = l.L, id = this.item, e = this.e.shop, y = e.querySelector('.items')?.scrollLeft || 0, all = Object.keys(UPS).reduce((a, k) => a + UPS[k].length - 1, 0), mine = Object.keys(UPS).reduce((a, k) => a + this.owned(k).length - 1, 0); let b;
    if (id === 'sup') { const N = t('sup'); b = `<ul class="sup">${Object.keys(SUP).map((k) => `<li><i>${ic({ food: 'feed', bed: 'clean', corn: 'treat' }[k])}</i><div><b>${N[k][0]}</b><small>${N[k][1]}　${t('have', L[k])}</small></div><button class="btn" data-b="${k}" ${S.money < SUP[k][0] ? 'disabled' : ''}>${money(SUP[k][0])}</button></li>`).join('')}</ul><p class="hint">${t('purseHow')}</p>`; } else {
      const N = t('ups')[id], cur = S.room[id] || 0, sel = this.try_ ?? cur, own = this.owned(id), has = own.includes(sel), price = UPS[id][sel]; b = `<div class="styles">${UPS[id].map((c, i) => `<button data-v="${i}" aria-pressed="${i === sel}"><i style="background:${SW[id][i]}"></i><b>${i ? N[i] : t('base')}</b><small>${i === cur ? t('using') : own.includes(i) ? t('use') : money(c)}</small></button>`).join('')}</div><button class="btn buy" ${sel === cur || !has && S.money < price ? 'disabled' : ''}>${sel === cur ? t('using') : has ? t('use') : S.money < price ? t('poor') : `${t('buy')}　${N[sel]}　${money(price)}`}</button><p class="hint">${t('owned', mine, all)}　${t('roomSub')}</p>`; }
    e.innerHTML = `<header><h2>${t('store')}</h2><span class="purse" title="${t('purseHow')}">${coin}${money(S.money)}</span><button class="x" aria-label="${t('close')}">${ic('x')}</button></header><div class="items"><section><h3>${t('daily')}</h3><div><button data-i="sup" aria-pressed="${id === 'sup'}">${t('daily')}</button></div></section>${Object.entries(ZONES).map(([z, A]) => `<section><h3>${t(z)}</h3><div>${A.map((k) => `<button data-i="${k}" aria-pressed="${k === id}"><i style="background:${SW[k][S.room[k] || 0]}"></i>${t('ups')[k][0]}</button>`).join('')}</div></section>`).join('')}</div>${b}`;
    e.querySelector('.items').scrollLeft = y; e.querySelector('.x').onclick = () => this.closeShop(); e.querySelectorAll('[data-i]').forEach((q) => { q.onclick = () => { g.sound.ui(); if (id !== 'sup') g.decor.set(id, S.room[id] || 0); this.item = this.lastItem = q.dataset.i; this.try_ = null; l.focusOn(this.item === 'sup' ? null : this.item); this.drawShop(); }; });
    e.querySelectorAll('[data-b]').forEach((q) => { q.onclick = () => { if (l.buy(q.dataset.b)) g.sound.find(); this.drawShop(); this.ft = 0; }; }); e.querySelectorAll('[data-v]').forEach((q) => { q.onclick = () => { g.sound.ui(); this.try_ = +q.dataset.v; g.decor.set(id, this.try_); this.drawShop(); }; });
    const by = e.querySelector('.buy'); if (by) by.onclick = () => { const cur = S.room[id] || 0, sel = this.try_ ?? cur, own = this.owned(id); if (!own.includes(sel)) { l.pay(-UPS[id][sel]); (S.own ??= {})[id] = [...own, sel]; l.note_('room', { id, i: sel }); g.sound.star(); } else g.sound.find(); S.room[id] = sel; this.try_ = null; g.decor.set(id, sel); g.save(); this.drawShop(); this.ft = 0; };
  }
  /* ─── the memoir ─── */
  /** Written from what actually happened: [{title, range, photo, caption, lines}]. */
  chapters(L) {
    const done = L.last || L.frozen, out = []; STAGE.forEach((a, i) => { const z = (STAGE[i + 1] || 99) - 1; if (L.m < a) return; const lines = L.log.filter((x) => x.m >= a && x.m <= z).map((x) => { let s = ''; if (x.k === 'home') s = fill(t('memoFrom')[x.from], x.g); if (x.k === 'ev') { const E = EVT[x.id]; if (E) s = tx(E[2]) + (LI === 1 ? ' ' : '') + tx(E[3 + x.i][1]); } if (x.k === 'ill') { const I = t('ills')[x.id]; s = fill(I[0]) + (LI === 1 ? ' ' : '') + fill(x.soft ? t('v_softR') : I[3]); } if (x.k === 'room') s = t('memoRoom', t('ups')[x.id][x.i]); return s && [x.m, s]; }).filter(Boolean), p = L.album.find((q) => q.k === ['arrive', 'young', 'grown', 'mature', 'old'][i]); out.push({ title: t('stages')[i], range: a === Math.min(z, L.m) ? t('months', a) : `${a}–${t('months', Math.min(z, L.m))}`, img: p?.img, cap: p && tx(WORDS.snaps[p.k]), lines }); }); const s = L.album.find((q) => q.k === 'star'); if (done && s) out.push({ title: '', img: s.img, cap: tx(WORDS.snaps.star), lines: [] }); return out;
  }
  memo(L) { return `<div class="memo">${this.chapters(L).map((c) => `<section>${c.img ? `<figure><img src="${c.img}" alt=""><figcaption>${esc(c.cap)}</figcaption></figure>` : ''}<div>${c.title ? `<h3>${c.title}<small>${c.range}</small></h3>` : ''}${c.lines.length ? `<ol>${c.lines.map(([m, s]) => `<li><i>${t('months', m)}</i>${esc(s)}</li>`).join('')}</ol>` : c.title ? `<p>${t('memoEmpty')}</p>` : ''}</div></section>`).join('')}<p class="sum">${t('memoWork', L.work, money(L.earned), money(L.spent))}</p></div>`; }
  shelf() { const P = this.S.past; return P.length ? `<h3>${t('shelf')}</h3><ul class="past">${P.map((p) => `<li>${starSvg}<b>${esc(p.name)}</b><small>${t('months', p.m)}</small></li>`).join('')}</ul>` : ''; }
  albumBody() { const L = this.life.L; return `<p class="hint">${t('memoSoFar', L.m)}　${t('albumNone')}</p>${this.memo(L)}<button class="btn sv">${t('memoSave')}</button>${this.shelf()}`; }
  end() {
    const ui = this.ui, g = ui.g, L = g.life.L, S = g.S, e = ui.el.end, last = S.past[S.past.length - 1], km = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + ' km' : Math.floor(v) + ' m'); ui.film.stop(true); this.lastSum = fill(t('lifeSum'), last.m, km(last.wheel), last.seeds); e.hidden = false; e.className = 'end book'; e.innerHTML = `<div class="pagein">${starSvg}<h2>${t('memo')}</h2><p>${this.lastSum}</p>${this.memo(L)}<p><button class="btn ghost sv">${t('memoSave')}</button></p><section class="mvs"><div><h3>${t('mvT')}</h3><p>${t('mvP')}</p><p><a class="seed" href="${TUBE}" target="_blank" rel="noopener">${t('mvMore')}</a></p></div>${mv(MV.song, t('mvPlay'))}</section><nav><button class="btn go">${t('visit')}</button><button class="btn ghost ag">${t('again')}</button><button class="btn ghost hm">${t('toTitle')}</button></nav><small>${t('keepRoom')}</small></div>`; e.scrollTop = 0; next(e);
    const out = (f) => { e.classList.remove('on'); ui.fade(true); g.sound.suspend(false); setTimeout(() => { e.hidden = true; e.innerHTML = ''; e.className = 'end'; f(); ui.fade(false); }, 700); }; e.querySelector('.sv').onclick = () => this.saveMemo(L); e.querySelector('.go').onclick = () => out(() => g.life.visit()); e.querySelector('.ag').onclick = () => out(() => { S.life = null; g.life.stop(); ui.raise(); }); e.querySelector('.hm').onclick = () => { S.life = null; if (g.save()) location.reload(); else { S.life = L; ui.saves.show(true); } };
  }
  /** The whole memoir as one tall picture. */
  async saveMemo(L) {
    const W = 1080, M = 84, F = (n, f = 'Cubic, "PingFang TC", "Hiragino Sans", sans-serif') => `${n}px ${f}`, c = document.createElement('canvas'), x = c.getContext('2d'), C = this.chapters(L), im = await Promise.all(C.map((q) => q.img && new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = q.img; })));
    const wrap = (s, w) => { const u = LI === 1 ? s.split(/(?<= )/) : [...s], o = ['']; for (const k of u) { if (x.measureText(o[o.length - 1] + k).width > w && !/^[，。、；：！？」』）]$/.test(k)) o.push(''); o[o.length - 1] += k; } return o; };
    const draw = (paint) => { let y = 150; const put = (s, n, col, w = W - M * 2, X = M, lh = 1.65) => { x.font = F(n); for (const l of wrap(s, w)) { if (paint) { x.fillStyle = col; x.fillText(l, X, y); } y += n * lh; } }; put(t('memo'), 72, '#3a2a20'); y += 6; put(this.lastSum || t('memoSoFar', L.m), 30, '#8a5a2e'); y += 46; C.forEach((q, i) => { if (im[i]) { const w = W - M * 2, H = w * .62, k = Math.max(w / im[i].width, H / im[i].height); if (paint) { x.save(); x.beginPath(); x.rect(M, y - 30, w, H); x.clip(); x.drawImage(im[i], M + (w - im[i].width * k) / 2, y - 30 + (H - im[i].height * k) / 2, im[i].width * k, im[i].height * k); x.restore(); } y += H + 24; put(q.cap, 28, '#8a5a2e'); y += 44; } if (q.title) { put(`${q.title}　${q.range}`, 44, '#3a2a20'); y += 4; } if (q.title && !q.lines.length) put(t('memoEmpty'), 30, '#4a382c'); q.lines.forEach(([m, s]) => { const y0 = y; x.font = F(26); if (paint) { x.fillStyle = '#a06a34'; x.fillText(t('months', m), M, y0); } put(s, 30, '#4a382c', W - M * 2 - 170, M + 170); y += 12; }); y += 54; }); put(t('memoWork', L.work, money(L.earned), money(L.spent)), 30, '#3a2a20'); y += 30; put('hamster.sectools.tw', 26, '#a99a84'); return y; };
    c.width = W; c.height = 10; x.textBaseline = 'alphabetic'; const H = Math.min(15000, Math.ceil(draw(false)) + 30); c.height = H; x.fillStyle = '#f3e7cf'; x.fillRect(0, 0, W, H); draw(true); c.toBlob((b) => { if (!b) { this.note(t('saveFail')); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'hamster-memoir.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', .88);
  }
}
export const coin = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 9.500h8M12 7v10M9 13.500h6"/></svg>';
