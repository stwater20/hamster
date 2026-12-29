// Stable IDs persist across stories and raising mode.
import { restoreJourney, routeCount } from './journey.js';
import { FINDS, NOTES } from './i18n.js';

export const chapters = [
  ['七夜', 'Story', '七夜'], ['探索', 'Explore', '探索'],
  ['收藏', 'Collect', '収集'], ['陪伴', 'Care', '飼育']
];
const badge = (id, group, goal, value, title, how, hint) => ({ id, group, goal, value, title, how, hint });
const adopted = s => s.life && !s.life.fresh ? s.life : null;
export const WHEEL_GOAL = 120;
export const badges = [
  badge('star', 0, 1, s => s.stars.includes(0) || s.done,
    ['第一顆星', 'First light', '一番星'],
    ['把第一顆星星帶回窩。', 'Bring the first star back to the nest.', '最初の星を巣に持ち帰る。']),
  badge('corn', 0, 1, s => s.corn,
    ['今晚睡這裡', 'Room for Corny', '今夜はここで'],
    ['把床底下的小玉米布偶叼回窩。', 'Bring Corny the plush home from under the bed.', 'ベッドの下のコーンちゃんを巣に連れ帰る。']),
  badge('ride', 0, 1, s => s.night > 5 || s.stars.includes(5) || s.night === 5 && s.step >= 2,
    ['末班車', 'Last bus home', '最終便'],
    ['第六夜，搭掃地機器人繞一圈。', 'Ride a full lap on the robot vacuum on night six.', '第6夜、お掃除ロボットに乗って一周する。']),
  badge('sky', 0, 1, s => s.done,
    ['把夜空還給你', 'A sky for you', 'きみに星空を'],
    ['把七顆星星還給天花板。', 'Return all seven stars to the ceiling.', '七つの星を天井に返す。']),

  badge('encore', 0, 1, s => s.round === 2 && (s.stars.includes(0) || s.done),
    ['熟悉的星光', 'Familiar light', 'なつかしい光'],
    ['二周目，把第一顆星再帶回窩。', 'Bring the first star home on your second run.', '2周目の最初の星を巣に持ち帰る。']),
  badge('twice', 0, 1, s => s.round === 2 && s.done,
    ['又陪你七夜', 'Seven more nights', 'もう七つの夜'],
    ['二周目，再次把七顆星還給天花板。', 'Return all seven stars on your second run.', '2周目で七つの星を天井に返す。']),

  badge('letters', 1, 3, s => routeCount(s, 0),
    ['森林小郵差', 'Forest post', '森の郵便屋'],
    ['找齊一周目的三封森林來信。二周目也能補找。', 'Find all three forest letters. You can finish them on your second run.', '森の手紙を3通集める。2周目でも集められるよ。']),
  badge('echo', 1, 3, s => routeCount(s, 1),
    ['寫給碳吉的回信', 'Dear Tanji', '炭吉への返事'],
    ['二周目，收齊森林和房間裡的三封回信。', 'On run two, collect three replies in the woods and room.', '2周目で森と部屋に届いた返事を3通集める。']),
  badge('fire', 1, 1, (s, event) => event === 'warm' || event === 'picnic',
    ['林間小憩', 'Fireside rest', '森のひと休み'],
    ['從水瓶左邊的小徑到營地烤火。', 'Take the path left of the bottle and warm up by the fire.', '給水器の左の小道を抜け、たき火にあたる。']),
  badge('moon', 1, 1, s => s.notes.includes('temp'),
    ['月亮也沒睡', 'Still up, Moon?', '月も夜ふかし'],
    ['在房間的月光下靜靜待滿 7 秒。', 'Stay still in the moonlight in the room for 7 seconds.', '部屋の月明かりの中で7秒間じっとする。']),
  badge('picnic', 1, 1, (s, event) => event === 'picnic',
    ['便當帶好了', 'Packed lunch', 'お弁当持参'],
    ['頰囊裝滿 7 粒食物時烤火。', 'Warm up with all 7 cheek slots full of food.', '食べ物を7粒ほおにつめて、たき火にあたる。'],
    ['去烤火前，兩邊臉頰還裝得下宵夜嗎？', 'Can those cheeks fit one more snack before the campfire?', 'たき火に行く前に、ほっぺにおやつはまだ入る？']),
  badge('nap', 1, 1, (s, event) => event === 'nap',
    ['誰按的快門？', 'Who took that?', '誰が撮ったの？'],
    ['在營火旁選「睡覺」姿勢拍一張照片。', 'Take a photo in the Sleep pose beside the fire.', 'たき火のそばで「寝る」ポーズの写真を撮る。'],
    ['營火旁的睡臉，很值得拍下來。', 'A sleepy face by the fire deserves a photo.', 'たき火のそばの寝顔を、写真に残したい。']),

  badge('stash', 2, 28, s => s.seeds,
    ['四趟的宵夜', 'Midnight pantry', '夜食の倉庫'],
    ['在窩裡存下 28 粒食物。', 'Stash 28 pieces of food in the nest.', '巣に食べ物を28粒ためる。']),
  badge('wheel', 2, WHEEL_GOAL, s => s.st.wheel,
    ['怎麼還在這裡', 'Going nowhere', 'まだここにいる'],
    ['在滾輪上累積跑完 120 公尺。', 'Run a total of 120 m on the wheel.', '回し車で合計120メートル走る。']),
  badge('treasure', 2, Object.keys(FINDS).length, s => s.finds.length,
    ['失物招領處', 'Lost and found', '落とし物係'],
    ['把房間裡的寶貝全帶回窩。', 'Bring every treasure back to the nest.', '部屋のたからものを全部巣に持ち帰る。']),
  badge('notes', 2, Object.keys(NOTES).length, s => s.notes.length,
    ['倉鼠小博士', 'Field researcher', 'ハムスター博士'],
    ['集齊日誌裡的野外筆記。', 'Complete the field notes in your journal.', '日誌のフィールドノートを全部集める。']),

  badge('home', 3, 1, s => !!adopted(s) || s.past.length > 0,
    ['從今天起，回家', 'Welcome home', '今日から家族'],
    ['在飼養模式接一隻倉鼠回家。', 'Bring a hamster home in raising mode.', '飼育モードでハムスターを迎える。']),
  badge('bond', 3, 80, s => adopted(s)?.bond ?? 0,
    ['掌心的重量', 'In good hands', '手のひらの重み'],
    ['讓親近值達到 80。', 'Reach 80 trust with your hamster.', 'なかよし度を80にする。']),
  badge('room', 3, 5, s => Object.values(s.own || {}).reduce((n, styles) => n + styles.filter(Boolean).length, 0),
    ['小窩，慢慢布置', 'Little by little', '巣づくり上手'],
    ['買下 5 款不同的房間升級。', 'Buy 5 different room upgrades.', '部屋の模様替えを5種類購入する。']),
  badge('year', 3, 12, s => Math.max(adopted(s)?.m ?? 0, ...s.past.map(p => p.m)),
    ['四季有你', 'Four seasons', '一緒に過ごす四季'],
    ['陪一隻倉鼠長到 12 個月大。', 'Watch a hamster reach 12 months of age.', '生後12か月まで成長を見守る。'])
];

export function unlock(s, event) {
  const earned = [];
  for (const b of badges) {
    if (s.badges.includes(b.id) || !(b.value(s, event) >= b.goal)) continue;
    s.badges.push(b.id);
    earned.push(b);
  }
  return earned;
}

// Replaying the seven nights or adopting again never takes a stamp away.
export function restoreBadges(s) {
  restoreJourney(s);
  const ids = Array.isArray(s.badges) ? s.badges : [];
  // Keep the order earned so a reload alone cannot look like new progress.
  s.badges = [...new Set(ids.filter(id => badges.some(b => b.id === id)))];
  unlock(s);
}
