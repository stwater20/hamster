// The title, adventure and raising modes share one local save. A backup
// contains data only and is never sent to a server.
import { defaultName, t, EVT, FINDS, NOTES } from './i18n.js';
import { restoreBadges } from './achievements.js';
import { slots } from './outfit.js';

export const SAVE_KEY = 'after-lights-out-1';
export const MAX_BACKUP = 6 * 1024 * 1024;

export const fresh = () => ({ v: 1, round: 1, mail: [], night: 0, step: 0, prog: 0, stars: [], badges: [], gear: {}, finds: [], notes: [], seeds: 0, corn: false, done: false, coat: 'tanji', name: defaultName, days: 1, money: 0, room: {}, life: null, past: [], st: { wheel: 0, walk: 0, eat: 0, woken: 0, out: 0 }, set: { q: 'auto', music: true, sfx: true, vol: .8, sens: 1, inv: false, guide: true, hints: true, lefty: false, size: 1, buzz: true, tap: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, quiet: false } });
export const newborn = (name, coat = 'tanji') => ({ m: 1, t: .1, bowl: 60, water: 80, clean: 92, fit: 45, bond: 18, health: 88, kg: 0, care: .6, ev: [], album: [], frozen: false, last: false, wheel: 0, seeds: 0, treat: -1, hand: -1, speed: 1, auto: false, name, coat, fresh: true, from: 'shel', job: 'cafe', food: 0, bed: 0, corn: 0, ill: null, illAt: 0, had: [], log: [], work: 0, earned: 0, spent: 0 });

const record = x => x != null && typeof x === 'object' && !Array.isArray(x);
const number = x => Number.isFinite(x) && Math.abs(x) < Number.MAX_SAFE_INTEGER;
const index = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
const has = (list, key) => typeof key === 'string' && Object.hasOwn(list, key);
const validName = v => typeof v === 'string' && v.length <= 40;
const month = n => index(n, 1000) && n > 0;
const validStyle = (id, i) => has(t('ups'), id) && index(i, t('ups')[id].length);
const list = (items, check, max = 256) => Array.isArray(items) && items.length <= max && items.every(check);
function expect(ok) {
  if (!ok) throw new Error('Invalid Tanji save');
}

// Copy known scalar fields, accepting older saves that lack optional fields.
// User-chosen names can be displayed in templates as well as plain text.
export const playerName = name => name.replaceAll('<', '＜').replaceAll('>', '＞');
function fields(defaults, data) {
  expect(record(data));
  for (const [key, fallback] of Object.entries(defaults)) {
    if (!Object.hasOwn(data, key) || typeof fallback === 'object') continue;
    const v = data[key];
    if (key === 'name') {
      expect(validName(v));
      defaults.name = playerName(v);
    } else if (key === 'q') {
      expect(v === 'auto' || index(v, 3));
      defaults.q = v;
    } else {
      expect(typeof v === typeof fallback && (typeof v !== 'number' || number(v)));
      defaults[key] = v;
    }
  }
  return defaults;
}

function validLog(x) {
  if (!record(x) || !month(x.m)) return false;
  switch (x.k) {
    case 'ev': return has(EVT, x.id) && index(x.i, EVT[x.id].length - 3);
    case 'room': return validStyle(x.id, x.i);
    case 'ill': return has(t('ills'), x.id) && typeof x.soft === 'boolean';
    case 'home': return has(t('memoFrom'), x.from) && number(x.g);
    default: return false;
  }
}

function readLife(data) {
  const l = fields(newborn(defaultName), data);
  expect(month(l.m) && l.t >= 0 && l.t < 2 && [0, 1, 3].includes(l.speed));
  expect(has(t('jobs'), l.job) && has(t('coats'), l.coat) && has(t('memoFrom'), l.from));
  expect(list(data.ev, k => has(EVT, k)) && list(data.had, k => has(t('ills'), k)));
  expect(list(data.log, validLog, 90));
  expect(list(data.album, p => record(p) && month(p.m) &&
    ['arrive', 'young', 'grown', 'mature', 'old', 'star'].includes(p.k) &&
    typeof p.img === 'string' && /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(p.img), 16));
  if (data.ill != null) {
    expect(has(t('ills'), data.ill.id) && month(data.ill.m));
    l.ill = { id: data.ill.id, m: data.ill.m };
  }
  if (month(data.rush)) l.rush = data.rush;
  if (['choice', 'farewell', 'memo'].includes(data.ending)) l.ending = data.ending;
  const id = data.prompt;
  if (!l.fresh && !l.ending && typeof id === 'string' &&
      (['day', 'vet', 'rush'].includes(id) || (id === 'sick' && l.ill) ||
       (has(EVT, id) && !data.ev.includes(id)))) l.prompt = id;
  return Object.assign(l, { ev: data.ev, had: data.had, log: data.log, album: data.album });
}

export function readProgress(data) {
  expect(data?.v === 1 && index(data.night, 7) && index(data.step, 100));
  expect(list(data.stars, i => index(i, 7), 7) && new Set(data.stars).size === data.stars.length);
  const s = fields(fresh(), data);
  expect(has(t('coats'), s.coat));
  s.stars = data.stars;
  s.set = fields(s.set, data.set ?? {});
  expect(s.set.vol >= 0 && s.set.vol <= 1 && s.set.sens >= .3 && s.set.sens <= 2.2 && s.set.size >= .8 && s.set.size <= 1.3);
  s.st = fields(s.st, data.st ?? {});
  if (data.money == null) s.money = Math.min(3000, s.seeds * 10 + s.stars.length * 300);
  for (const [key, options] of [['finds', FINDS], ['notes', NOTES]]) {
    const ids = data[key] ?? [];
    expect(list(ids, id => has(options, id)));
    s[key] = [...new Set(ids)];
  }
  for (const [key, ...items] of slots) {
    const id = data.gear?.[key];
    if (id && items.includes(id)) s.gear[key] = id;
  }
  for (const [key, i] of Object.entries(data.room ?? {})) {
    expect(validStyle(key, i));
    s.room[key] = i;
  }
  if (data.own) {
    s.own = {};
    for (const [key, choices] of Object.entries(data.own)) {
      expect(has(t('ups'), key) && list(choices, i => validStyle(key, i)));
      s.own[key] = [...new Set(choices)];
    }
  }
  if (data.life != null) s.life = readLife(data.life);
  expect(list(data.past ?? [], p => record(p) && validName(p.name) && has(t('coats'), p.coat)
    && month(p.m) && number(p.wheel) && number(p.seeds), 10000));
  s.past = (data.past ?? []).map(({ name, coat, m, wheel, seeds }) => ({ name: playerName(name), coat, m, wheel, seeds }));
  // Before the milestone flag existed, a completed album and its matching
  // shelf entry were the only way to identify a finished memoir.
  const l = s.life, last = s.past.at(-1);
  if (l?.last && !l.ending && l.album.some(p => p.k === 'star') && last?.name === l.name && last.m === l.m) l.ending = 'memo';
  if (l?.ending === 'memo') expect(s.past.length);
  s.badges = data.badges;
  s.mail = data.mail;
  restoreBadges(s);
  return s;
}

export function backupText(save) {
  return JSON.stringify({ game: 'tanji', version: 1, savedAt: new Date().toISOString(), progress: save });
}

export function parseBackup(text) {
  expect(typeof text === 'string' && text.length <= MAX_BACKUP);
  const data = JSON.parse(text);
  expect(data?.game === 'tanji' && data.version === 1);
  return readProgress(data.progress);
}

// Keep the exact bytes read by this tab. In particular, do not overwrite
// newer changes from another tab on pagehide or after a bfcache restore.
export class ProgressSlot {
  constructor(storage = () => window.localStorage) {
    this.storage = storage;
    this.issue = '';
    this.sealed = false;
  }
  open() {
    this.previous = undefined;
    this.unreadable = false;
    try {
      this.previous = this.storage().getItem(SAVE_KEY);
    } catch {
      this.issue = 'unavailable';
      return fresh();
    }
    this.issue = '';
    if (this.previous === null) return fresh();
    try {
      return readProgress(JSON.parse(this.previous));
    } catch {
      this.unreadable = true;
      this.issue = 'unreadable';
      return fresh();
    }
  }
  current() {
    try { return this.storage().getItem(SAVE_KEY) === this.previous; }
    catch { this.issue = 'unavailable'; return false; }
  }
  write(save, restoring = false) {
    if (this.sealed || this.issue === 'changed' || (!restoring && this.unreadable)) return false;
    try {
      const storage = this.storage(), raw = storage.getItem(SAVE_KEY);
      if (this.previous === undefined && raw === null) this.previous = null;
      if (raw !== this.previous) {
        this.issue = 'changed';
        return false;
      }
      const next = JSON.stringify(save);
      if (raw !== next) storage.setItem(SAVE_KEY, next);
      this.previous = next;
      this.issue = '';
      // Prevent a final visibilitychange or pagehide from undoing an import.
      if (restoring) this.sealed = true;
      return true;
    } catch {
      this.issue = this.unreadable ? 'unreadable' : 'unavailable';
      return false;
    }
  }
}
export const load = () => new ProgressSlot().open();

// Consume launch shortcuts once, so returning to the title cannot relaunch a mode.
export function takeShortcut(url) {
  const mode = url.searchParams.has('raise') || url.hash === '#raise' ? 'life' : url.hash === '#film' ? 'film' : '';
  if (mode) {
    if (url.searchParams.has('raise')) url.searchParams.delete('raise');
    if (url.hash === '#raise' || url.hash === '#film') url.hash = '';
  }
  return mode;
}
