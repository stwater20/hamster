// Small pixel stickers for the field book and its corner notifications.
// Each row is one scanline. Identical colours share a single SVG path.
const ink = {
  x: '#492e32', y: '#ffc341', o: '#e37831', w: '#fffae6', c: '#ffe79b',
  r: '#da5952', p: '#ffab92', b: '#6687b8', l: '#abe2ed', n: '#373d69',
  g: '#69965c', m: '#b8dd74', t: '#aa6745', a: '#e4ae71'
};
const patterns = {
  star: [
    '     xx','    xcyx','    xcyx','xxxxwcyyxxxx','xccwyyyyyyox',' xcyyyyyyox',
    '  xyyyyyox','  xyyyoyox',' xcyyooyyox',' xyoxxxyyox',' xxx    xxx'
  ],
  corn: [
    '    xxxx','   xwcyyx','  xcyoyyox','  xyoyoyox','  xcoyoyox','x xyyyyyox x',
    'xmxxyoyoxxmx','xmmxoyyoxgmx',' xmgxyyxggx',' xgmggmgggx','  xxgmggxx','    xxxx'
  ],
  ride: [
    '   xxxxxx',' xxwwwwwwxx','xwwwwwwwwwbx','xwwxxxwxwwbx','xwxlbbxwwwbx',
    'xwwxxxwwwwbx','xblwwwwwwlbx','xnnbbbbbnnnx','xnnnnggnnnnx',' xxnnnnnnxx','   xxxxxx'
  ],
  sky: [
    '     c   c',' w  cyc ccc','     o   c','   nnnnnn',' ynblnbbny','nyywbbnnyyn',
    ' nbbnynnbn','  nbyyynn w',' w nnonn','    nnn','  y     yc'
  ],
  fire: [
    '     x','    xyx','    xcyx x','  x xcyyxyx',' xyxyyyyoyx',' xoyyccyyox',
    ' xooycwcyox','  xoyccyox','xx xooyox xx','xaaxxxxxtaax',' xttaaattxx','xxaxttttxaxx','xxx      xxx'
  ],
  moon: [
    '    xxxx','  xxccxx  y',' xwccx   cyc',' xccyx    y','xwccyx','xwccyyx',
    'xwccyyyxxxx',' xycyyyyyyox',' xyyyyyyyox','  xxooooxx','    xxxx'
  ],
  picnic: [
    '    xxxx','   xcxxax','  xcxxxxax','  xax  xtx','xxxxxxxxxxxx','xccrwwrwwrcx',
    ' xrrwrrwrrx',' xctaaataox',' xataaatatx','  xxttttxx','    xxxx'
  ],
  nap: [
    '   xxxx','  xlbbx  xx','xxxxxxxxxxxx','xwwwwwwwwllx','xllxxxxllryx','xbxnlwnxbbbx',
    'xbxnblnxbbbx','xbxnbbnxbbbx','xbbxxxxbbbnx',' xxxxxxxxxx'
  ],
  stash: [
    '      xxx','     xwcax','    xwcttx','   xwctatx','  xwctattx',' xwctattx',
    ' xctattx  xx',' xtattx  xax',' xtttx  xaax',' xxxx  xatx','       xxx'
  ],
  wheel: [
    '   xxxxxx','  xccyyyox',' xcyxxxxaox','xcyxb  bxotx','xcyx bb  xox','xayxbwwbxxtx',
    'xayxbwwbxxtx','xoyx bb  xox',' xoyx  bxox','  xooxxttx','   xxbbxx','  xbbllbbx','  xxxxxxxx'
  ],
  treasure: [
    '  xxxxxxxx',' xaaayyaaax','xwtatyytatox','xatatyytatox','xttttyyttttx','xxxxxxxxxxxx',
    'xoyyccccyyox','xtttxyyxtttx','xataxyyxtatx','xotattttatox','xxxxxxxxxxxx'
  ],
  notes: [
    '  xxxxxxxxx',' xgmmmmmmgx','xggxxxxxxxgx','xggxwwwwwwx','xggxxxxxxxgx','xggmmmmmmgx',
    'xggmgggmmgx','xggmmmmmmgx','xgggggggggx','xxxxxxxxxxx','xwccccccrrx',' xxxxxxxxxx'
  ],
  home: [
    '     xx','    xrrx xx','   xrporxtx','  xrpprrrtx',' xrrcccrrrx','xrrcaaycrrrx',
    ' xwaaaaayx',' xwaaxxaayx',' xwaxnnxayx',' xwaxnnxayx',' xttxnnxttx',' xxxxxxxxxx'
  ],
  bond: [
    '  xxx  xxx',' xpppxxrrrx','xpwppprrrrrx','xppprrrrrrrx','xprrrrrrrrtx',
    ' xrrrrrrrtx','  xrrrrrtx','   xrrrtx','    xrtx','     xx'
  ],
  room: [
    '     xx','    xyyx','   xxxxxxx','   xwccyyx','  xwccyyyox','  xccyyyyox',
    ' xwccyyyyyox',' xxxxxxxxxxx','    y xtx y','      xtx','      xtx','   xxaaaaxx','   xxxxxxxx'
  ],
  year: [
    '  y   y   y','  x   x   x','  r   r   r',' xxxxxxxxxxx','xwwwwwwwwwwx','xwprpwrprpwx',
    ' xccccyyyox',' xrrrrrrrtx',' xcccyyyyox','xxxxxxxxxxxx',' xllbbbbbbx','  xxxxxxxx'
  ],
  letters: [
    '   y      y','  cyc  y','   y  cyc','xxxxxxxxxxxx','xcwwwwwwwwcx','xaxcwwwwcxax',
    'xcaxxrrxxacx','xcwwxrrxwwcx','xcxxcxxcxxcx','xccccccccccx','xxxxxxxxxxxx'
  ],
  echo: [
    '     xx','   xxllxx',' xxllwwllxx','xllxxxxxxllx','xnxwwwwwwxnx','xnxwrrrrwxnx',
    'xbxwwrrwwxbx','xlbxwwwwxblx','xllbxxxxbllx','xlllxbbxlllx','xlbbllllbblx','xxxxxxxxxxxx'
  ],
  encore: [
    '    x  x','   xyx xy','xxxxyyxyxxxx','xcyyyyyyyyox',' xcyyyyyyox','  xcyyyyoox',
    '  xyyoxyyox',' xyoox xyyx',' xoxx   xxx','  x    y','      cyc','       y'
  ],
  twice: [
    '     xx','    xcyx',' xx  xx  xx','xyx xyyx xyx',' xxxxcyxxxx',' xyyyyyyyyx',
    ' xcylyyryyx',' xoyyyyyyox',' xxxxxxxxxx',' xcyyyyyyox',' xxxxxxxxxx'
  ],
  secret: [
    '   xxxxxx','  xcccccyx',' xcxxxxxyyx',' xxx   xyyx','      xyyox','    xxyyox','    xyoxx',
    '    xxx','','    xxx','    xyx','    xxx'
  ]
};
const cache = new Map();
export function stamp(id) {
  if (cache.has(id)) return cache.get(id);
  const rows = patterns[id], colors = {};
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([a-z])\1*/g)) {
      const [s, key] = run;
      colors[key] = (colors[key] || '') + `M${run.index} ${y}h${s.length}v1h-${s.length}z`;
    }
  });
  const paths = Object.entries(colors).map(([key, d]) => `<path fill="${ink[key]}" d="${d}"/>`).join('');
  const svg = `<svg aria-hidden="true" viewBox="-1 -1 14 15" shape-rendering="crispEdges">${paths}</svg>`;
  cache.set(id, svg);
  return svg;
}
