// A hamster's life: you are the human now. Tanji lives here alone; you fill bowls, tidy up and watch the coat turn white.
import { T, v3, clamp, lerp, damp, smooth, wrapAngle } from './gfx.js';
import { SPOT, CAGE } from './world.js';
import { FOCUS, ZONES } from './decor.js';
import { t, tx, fill, money, EVT } from './i18n.js';
import { WORDS } from './words.js';
import { newborn } from './progress.js';
export { newborn };

const MONTH = 46; // seconds of watching per month of life
export const STAGE = [1, 3, 7, 13, 19], SNAP = ['arrive', 'young', 'grown', 'mature', 'old'];
const STAND = { water: v3(-66, 26, -131), sand: v3(-57, 25, -94), wheel: v3(-134, 27, -121), nest: v3(-95, 24, -131), front: v3(-88, 26, -84) };
/** Things to buy: price, how much is in a pack. */
export const SUP = { food: [240, 4], bed: [280, 3], corn: [80, 5] }, KIT = { food: 240, bed: 280, wheel: 520, nest: 340, sand: 180, bottle: 120, ball: 260, cotton: 90, soap: 150 }, MUST = ['food', 'bed', 'wheel', 'nest', 'sand', 'bottle'];
export const KINDS = ['tanji', 'sable', 'pearl', 'robo'], JOBS = { cafe: [1000, 1300], code: [350, 2300], night: [1500, 1800] };
/** Illnesses: first month, last month, fee, how fast it wears you down. */
export const ILL = { wettail: [1, 4, 900, 34], pouch: [3, 15, 700, 20], teeth: [5, 20, 600, 18], eye: [6, 19, 500, 14], lump: [17, 40, 1200, 10] };
const HOME = v3(-94.6, 24.3, -132.4);

export class Life {
  constructor(game, ui) {
    this.g = game; this.ui = ui; const S = game.S; this.L = S.life ??= newborn(S.name); this.away = null; this.film = 0; this.act = null; this.last = ''; this.pose = null; this.asleep = false; this.night = false; this.shot = null; this.card = null; this.done = false;
    this.v = { yaw: .22, pit: .3, k: 1, D: 120, x: -95, y: 34, z: -110, cy: .7, cp: .5, man: 0, shot: 0, st: 0 }; this.wide = false; this.look = null; this.peek = false; this.pace = 1; this.bowlN = -1; this.wh0 = S.st.wheel; this.sd0 = S.seeds; this.say = 0;
  }
  pay(v, k) { const S = this.g.S; S.money += v; if (v < 0) this.L.spent -= v; else if (k === 'work') this.L.earned += v; }
  note_(k, d) { const L = this.L; L.log.push({ m: L.m, k, ...d }); if (L.log.length > 90) L.log.shift(); }
  start() {
    const g = this.g, W = g.world; g.mode = 'play'; g.auto.stop(); g.auto.on = false; g.cheek = []; g.carry = null; g.act = null; g.wh.on = false; g.pos.set(-86, 27, -108); g.vel.set(0, 0, 0); g.face = .4; g.stam = 1; g.noise = 0; g.human = 'sleep'; g.starCarried = -1; for (const i of g.items) i.on = true; W.bedding.settle(1); g.syncItems(); g.restore(); W.setDoor(false); W.starMesh.forEach((m) => { if (!m.fixed) m.visible = false; });
    W.L.warm.position.set(-86, 92, -78); W.L.warm.target.position.set(-94, 24, -112); W.L.warm.intensity = 12500; W.L.fill.intensity = 900; g.ham.setCoat(this.L.coat); g.snap = true; this.aq = -1; const milestone = SNAP[this.stage];
    if (!this.L.album.some(p => p.k === milestone)) this.shot = milestone;
    this.pick(); this.grow(); this.light(1);
    // Returning from the browser's background can recreate the whole page.
    // Resume pending choices and the memoir without aging another month.
    if (this.L.ending === 'memo') {
      this.done = true;
      this.ui.show(false);
      this.ui.end();
      return;
    }
    if (this.L.ending === 'farewell') { this.farewell(); return; }
    this.ui.show(true);
    if (this.L.ending === 'choice') this.ui.choice();
    else if (this.L.prompt) this.ask(this.L.prompt);
    if (this.L.fresh) { g.pos.set(-78, W.bedding.at(-78, -106), -106); g.face = .44; this.ui.adopt(); } g.decor.hang(this.L.album.map((a) => a.img).filter(Boolean)); g.save();
  }
  stop() { const g = this.g; g.ham.group.scale.setScalar(1); g.ham.setCoat(g.S.coat); g.world.setDay(0); g.world.lone.visible = false; g.auto.stop(); this.ui.show(false); g.life = null; g.wh.on = false; }

  /* ─── time ─── */
  get hour() { const x = this.L.t, h = x < .12 ? 17 + x / .12 * 2 : x < .82 ? 19 + (x - .12) / .7 * 10 : 29 + (x - .82) / .18 * 12; return h; }
  get stage() { let i = 0; STAGE.forEach((s, k) => { if (this.L.m >= s) i = k; }); return i; }
  get span() { return 20 + Math.round(this.L.care * 8); }
  tick(dt) {
    const g = this.g, L = this.L, I = g.input; I.x = I.y = 0; I.run = false; if (this.bye) { this.byeStep(dt); return; } if (L.fresh) { this.light(dt); g.clock = 20 * 60; this.grow(); return; }
    // A movie temporarily runs at normal speed with care enabled. Keep the
    // player's speed and care settings intact, including in background saves.
    const speed = this.ui.filming ? 1 : L.speed;
    if (speed && !this.ui.busy) this.ui.tickDecision(dt);
    if (this.away) { this.awayStep(dt); return; }
    const k = this.card || this.ui.busy ? 0 : dt * speed / MONTH;
    if (k) {
      L.t += k; const wheelLv = g.S.room.wheel || 0; L.bowl = Math.max(0, L.bowl - k * 88); L.water = Math.max(0, L.water - k * 70); L.clean = Math.max(0, L.clean - k * 40); L.fit += (clamp(56 + wheelLv * 9 + (g.S.room.garden || 0) * 4 - Math.max(0, L.m - 15) * 4.5 - Math.max(0, L.kg) * 1.3, 8, 96) - L.fit) * k * .7; L.bond = clamp(L.bond - k * 2.2, 0, 100); L.kg += k * (L.bowl > 1 ? .25 : -4) - L.kg * k * .12; L.kg = clamp(L.kg, -12, 22);
      const q = ((L.bowl > 1) * 1.2 + (L.water > 1) * 1.2 + clamp(L.clean / 42) + clamp(L.fit / 40) + 1 - clamp(Math.abs(L.kg) / 16)) / 5.4; L.health = clamp(L.health + (Math.max(30, 100 * q - Math.max(0, L.m - 20) * 2.6) - L.health) * k * 1.1, 0, 100); L.care += ((L.health + L.bond) / 200 - L.care) * k * .22; if (L.ill) L.health = Math.max(3, L.health - ILL[L.ill.id][3] * k);
      if (L.health < 24 && !this.card && L.rush !== L.m) { L.rush = L.m; this.ask('rush'); return; }
      if (L.ill && this.sickAt && L.t >= this.sickAt && !this.shot && !this.card) { this.sickAt = 0; this.ask('sick'); return; } if (this.ev && L.t >= this.evAt && !this.shot && !this.card && !this.dawn && (this.ev !== 'home' || g.auto.home() || L.t > .6)) { this.ask(this.ev); return; } if (L.t >= .95 && !this.dawn && !this.asleep && !g.wh.on) { g.auto.stop(); g.pos.copy(HOME); g.vel.set(0, 0, 0); g.cheek = []; g.act = null; this.act = null; this.asleep = true; } if (L.t >= .82 && (this.asleep || L.t >= .97) && !this.dawn && !this.card && !this.bye) { this.dawn = true; if (!L.last) { this.ask('day'); return; } } if (L.t >= 1) this.month(); if (L.auto || this.ui.filming) this.careFor(dt);
    }
    g.clock = (this.hour % 24) * 60 + (this.hour >= 24 ? 1440 : 0); this.light(dt); this.fillBowl(); this.grow(); this.snapIfReady(); this.ui.frame(dt);
  }
  light(dt) { const h = this.hour % 24, on = this.look && this.look !== 'light' && this.look !== 'corn' && ZONES.around.includes(this.look) ? .8 : 0; this.lamp = damp(this.lamp || 0, on, 4, dt); const k = Math.max(this.lamp, smooth(5, 7.6, h) * (1 - smooth(16.6, 19, h))); this.g.world.setDay(k); this.g.world.L.warm.intensity = lerp(12500, 3000, k); this.night = h >= 19 || h < 5; }
  grow() { const m = this.L.m + this.L.t, g = this.g, s = lerp(.56, 1, smooth(1, 5, m)) * (1 + clamp(this.L.kg / 60, -.08, .16)); g.ham.group.scale.setScalar(s); this.size = s; this.pace = m > 17 ? lerp(1, .52, smooth(17, 23, m)) : 1; const q = Math.round(m * 6); if (q !== this.aq) { this.aq = q; g.ham.setAge(m); } }
  get grams() { return Math.round(lerp(14, 43, smooth(1, 5.5, this.L.m + this.L.t)) - Math.max(0, this.L.m - 19) * .5 + this.L.kg); }
  fillBowl() { const n = Math.ceil(this.L.bowl / 100 * 44); if (n === this.bowlN) return; this.bowlN = n; let i = 0; for (const it of this.g.items) if (it.bowl) it.on = i++ < n; this.g.syncItems(); }
  pick() { const L = this.L, m = L.m; this.ev = null; if (L.frozen || L.log.some(x => x.k === 'ev' && x.m === m)) return; const c = Object.keys(EVT).filter((k) => !L.ev.includes(k) && m >= EVT[k][0] && m <= EVT[k][1]); if (!c.length) return; const late = c.filter((k) => EVT[k][1] - m < 2), must = m === 1 && c.includes('home') ? 'home' : late[0]; if (!must && Math.random() < .22) return; this.ev = must || c[(Math.random() * c.length) | 0]; this.evAt = this.ev === 'guest' ? .74 : m === 1 ? .3 : .34 + Math.random() * .3; }
  month() {
    const g = this.g, L = this.L; L.t = this.late ? .34 : 0; this.late = false; this.dawn = false; if (L.frozen) { g.save(); return; } L.m++; const i = STAGE.indexOf(L.m); if (i > 0) this.shot = SNAP[i]; this.ui.toast(t('monthEnd', L.m)); this.pick(); if (L.last) { this.farewell(); g.save(); return; } if (L.m >= this.span) { L.ending = 'choice'; this.ui.choice(); g.save(); return; } if (L.m === 20) this.ui.note(t('staySoon')); this.sicken(); g.save();
  }
  /** Now and then something is wrong. Never twice in a row, never the same thing twice. */
  sicken() { const L = this.L; if (L.ill) { this.ui.note(t('v_bad')); return; } const c = Object.keys(ILL).filter((k) => !L.had.includes(k) && L.m >= ILL[k][0] && L.m <= ILL[k][1]); if (!c.length || L.m - L.illAt < 4 || L.m < 2) return; const must = c.find((k) => ILL[k][1] - L.m < 1) || L.m === 8 && !L.had.length; if (!must && Math.random() > .34) return; const id = typeof must === 'string' ? must : c[(Math.random() * c.length) | 0]; L.ill = { id, m: L.m }; L.had.push(id); L.illAt = L.m; this.ev = null; this.sickAt = .22; }
  /* ─── work ─── */
  job(kind) {
    const L = this.L, g = this.g; this.card = null; this.asleep = true; this.act = null; this.pose = 'sleep'; g.auto.stop(); if (g.wh.on) g.leaveWheel(); g.cheek = []; g.act = null; g.pos.copy(HOME); g.vel.set(0, 0, 0); const [a, b] = JOBS[L.job]; this.away = { kind, p: 0, t0: Math.max(L.t, .81), pay: kind === 'home' ? 0 : (a + Math.random() * (b - a)) * (kind === 'over' ? 1.5 : 1), score: .7, busy: kind !== 'home' }; this.v.man = 0; g.snap = true; if (kind !== 'home') { this.ui.note(t('leave'), 4); if (this.ui.filming) this.away.busy = false; else this.ui.gig(L.job); }
  }
  awayStep(dt) {
    const g = this.g, L = this.L, A = this.away; A.p = Math.min(A.busy ? .72 : 1, A.p + dt / (A.kind === 'home' ? 5 : 8)); L.t = lerp(A.t0, .995, A.p); L.bowl = Math.max(0, L.bowl - dt * .6); g.clock = (this.hour % 24) * 60 + (this.hour >= 24 ? 1440 : 0); this.light(dt); this.fillBowl(); this.ui.frame(dt); this.g.pos.copy(HOME); if (A.p < 1) return;
    this.away = null; g.snap = true; if (A.kind === 'home') { L.bond = Math.min(100, L.bond + 8); L.health = Math.min(100, L.health + 2); this.ui.note(t('homeDay'), 5); } else { const v = Math.round(A.pay * (.8 + .3 * A.score) / 10) * 10; this.pay(v, 'work'); L.work++; if (A.kind === 'over') { L.bond = Math.max(0, L.bond - 6); this.late = true; } if (L.job === 'night') { L.bond = Math.max(0, L.bond - 3); this.late ||= Math.random() < .5; } if (L.job === 'code') L.bond = Math.min(100, L.bond + 2); this.ui.toast(t('paid', money(v))); if (this.late) this.ui.note(t('lateHome'), 5); g.sound.find(); } this.month();
  }
  buy(k) { const [c, n] = SUP[k], S = this.g.S; if (S.money < c) return false; this.pay(-c); this.L[k] += n; this.g.save(); return true; }

  /* ─── you ─── */
  care(k) {
    const g = this.g, L = this.L, n = (s) => this.ui.note(t(s)), heart = (c) => { g.sparkle(v3(g.pos.x, g.pos.y + 6, g.pos.z), c); }; if (this.bye || this.card) return;
    if (k === 'feed') { if (L.bowl > 82) return n('r_feedFull'); if (L.food < 1) return this.none('food'); L.food--; L.bowl = 100; g.sound.burst(1900, 1.2, .3, .14); g.puff(v3(SPOT.bowl.x, SPOT.bowl.y + 4, SPOT.bowl.z), 5, '#dcc39a', 6, 4, .3); g.save(); return n('r_feed'); }
    if (k === 'water') { L.water = 100; g.sound.sip(); g.save(); return n('r_water'); }
    if (k === 'clean') { if (L.clean > 78) return n('r_cleanNo'); if (L.bed < 1) return this.none('bed'); L.bed--; L.clean = Math.min(100, L.clean + 62); g.world.bedding.settle(1); g.syncItems(); g.sound.dig(); g.save(); return n('r_clean'); }
    if (k === 'treat') { if (L.treat === L.m && !L.frozen) return n('r_treatMany'); if (this.asleep) { L.bond = Math.max(0, L.bond - 3); g.save(); return n('r_wake'); } if (L.corn < 1) return this.none('corn'); L.corn--; L.treat = L.m; L.bond = Math.min(100, L.bond + 7); L.kg += 1.6; this.now('treat'); heart(6); g.save(); return n('r_treat'); }
    if (k === 'hand') { if (this.asleep) { L.bond = Math.max(0, L.bond - 6); g.sound.squeak(); g.save(); return n('r_wake'); } const shy = L.bond < 14; if (L.hand !== Math.floor((L.m + L.t) * 2)) { L.hand = Math.floor((L.m + L.t) * 2); L.bond = Math.min(100, L.bond + (shy ? 3 : 6)); g.save(); } if (!shy) { this.now('hand'); g.sound.squeak(); } return n(shy ? 'r_handShy' : 'r_hand'); }
    if (k === 'vet') this.ask('vet');
  }
  none(k) { this.ui.note(t('out')[k], 4); this.ui.pulse(); }
  /** The bill comes first, then the good news. */
  cure(soft, rush) { const L = this.L, id = L.ill?.id, fee = (id ? ILL[id][2] : 300) * (rush ? 1.4 : 1) * (soft ? .5 : 1); this.pay(-Math.round(fee / 10) * 10); L.health = Math.min(100, Math.max(L.health, id || rush ? 62 : L.health) + (rush ? 0 : 14)); if (rush) { L.bowl = Math.max(L.bowl, 70); L.water = Math.max(L.water, 70); } delete L.prompt; L.ill = null; if (id) this.note_('ill', { id, soft: !!soft }); this.g.save(); }
  careFor(dt) { const L = this.L; if ((this.ac = (this.ac || 0) + dt) < 1.2) return; this.ac = 0; for (const k of ['food', 'bed', 'corn']) if (L[k] < 1 && this.buy(k)) return; if (L.bowl < 22) this.care('feed'); else if (L.water < 22) this.care('water'); else if (L.clean < 34) this.care('clean'); else if (!this.asleep && L.t > .3 && L.t < .7 && !this.act) { if (L.treat !== L.m && L.kg < 4 && L.m % 2 === 0) this.care('treat'); else if (L.hand !== Math.floor((L.m + L.t) * 2) && L.bond < 88) this.care('hand'); } }
  // Save only the unresolved question, never a timer or an already-paid bill.
  ask(id) {
    const L = this.L;
    this.card = id === 'rush' ? 'vet' : id;
    if (L.prompt !== id) {
      L.prompt = id;
      this.g.save();
    }
    if (id === 'day') { this.dawn = true; this.ui.day(); }
    else if (id === 'sick') this.ui.sick(L.ill.id);
    else if (id === 'vet' || id === 'rush') this.ui.clinic(id === 'rush');
    else { this.ev = null; this.g.sound.note(); this.ui.ask(id, EVT[id]); }
  }
  dismiss() {
    this.card = null;
    if (!this.L.prompt) return;
    delete this.L.prompt;
    this.g.save();
  }
  answer(i) { const id = this.card, e = EVT[id][3 + i], L = this.L, x = e[2]; delete L.prompt; L.ev.push(id); for (const k of ['bond', 'health', 'fit', 'clean']) if (x[k]) L[k] = clamp(L[k] + x[k], 1, 100); if (x.kg) L.kg += x.kg; if (x.money) this.pay(x.money); this.note_('ev', { id, i }); this.g.save(); return tx(e[1]); }

  /* ─── Tanji ─── */
  now(id) { const A = this.g.auto; if (this.g.wh.on) this.g.leaveWheel(); this.g.cheek = this.g.cheek.filter((c) => c.star != null); this.g.act = null; A.stop(); this.asleep = false; this.pose = null; this.act = null; A.go(STAND.front, { tol: 4, after: () => { this.act = { id, t: id === 'treat' ? 7 : 4.5 }; this.pose = id === 'treat' ? 'eat' : 'stand'; } }); }
  think(dt, A) {
    const g = this.g, L = this.L, p = g.pos, W = g.world; if (this.bye || L.fresh || this.away) return; const home = A.home();
    if (g.wh.on) { const a = this.act; if (a?.id === 'wheel') { a.t -= dt; if (a.t < 0 || !this.night) this.act = null; } else if (!this.night) g.leaveWheel(); else if (W.wheelV < 2 && !g.wh.loop) g.leaveWheel(); this.last = 'wheel'; return; }
    if (this.asleep) { A.press(null); this.pose = 'sleep'; p.lerp(v3(-94.6, 24.3, -132.4), 1 - Math.exp(-dt * 3)); g.vel.set(0, 0, 0); g.face = damp(g.face, g.nearA(.5), 3, dt); if (this.night) { this.asleep = false; this.pose = null; this.act = { id: 'groom', t: 3 }; } return; }
    const a = this.act; if (a) {
      a.t -= dt; if (a.id === 'treat' || a.id === 'hand' || a.id === 'stand') g.face = damp(g.face, g.nearA(Math.atan2(g.camera.position.x - p.x, g.camera.position.z - p.z)), 5, dt); if (a.id === 'treat') g.heldM.forEach((m, i) => { m.visible = i === 2 && a.t > .3; m.scale.setScalar(1.4 + a.t * .22); m.rotation.set(1.2, 0, .3); }); if (a.id === 'treat' && Math.random() < dt * 7) g.sound.crunch();
      if (a.id === 'stash2' && !g.cheek.length) a.t = 0; if (a.t <= 0) { A.press(null); this.pose = null; g.heldM.forEach((m) => { m.visible = false; }); this.last = a.id; this.act = null; if (a.id === 'stash' && g.cheek.length) A.go(STAND.nest, { tol: 3.4, run: true, after: () => { this.act = { id: 'stash2', t: 3 }; A.press('Q'); } }); else A.wait = .3 + Math.random() * .8; } return;
    }
    if (this.ev === 'home' && !this.shot && L.t > .2) { if (home) { this.act = { id: 'groom', t: 2.4 }; this.pose = 'groom'; } else A.go(STAND.nest, { tol: 3.4 }); return; }
    if (!this.night) { if (home) { if (g.cheek.length) { this.act = { id: 'stash2', t: 3 }; A.press('Q'); } else { this.asleep = true; g.sound.tone(520, .3, .03, { to: 380 }); } } else A.go(STAND.nest, { tol: 3.4 }); return; }
    const old = clamp((L.m - 17) / 6), W8 = { drink: L.water > 3 ? 1.1 : 0, eat: L.bowl > 4 ? 1.6 : 0, wheel: L.m < 2 ? .8 : lerp(2.6, .25, old), sand: .8, dig: lerp(1, .3, old), groom: 1, stand: .5 + L.bond / 70, walk: lerp(1, .5, old), stash: L.bowl > 25 && L.m > 1 ? .9 : 0, nap: old * 2 }; W8[this.last] *= .15; let sum = 0; for (const k in W8) sum += W8[k] || 0; let r = Math.random() * sum, id = 'groom'; for (const k in W8) if ((r -= W8[k] || 0) < 0) { id = k; break; }
    const at = (q, o, f) => A.go(q, { ...o, after: f }), hold = (key, tt) => () => { this.act = { id, t: tt }; A.press(key); };
    if (id === 'drink') at(STAND.water, { tol: 3 }, hold('E', 3.4)); else if (id === 'eat') at(SPOT.bowl, { tol: 8.5 }, hold('R', 5.2)); else if (id === 'stash') at(SPOT.bowl, { tol: 8.5, run: true }, hold('E', 2.4)); else if (id === 'sand') at(STAND.sand, { tol: 3.5 }, hold('E', 3.6));
    else if (id === 'wheel') at(STAND.wheel, { tol: 3, run: true }, () => { const o = g.options().find((q) => q.id === 'wheel'); if (o) { g.begin(o); g.wh.dir = Math.random() < .5 ? -1 : 1; this.act = { id, t: lerp(9, 3, old) + Math.random() * 7 }; } }); else if (id === 'dig') at(v3(lerp(-150, -120, Math.random()), 26, lerp(-108, -96, Math.random())), { tol: 4 }, hold('F', 2.6)); else if (id === 'nap') at(STAND.nest, { tol: 3.4 }, () => { this.act = { id: 'sleep', t: 8 }; this.pose = 'sleep'; });
    else if (id === 'walk') { const st = (g.S.room.garden || 0) > 0 && old < .5 && Math.random() < .5; at(st ? v3(-47, W.bedding.at(-47, -128) + 6.5, -128) : v3(lerp(CAGE.x0 + 12, CAGE.x1 - 10, Math.random()), 26, lerp(-106, CAGE.z1 - 7, Math.random())), { tol: 3.5 }, () => { this.act = { id: 'think', t: 1.6 }; this.pose = Math.random() < .5 ? 'stand' : null; }); }
    else if (id === 'stand') at(STAND.front, { tol: 5 }, () => { this.act = { id, t: 3.4 }; this.pose = 'stand'; }); else { this.act = { id: 'groom', t: 3.6 }; this.pose = 'groom'; }
  }
  get doing() { const g = this.g; if (this.asleep) return 'sleep'; if (g.wh.on) return 'wheel'; const a = this.act?.id; if (a === 'stash2') return 'stash'; if (a === 'hand') return 'stand'; return a || (g.auto.goal ? 'walk' : 'think'); }

  /* ─── pictures ─── */
  snapIfReady() { const g = this.g, L = this.L; if (!this.shot || this.asleep || g.wh.on || g.auto.home() || !g.grounded || !this.night || this.L.t < .16 || this.card || this.look || this.away || L.fresh || this.ui.busy || g.photo.on || g.act) return; if (!this.pose && g.moving) return; const k = this.shot; this.shot = null; this.picture(k, tx(WORDS.snaps[k])); }
  /** The first side from which neither paper, wood nor bark hides the face. */
  angle(d, y) {
    const g = this.g, p = g.pos, B = g.world.bedding; let best = [.35, .6], low = 99;
    for (const up of [.16, .3, .48]) for (const o of [.35, -.35, .8, -.8, 0, 1.2, -1.2]) {
      const a = g.face + o, sx = Math.sin(a), sz = Math.cos(a); let hid = 0; for (let s = 3.5; s <= d; s += 1.5) { const x = p.x + sx * s, z = p.z + sz * s, h = y + up * s; if (B.at(x, z) > h - 1.6 - 1.8 * this.size * Math.max(0, 1 - s / 12)) hid++; } const n = Math.hypot(1, up), D = d * n; if (g.P.ray(p.x, y, p.z, sx / n, up / n, sz / n, D) < D - 1) hid += 9;
      if (!hid) return [o, up]; if (hid < low) { low = hid; best = [o, up]; }
    }
    return best;
  }
  picture(k, cap, cam) {
    const g = this.g, C = g.camera, q = C.position.clone(), r = C.quaternion.clone(), f = C.fov, foc = g.post.focus.value.clone(), asp = C.aspect; if (cam) cam(C); else { const d = 25 * (.45 + .55 * this.size), y = g.pos.y + 3.6 * this.size, [o, up] = this.angle(d, y), a = g.face + o; C.position.set(g.pos.x + Math.sin(a) * d, y + d * up, g.pos.z + Math.cos(a) * d); C.lookAt(g.pos.x, y, g.pos.z); C.fov = asp < 1 ? 46 : 32; C.updateProjectionMatrix(); g.post.focus.value.set(d - 3, 5, 1.1, 0); }
    g.draw(1); const W = 480, H = 360, c = document.createElement('canvas'), s = g.renderer.domElement, z = Math.max(W / s.width, H / s.height), w = W / z, h = H / z; c.width = W; c.height = H; c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, W, H); C.position.copy(q); C.quaternion.copy(r); C.fov = f; C.updateProjectionMatrix(); g.post.focus.value.copy(foc);
    const img = c.toDataURL('image/jpeg', .74); this.L.album.push({ k, m: this.L.m, img }); g.sound.shutter(); this.ui.photo(img, cap, this.L.m); g.decor.hang(this.L.album.map((a) => a.img)); g.save();
  }

  /* ─── camera ─── */
  zoom(f) { this.v.k = clamp(this.v.k * f, .45, 1.7); this.v.man = 6; }
  focusOn(id) { this.look = id; this.peek = id === 'blanket'; this.v.man = 0; }
  camera(dt) {
    const g = this.g, v = this.v, I = g.input, C = g.camera, S = g.S.set, p = g.pos, port = innerWidth < innerHeight * .9; if (g.photo.on) { g.cam.dist = Math.min(g.cam.dist, 42); return false; } if (this.bye) { this.byeCam(dt); return true; } if (this.L.fresh) { const d = port ? 25 : 29, a = .43 + (S.calm ? 0 : Math.sin(g.world.time * .25) * .07), y = p.y + 2.9, sx = port ? 0 : innerHeight < 501 ? 7 : 0; C.position.set(p.x + Math.sin(a) * d, y + d * .17, p.z + Math.cos(a) * d); C.lookAt(p.x + Math.cos(a) * sx, y - (port ? 4.65 : innerHeight < 501 ? 0 : 2.95), p.z - Math.sin(a) * sx); C.fov = port ? 44 : 32; C.updateProjectionMatrix(); g.post.focus.value.set(d - 2, 6, 1.1, 0); v.x = p.x; v.y = p.y + 5; v.z = p.z; v.D = d; return true; }
    const dx = I.look[0], dy = I.look[1]; I.look[0] = I.look[1] = 0; if (dx || dy) { v.man = 6; v.yaw -= dx * .0042 * S.sens; v.pit = clamp(v.pit + dy * .0036 * S.sens * (S.inv ? -1 : 1), .03, 1.3); } else v.man = Math.max(0, v.man - dt);
    let x, y, z, D, yaw = v.yaw, pit = v.pit, solid = true, k = 3.2; const inN = g.underRoof;
    if (this.look) { const F = FOCUS[this.look]; [x, y, z, D, yaw, pit] = F; if (port) { D *= 1.25; y -= D * .16; } else x += Math.cos(yaw) * D * .16; solid = false; if (v.man) { v.yaw = yaw; } }
    else if (this.away) { const q = this.away.p; x = lerp(-60, -92, q); y = lerp(66, 34, q); z = lerp(-60, -124, q); D = lerp(port ? 250 : 200, 60, q); solid = false; pit = lerp(.24, .85, q); yaw = lerp(1.05, .3, q); }
    else if (this.wide) { x = -28; y = 58; z = -44; D = port ? 330 : 262; solid = false; pit = Math.max(pit, .16); if (!v.man && !S.calm) v.yaw = damp(v.yaw, .62 + Math.sin(g.world.time * .06) * .28, .5, dt); yaw = clamp(wrapAngle(v.yaw), -.35, 1.5); }
    else { x = lerp(-92, p.x, port ? .97 : .82); z = lerp(-110, p.z, port ? .95 : .8); y = p.y + 5 * this.size + 1; D = 74; if (this.L.auto && !v.man && !S.calm) { v.st += dt; if (v.st > 11) { v.st = 0; v.shot = (v.shot + 1) % 5; } const s = [[74, .22, .3], [44, -.35, .17], [96, .55, .5], [40, .3, .12], [62, 0, .8]][v.shot]; D = s[0]; v.yaw = damp(v.yaw, s[1] + Math.sin(g.world.time * .14) * .16, .9, dt); v.pit = damp(v.pit, s[2], .9, dt); yaw = v.yaw; pit = v.pit; } v.in = damp(v.in || 0, !inN && g.P.ceiling(p.x, p.z, p.y + 1) < p.y + 26 ? 1 : 0, 6, dt); if (v.in > .04) { pit = lerp(pit, Math.max(pit, .5), v.in); y += 6 * v.in; solid = false; } if (inN) { solid = false; pit = Math.max(pit, 1.02); D = Math.min(D, 54); } D *= v.k * (port ? 1.22 : 1) * lerp(.72, 1, this.size); if (port) y -= D * .07; }
    // Frame Tanji above the card by tilting the view. Translating the camera
    // downwards put it behind the front wall of the house on portrait screens.
    const tilt = port && this.card ? clamp(.32 - 128 / innerHeight, 0, .145) : 0;
    v.tilt = damp(v.tilt || 0, tilt, 6, dt);
    const oy = Math.max(v.y, p.y + 4); let lift = 0, side = 0; if (solid) { const need = Math.min(D, 40); let far = -1; out: for (const w of v.man ? [0] : [0, .5, -.5, 1, -1, 1.6, -1.6]) for (const u of [0, .3, .6, .9]) { const q = Math.min(1.36, pit + u), r = g.P.ray(v.x, oy, v.z, Math.sin(yaw + w) * Math.cos(q), Math.sin(q), Math.cos(yaw + w) * Math.cos(q), D); if (r > far + 2) { far = r; lift = q - pit; side = w; } if (r >= need) break out; } } v.lift = damp(v.lift || 0, lift, g.snap ? 99 : 5, dt); v.side = damp(v.side || 0, side, g.snap ? 99 : 4, dt); pit += v.lift; yaw += v.side;
    if (g.snap) { k = 99; g.snap = false; } v.x = damp(v.x, x, k, dt); v.y = damp(v.y, y, k, dt); v.z = damp(v.z, z, k, dt); v.cy = damp(v.cy, v.cy + wrapAngle(yaw - v.cy), v.man && !this.look ? 16 : k, dt); v.cp = damp(v.cp, pit, v.man && !this.look ? 16 : k, dt);
    const a = Math.sin(v.cy) * Math.cos(v.cp), b = Math.sin(v.cp), c = Math.cos(v.cy) * Math.cos(v.cp); let far = D; const B = g.P.bounds; if (solid) far = Math.max(Math.min(D, 34), Math.min(D, g.P.ray(v.x, oy, v.z, a, b, c, D) - .5)); else { if (a > 0) far = Math.min(far, (B[1] - 4 - v.x) / a); else if (a < 0) far = Math.min(far, (B[0] + 4 - v.x) / a); if (c > 0) far = Math.min(far, (B[3] - 4 - v.z) / c); if (b > 0) far = Math.min(far, (226 - v.y) / b); }
    v.D = damp(v.D, far, far < v.D && solid ? 12 : k * .8, dt); C.position.set(v.x + a * v.D, v.y + b * v.D, v.z + c * v.D); C.lookAt(v.x, v.y, v.z); C.rotateX(-v.tilt); const fov = this.wide || this.look ? (port ? 58 : 44) : 36; if (Math.abs(C.fov - fov) > .05) { C.fov = damp(C.fov, fov, 4, dt); C.updateProjectionMatrix(); } g.post.focus.value.set(v.D - 2, Math.max(9, v.D * (this.wide || this.look ? .8 : .24)), this.wide || this.look ? .4 : .85, 0); return true;
  }

  /* ─── good night ─── */
  farewell() { this.L.ending = 'farewell'; const g = this.g; this.bye = { t: 0, i: -1 }; this.ui.show(false); this.ev = null; this.card = null; g.auto.stop(); if (g.wh.on) g.leaveWheel(); g.cheek = []; g.act = null; this.act = null; this.asleep = false; this.pose = 'eat'; this.L.t = .3; this.light(1); if (!g.decor.lv.blanket) g.decor.set('blanket', 1); g.pos.set(-97, 25, -113); g.face = .2; g.heldM.forEach((m, i) => { m.visible = i === 2; m.scale.setScalar(1.6); }); this.v.st = 0; }
  byeStep(dt) {
    const g = this.g, b = this.bye, W = g.world, T0 = b.t += dt, C = t('bye'), at = [.8, 8.6, 17.4, 25.4]; this.light(dt); at.forEach((s, i) => { if (T0 > s && b.i < i) { b.i = i; g.ui.caption(tx([C[i], C[i], C[i]]), i === 3 ? 8 : 6.6); if (i === 2) g.sound.star(); } });
    if (T0 > 5 && T0 < 8.4) { this.pose = null; g.heldM.forEach((m) => { m.visible = false; }); this.pace = .5; if (!g.auto.home()) g.steer = { x: -95 - g.pos.x, z: -132 - g.pos.z, slow: true }; } if (T0 >= 8.4) { this.pose = 'sleep'; g.steer = null; g.pos.lerp(v3(-94.6, 24.3, -132.4), 1 - Math.exp(-dt * 1.6)); g.face = damp(g.face, g.nearA(.5), 2, dt); }
    this.peek = T0 > 7; if (T0 > 16.2 && !b.f) { b.f = 1; g.ui.fade(true); setTimeout(() => { W.lone.visible = true; W.L.warm.intensity = 0; b.sky = true; g.ui.fade(false); }, 900); } W.L.warm.intensity = b.sky ? 0 : lerp(9000, 2600, smooth(8, 16, T0)); if (b.sky) W.lone.material.uniforms.uK.value = smooth(17.6, 24, T0) * 1.15;
    if (T0 > 34.4 && !b.end) { b.end = true; this.close(); }
  }
  byeCam(dt) { const g = this.g, b = this.bye, C = g.camera, T0 = b.t, port = innerWidth < innerHeight * .9; if (b.sky) { const a = (T0 - 17) * .5; C.position.set(92 + a, 112, -36); C.lookAt(296, 160 + a * .5, -42); C.fov = port ? 58 : 40; C.updateProjectionMatrix(); g.post.focus.value.set(190, 90, .3, 0); return; } const k = smooth(5, 11, T0), z = port ? 1.3 : 1; const px = lerp(-95, -95, k), py = lerp(29, 26, k), pz = lerp(-114, -131.5, k); C.position.set(px + lerp(9, 7, k), py + lerp(9, 31, k) * z, pz + lerp(34, 21, k) * z); C.lookAt(px, py, pz); C.fov = 34; C.updateProjectionMatrix(); g.post.focus.value.set(C.position.distanceTo(v3(px, py, pz)) - 2, 9, .8, 0); }
  close() {
    const g = this.g, L = this.L, S = g.S;
    if (L.ending === 'memo') return;
    if (!L.album.some(p => p.k === 'star')) this.picture('star', '', () => {});
    L.ending = 'memo';
    S.past.push({ name: L.name, coat: L.coat, m: L.m, wheel: S.st.wheel - this.wh0 + L.wheel, seeds: S.seeds - this.sd0 + L.seeds }); g.save(); this.done = true; g.ui.fade(true); setTimeout(() => { this.ui.end(); g.ui.fade(false); }, 900); }
  /** Return to the last evening and let it stay. */
  visit() { const L = this.L; delete L.ending; L.frozen = true; L.last = false; L.t = .14; this.bye = null; this.done = false; this.peek = false; this.g.world.lone.visible = false; this.g.S.past.pop(); this.start(); }
  keep() { const L = this.L, S = this.g.S; L.wheel += S.st.wheel - this.wh0; L.seeds += S.seeds - this.sd0; this.wh0 = S.st.wheel; this.sd0 = S.seeds; }
}
