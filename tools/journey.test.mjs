import test from 'node:test';
import assert from 'node:assert/strict';
import { resumeChapter, canVisit, receive, nextRound, routes, letters, routeCount } from '../js/journey.js';
import { slots, rewards, needsBadge, mouthProp, poses } from '../js/outfit.js';

globalThis.document = { documentElement: { lang: 'zh-Hant' } };
const { badges, restoreBadges, unlock } = await import('../js/achievements.js');
const { t } = await import('../js/i18n.js');
const save = () => ({
  stars: [], corn: false, finds: ['usb'], notes: ['temp'], seeds: 8,
  st: {wheel:48}, badges: [], room:{nest:1}, past:[], life:{m:4}, night:0, step:0,
  name:'碳吉', gear:{head:'santa'}, money:520, set:{lefty:true}
});
test('first clear on a legacy save unlocks replay without losing the collection', () => {
  const s = {...save(),done:true,stars:[0,1,2,3,4,5,6],corn:true,step:99,night:6};
  restoreBadges(s);
  assert.equal(s.round,1);
  assert.ok(s.badges.includes('sky') && !s.badges.includes('twice'));
  const old = structuredClone(s);
  assert.equal(nextRound(s),true);
  assert.deepEqual(s,{...old,round:2,night:0,step:0,prog:0,done:false,stars:[],corn:false});
  const snapshot=structuredClone(s);
  assert.equal(nextRound(s),false);
  assert.deepEqual(s,snapshot);
  restoreBadges(s);
  assert.ok(s.badges.includes('sky'));
});
test('each letter is unique, saved once, and appears on the right run and night', () => {
  const s=save();
  s.mail=['gate','gate','unrelated','desk'];
  restoreBadges(s);
  assert.deepEqual(s.mail,['gate']);
  assert.equal(new Set(letters.map(l=>l.id)).size,6);
  for(const l of routes[1]) assert.equal(canVisit(s,l),false);
  assert.equal(receive(s,routes[0][0]),false);
  s.done=true; unlock(s); nextRound(s);
  for(const l of routes[0]) receive(s,l);
  assert.equal(routeCount(s,0),3);
  assert.deepEqual(unlock(s).map(b=>b.id),['letters']);
  for(const l of routes[1]) {
    s.night=l.night-2; assert.equal(receive(s,l),false);
    s.night++; assert.equal(receive(s,l),true);
    assert.equal(receive(s,l),false);
  }
  s.stars=[0];
  assert.deepEqual(unlock(s).map(b=>b.id),['encore','echo']);
  s.done=true;
  assert.deepEqual(unlock(s).map(b=>b.id),['twice']);
  assert.deepEqual(unlock(s),[]);
  nextRound(s); restoreBadges(s);
  assert.equal(s.mail.length,6);
  assert.ok(s.badges.includes('twice'));
});
test('every reward has one slot and a reachable badge, with three starting items', () => {
  const ids = slots.flatMap(([, ...items])=>items);
  assert.equal(new Set(ids).size,10);
  assert.deepEqual(ids.filter(id=>!needsBadge(id)),['santa','shades','lantern']);
  for (const [badge,id] of Object.entries(rewards)) {
    assert.ok(badges.some(b=>b.id===badge));
    assert.ok(ids.includes(id)); assert.notEqual(t(id),id);
  }
  assert.equal(t('p_poses').length,poses.length);
  for(const prop of ['comet','lantern','daisy']) {
    assert.equal(mouthProp(prop,'eat',false),'');
    assert.equal(mouthProp(prop,'idle',true),'');
    assert.equal(mouthProp(prop,'wave',false),prop);
  }
});
test('resuming after a partial delivery or before the finale cannot strand the player', () => {
  const fourth = ['under','corn','star4','home4','sleep'];
  for (const [corn,stars,goal] of [[true,[],'star4'],[false,[3],'corn'],[true,[3],'sleep'],[false,[],'corn']]) {
    const s = {night:3,step:3,prog:1,corn,stars};
    resumeChapter(s, fourth);
    assert.equal(fourth[s.step],goal);
  }
  const seventh = ['star7','home7','all','bed','give'];
  for (const step of [2,3,4]) {
    const s = {night:6,step,stars:[0,1,2,3,4,5,6]};
    resumeChapter(s,seventh);
    assert.equal(seventh[s.step],'all');
  }
  for (const action of ['stash','wheel']) {
    const s = {night:0,step:0,stars:[],prog:3};
    resumeChapter(s,[action]);
    assert.equal(s.prog,3);
  }
});
