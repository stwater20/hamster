// Analytic world: boxes, cylinders and height fields. Good enough for a hamster and never tunnels.
import { clamp } from './gfx.js';

export class Phys {
  constructor() { this.solids = []; this.camOnly = []; this.fields = []; this.bounds = [-176, 176, -146, 146]; }
  /** y is the bottom. slope: optional (lx, lz) => top height above y. */
  box(x, y, z, w, h, d, o = {}) {
    const s = { t: 0, x, z, y0: y, y1: y + h, hx: w / 2, hz: d / 2, c: Math.cos(o.yaw || 0), s: Math.sin(o.yaw || 0), mat: o.mat || 'wood', cam: o.cam ?? true, on: true, ...o };
    s.rad = Math.hypot(w, d) / 2; this.solids.push(s); return s;
  }
  /** Blocks the camera only. A ray that starts inside ignores it. */
  camBox(...a) { this.camOnly.push(this.box(...a)); this.solids.pop(); }
  cyl(x, y, z, r, h, o = {}) { const s = { t: 1, x, z, y0: y, y1: y + h, r, rad: r, mat: o.mat || 'wood', cam: o.cam ?? true, on: true, ...o }; this.solids.push(s); return s; }
  field(x0, x1, z0, z1, fn, o = {}) { const f = { x0, x1, z0, z1, fn, bot: -99, deep: 1e9, mat: 'cloth', on: true, ...o }; this.fields.push(f); return f; }
  local(s, x, z) { const dx = x - s.x, dz = z - s.z; return [s.c * dx - s.s * dz, s.s * dx + s.c * dz]; }
  topOf(s, lx, lz) { return s.slope ? s.y0 + s.slope(clamp(lx, -s.hx, s.hx), clamp(lz, -s.hz, s.hz)) : s.y1; }

  /** Highest surface at or below feet + step. */
  ground(x, z, feet, step = 2.4, pad = .9) {
    let y = 0, mat = 'floor', src = null;
    for (const f of this.fields) {
      if (!f.on || x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
      const h = f.fn(x, z); if ((h <= feet + step || feet > f.deep) && h > y) { y = h; mat = f.matFn ? f.matFn(x, z) : f.mat; src = f; }
    }
    for (const s of this.solids) {
      if (!s.on || s.noTop || Math.abs(x - s.x) > s.rad + pad || Math.abs(z - s.z) > s.rad + pad) continue;
      let h;
      if (s.t === 0) { const [lx, lz] = this.local(s, x, z); if (Math.abs(lx) > s.hx + pad || Math.abs(lz) > s.hz + pad) continue; h = this.topOf(s, lx, lz); }
      else { if (Math.hypot(x - s.x, z - s.z) > s.r + pad) continue; h = s.y1; }
      if (h <= feet + step && h > y) { y = h; mat = s.mat; src = s; }
    }
    return { y, mat, src };
  }
  /** Lowest ceiling above the head, so jumps bonk instead of passing through. */
  ceiling(x, z, head) {
    let y = 1e9;
    for (const s of this.solids) {
      if (!s.on || s.y0 < head - 1.5 || s.y0 >= y || Math.abs(x - s.x) > s.rad || Math.abs(z - s.z) > s.rad) continue;
      if (s.t === 0) { const [lx, lz] = this.local(s, x, z); if (Math.abs(lx) < s.hx && Math.abs(lz) < s.hz) y = s.y0; } else if (Math.hypot(x - s.x, z - s.z) < s.r) y = s.y0;
    }
    return y;
  }
  /** Push a circle of radius r out of every wall that is too tall to step onto. */
  resolve(p, r, feet, height, step = 2.4) {
    let hit = null;
    for (let it = 0; it < 3; it++) for (const s of this.solids) {
      if (!s.on || s.ghost || Math.abs(p.x - s.x) > s.rad + r || Math.abs(p.z - s.z) > s.rad + r || s.y0 > feet + height) continue;
      if (s.t === 0) {
        const [lx, lz] = this.local(s, p.x, p.z), cx = clamp(lx, -s.hx, s.hx), cz = clamp(lz, -s.hz, s.hz);
        if (this.topOf(s, cx, cz) <= feet + step) continue;
        let dx = lx - cx, dz = lz - cz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 1e-5) { const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz); if (px < pz) { dx = Math.sign(lx) || 1; dz = 0; d = -px; } else { dx = 0; dz = Math.sign(lz) || 1; d = -pz; } } else { dx /= d; dz /= d; }
        const m = r - d; p.x += (s.c * dx + s.s * dz) * m; p.z += (-s.s * dx + s.c * dz) * m; hit = s;
      } else {
        if (s.y1 <= feet + step) continue;
        const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1e-5; if (d >= s.r + r) continue;
        const m = s.r + r - d; p.x += dx / d * m; p.z += dz / d * m; hit = s;
      }
    }
    const b = this.bounds; p.x = clamp(p.x, b[0] + r, b[1] - r); p.z = clamp(p.z, b[2] + r, b[3] - r);
    return hit;
  }
  /** Fields block sideways when their surface is a wall from here. */
  blocked(x, z, feet, height, step = 2.6) {
    for (const f of this.fields) if (f.on && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && f.bot < feet + height && f.fn(x, z) > feet + step) return true;
    return false;
  }
  /** Distance along a ray before it hits something solid, for the camera. */
  ray(ox, oy, oz, dx, dy, dz, max, pad = 1.2) {
    let t1 = max; const b = this.bounds;
    if (dx > 1e-5) t1 = Math.min(t1, (b[1] - pad - ox) / dx); else if (dx < -1e-5) t1 = Math.min(t1, (b[0] + pad - ox) / dx);
    if (dz > 1e-5) t1 = Math.min(t1, (b[3] - pad - oz) / dz); else if (dz < -1e-5) t1 = Math.min(t1, (b[2] + pad - oz) / dz);
    if (dy < -1e-5) t1 = Math.min(t1, Math.max(0, (pad - oy) / dy));
    for (const list of [this.solids, this.camOnly]) for (const s of list) {
      if (!s.on || !s.cam) continue;
      if (Math.abs(s.x - ox) > t1 + s.rad + pad * 1.5 || Math.abs(s.z - oz) > t1 + s.rad + pad * 1.5) continue;
      let lx, lz, ldx, ldz, hx, hz;
      if (s.t === 0) { [lx, lz] = this.local(s, ox, oz); ldx = s.c * dx - s.s * dz; ldz = s.s * dx + s.c * dz; hx = s.hx + pad; hz = s.hz + pad; }
      else { lx = ox - s.x; lz = oz - s.z; ldx = dx; ldz = dz; hx = hz = s.r * .9 + pad; }
      let a = 0, c = t1;
      const slab = (o, d, lo, hi) => { if (Math.abs(d) < 1e-6) return o >= lo && o <= hi; let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); c = Math.min(c, q); return a <= c; };
      const top = s.slope ? this.topOf(s, clamp(lx, -s.hx, s.hx), clamp(lz, -s.hz, s.hz)) : s.y1;
      if (slab(lx, ldx, -hx, hx) && slab(oy, dy, s.y0 - pad, top + pad) && slab(lz, ldz, -hz, hz) && a > .01 && a < t1) t1 = a;
    }
    for (const f of this.fields) {
      if (!f.on || f.noCam) continue;
      for (let t = 1; t < t1; t += 1.6) { const x = ox + dx * t, z = oz + dz * t; if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const y = oy + dy * t; if (y > f.bot && y < f.fn(x, z) + pad) { t1 = t; break; } }
    }
    return Math.max(0, t1);
  }
}
