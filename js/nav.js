// Path finding over the real collision world: walks, hops up small steps, drops down ledges.
const C = 3, HOP = 9.2, D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; let i = a.length; a.push(n); while (i) { const p = (i - 1) >> 1; if (a[p].f <= n.f) break; a[i] = a[p]; i = p; } a[i] = n; }
  pop() { const a = this.a, r = a[0], n = a.pop(); if (a.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= n.f) break; a[i] = a[c]; i = c; } a[i] = n; } return r; }
}

export class Nav {
  constructor(phys, avoid) { this.P = phys; this.avoid = avoid; this.job = null; }
  /** Is there room for a hamster here? */
  free(x, z, y) { const b = this.P.bounds; if (x < b[0] + 3 || x > b[1] - 3 || z < b[2] + 3 || z > b[3] - 3) return false; const q = { x, z }; this.P.resolve(q, 2.5, y, 6); return Math.hypot(q.x - x, q.z - z) < .45 && !this.P.blocked(x, z, y, 6) && this.P.ceiling(x, z, y + 6) > y + 6.2; }
  /** The closest spot to p where a hamster can really stand. */
  near(p) {
    for (let r = 0; r <= 18; r += 3) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i / 12 * 6.283, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = this.P.ground(x, z, p.y, 2.6, .6).y; if (Math.abs(y - p.y) < 7 && this.free(x, z, y)) return { x, y, z }; }
    return p;
  }
  start(from, to, tol = 4, tap = false) {
    const open = new Heap(), best = new Map(), key = (i, k, y) => (i + 300) * 4e6 + (k + 300) * 4e3 + Math.round(y / 3) + 50, h = (x, z, y) => Math.hypot(x - to.x, z - to.z) + Math.max(0, Math.abs(y - to.y) - 4) * 1.2;
    const n = { i: Math.round(from.x / C), k: Math.round(from.z / C), x: from.x, z: from.z, y: from.y, g: 0, f: h(from.x, from.z, from.y), p: null }; open.push(n); best.set(key(n.i, n.k, n.y), 0); this.job = { open, best, key, h, to, tol, n: 0, near: n, nd: 1e9, tap };
  }
  /** Spends at most ms; returns undefined while thinking, null when there is no way, or a list of points. */
  think(ms = 3.5) {
    const J = this.job; if (!J) return null; const P = this.P, end = performance.now() + ms;
    while (J.open.a.length) {
      const c = J.open.pop(); if (c.dead || c.g > J.best.get(J.key(c.i, c.k, c.y)) + .01) continue; const d = Math.hypot(c.x - J.to.x, c.z - J.to.z), dy = Math.abs(c.y - J.to.y); if (d + dy < J.nd) { J.nd = d + dy; J.near = c; } if (d < J.tol && dy < 7.5) return this.done(c, true);
      if (++J.n > (J.tap ? 2600 : 9000)) break;
      for (const [a, b] of D8) {
        let i = c.i + a, k = c.k + b, x = i * C, z = k * C; const g = P.ground(x, z, c.y, 2.6, .6); let y = g.y, up = false;
        if (!this.free(x, z, Math.max(y, c.y - 2.4))) { let q = P.ground(x, z, c.y, HOP, .2); if ((q.y - c.y < 2.4 || !this.free(x, z, q.y)) && !(a && b)) { i += a; k += b; x = i * C; z = k * C; q = P.ground(x, z, c.y, HOP, .2); } if (q.y - c.y < 2.4 || !this.free(x, z, q.y) || P.ceiling(c.x, c.z, c.y + 6) < q.y + 6.5) continue; y = q.y; up = true; } else if (y < c.y - 2.4 && !this.free(x, z, y)) continue;
        if (a && b && !up && (!this.free(c.x + a * C, c.z, c.y) || !this.free(c.x, c.z + b * C, c.y))) continue;
        const w = Math.hypot(x - c.x, z - c.z), cost = c.g + w + (up ? 9 : 0) + Math.max(0, c.y - y - 3) * .5 + (this.avoid?.(x, z, y) || 0), id = J.key(i, k, y); if (cost >= (J.best.get(id) ?? 1e9) - .01) continue; J.best.set(id, cost); J.open.push({ i, k, x, z, y, up, g: cost, f: cost + J.h(x, z, y), p: c });
      }
      // a gap: leap two to four cells ahead
      if (c.y > 5) for (const [a, b] of D8) {
        const far = a && b ? 3 : 4; for (let n = 2; n <= far; n++) {
          const i = c.i + a * n, k = c.k + b * n, x = i * C, z = k * C, m = P.ground(c.x + a * C * (n - 1), c.z + b * C * (n - 1), c.y, 2.6, .2); if (m.y > c.y - 2.4) break; const q = P.ground(x, z, c.y, 7.4, .2); if (q.y < c.y - 7 || !this.free(x, z, q.y)) continue; let ok = P.ceiling(c.x, c.z, c.y + 6) > c.y + 15; for (let j = 1; ok && j < n; j++) ok = !P.blocked(c.x + a * C * j, c.z + b * C * j, Math.max(c.y, q.y) + 1, 6) && P.ceiling(c.x + a * C * j, c.z + b * C * j, c.y + 6) > c.y + 13; if (!ok) continue;
          const id = J.key(i, k, q.y), cost = c.g + Math.hypot(x - c.x, z - c.z) + 15; if (cost >= (J.best.get(id) ?? 1e9) - .01) break; J.best.set(id, cost); J.open.push({ i, k, x, z, y: q.y, up: true, gap: true, g: cost, f: cost + J.h(x, z, q.y), p: c }); break;
        }
      }
      if ((J.n & 15) === 0 && performance.now() > end) return undefined;
    }
    return J.nd < 16 || J.tap && J.near.p ? this.done(J.near, false) : ((this.job = null), null);
  }
  done(n, ok) { const r = []; for (; n; n = n.p) r.push(n); r.reverse(); this.job = null; const out = r.filter((q, i) => !i || i === r.length - 1 || q.up || r[i + 1].up || Math.abs(q.y - r[i + 1].y) > 1 || (r[i + 1].x - q.x) * (q.z - r[i - 1].z) !== (r[i + 1].z - q.z) * (q.x - r[i - 1].x)); out.ok = ok; return out; }
}
