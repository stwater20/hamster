// One accessory per slot. The first choice in each slot is available immediately.
export const slots = [
  ['head', 'santa', 'sprout', 'feather', 'crown'], ['eyes', 'shades', 'starSpecs', 'moonSpecs'], ['mouth', 'lantern', 'daisy', 'comet']
];
export const rewards = { fire: 'sprout', star: 'starSpecs', home: 'daisy', letters: 'feather', encore: 'moonSpecs', echo: 'comet', twice: 'crown' };
export const needsBadge = id => Object.keys(rewards).find(key => rewards[key] === id);
export const poses = ['idle', 'stand', 'groom', 'eat', 'flop', 'sleep', 'happy', 'wave', 'kiss'];

export function mouthProp(item, pose, busy) {
  return busy || ['eat','stuff','spit','drink','sleep','flop','dig','groom','roll','kiss'].includes(pose) ? '' : item;
}

// Anchors are in the hamster's pixel grid, after mirroring and head motion.
export function headwear(id, x, y, beat, stride, { box, oval, line }) {
  const ink = '#45232a', white = '#fff9e5', shade = '#d7cad0';
  if (id === 'feather') {
    const tip = x + stride + 8;
    line(x - 6,y + 2,tip,y - 10,ink,5);
    line(x - 6,y + 2,tip,y - 10,'#2577a6',3);
    for (let i = 0; i < 3; i++) {
      const a = tip - i*4, b = y - 10 + i*3;
      box(a-3,b-2,7,5,ink); box(a-2,b-1,5,3,'#5ed5d8'); box(a,b-1,3,1,'#d2ffff');
    }
    line(x - 6,y + 2,tip,y - 9,'#e0ffff');
    oval(x-7,y+1,4,4,ink); oval(x-7,y+1,3,3,'#f85552'); box(x-9,y-1,2,2,white);
    return;
  }
  if (id === 'crown') {
    box(x-12,y-5,25,9,ink); box(x-11,y-4,23,7,'#c06b22');
    for (const i of [-1,0,1]) {
      const a=x+i*10,b=y-(i?8:11);
      line(a,b,x+i*7,y,ink,6); line(a,b,x+i*7,y,'#ffc93b',4);
      oval(a,b,3,3,ink); oval(a,b,2,2,i?'#f45d55':'#51ddf5'); box(a-1,b-1,2,2,white);
    }
    box(x-11,y-4,23,4,'#ffce36'); box(x-10,y+1,21,1,'#fff4a2');
    for (const i of [-1,0,1]) box(x+i*7-1,y-3,3,3,i?'#f04649':'#2776db');
    return;
  }
  if (id === 'sprout') {
    const k = x + stride + (beat > 1 ? 1 : 0);
    line(x, y, k, y - 10, ink, 3); line(x + 1, y, k + 1, y - 10, '#75a642');
    for (const s of [-1, 1]) {
      const cx = k + s * 5, cy = y - (s === 1 ? 10 : 8);
      oval(cx, cy, 5, 3, '#304825'); oval(cx, cy, 4, 2, s === 1 ? '#90cd50' : '#66b84b');
      box(cx - 2, cy - 2, 5, 1, '#e0fa89'); box(cx + s * 4, cy - 2, 2, 2, '#456729');
      line(cx, cy, k, y - 6, '#51702d');
    }
    return;
  }
  if (id !== 'santa') return;
  // A bent stocking cap, with the tassel trailing a step behind.
  const tip = x - 14 - stride, end = y - 6 + (beat > 1 ? 1 : 0);
  line(x - 4, y - 12, tip - 1, end - 2, ink, 5);
  line(x - 4, y - 11, tip, end - 1, '#c62e39', 3);
  for (let j = 0; j < 11; j++) {
    const a = x - 8 - Math.floor(j / 3), w = 8 + j + Math.floor(j / 2), b = y - 12 + j;
    box(a - 1, b - 1, w + 2, 3, ink);
  }
  for (let j = 0; j < 11; j++) {
    const a = x - 8 - Math.floor(j / 3), w = 8 + j + Math.floor(j / 2), b = y - 12 + j;
    box(a, b, w, 1, '#b3273b'); box(a + 2, b, w - 4, 1, '#f03c35');
    box(a + w - 5, b, 2, 1, '#ff8056');
  }
  box(x - 13, y - 4, 27, 7, ink); box(x - 14, y - 3, 29, 5, ink);
  box(x - 13, y - 3, 27, 5, shade); box(x - 12, y - 3, 24, 4, white);
  box(x - 9, y - 4, 7, 1, white); box(x + 6, y - 3, 2, 2, '#fff');
  oval(tip, end, 4, 4, ink); oval(tip, end, 3, 3, shade); oval(tip - 1, end - 1, 2, 2, white);
}
export function glasses(id, f, y, side, front, { box, line }) {
  const dark = '#201823', gold = '#ffac25';
  const a = f - 9, b = f + (front ? 9 : 7);
  box(a - 10, y - 4, side ? 12 : b - a + 17, 3, dark);
  if (side) line(a - 14, y - 8, a - 9, y - 4, dark, 2);
  for (const x of (side ? [a] : [a, b])) {
    if (id === 'moonSpecs') {
      for (const [r,col] of [[8,dark],[7,'#96edff'],[5,'#494286']]) {
        for(let j=-r;j<=r;j++){
          const w=Math.round(Math.sqrt(r*r-j*j));
          box(x-w,y+j,w*2+1,1,col);
        }
      }
      box(x-3,y-3,2,6,'#ffdf74'); box(x-2,y+2,5,2,'#ffdf74');
      box(x+1,y-3,2,2,'#fff');
    } else if (id === 'starSpecs') {
      const widths = [1,2,2,3,7,7,6,5,4,4,5,5];
      widths.forEach((w, i) => {
        box(x - w,y - 6 + i, 2*w+1,1,dark);
        if (i) box(x - w + 1,y - 6 + i, 2*w-1,1,i < 6 ? '#ffe564' : gold);
      });
      for (const s of [-1,1]) box(x + s*4 - 1, y + 5, 3, 1, dark);
      box(x-2, y-1, 5, 4, '#a85324'); box(x-1, y-2, 3, 5, '#de6230');
      box(x-4, y-2, 4, 1, '#fffbd4'); box(x-1, y-4, 1, 4, '#fff');
    } else {
      box(x-6,y-5,13,8,dark); box(x-5,y+3,11,2,dark); box(x-3,y+5,7,1,dark);
      box(x-5,y-3,11,5,'#364264'); box(x-4,y+1,9,2,'#293048');
      line(x-4,y+1,x,y-3,'#8faac6'); line(x-1,y+1,x+3,y-3,'#c8def2');
      box(x-6,y-4,2,1,'#ffe594');
    }
  }
}
export function carryProp(id, f, y, stride, beat, side, { box, oval, line }) {
  const ink = '#46252a', x = f + (side ? 3 : 5) + stride + (beat > 1 ? 1 : 0);
  if (id === 'comet') {
    const a = x + (side ? 3 : 7), b = y + 6;
    line(f,y,a,b,ink,3); line(f,y,a,b,'#fdb973');
    for (const [w,c] of [[5,ink],[3,'#ffca37']]) {
      line(a-6,b-2,a+6,b-2,c,w);
      line(a,b-6,a-4,b+5,c,w); line(a,b-6,a+4,b+5,c,w);
      line(a-6,b-2,a+4,b+5,c,w); line(a+6,b-2,a-4,b+5,c,w);
    }
    box(a-2,b-3,4,4,'#fff9aa'); box(a-3,b-3,2,2,'#fff');
    box(a+8,b-5,3,1,'#fff'); box(a+9,b-6,1,3,'#fff');
  } else if (id === 'daisy') {
    const k = f + (side ? 5 : 15), h = y - (side ? 2 : 4) + (beat > 1 ? 1 : 0);
    line(f - 3, y + 2, k, h, '#3c602d', 2); oval(f + 5,y + 1,3,1,'#6aa242');
    for (const color of ['#754328','#fffdec']) for (const [a,b] of [[0,-4],[-4,-1],[-2,3],[2,3],[4,-1]]) {
      const r = color === '#fffdec' ? 2 : 3;
      oval(k+a,h+b,r,r,color);
    }
    oval(k,h,3,3,'#c97721'); oval(k-1,h-1,2,2,'#ffcf38');
  } else if (id === 'lantern') {
    const h = y + 9;
    line(f-1, y, x-4, h-5, ink, 2); line(f, y, x+2, h-5, ink, 2);
    box(x-5,h-5,11,11,ink); box(x-6,h-5,13,2,ink);
    box(x-4,h-3,9,8,'#ff922b'); box(x-3,h-3,7,7,'#ffde46'); box(x-1,h-2,3,5,'#fffde0');
    box(x-6,h+5,13,2,ink); box(x-4,h+5,8,1,'#bd5820'); box(x-4,h-5,8,1,'#ffa63c');
    box(x-4,h-2,1,5,'#fff8a0'); box(x-2,h-7,5,2,ink);
  }
}
