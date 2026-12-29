// A route stays available after the ending. A new run only resets story flags.
export const routes = [
  [
    { id: 'gate', at: [-80,24,-171], night: 1,
      place: ['小徑的燈', 'Path lantern', '小道の灯り'],
      clue: ['從水瓶左邊穿過木柵欄，找第二盞燈。', 'Go left of the bottle, past the fence to the second lantern.', '給水器の左の柵を抜け、二つ目の灯りへ。'],
      note: ['小爪印只走到這裡。下一段路，換螢火蟲帶你走。', 'The paw prints end here. The fireflies will show you the rest.', '足あとが消えたら、ここからはホタルが道案内。'] },
    { id: 'inn', at: [-123,24,-232], night: 1,
      place: ['紅屋簷下', 'Red roof', '赤い屋根'],
      clue: ['沿營地左邊的木頭長椅，往紅屋頂走。', 'Walk past the log bench on the left toward the red roof.', '左の丸太のベンチを過ぎて赤い屋根の方へ。'],
      note: ['窗台有半粒瓜子，另一半留在我左邊的臉頰。', 'Half a seed on the sill. The other half in my left cheek.', '窓辺にひまわりの種が半分。残りの半分は左のほっぺ。'] },
    { id: 'hill', at: [-84,25,-263], night: 1,
      place: ['月光坡', 'Moon hill', '月の丘'],
      clue: ['穿過兩間木屋之間的小徑，走到盡頭的柵欄。', 'Take the trail between the cottages to the far fence.', '二軒の家の間を通って、奥の柵まで歩こう。'],
      note: ['回頭看。那扇亮著的小窗，就是我們的家。', 'Turn around. That little glowing window is home.', '振り向いて。小さな明かりが見える窓が、ぼくらの家。'] }
  ], [
    { id: 'blue', at: [-58,24,-233], night: 1,
      place: ['藍屋的回信', 'Blue cottage', '青い家の返事'],
      clue: ['從營地往右，藍屋子前有一封藍色的信。', 'Keep right at camp. A blue letter waits outside the blue cottage.', 'キャンプ場の右、青い家の前に青い手紙があるよ。'],
      note: ['你寄來的星光收到了。這次，讓我們替你留燈。', 'Your starlight arrived. This time we’ll leave the light on for you.', '星明かり、届いたよ。今度はこっちが灯りをつけておくね。'] },
    { id: 'rug', at: [-58,1,32], night: 3,
      place: ['地毯邊緣', 'Rug fringe', 'じゅうたんの端'],
      clue: ['出了籠子，去地毯靠拖鞋那一邊的角落。', 'Head out to the far corner of the rug on the slipper side.', 'ケージを出て、スリッパ側のじゅうたんの奥へ。'],
      note: ['我翻了個身，聽見小小的腳步。這次我假裝沒醒。', 'Tiny footsteps as I turned over. This time I pretended to sleep.', '寝返りをうつと小さな足音。今度は寝たふりをした。'] },
    { id: 'desk', at: [151,75,-122], night: 5,
      place: ['書桌上的信', 'Desk letter', '机の上の手紙'],
      clue: ['爬上論文階梯，繞到筆電右邊的桌面。', 'Climb the paper steps and look to the right of the laptop.', '論文の階段を登り、ノートパソコンの右側を探そう。'],
      note: ['論文最後一頁，謝謝每晚陪我熬夜的你。', 'On the last page of my thesis, a thank-you for keeping me company every night.', '論文の最後のページに、毎晩そばにいてくれたきみへのありがとう。'] }
  ]
];

export const letters = routes.flat();
export const routeCount = (s, route) => routes[route].filter(l => s.mail?.includes(l.id)).length;
export const canVisit = (s, l) => !!l && (s.round === 2 || routes[0].includes(l)) && (s.done || s.night + 1 >= l.night);
export function restoreJourney(s) {
  s.round = s.round === 2 ? 2 : 1;
  const mail = Array.isArray(s.mail) ? s.mail : [];
  const available = s.round === 2 ? letters : routes[0];
  s.mail = [...new Set(mail.filter(id => available.some(l => l.id === id)))];
}
export function receive(s, letter) {
  if (!canVisit(s, letter) || s.mail.includes(letter.id)) return false;
  s.mail.push(letter.id);
  return true;
}
export function nextRound(s) {
  if (!s.done) return false;
  Object.assign(s, { round: 2, night: 0, step: 0, prog: 0, stars: [], corn: false, done: false });
  return true;
}

// The carried object isn't part of the save. If a player refreshes between
// nest deliveries, only send them back for the item that is still missing.
export function resumeChapter(s, names) {
  if (s.done) return;
  const have = s.stars.includes(s.night);
  let resume = names[s.step];
  const back = {
    home: 'star' + (s.night + 1), home7: 'star7', bed: 'all', give: 'all',
    ride: 'robot', star6: 'robot', enter: 'climb', desk: 'climb', star5: 'climb',
    star3: 'exit', rug: 'exit', home4: 'corn', star4: 'corn', corn: 'under'
  };
  if (s.night === 6 && have) resume = 'all';
  else if (s.night === 3 && (have || s.corn)) resume = have && s.corn ? 'sleep' : have ? 'corn' : 'star4';
  else if (have) resume = 'sleep';
  else resume = back[resume] || resume;
  if (resume === 'all' && s.stars.length < 7) resume = 'star7';
  const keep = resume === names[s.step] && ['wheel', 'stash'].includes(resume);
  s.step = Math.max(0, names.indexOf(resume));
  if (!keep) s.prog = 0;
}
