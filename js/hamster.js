// Tanji is drawn on a 72-pixel grid. Poses are assembled in integer pixels,
// including the far limbs, face markings, puffed cheeks and alternating footfalls.
import { T, smooth, lin, canvasTex, TAU } from './gfx.js';

import { mouthProp, headwear, glasses, carryProp } from './outfit.js';

export const COATS = {
  tanji:  { back: '#e2b977', side: '#f6ddb0', belly: '#fffaf0', stripe: '#a67d4e' }, // a pudding hamster
  sable:  { back: '#6f5a45', side: '#a78a6a', belly: '#f6ead8', stripe: '#2b211b' },
  golden: { back: '#a56a30', side: '#cb9250', belly: '#fdf2e2', stripe: '#7b4313' },
  pudding:{ back: '#b9702f', side: '#dc9d55', belly: '#fff0d8', stripe: '#7d4517' },
  pearl:  { back: '#e9e4dd', side: '#f5f1ea', belly: '#fffdf8', stripe: '#9b958f' },
  panda:  { back: '#262227', side: '#2b272c', belly: '#ece5dc', stripe: '#1a171b' },
  robo:   { back: '#a8794c', side: '#d3a878', belly: '#fff8ec', stripe: '#8a5f39' },
  night:  { back: '#1d2750', side: '#2f3f78', belly: '#8d9bd0', stripe: '#0d1330' },
};

const outline = '#361e24', ink = '#261720', rose = '#dd7770', pink = '#ffb291';
const shade = (a, b, f) => '#' + lin(a).lerp(lin(b), f).getHexString();
function palette(id, age) {
  const c = COATS[id];
  const white = id === 'tanji' ? smooth(10, 20, age) : 0;
  const fur = id === 'tanji' ? shade('#9b4d20', '#d3721e', smooth(1, 6, age)) : c.back;
  const amber = shade(fur, '#e8ddce', white);
  const gold = shade(id === 'tanji' ? '#f2a63f' : c.side, '#fff6e8', white);
  return {
    id, amber, gold, cream: c.belly, deep: shade(amber, outline, .56),
    streak: shade(c.stripe, '#e8d4bb', white), silk: shade(gold, c.belly, .47),
    shade: shade(c.belly, '#ac5e35', .67), low: shade(c.belly, '#653740', .83),
    edge: shade(gold, '#ffdc84', .38)
  };
}

function drawFrame(ctx, p, dir, pose, beat, stride, blink, l, r, glow, snack, hat, eyes, mouth) {
  ctx.clearRect(0, 0, 72, 72);
  ctx.save();
  ctx.translate(36, 0);
  if (dir < 0) ctx.scale(-1, 1);
  const box = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  // Midpoints of horizontal runs give consistent curves at every zoom.
  const oval = (x, y, w, h, c) => {
    for (let i = -h; i <= h; i++) {
      const d = Math.round(w * Math.sqrt(1 - (i / (h + .22)) ** 2));
      box(x - d, y + i, d * 2 + 1, 1, c);
    }
  };
  const line = (x, y, a, b, color, size = 1) => {
    const n = Math.max(1, Math.abs(x - a), Math.abs(y - b));
    for (let i = 0; i <= n; i++) box(x + (a - x) * i / n, y + (b - y) * i / n, size, size, color);
  };
  const star = (x, y, k, c) => {
    box(x - k, y, k * 2 + 1, 1, c); box(x, y - k, 1, k * 2 + 1, c);
    if (k >= 3) box(x - 1, y - 1, 3, 3, c);
  };
  const a = Math.abs(dir), rear = a > 2, side = a === 2, front = !a || a === 4;
  const flat = pose === 'sleep' || pose === 'flop', air = pose === 'air';
  const nibble = ['eat', 'stuff', 'spit'].includes(pose);
  const moving = pose === 'scurry';
  const bob = flat ? 0 : moving ? Math.abs(stride) : beat > 1 ? 1 : 0;
  const dip = pose === 'dig' ? beat * 2 : pose === 'drink' ? 3 + beat : nibble ? beat % 2 : 0;
  const up = air ? 4 : pose === 'stand' ? 6 : pose === 'happy' ? 4 + beat * 2 : 0;
  const low = flat || moving || pose === 'dig' || pose === 'drink';
  const bodyX = front ? 0 : side ? -10 : -5;
  const x = side ? 8 : front ? 0 : 4;
  const y = (flat ? 47 : low ? 41 : 37) - bob + dip - up;
  const dy = flat ? 3 : -bob - Math.floor(up / 2);
  const foot = (x, y) => {
    oval(x, y, 4, 3, outline); oval(x, y, 3, 2, rose); box(x - 2, y - 1, 5, 2, pink);
    box(x + 1, y, 1, 2, '#c76558');
  };
  const paw = (x, y) => {
    oval(x, y, 3, 3, p.low); oval(x, y - 1, 3, 3, p.shade); oval(x, y - 2, 2, 2, p.cream);
    box(x - 2, y + 1, 5, 2, rose); box(x - 1, y, 3, 2, pink);
  };
  const tail = (x, y) => {
    oval(x, y, 4, 4, outline); oval(x, y - 1, 3, 3, p.shade); oval(x - 1, y - 2, 2, 2, p.cream);
  };
  if (side || a === 1) tail(bodyX - 17, 52 + dy);
  // The diagonal pairs take turns supporting the body. The planted foot stays low.
  const step = (sx, sy, phase) => foot(sx + (side ? phase * 2 : phase), sy - Math.max(0, phase) - (air ? 4 : 0));
  if (!flat) {
    for (const s of [-1, 1]) {
      step(bodyX + s * (side ? 11 : 10) + (side ? 4 : 0), 62 - Math.max(0, up - 5), stride * s);
      if (side && low) step(bodyX + s * 14 + 7, 61, -stride * s);
    }
  }
  const body = () => {
    const cy = 48 + dy, h = (flat ? 11 : 15) + Math.floor(up / 2), w = side ? 18 : 17;
    if (!rear) oval(bodyX, cy, w + 1, h + 1, outline);
    else {
      // Blend the nape into the back, keeping an outline only around the haunches.
      oval(bodyX, cy + 4, w + 1, h - 3, outline);
      oval(bodyX, cy - 2, w - 1, h, p.amber);
    }
    oval(bodyX, cy + 3, w, h - 3, p.deep); oval(bodyX, cy - 2, w, h - 2, p.amber);
    oval(bodyX - 2, cy - 3, w - 3, h - 3, p.gold);
    if (!rear) {
      const bx = bodyX + x;
      oval(bx, cy + 4, 13, h - 4, p.low);
      oval(bx, cy + 3, 13, h - 5, p.shade);
      oval(bx, cy + 4, 10, h - 7, p.cream);
      if (side) {
        oval(bodyX - 7, cy + 3, 8, 9, p.deep); oval(bodyX - 7, cy + 2, 8, 8, p.amber);
        oval(bodyX - 8, cy, 7, 6, p.gold); box(bodyX - 13, cy - 4, 4, 2, p.edge);
        box(bodyX - 14, cy + 8, 9, 2, p.shade);
      }
    } else {
      const bx = bodyX - Math.round(x * .45);
      oval(bx, cy - 8, 3, h - 2, p.amber);
      box(bx - 1, cy, 2, 4, p.streak);
      for (const s of [-1, 1]) {
        oval(bodyX + 10 * s, cy + 5, 5, 4, p.edge);
        box(bodyX + 10 * s - 2, cy + 7, 4, 2, p.silk);
        box(bodyX + 8 * s, cy + 3, 2, 2, p.silk);
      }
      tail(bx, cy + 8);
    }
  };
  const ear = (ex, ey) => {
    oval(ex, ey, 7, 8, outline); oval(ex, ey - 1, 6, 6, p.amber);
    oval(ex, ey - 2, 6, 5, p.edge); oval(ex, ey, 5, 5, p.deep);
    if (!rear) {
      oval(ex + 1, ey + 1, 4, 4, '#9c444b'); oval(ex, ey + 2, 4, 3, '#ee896c');
      box(ex - 2, ey + 1, 3, 1, '#ffceb2');
    } else oval(ex - 1, ey, 5, 5, p.gold);
    box(ex - 3, ey - 6, 4, 1, p.silk);
  };
  if (!rear) body();
  const left = Math.round((dir < 0 ? r : l) * (side ? 3 : 5)), right = Math.round((dir < 0 ? l : r) * (side ? 3 : 5));
  const f = x + (front ? 0 : side ? 16 : 7);
  if (!side) ear(x + 15 - (front ? 0 : 3), y - 13 + (beat === 3 ? 1 : 0));
  if (front) ear(-15, y - 13);
  const height = flat ? 13 : 17;
  const cheeks = (n, c) => {
    oval(x, y, 19 + n, height + n, c);
    oval(x - 11 - left, y + 6, 10 + n, height - 7 + n, c);
    oval(x + 11 + right, y + 6, 10 + n, height - 7 + n, c);
  };
  cheeks(1, outline); cheeks(0, p.deep);
  oval(x, y - 1, 19, height - 1, p.amber);
  oval(x - 1, y - 2, 18, height - 2, p.gold);
  oval(x - 4, y - 6, 12, height - 6, p.edge);
  // Short guard hairs break up the smooth outline at the crown and temples.
  for (const [dx, n] of [[-6,2],[-3,3],[1,2]]) {
    const top = y - height;
    line(x + dx, top - n, x + dx + 3, top, outline, 2);
    line(x + dx, top - n + 1, x + dx + 3, top + 2, p.gold, 2);
    box(x + dx, top - n + 1, 2, 1, p.silk);
  }
  for (const s of [-1, 1]) {
    box(x + s * 14, y - 7, 2, 3, p.amber); box(x + s * 12, y - 5, 2, 2, p.amber);
    box(x + s * 9 - 1, y - 7, 4, 2, p.silk); box(x + s * 10 - 1, y - 8, 2, 1, p.silk);
  }
  if (p.id === 'panda') oval(x, y - 1, 16, 14, p.cream);
  if (!side && p.id !== 'robo') {
    const sx = rear ? x - (front ? 0 : 8) : f;
    for (let i = 0; i < (rear ? 23 : 10); i++) {
      const w = i < 3 ? 4 : i < 7 ? 3 : i < 9 || rear ? 2 : 1;
      box(sx - w + (i > 6 ? 1 : 0), y - height + i, w * 2, 1, i < 4 ? p.amber : p.streak);
    }
  }
  // Tufts, broken highlights and a warm rim on the crown.
  box(x - 9, y - height + 2, 5, 2, p.silk); box(x - 12, y - height + 4, 3, 1, p.silk);
  box(x + 8, y - height + 4, 2, 1, p.silk);
  if (p.id === 'night') { star(x - 8, y - 8, 2, '#fff699'); star(x + 10, y - 6, 1, '#fffedb'); }
  if (!front) ear(x - (side ? 8 : 15), y - 12 - (beat === 1 ? 1 : 0));
  for (const s of [-1, 1]) {
    const cx = x + s * (11 + (s > 0 ? right : left)), cy = y + 6;
    oval(cx, cy, 10, height - 7, rear ? p.amber : p.low);
    oval(cx, cy - 1, 10, height - 8, rear ? p.gold : p.shade);
    if (!rear) oval(cx - 1, cy - 1, 9, height - 10, glow ? '#e8ffac' : p.cream);
    for (let j = 0; j < 3; j++) box(cx + s * (j + 3), cy - 7 - j % 2, 2, 3, rear ? p.gold : p.silk);
  }
  const pen = { box, line, oval };
  if (hat) headwear(hat, x - (side ? 2 : 0), Math.max(14, y - height + 3), beat, stride, pen);
  if (rear) {
    body();
    if (glow) star(-10, 49, 4, '#fffaaa');
  } else {
    oval(f, y + 10, side ? 7 : 11, flat ? 4 : 6, p.shade);
    oval(f, y + 6, 6, 6, p.cream);
    oval(f, y + 8, side ? 7 : 11, flat ? 4 : 6, p.cream);
    for (const s of [-1, 1]) {
      if (side && s > 0) continue;
      const ex = f + s * (s > 0 && !front ? 7 : 9), ey = y;
      if (p.id === 'panda') oval(ex, ey, 6, 6, ink);
      if (p.id === 'robo') oval(ex, ey - 6, 4, 2, p.cream);
      if (blink || pose === 'happy') {
        box(ex - 3, ey, 7, 2, ink); box(ex - 2, ey + (pose === 'happy' ? -1 : 1), 5, 2, ink);
      } else {
        oval(ex, ey, 4, 5, p.deep);
        oval(ex, ey, 3, 4, ink); box(ex - 2, ey - 2, 5, 5, '#1f151d');
        box(ex - 1, ey + 2, 3, 2, '#7a3e23'); box(ex - 2, ey - 3, 2, 2, '#fffdee'); box(ex + 1, ey + 1, 1, 1, '#fffbe2');
      }
      const bx = ex + s * 4;
      box(bx - 3, ey + 5, 6, 2, '#ffb291'); box(bx - 2, ey + 5, 4, 1, '#ff9580');
      if (glow) star(bx, ey + 8, 3, '#fffde0');
      const end = x + s * (25 + (s > 0 ? right : left));
      for (const j of [-1, 1]) line(end - s * 7, y + 7 + j, end, y + 8 + j * 3, '#875145');
    }
    if (eyes) glasses(eyes, f, y, side, front, pen);
    box(f - 2, y + 5, 5, 2, '#9e453a'); box(f - 1, y + 7, 3, 1, '#9e453a'); box(f - 1, y + 5, 3, 1, '#ffad98');
    if (nibble && beat % 2 || pose === 'happy') { oval(f, y + 10, 2, 2, ink); box(f - 1, y + 10, 3, 2, rose); }
    else { box(f, y + 8, 1, 2, outline); for (const s of [-1, 1]) { box(f + (s < 0 ? -3 : 1), y + 10, 3, 1, outline); box(f + 4 * s, y + 9, 1, 1, outline); } }
    const sy = 55 + dy - Math.round(up / 2);
    if (nibble) {
      const yy = y + 14 - beat % 2;
      oval(f, yy, 4, 6, outline); oval(f, yy, 3, 5, snack === 2 ? '#ffb127' : '#594244');
      line(f - 2, yy + 2, f + 1, yy - 4, '#ffe5a1', 2); box(f, yy + 3, 2, 2, '#eda563');
    }
    for (const s of [1, -1]) {
      if (side && s > 0 && !nibble) continue;
      if (pose === 'wave' && s === -1) {
        const wx = x - (side ? 3 : 17) - beat * 2, wy = y + 8 - beat * 3;
        line(wx - 1, wy, wx + 3, y + 11, p.low, 4);
        line(wx, wy, wx + 3, y + 10, p.cream, 2);
        paw(wx, wy);
        if (beat === 3) { box(wx-6,wy-3,3,1,p.cream); box(wx-4,wy-7,1,2,p.cream); }
        continue;
      }
      const raise = pose === 'groom' ? 12 + beat * 3 : pose === 'happy' || air ? 9 : 0;
      const dig = pose === 'dig' ? (beat % 2 ? -3 : 3) * s : 0;
      const px = nibble ? f : x + (side ? 6 : front ? 0 : 3);
      paw(px + s * (nibble ? 5 : flat ? 11 : raise ? 12 : low ? 10 : 6),
        (nibble ? y + 17 : flat ? 61 : low ? 62 : sy + 1) - raise + dig - Math.max(0, stride * s));
    }
    if (mouth) carryProp(mouth, f, y + 10, stride, beat, side, pen);
    if (pose === 'kiss') {
      oval(f, y+10, 2, 2, rose); box(f-1,y+10,3,1,ink);
      const k = side ? f + 5 : f + 12 + beat * 2, h = y + 7 - beat * 5;
      oval(k - 2, h, 2, 2, '#ec4562'); oval(k + 2, h, 2, 2, '#ec4562');
      for (let j = 0; j <= 4; j++) box(k-4+j,h+1+j,9-2*j,1,'#ec4562');
      box(k-3,h-1,2,2,'#ffcab7');
    }
  }
  ctx.restore();
}

// Portraits use the same patterns, food capacity and ageing colours as the sprite.
const portraits = new WeakMap();
export function portrait(canvas, coat, age = 8, left = 0, right = 0, glow = false, gear = {}, pose = 'idle', beat = 1) {
  const month = Math.round(age * 3) / 3;
  const key = [coat, month, left, right, glow, gear.head, gear.eyes, gear.mouth, pose, beat].join(',');
  if (portraits.get(canvas) === key) return;
  drawFrame(canvas.getContext('2d'), palette(COATS[coat] ? coat : 'tanji', month),
    0, pose, beat, 0, false, left * .3, right * .3, glow, -1, gear.head, gear.eyes, mouthProp(gear.mouth, pose));
  portraits.set(canvas, key);
}

export class Hamster {
  constructor() {
    this.group = new T.Group();
    this.held = new T.Group();
    this.held.position.set(0, 3.8, 3.4);
    this.held.visible = false; // The snack is drawn between the two paws.
    this.group.add(this.held);
    this.map = canvasTex(72, 72, ctx => { this.ctx = ctx; });
    this.map.magFilter = T.NearestFilter; this.map.minFilter = T.LinearFilter;
    this.map.generateMipmaps = false; this.map.anisotropy = 1;
    const mat = new T.MeshBasicMaterial({ map: this.map, alphaTest: .5, side: T.DoubleSide });
    // Quantise highlights on the same pixel grid as the fur. The warm edge
    // faces the campfire even when the player orbits the camera.
    this.light = { value: new T.Vector2() };
    mat.onBeforeCompile = shader => {
      shader.uniforms.uFire = this.light;
      shader.fragmentShader = 'uniform vec2 uFire;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 pixel = floor(vMapUv * 72.) / 72.;
        float side = pixel.x - .5;
        float top = smoothstep(.07, .72, pixel.y);
        float key = clamp(.56 + top * .61 - abs(side) * .74, .43, 1.2);
        vec3 light = mix(vec3(.79,.78,.95), vec3(1.05,.97,.9), top) * key;
        vec2 delta = vec2(sign(uFire.x), 1.) / 72.;
        float rim = 1. - texture2D(map, vMapUv + delta).a;
        float warm = max(.0, .27 + side * uFire.x * 2.4 + rim * .8) * uFire.y;
        diffuseColor.rgb *= light + warm * vec3(1.6,.54,.1);
        diffuseColor.rgb += warm * vec3(.18,.042,.006);
      `);
    };
    const sprite = this.sprite = new T.Mesh(new T.PlaneGeometry(13, 13), mat);
    sprite.position.y = 5.25;
    sprite.castShadow = true;
    this.group.add(sprite);
    this.lamp = new T.PointLight('#ceff87', 0, 36, 2);
    this.lamp.position.set(0, 5, 2);
    this.group.add(this.lamp);
    const shadow = canvasTex(64, 64, ctx => {
      const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
      g.addColorStop(0, '#1d0d0bf5'); g.addColorStop(.62, '#170e12ad'); g.addColorStop(1, '#150e1000');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    });
    this.shadow = new T.Mesh(new T.PlaneGeometry(12, 9).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }));
    this.shadow.position.y = .3; this.group.add(this.shadow);
    this.t = this.stride = 0; this.setCoat('tanji'); this.setAct('idle');
  }
  setCoat(id) { this.coat = COATS[id] ? id : 'tanji'; this.setAge(8); }
  setAge(month) { this.palette = palette(this.coat, month); this.key = null; }
  setAct(act) { this.act = act || 'idle'; }
  update(dt, opts) {
    this.opts = opts;
    this.t += dt;
    this.stride += dt * Math.min(6, (opts.speed || 0) / 10);
    this.prop = mouthProp(opts.gear?.mouth, this.act, opts.busy);
    const lit = this.prop === 'lantern';
    this.lamp.color.set(lit ? '#ffb048' : '#ceff87');
    this.lamp.position.set(0, lit ? 2.3 : 5, lit ? 4.5 : 2);
    this.lamp.intensity = lit ? 115 + Math.sin(this.t * 5) * 9 : (opts.glow || 0) * (280 + Math.sin(this.t * 4) * 45);
    this.shadow.visible = this.act !== 'air';
    this.shadow.material.opacity = this.act === 'roll' ? .32 : .88;
  }
  // Face the lens without changing the heading or the physical carry point.
  faceCamera(camera, yaw, roll, daylight, fire) {
    const o = this.opts, t = this.t;
    this.sprite.quaternion.copy(this.group.quaternion).invert().multiply(camera.quaternion);
    this.sprite.rotateZ(roll);
    const eye = Math.atan2(camera.position.x - this.group.position.x, camera.position.z - this.group.position.z);
    const step = Math.round((yaw - eye) * 8 / TAU);
    const dir = ((step % 8 + 12) % 8) - 4;
    const stride = o.speed > 4 && !o.freeze ? Math.round(Math.sin(Math.floor(this.stride * 8) * TAU / 8) * 3) : 0;
    const beat = [0, 1, 2, 3, 2, 1][Math.floor(t * (/groom|eat|dig|stuff/.test(this.act) ? 12 : 4)) % 6];
    const blink = this.act === 'sleep' || t % 4.3 < .13 || t % 9.7 > 9.56;
    const action = (this.act === 'idle' || this.act === 'run') && o.speed > 4 && !o.freeze ? 'scurry' : this.act;
    const args = [dir, action, beat, stride, blink, Math.round(o.cheekL * 6) / 6, Math.round(o.cheekR * 6) / 6, !!o.glow, this.held.children.findIndex(m => m.visible), o.gear?.head, o.gear?.eyes, this.prop];
    const key = args.join(',');
    if (this.key !== key) {
      drawFrame(this.ctx, this.palette, ...args);
      this.key = key; this.map.needsUpdate = true;
    }
    const dx = fire.position.x - this.group.position.x, dz = fire.position.z - this.group.position.z;
    const distance = Math.hypot(dx, dz);
    const side = (dx * Math.cos(eye) - dz * Math.sin(eye)) / Math.max(distance, 1);
    this.light.value.set(side, fire.intensity / 1500 * smooth(39, 6, distance));
    this.sprite.material.color.setRGB(.87 + daylight * .17, .8 + daylight * .21, .78 + daylight * .23);
  }
}
