// Reusable village architecture. Geometry is built in local coordinates and
// combined once per finish so a row of houses costs only a handful of draws.
import { T, v3, lin, tint, merge, boxUV, rng, canvasTex, TAU } from './gfx.js';

const oak = '#70412c', dark = '#432a26', trim = '#99522d', stone = '#847872';
export function flecks(seed = 33, grain = false) {
  const random = rng(seed);
  const map = canvasTex(96, 96, c => {
    c.fillStyle = '#e3dfd9'; c.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 1700; i++) {
      const x = random() * 96 | 0, y = random() * 96 | 0;
      const w = 1 + (random() * (grain ? 16 : 4) | 0);
      c.fillStyle = random() > .47 ? '#fffdee70' : '#401f3129';
      c.fillRect(x, y, w, grain ? 1 : 1 + (random() * 2 | 0));
    }
  }, { repeat: true });
  map.magFilter = T.NearestFilter;
  return map;
}

export class Timber {
  constructor(world, seed = 17) {
    this.w = world;
    this.random = rng(seed);
    this.mats = world.finishes ??= {
      wood: new T.MeshLambertMaterial({ vertexColors: true, map: flecks(7, true) }),
      stone: new T.MeshLambertMaterial({ vertexColors: true, map: flecks() }),
      lit: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(3.5, 1.94, .91) })
    };
    this.pieces = new Map();
    this.origin = new T.Matrix4();
  }
  at(x, y, z, yaw = 0, scale = 1) {
    this.origin.makeRotationY(yaw).scale(v3(scale, scale, scale)).setPosition(x, y, z);
  }
  put(g, color, kind = 'wood') {
    if (!this.pieces.has(kind)) this.pieces.set(kind, []);
    this.pieces.get(kind).push(tint(g.applyMatrix4(this.origin), color));
  }
  block(x, y, z, w, h, d, col, type, angle = 0, pitch = 0) {
    const g = boxUV(new T.BoxGeometry(w, h, d), 14, h > w ? 'y' : d > w ? 'z' : 'x', this.random() * 80);
    if (angle) g.rotateZ(angle);
    if (pitch) g.rotateX(pitch);
    this.put(g.translate(x, y, z), col, type);
  }
  beam(x, y, a, b, z, w, color = dark, d = w) {
    this.block((x + a) / 2, (y + b) / 2, z, Math.hypot(x - a, y - b), w, d, color, 'wood', Math.atan2(b - y, a - x));
  }
  flush(parent = this.w.scene, fade = false) {
    for (const [type, parts] of this.pieces) {
      let m = this.mats[type];
      if (fade) { m = m.clone(); m.transparent = true; this.w.fade.push(m); }
      const q = new T.Mesh(merge(parts), m);
      q.castShadow = q.receiveShadow = type !== 'lit';
      parent.add(q);
    }
    this.pieces.clear();
  }
  window(x, y, z, w, h) {
    this.block(x, y, z, w + 1, h + 1, .6, dark);
    this.block(x, y, z + .33, w, h, .12, '#ffae4f', 'lit');
    this.block(x, y, z + .45, .32, h, .22, oak);
    this.block(x, y + h * .12, z + .45, w, .32, .22, oak);
    this.block(x, y - h / 2 - .45, z, w + 1.9, .58, 1.75, trim);
    this.block(x, y + h / 2 + .52, z, w + 1.5, .6, 1.3, oak);
    for (const s of [-1, 1]) {
      this.beam(x - w / 2, y, x, y + s * h / 2, z + .42, .11, dark);
      this.beam(x + w / 2, y, x, y + s * h / 2, z + .42, .11, dark);
    }
  }
  gable(y, half, depth, color = '#596085') {
    const top = y + half * .79, edge = half + 2, z = depth / 2;
    const r = this.random;
    const shape = new T.Shape();
    shape.moveTo(-half, y); shape.lineTo(0, top); shape.lineTo(half, y); shape.closePath();
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    this.put(boxUV(g, 16).translate(0, 0, -z), '#dfa269', 'stone');
    this.block(0, y, z + .2, half * 2, 1.4, .9, oak);
    for (const s of [-1, 1]) {
      this.block(s * half * .46, y + half * .18, z + .1, .8, half * .36, .7, oak);
      this.beam(s * .8, y + 1, s * half * .56, y + half * .34, z + .3, .72);
      const len = edge * 1.27;
      this.block(s * edge / 2, top - edge * .395, 0, len, 1.1, depth + 5, dark, 'wood', -s * .669);
      for (let j = 0; j < 9; j++) {
        const x = edge * (j + .57) / 9;
        for (let k = 0; k < 9; k++) {
          const w = (depth + 4.5) / 8.5;
          const a = k === 0 && j % 2 || k === 8 && !(j % 2);
          const dz = (k - 4) * w + (j % 2 ? -.25 : .25) * w + (a ? (k ? -.25 : .25) * w : 0);
          const tone = r() < .07 ? '#667454' : color;
          this.block(s * x, top + .96 - x * .79 + r() * .14, dz, len / 9 + .38, .56, w * (a ? .5 : 1) - .05,
            lin(tone).multiplyScalar(.63 + r() * .65), 'stone', -s * .75);
        }
      }
      for (const end of [-1, 1]) this.beam(0, top + 1.6, s * (edge + .65), y - 1.49, (z + 2.55) * end, 1.35, oak, 1.3);
      this.block(s * edge, y - 2.1, 0, 1.2, 1.3, depth + 5.5, dark);
    }
    this.block(0, top + 1.52, 0, 1.8, 1.4, depth + 6.5, trim);
    this.block(0, top + 1.5, z + 3.2, .92, .92, .36, '#ffc976', 'lit', .785);
    this.window(0, y + 4.8, z + .52, 4.3, 4.8);
    // Chimney with staggered courses.
    for (let i = 0; i < 9; i++) this.block(half * .63, top - 5.6 + i * 1.18, -3, i === 8 ? 5.1 : 4, 1.16, i === 8 ? 5 : 4, i % 3 ? '#824a36' : '#9e6146', 'stone');
    for (let i = 0; i < 17; i++) {
      const x = -half + r() * 4, h = 1 + r() * 4;
      for (let j = 0; j < h; j++) this.block(x + Math.sin(j * .7) * .7, y - j * .72, z + 1.45, 1.1, 1.05, .46, r() < .4 ? '#94a64e' : '#566936', 'stone', r());
    }
  }
  cottage(x, y, z, yaw, scale, color) {
    this.at(x, y, z, yaw, scale);
    const r = this.random;
    this.block(0, 8, 0, 32, 18, 26, '#f3bf81', 'stone');
    for (const s of [-1, 1]) {
      for (const u of [-15.7, -5.1, 5.1, 15.7]) this.block(u, 8, 13 * s, 1.3, 18, 1.4, dark);
      for (const u of [3, 14.5]) {
        this.block(0, u, 13 * s, 33, 1.2, 1, oak);
        this.block(16 * s, u, 0, 1.4, 1.2, 26, oak);
      }
      for (let i = 0; i < 8; i++) this.block(-14 + i * 4, .75, 13 * s, 3.95, 3.2, 2, lin(stone).multiplyScalar(.7 + r() * .5), 'stone');
      this.beam(14.8 * s, 14, 11 * s, 10, 13.6, 1.2);
      this.window(10 * s, 8.3, 13.7, 5.2, 6.8);
      for (const u of [-7, 7]) {
        this.block(16.12 * s, 8, u, 1, 12, 1.3, dark);
        this.block(16 * s, 8.6, u - 3, .36, 5.6, 3.5, '#ffaf4e', 'lit');
        this.block(16.3 * s, 8.6, u - 3, .35, .4, 3.5, oak);
      }
    }
    this.block(0, 6, 13.6, 9.1, 12, .8, dark);
    for (let i = -2; i <= 2; i++) this.block(i * 1.48, 5.6, 14, 1.43, 10.5, .5, i % 2 ? oak : trim);
    for (const v of [2, 9]) this.block(0, v, 14.5, 7.4, .72, .44, dark);
    this.block(2.1, 5, 14.71, .7, .64, .48, '#ffd779', 'lit');
    this.block(0, .5, 15, 10, 1, 3.5, stone, 'stone');
    this.block(0, 12.5, 15.2, 12, .9, 5, oak, 'wood', 0, .24);
    this.gable(17, 16, 26, color);
    for (let i = 0; i < 9; i++) {
      const row = i < 4 ? 0 : i < 7 ? 1 : 2;
      const xx = 9 + (i - [0, 4, 7][row]) * 2.4 + row * 1.2, yy = row * 2.15 + 1;
      this.put(new T.CylinderGeometry(1.19, 1.19, 5, 10).rotateX(1.57).translate(xx, yy, 16), oak);
      this.put(new T.CircleGeometry(.91, 10).translate(xx, yy, 18.54), '#d69a64');
    }
  }
  lantern(x, y, z, scale = 1, side = 1) {
    this.at(x, y, z, 0, scale);
    const c = side * 3.6;
    // The posts are part of a merged mesh, so the camera otherwise looks
    // straight through them. Leave walking and navigation unchanged.
    this.w.phys.camBox(x, y, z, 1.3 * scale, 16.5 * scale, 1.3 * scale);
    this.w.phys.camBox(x + c * scale, y + 9.6 * scale, z, 3 * scale, 6.5 * scale, 3 * scale);
    this.block(0, 8, 0, 1.2, 16.8, 1.25, oak);
    this.block(0, 1.2, 0, 2.1, 3, 2, dark);
    this.block(c * .47, 15.5, 0, 6.3, .95, 1.3, oak);
    this.beam(0, 12.5, c * .68, 15.5, 0, .58, trim);
    this.block(c, 14, 0, .22, 2, .22, dark);
    this.block(c, 11.7, 0, 2, 3.2, 2, '#ffcc75', 'lit');
    for (const u of [-1, 1]) {
      this.block(c, 11.7 + u * 1.7, 0, 2.72, .42, 2.7, dark);
      for (const v of [-1, 1]) this.block(c + u, 11.7, v, .23, 3.1, .23, dark);
    }
    this.put(new T.ConeGeometry(2.15, .95, 4).rotateY(.785).translate(c, 14.05, 0), dark);
    return v3(x + c * scale, y + 11.7 * scale, z);
  }
}
