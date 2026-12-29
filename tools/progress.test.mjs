import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { documentElement: { lang: 'zh-Hant' } };
globalThis.matchMedia = () => ({ matches: false });
const { ProgressSlot, SAVE_KEY, fresh, newborn, readProgress, backupText, parseBackup, takeShortcut } = await import('../js/progress.js');

function testStore(raw = null) {
  return {
    raw, writes: 0,
    getItem(key) { assert.equal(key, SAVE_KEY); return this.raw; },
    setItem(key, text) {
      assert.equal(key, SAVE_KEY);
      if (this.full) throw new Error('Quota exceeded');
      this.writes++;
      this.raw = text;
    }
  };
}

test('a stale tab cannot overwrite a newer save, even on a final write', () => {
  const store = testStore();
  const a = new ProgressSlot(() => store), b = new ProgressSlot(() => store);
  const first = a.open(), second = b.open();
  first.name = '瓜子';
  assert.ok(a.write(first));
  assert.ok(a.write(first));
  assert.equal(store.writes, 1);
  second.name = '栗子';
  assert.equal(b.current(), false);
  assert.equal(b.write(second), false);
  assert.equal(b.issue, 'changed');
  assert.equal(b.write(second, true), false);
  assert.equal(b.open().name, '瓜子');
  store.raw = null;
  assert.equal(b.write(second), false);
  assert.equal(store.raw, null);
});

test('an invalid or future local save is preserved until an explicit restore', () => {
  for (const raw of ['{', '{"v":2}', '{"v":1,"night":-1}']) {
    const store = testStore(raw), slot = new ProgressSlot(() => store);
    const s = slot.open();
    assert.equal(slot.issue, 'unreadable');
    assert.equal(slot.write(s), false);
    assert.equal(store.raw, raw);
    assert.ok(slot.write(fresh(), true));
    assert.equal(slot.issue, '');
  }
});

test('failed writes can be retried without losing the last persistent save', () => {
  const store = testStore(JSON.stringify(fresh())), slot = new ProgressSlot(() => store);
  const s = slot.open();
  store.full = true;
  s.seeds = 21;
  assert.equal(slot.write(s), false);
  assert.equal(slot.issue, 'unavailable');
  assert.equal(JSON.parse(store.raw).seeds, 0);
  assert.equal(parseBackup(backupText(s)).seeds, 21);
  store.full = false;
  assert.ok(slot.write(s));
  assert.equal(slot.issue, '');
  assert.equal(JSON.parse(store.raw).seeds, 21);
});

test('storage becoming available cannot clobber an existing save that was never read', () => {
  const store = testStore(JSON.stringify({ ...fresh(), money: 900 }));
  let denied = true;
  const slot = new ProgressSlot(() => {
    if (denied) throw new Error('Blocked');
    return store;
  });
  const temporary = slot.open();
  assert.equal(slot.issue, 'unavailable');
  assert.equal(slot.write(temporary), false);
  denied = false;
  assert.equal(slot.write(temporary), false);
  assert.equal(slot.issue, 'changed');
  assert.equal(store.writes, 0);
});

test('a full backup includes care, pictures, log, collections, settings and both runs', () => {
  const s = fresh();
  Object.assign(s, {
    round: 2, stars: [0, 1, 2], night: 3, step: 1, mail: ['gate','rug'], money: 1700,
    notes: ['cheek'], finds: ['usb'], gear: {head:'santa',eyes:'shades'}, room: {wall: 2},
    own: {wall:[0,2]}, badges: ['sky','fire'], past:[{ name:'小丸', coat:'sable', m:25, wheel:22.8, seeds:12 }]
  });
  s.set.q = 0;
  s.set.lefty = true;
  const l = s.life = newborn('小鼠', 'pearl');
  Object.assign(l, { m:12, fresh:false, ill:{id:'eye',m:12}, had:['eye'], ev:['home'], rush:10 });
  l.log.push({k:'home',from:'shel',m:1,g:24},{k:'ev',id:'home',m:1,i:0},
    {k:'room',m:1,id:'wall',i:2},{k:'ill',m:7,id:'teeth',soft:false});
  l.album.push({ k:'arrive', m:1, img:'data:image/jpeg;base64,/9j/4AAQ' });
  const restored = parseBackup(backupText(s));
  assert.ok(restored.badges.includes('year'));
  assert.ok(restored.badges.includes('sky'));
  assert.deepEqual({ ...restored, badges:s.badges }, s);
  const store = testStore(), slot = new ProgressSlot(() => store);
  const stale = slot.open();
  assert.equal(store.writes, 0);
  assert.ok(slot.write(restored, true));
  assert.equal(slot.write(stale), false);
  assert.deepEqual(new ProgressSlot(() => store).open(), restored);
});

test('malformed imports are rejected before any write', () => {
  for (const text of ['{}', 'null', '{', JSON.stringify(fresh()), backupText({...fresh(),night:7}),
    backupText({...fresh(),stars:[0,0]}),backupText({...fresh(),set:{q:42}}),
    backupText({...fresh(),life:{...newborn('琴'), album:[{m:1,k:'arrive',img:'https://invalid.local/'}]}}),
    backupText({...fresh(),life:{...newborn('栗'),log:[{m:1,k:'ev',id:'home',i:42}]}}),
    backupText({...fresh(),room:{wall:55}})]) assert.throws(() => parseBackup(text));
});

test('migration preserves earned money and resumes a finished memoir once', () => {
  const legacy = {v:1,night:1,step:0,seeds:3,stars:[0]};
  const old = readProgress(legacy);
  assert.equal(old.money,330);
  assert.ok(old.badges.includes('star'));
  const l = old.life = newborn('果果');
  Object.assign(l,{fresh:false,m:26,last:true,album:[{m:26,k:'star',img:'data:image/jpeg;base64,/9j/4AAQ'}]});
  old.past.push({m:26,name:'果果',wheel:7,seeds:9,coat:'tanji'});
  assert.equal(readProgress(old).life.ending,'memo');
  l.frozen = true; l.last = false;
  assert.equal(readProgress(old).life.ending,undefined);
  for (const stage of ['choice','farewell','memo']) {
    l.ending=stage;
    assert.equal(parseBackup(backupText(old)).life.ending,stage);
  }
});

test('film and raising shortcuts launch once and keep the locale and unrelated URL fields', () => {
  for (const [link,mode] of [['#film','film'],['#raise','life'],['&raise','life'],['&raise#film','life'],['#story','']]) {
    const url=new URL('https://hamster.sectools.tw/ja/?src=home'+link);
    assert.equal(takeShortcut(url),mode);
    assert.equal(takeShortcut(url),'');
    assert.equal(url.pathname,'/ja/');
    assert.equal(url.searchParams.get('src'),'home');
    assert.equal(url.hash,mode?'':'#story');
  }
});

test('a preview is not permission to replace a newer save', () => {
  const store = testStore(JSON.stringify(fresh()));
  const slot = new ProgressSlot(() => store);
  slot.open();
  const incoming = parseBackup(backupText({ ...fresh(), seeds: 20 }));
  const changed = store.raw = JSON.stringify({ ...fresh(), seeds: 9 });
  assert.equal(slot.write(incoming, true), false);
  assert.equal(slot.issue, 'changed');
  assert.equal(store.raw, changed);
  assert.equal(store.writes, 0);
});

test('a failed restore leaves an unreadable original protected from later autosaves', () => {
  const store = testStore('incomplete'), slot = new ProgressSlot(() => store);
  slot.open();
  store.full = true;
  assert.equal(slot.write(fresh(), true), false);
  store.full = false;
  assert.equal(slot.write(fresh()), false);
  assert.equal(store.raw, 'incomplete');
});

test('the home screen names the adopted hamster, including when a memoir is ready', async () => {
  const { careLabel, setNamer } = await import('../js/i18n.js');
  setNamer(() => '故事主角');
  const l = newborn('月桃');
  assert.match(careLabel(l), /月桃/);
  l.ending = 'memo';
  assert.equal(careLabel(l), '月桃回憶錄');
});
