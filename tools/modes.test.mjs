import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Use the same vectors as the browser, without requiring a GPU or a DOM.
const bundle = readFileSync(new URL('../vendor/three.js', import.meta.url), 'utf8');
globalThis.window = { THREE: runInNewContext(bundle + '\nTHREE') };
globalThis.document = { documentElement: { lang: 'zh-Hant' } };
globalThis.matchMedia = () => ({ matches: true });
globalThis.location = { search: '' };

const { Game } = await import('../js/game.js');
const { SPOT } = await import('../js/world.js');
const { Auto } = await import('../js/auto.js');
const { Film } = await import('../js/film.js');
const { Life } = await import('../js/life.js');
const { LifeUI } = await import('../js/lifeui.js');
const { fresh, newborn, readProgress, ProgressSlot } = await import('../js/progress.js');

function fixture() {
  const store = { raw: null, getItem() { return this.raw; }, setItem(k, v) { this.raw = v; } };
  const slot = new ProgressSlot(() => store);
  const noop = () => {};
  const classList = { add: noop, remove: noop };
  const ui = {
    root: { classList, dataset: {} }, el: { cap: { classList } },
    input: { clear() { g.input.x = 0; g.input.keys.clear(); } },
    award: noop, step: noop, autoState: noop, say: noop, caption: noop
  };
  const g = ui.g = Object.assign(Object.create(Game.prototype), {
    S: slot.open(), slot, ui, mode: 'play', pos: SPOT.bowl.clone(),
    input: { keys: new Set() }, cam: {}, trail: { reset: noop }, world: {},
    P: { ground: () => ({ y: 25 }) }, photo: {}, wh: {}, cheek: [], sound: { note: noop, squeak: noop }
  });
  g.auto = Object.assign(Object.create(Auto.prototype), { g, nav: {}, on: false });
  g.film = ui.film = new Film(g, ui);
  const lf = ui.lf = Object.assign(Object.create(LifeUI.prototype), {
    ui, sync: noop, note: noop, closeShop: noop
  });
  function raise() {
    g.S.life ??= Object.assign(newborn('小花'), { fresh: false });
    g.life = new Life(g, lf);
    return g.life;
  }
  return { g, lf, raise, saved: () => readProgress(JSON.parse(store.raw)) };
}

const seeds = n => Array.from({ length: n }, () => ({ w: 1, seed: 0 }));

test('a full pouch cannot take an eighth item or lose treasure to the seven stars', () => {
  const { g } = fixture();
  g.S.step = 4;
  g.cheek = seeds(7);
  g.begin({ id: 'find' });
  g.begin({ id: 'star' });
  assert.equal(g.load, 7);
  assert.equal(g.target(), SPOT.nest);
  Object.assign(g.S, { night: 6, step: 2 });
  g.cheek = [{ w: 1, find: 'coin' }];
  g.begin({ id: 'all' });
  assert.deepEqual(g.cheek, [{ w: 1, find: 'coin' }]);
  assert.equal(g.unloadFirst, true);
});

test('autoplay ignores the outdoor spit shortcut even with a full load', () => {
  const { g } = fixture();
  g.S.step = 5;
  g.cheek = [...seeds(6), { w: 1, star: 0 }];
  g.opt = [{ id: 'spit', key: 'Q' }];
  let goal;
  g.auto.go = p => { goal = p; };
  g.auto.story(.03);
  assert.ok(goal.distanceTo(SPOT.nest) < 8);
  assert.equal(g.input.keys.has('Q'), false);
  g.pos.copy(SPOT.nest);
  g.auto.story(.03);
  assert.ok(g.input.keys.has('Q'));
});

test('a partial deposit leads back to food, then returns to the nest', () => {
  const { g } = fixture();
  Object.assign(g.S, { step: 3, prog: 3 });
  assert.equal(g.target(), SPOT.bowl);
  g.cheek = seeds(3);
  assert.equal(g.target(), SPOT.nest);
  assert.equal(g.S.prog, 3);
});

test('a title movie plays on a separate save even on page hide', () => {
  const { g, saved } = fixture();
  g.S.night = 4;
  g.S.life = newborn('花生');
  g.save();
  const before = saved();
  g.film.start(true);
  assert.equal(g.S.night, 0);
  g.S.done = true;
  g.save();
  g.film.stop(true);
  g.save();
  assert.deepEqual(saved(), before);
});

test('a movie clears movement and restores adventure autopilot', () => {
  const { g } = fixture();
  g.input.x = 1;
  g.auto.on = true;
  g.film.start();
  assert.equal(g.input.x, 0);
  g.film.stop();
  assert.equal(g.auto.on, true);
});

test('raising mode keeps player preferences during films and resumes unpaid vet visits', () => {
  const { g, lf, raise, saved } = fixture();
  const l = raise();
  l.wide = true;
  Object.assign(l.L, { speed: 0, auto: false, ill: { id: 'teeth', m: 1 } });
  g.film.start();
  l.ask('sick');
  lf.tickDecision(5.3);
  assert.equal(saved().life.prompt, 'vet');
  assert.equal(saved().life.auto, false);
  assert.equal(saved().life.speed, 0);
  let restored = 0;
  lf.clinic = rush => { assert.equal(rush, false); restored++; };
  g.film.stop();
  assert.equal(restored, 1);
  assert.ok(l.wide);
  l.cure(false, false);
  lf.tickDecision(10);
  assert.equal(saved().money, -600);
  assert.equal(saved().life.prompt, undefined);
  assert.equal(saved().life.log.filter(x => x.k === 'ill').length, 1);
});

test('a pending question survives a switch and an answered one cannot repeat', () => {
  const { g, lf, raise, saved } = fixture();
  const l = raise();
  lf.ask = () => {};
  l.ask('home');
  g.film.start();
  assert.equal(g.film.on, false);
  assert.equal(saved().life.prompt, 'home');
  l.answer(0);
  assert.equal(saved().life.prompt, undefined);
  l.pick();
  assert.equal(l.ev, null);
  const copy = saved();
  copy.life.prompt = 'home';
  assert.equal(readProgress(copy).life.prompt, undefined);
});

test('the final choice always waits for the player, even in a film', () => {
  const { g, lf, raise } = fixture();
  const l = raise();
  g.film.start();
  let choose;
  lf.slip = () => ({});
  lf.opts = (_, pick) => { choose = pick; };
  lf.shutAsk = () => l.dismiss();
  l.L.ending = 'choice';
  lf.choice();
  lf.tickDecision(30);
  assert.equal(g.film.on, false);
  assert.equal(l.L.ending, 'choice');
  assert.equal(l.L.last, false);
  choose(1);
  assert.equal(l.L.frozen, true);
});
