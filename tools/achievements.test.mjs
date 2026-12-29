// Run with node --test tools/achievements.test.mjs. No browser save is touched.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { documentElement: { lang: 'zh-Hant-TW' } };
const { badges, chapters, restoreBadges, unlock } = await import('../js/achievements.js');
const { stamp } = await import('../js/stamps.js');
const { FINDS, NOTES } = await import('../js/i18n.js');
const empty = () => ({ night: 0, step: 0, stars: [], finds: [], notes: [], seeds: 0, st: { wheel: 0 }, room: {}, past: [], badges: [] });
const earn = (s, event) => unlock(s, event).map(b => b.id);

test('twenty unique, illustrated, translated achievements', () => {
  assert.equal(new Set(badges.map(b => b.id)).size, 20);
  assert.equal(badges.filter(b => b.hint).length, 2);
  chapters.forEach((_, i) => assert.equal(badges.filter(b => b.group === i).length, [6,6,4,4][i]));
  for (const b of badges) {
    assert.doesNotMatch(stamp(b.id), /undefined/);
    for (const text of [b.title, b.how, b.hint].filter(Boolean)) {
      assert.equal(text.length, 3);
      assert.ok(text.every(Boolean));
    }
  }
});
test('old saves backfill only earned badges, then award each new one once', () => {
  const s = { ...empty(), stars: [0,1,2,3,4], corn: true, night: 5, step: 1, past: [{ m: 21 }] };
  delete s.badges;
  restoreBadges(s);
  assert.deepEqual(s.badges, ['star', 'corn', 'home', 'year']);
  s.step++;
  assert.deepEqual(earn(s), ['ride']);
  s.done = true;
  assert.deepEqual(earn(s), ['sky']);
  assert.deepEqual(earn(s), []);
});
test('first camp trip, combined picnic, photo and replays', () => {
  const s = empty();
  assert.deepEqual(earn(s), []);
  assert.deepEqual(earn(s, 'picnic'), ['fire', 'picnic']);
  assert.deepEqual(earn(s, 'warm'), []);
  assert.deepEqual(earn(s, 'nap'), ['nap']);
  s.notes.push('temp');
  assert.deepEqual(earn(s), ['moon']);
  const restart = { ...empty(), badges: [...s.badges, 'nap', 'unknown'] };
  restoreBadges(restart);
  assert.equal(restart.badges.length, 4);
  assert.deepEqual(earn(restart, 'picnic'), []);
});
test('collection, care and secrets unlock at exact thresholds', () => {
  const s = { ...empty(), stars: [0,1,2,3,4,5,6], done: true, corn: true, night: 6,
    notes: Object.keys(NOTES), finds: Object.keys(FINDS), st: { wheel: 119.999 }, seeds: 27,
    own: { nest: [0,1,2], wall: [0,1,2] }, life: { fresh: true, m: 11, bond: 79.95 } };
  assert.deepEqual(earn(s), ['star', 'corn', 'ride', 'sky', 'moon', 'treasure', 'notes']);
  s.seeds++; s.st.wheel = 120; s.life.fresh = false; s.life.bond = 80; s.life.m++; s.own.wall.push(3);
  assert.deepEqual(earn(s), ['stash', 'wheel', 'home', 'bond', 'room', 'year']);
  assert.deepEqual(earn(s, 'warm'), ['fire']);
  earn(s, 'picnic'); earn(s, 'nap');
  s.life = null;
  restoreBadges(s);
  assert.equal(s.badges.length, 16);
});
