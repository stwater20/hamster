// Diggable paper bedding: a CPU height field, a ground mesh and thousands of GPU-placed paper curls.
import { T, clamp, lerp, rng, smooth, texMat } from './gfx.js';

export class Bedding {
  constructor(scene, { x0, x1, z0, z1, floor, base, skip = () => false }, tex, count) {
    Object.assign(this, { x0, x1, z0, z1, floor }); this.w = Math.round(x1 - x0) + 1; this.d = Math.round(z1 - z0) + 1;
    this.h = new Float32Array(this.w * this.d); this.half = new Uint16Array(this.w * this.d);
    for (let j = 0; j < this.d; j++) for (let i = 0; i < this.w; i++) this.h[j * this.w + i] = base(x0 + i, z0 + j);
    this.rest = this.h.slice();
    // Paper paths are edged in meadow grass, including around the digging spot.
    this.verge = (x, z) => {
      if (Math.abs(x + 100) < 16 && z < -116) return 0;
      const a = Math.abs(z + 111 + Math.sin(x * .14) * 2.7) - 4.8;
      const b = Math.abs(x + 75 + Math.sin(z * .17) * 3) - 5;
      const c = Math.hypot(x + 86, z + 97) - 7;
      const d = Math.hypot(x + 143, z + 91) - 6;
      const e = Math.hypot(x + 66, z + 133) - 5;
      return smooth(-1, 3, Math.min(a, b, c, d, e) + Math.sin(x * 1.1 + z * .8));
    };
    this.tex = new T.DataTexture(this.half, this.w, this.d, T.RedFormat, T.HalfFloatType); this.tex.minFilter = this.tex.magFilter = T.LinearFilter;
    // ground
    const g = this.geo = new T.PlaneGeometry(x1 - x0, z1 - z0, this.w - 1, this.d - 1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 14, p.getZ(i) / 14);
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const green = this.verge(p.getX(i), p.getZ(i));
      colors.push(lerp(.74, .21, green), lerp(.47, .35, green), lerp(.24, .065, green));
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    this.mat = texMat(tex, { bump: 2, color: '#e2d3b6', vertexColors: true });
    const edgeMat = texMat(tex, { bump: 1.2, color: '#815838', side: T.DoubleSide }); this.mesh = new T.Mesh(g, this.mat); this.mesh.receiveShadow = true; scene.add(this.mesh);
    // cross-section skirts seen through the glass
    this.skirts = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dz]) => {
      const n = dz ? this.w : this.d, s = new T.PlaneGeometry(1, 1, n - 1, 1), m = new T.Mesh(s, edgeMat); m.receiveShadow = true; scene.add(m); return { m, dx, dz, n };
    });
    // paper curls
    const r = rng(21), G = new T.InstancedBufferGeometry(), P = [], I = [], N = 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push(i / N * 2 - 1, 0, j / N * 2 - 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    G.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); G.setIndex(I);
    G.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const A = new Float32Array(count * 4), B = new Float32Array(count * 4), C = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      let X, Z, g = 0; do { X = lerp(x0 + .6, x1 - .6, r()); Z = lerp(z0 + .6, z1 - .6, r()); } while ((skip(X, Z) || r() < this.verge(X, Z) * .95) && g++ < 20);
      A.set([X, lerp(-1.0, .29, Math.pow(r(), .8)), Z, r() * 6.283], i * 4);
      B.set([(r() - .5) * 1.7, (r() - .5) * 1.7, .31 + r() * .49, .19 + r() * .36], i * 4); C.set([(r() - .3) * 3.4, r(), r(), (r() - .5) * 2], i * 4);
    }
    G.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); G.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); G.setAttribute('iC', new T.InstancedBufferAttribute(C, 4)); G.instanceCount = count;
    const U = this.U = { tH: { value: this.tex }, uBox: { value: new T.Vector4(x0, z0, this.w, this.d) }, uHam: { value: new T.Vector4(0, -99, 0, 4) }, uTint: { value: new T.Color('#fff') } };
    const m = new T.MeshStandardMaterial({ roughness: .92, side: T.DoubleSide, envMapIntensity: .8 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 iA, iB, iC; uniform sampler2D tH; uniform vec4 uBox, uHam; varying vec3 vTone;
        float hAt(vec2 p){ return texture2D(tH, (p - uBox.xy + .5) / uBox.zw).r; }
        mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); } mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); } mat3 rz(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }`)
        .replace('#include <beginnormal_vertex>', `
        vec3 o = vec3(iA.x, 0., iA.z); float gh = hAt(o.xz); vec2 dh = o.xz - uHam.xz; float dl = length(dh), near = smoothstep(uHam.w + 1.2, uHam.w * .5, dl) * smoothstep(5., 1., abs(gh - uHam.y));
        o.xz += dh / (dl + .01) * near * 1.1; o.y = hAt(o.xz) + iA.y - near * .75;
        vec3 q = vec3(position.x * iB.z, 0., position.z * iB.w); float a = q.x * iC.x; vec3 cp = abs(iC.x) > .02 ? vec3(sin(a) / iC.x, (1. - cos(a)) / iC.x, q.z) : q; cp.y += position.z * position.z * iC.w * .22;
        vec3 cn = normalize(vec3(-sin(a), cos(a), -position.z * iC.w * .9)); mat3 R = ry(iA.w) * rx(iB.x * .75 + near * .5) * rz(iB.y * .75);
        vec3 objectNormal = R * cn; vec3 tp = R * cp + o; vTone = vec3(iC.y, iC.z, clamp(.55 + iA.y * .55 + cp.y * .3, .22, 1.));`)
        .replace('#include <begin_vertex>', 'vec3 transformed = tp;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone; uniform vec3 uTint;')
        .replace('#include <color_fragment>', `vec3 pc = mix(vec3(.80, .74, .655), vec3(.62, .52, .40), step(.72, vTone.x)); pc = mix(pc, vec3(.90, .87, .82), step(vTone.x, .22)); diffuseColor.rgb = pc * vec3(.82,.56,.32) * uTint * (.82 + .3 * vTone.y) * vTone.z;`);
    };
    this.flakes = new T.Mesh(G, m); this.flakes.frustumCulled = false; this.flakes.receiveShadow = true; scene.add(this.flakes);
    this.sync();
  }
  at(x, z) {
    const u = clamp(x - this.x0, 0, this.w - 1.001), v = clamp(z - this.z0, 0, this.d - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, w = this.w, h = this.h, k = j * w + i;
    return lerp(lerp(h[k], h[k + 1], a), lerp(h[k + w], h[k + w + 1], a), b);
  }
  /** Remove bedding under a point and push part of it to the rim. Returns how much was moved. */
  dig(x, z, r, amt) {
    let moved = 0; const R = r * 1.9, i0 = Math.max(1, Math.ceil(x - R - this.x0)), i1 = Math.min(this.w - 2, Math.floor(x + R - this.x0)), j0 = Math.max(1, Math.ceil(z - R - this.z0)), j1 = Math.min(this.d - 2, Math.floor(z + R - this.z0));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(this.x0 + i - x, this.z0 + j - z) / r, k = j * this.w + i, was = this.h[k];
      let v = was - amt * Math.exp(-d * d * 1.7) + amt * .24 * Math.exp(-(d - 1.35) * (d - 1.35) * 9);
      v = clamp(v, Math.max(this.floor + 3, this.rest[k] - 13), this.rest[k] + 4); moved += Math.max(0, was - v); this.h[k] = v;
    }
    this.dirty = true; return moved;
  }
  settle(rate) { let c = false; for (let k = 0; k < this.h.length; k++) { const d = this.rest[k] - this.h[k]; if (Math.abs(d) > .02) { this.h[k] += d * rate; c = true; } } this.dirty ||= c; }
  sync() {
    const { h, w, d } = this; for (let i = 0; i < h.length; i++) this.half[i] = T.DataUtils.toHalfFloat(h[i]); this.tex.needsUpdate = true;
    const p = this.geo.attributes.position; for (let i = 0; i < h.length; i++) p.setY(i, h[i] - .24); p.needsUpdate = true; this.geo.computeVertexNormals();
    for (const s of this.skirts) {
      const a = s.m.geometry.attributes.position, u = s.m.geometry.attributes.uv;
      for (let i = 0; i < s.n; i++) {
        const gx = s.dz ? i : s.dx > 0 ? w - 1 : 0, gz = s.dz ? (s.dz > 0 ? d - 1 : 0) : i, X = this.x0 + gx, Z = this.z0 + gz, y = h[gz * w + gx], q = (s.dz > 0 || s.dx < 0) ? i : i;
        a.setXYZ(q, X, y - .3, Z); a.setXYZ(q + s.n, X, this.floor, Z); u.setXY(q, (X + Z) / 14, y / 14); u.setXY(q + s.n, (X + Z) / 14, this.floor / 14);
      }
      a.needsUpdate = u.needsUpdate = true; const n = s.m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, s.dx, 0, s.dz); n.needsUpdate = true;
    }
    this.dirty = false;
  }
}
