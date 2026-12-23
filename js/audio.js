// Everything you hear is synthesised here: no samples, no downloads.
import { clamp } from './gfx.js';

export class Sound {
  constructor() { this.ctx = null; this.sfxOn = true; this.musicOn = true; this.vol = .8; this.next = 0; this.step = 0; this.rustle = 0; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -16; this.out.ratio.value = 4; this.master = c.createGain(); this.master.gain.value = this.vol; this.out.connect(this.master).connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.out); this.music = c.createGain(); this.music.gain.value = .55; this.music.connect(this.out);
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; this.rev.connect(rg).connect(this.out);
    // continuous beds: room tone, wheel, robot, bedding rustle
    this.room = this.loop(190, 'lowpass', .5, .028); this.wheelN = this.loop(420, 'bandpass', 1.2, 0); this.rust = this.loop(3400, 'bandpass', .7, 0); this.bot = this.loop(900, 'bandpass', 2.2, 0);
    const o = this.botO = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 92; const og = this.botG = c.createGain(); og.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480; o.connect(f).connect(og).connect(this.sfx); o.start(); this.apply();
  }
  loop(freq, type, q, gain) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f).connect(g).connect(this.sfx); s.start(0, Math.random()); return { f, g }; }
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime; this.sfx.gain.setTargetAtTime(this.sfxOn ? 1 : 0, t, .05); this.music.gain.setTargetAtTime(this.musicOn ? .55 : 0, t, .2); this.master.gain.setTargetAtTime(this.vol, t, .05); }
  suspend(v) { if (this.ctx) v ? this.ctx.suspend() : this.ctx.resume(); }
  burst(freq, q, dur, gain, type = 'bandpass', when = 0, sweep = 1) {
    if (!this.ctx || !this.sfxOn) return; const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur); f.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(this.sfx); s.start(t, Math.random() * 1.8, dur + .02);
  }
  tone(freq, dur, gain, { type = 'sine', when = 0, to = freq, wet = .3, dest = this.sfx } = {}) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.rev); } o.start(t); o.stop(t + dur + .03);
  }
  foot(mat, run) {
    const v = run ? 1.5 : .8, r = .85 + Math.random() * .3;
    if (mat === 'floor' || mat === 'wood') { this.burst(1500 * r, 3, .035, .1 * v); this.tone(240 * r, .05, .03 * v, { wet: .15 }); } else if (mat === 'rug' || mat === 'cloth') this.burst(500 * r, .8, .06, .06 * v); else if (mat === 'bedding') this.burst(3000 * r, .9, .07, .07 * v);
    else if (mat === 'paper' || mat === 'cardboard') this.burst(1900 * r, 1.4, .05, .09 * v); else if (mat === 'sand') this.burst(4800 * r, .7, .08, .07 * v); else { this.burst(2300 * r, 5, .03, .08 * v); this.tone(620 * r, .04, .02 * v, { wet: .1 }); }
  }
  land(mat, v) { this.burst(mat === 'floor' || mat === 'wood' ? 300 : 900, 1, .12, clamp(v) * .3, 'lowpass'); }
  crunch() { this.burst(2600 + Math.random() * 1600, 2.4, .035, .13); this.burst(900, 2, .03, .06); }
  stuff() { this.burst(1300, 1.6, .08, .12, 'bandpass', 0, .6); this.tone(330 + Math.random() * 60, .09, .06, { to: 480, wet: .1 }); }
  spit() { this.tone(420, .08, .07, { to: 250, wet: .1 }); this.burst(2200, 2, .05, .08); }
  dig() { this.burst(2600 + Math.random() * 900, .8, .1, .12, 'bandpass', 0, .7); }
  sip() { this.tone(900 + Math.random() * 300, .07, .06, { to: 1500, wet: .2 }); }
  jump() { this.tone(300, .12, .05, { to: 520, wet: .1 }); }
  squeak() { this.tone(2100, .09, .05, { to: 3000 }); this.tone(2500, .1, .04, { to: 1900, when: .1 }); }
  star() { [659, 784, 988, 1319, 1568].forEach((f, i) => this.tone(f, 1.3, .1, { when: i * .09, wet: .9 })); }
  find() { [784, 1175].forEach((f, i) => this.tone(f, .6, .08, { when: i * .1, wet: .6 })); }
  note() { [523, 659, 880].forEach((f, i) => this.tone(f, .5, .05, { when: i * .07, wet: .6, type: 'triangle' })); }
  done() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .8, .07, { when: i * .1, wet: .7 })); }
  ui() { this.tone(680, .05, .035, { wet: 0 }); }
  click() { this.burst(3000, 4, .02, .2); this.tone(180, .05, .07, { wet: 0 }); }
  shutter() { this.burst(4000, 2, .03, .25); this.burst(2400, 2, .05, .2, 'bandpass', .07); }
  murmur() { this.tone(150, .5, .1, { type: 'triangle', to: 118, wet: .3 }); this.tone(128, .4, .08, { type: 'triangle', to: 100, when: .5, wet: .3 }); this.burst(420, 1, .7, .06, 'lowpass', .1); }
  lamp() { this.click(); this.tone(520, .2, .03, { wet: .2 }); }
  thud() { this.burst(160, 1, .25, .35, 'lowpass'); }
  /** Per-frame levels and the lullaby scheduler. */
  tick(dt, { wheel = 0, robot = 0, rustle = 0, tense = 0, title = false } = {}) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p, v) => Number.isFinite(v) && p.setTargetAtTime(v, t, .08);
    set(this.wheelN.g.gain, clamp(wheel / 9) * .14); set(this.wheelN.f.frequency, 260 + wheel * 60); set(this.rust.g.gain, rustle * .055); set(this.bot.g.gain, robot * .05); set(this.botG.gain, robot * .035);
    if (wheel > 1) { this.sq = (this.sq || 0) + wheel * dt; if (this.sq > 6.28) { this.sq = 0; this.tone(1350, .12, .018 * clamp(wheel / 5), { to: 1650, wet: .2 }); } }
    this.br = (this.br || 0) + dt; if (this.br > 5.1) { this.br = 0; this.burst(330, 1.2, 1.5, .022, 'bandpass', 0, 1.5); this.burst(420, 1.2, 1.7, .018, 'bandpass', 2.1, .6); }
    this.ck = (this.ck || 0) - dt; if (this.ck < 0) { this.ck = 1.6 + Math.random() * 3.5; const n = 3 + (Math.random() * 3 | 0), f = 4300 + Math.random() * 300; for (let i = 0; i < n; i++) this.tone(f, .035, .0045, { when: i * .058, wet: .5 }); }
    if (!this.musicOn) return; if (this.next < t) this.next = t + .1;
    while (this.next < t + .35) {
      // two alternating chords, pentatonic melody that breathes, slower while someone is awake
      const s = this.step++, bar = Math.floor(s / 8) % 8, root = [0, 0, -3, -3, 5, 5, -5, -5][bar], f = (n) => 261.63 * Math.pow(2, n / 12), w = this.next - t, scale = [0, 2, 4, 7, 9, 12, 14, 16], d = this.music;
      if (s % 8 === 0) { this.tone(f(root - 12), 3.6, .075, { when: w, dest: d, type: 'triangle', wet: .6 }); this.tone(f(root - 5), 3, .035, { when: w + .03, dest: d, wet: .6 }); }
      if (s % 8 === 4) this.tone(f(root - 5), 2, .03, { when: w, dest: d, wet: .6 });
      const p = [.95, .1, .5, .3, .7, .15, .55, .25][s % 8] * (tense ? .35 : 1); if (Math.random() < p) { this.mel = clamp((this.mel ?? 3) + ((Math.random() * 5 | 0) - 2), 0, 7); const n = scale[this.mel] + (bar > 3 && bar < 6 && this.mel === 2 ? 1 : 0); this.tone(f(n + 12), 1.7, .042, { when: w, dest: d, wet: 1.1 }); this.tone(f(n + 24), .7, .012, { when: w, dest: d, wet: .8 }); }
      this.next += title ? .34 : .37;
    }
  }
}
