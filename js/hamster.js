// A procedural hamster: one signed-distance body, shell fur plus guard hairs, and a hand-written pose rig.
import { T, clamp, lerp, damp, smooth, rng, merge, v3, TAU, lin } from './gfx.js';

/* ───────── body shape ───────── */
const ELL = [
  [0, 3.45, -2.1, 3.65, 3.35, 3.75], [0, 3.15, 1.2, 3.05, 2.85, 2.9], [0, 3.95, 3.95, 2.45, 2.2, 2.35],
  [0, 3.3, 5.75, 1.05, .85, 1.1], [1.45, 3.05, 4.55, 1.2, 1.1, 1.35], [-1.45, 3.05, 4.55, 1.2, 1.1, 1.35],
  [2.35, 2.1, -2.3, 1.55, 1.95, 2.3], [-2.35, 2.1, -2.3, 1.55, 1.95, 2.3], [0, 2.3, -5.35, .7, .6, .7],
];
function sdf(x, y, z) {
  let d = 1e9;
  for (const e of ELL) {
    const dx = (x - e[0]) / e[3], dy = (y - e[1]) / e[4], dz = (z - e[2]) / e[5];
    const k0 = Math.hypot(dx, dy, dz), k1 = Math.hypot(dx / e[3], dy / e[4], dz / e[5]) || 1e-6;
    const v = k0 * (k0 - 1) / k1, k = 1.15, h = clamp(.5 + .5 * (d - v) / k);
    d = d > 1e8 ? v : lerp(d, v, h) - k * h * (1 - h);
  }
  return d;
}
/** March from inside the head to the skin along a direction. */
function surf(o, d) {
  let lo = 0, hi = 8; d.normalize();
  for (let k = 0; k < 30; k++) { const t = (lo + hi) / 2; sdf(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) < 0 ? lo = t : hi = t; }
  return o.clone().addScaledVector(d, lo);
}
const EYE = surf(v3(.3, 4.15, 3.9), v3(.86, .3, .74)), EAR = surf(v3(0, 4, 3.1), v3(.72, .86, .02)), NOSE = surf(v3(0, 3.35, 5.6), v3(0, .3, 1));

function furLength(x, y, z) {
  let l = lerp(1.0, .58, smooth(1.5, 4.8, z));
  l *= lerp(1, .22, smooth(5, 6.4, z));
  const side = Math.hypot(Math.abs(x) - 2.2, y - 2.6, z - 3.4);
  l += .3 * Math.exp(-side * side * .5);
  l *= lerp(.55, 1, smooth(.1, 1.3, y));
  const de = Math.hypot(Math.abs(x) - EYE.x, y - EYE.y, z - EYE.z);
  l *= smooth(.5, 1.45, de) * .94 + .06;
  const dn = Math.hypot(x, y - NOSE.y, z - NOSE.z);
  l *= smooth(.3, 1.1, dn);
  const dt = Math.hypot(x, y - 2.3, z + 6);
  l *= smooth(.2, 1, dt) * .7 + .3;
  return l;
}

function buildBody(n) {
  const C = [0, 3.3, .9], P = [], N = [], F = [], K = [], U = [], I = [];
  const faces = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  faces.forEach(([f, r, u], fi) => {
    const base = P.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const a = Math.tan((i / n - .5) * Math.PI / 2), b = Math.tan((j / n - .5) * Math.PI / 2);
      let dx = f[0] + r[0] * a + u[0] * b, dy = f[1] + r[1] * a + u[1] * b, dz = f[2] + r[2] * a + u[2] * b;
      const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m;
      let lo = .5, hi = 11;
      for (let k = 0; k < 26; k++) { const t = (lo + hi) / 2; sdf(C[0] + dx * t, C[1] + dy * t, C[2] + dz * t) < 0 ? lo = t : hi = t; }
      const x = C[0] + dx * lo, y = Math.max(.16, C[1] + dy * lo), z = C[2] + dz * lo, e = .03;
      let nx = sdf(x + e, y, z) - sdf(x - e, y, z), ny = sdf(x, y + e, z) - sdf(x, y - e, z), nz = sdf(x, y, z + e) - sdf(x, y, z - e);
      const q = Math.hypot(nx, ny, nz); nx /= q; ny /= q; nz /= q;
      P.push(x, y, z); N.push(nx, ny, nz); F.push(furLength(x, y, z));
      // comb: back along the body and a little down, fanning away from the eyes
      let cx = x * .06, cy = -.34, cz = -1;
      const s = Math.sign(x) || 1, ex = x - s * EYE.x, ey = y - EYE.y, ez = z - EYE.z, ed = Math.hypot(ex, ey, ez), ew = Math.exp(-ed * ed * .6) * 1.4;
      cx += ex / (ed + .1) * ew; cy += ey / (ed + .1) * ew; cz += ez / (ed + .1) * ew;
      const dt = cx * nx + cy * ny + cz * nz; cx -= dt * nx; cy -= dt * ny; cz -= dt * nz;
      const cl = Math.hypot(cx, cy, cz) || 1; K.push(cx / cl, cy / cl, cz / cl);
      U.push((i / n) * 6.2 + fi * .37, (j / n) * 6.2 + fi * .61);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = base + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      I.push(a, b, d, a, d, c);
    }
  });
  return { P, N, F, K, U, I };
}

/** Arm: a tapered, furred capsule along +Y with length 1. */
function buildArm(n = 18, m = 12) {
  const P = [], N = [], F = [], K = [], U = [], I = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const v = j / m, a = i / n * TAU, r = .92 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 5))) * lerp(1.2, .5, v);
    P.push(Math.cos(a) * r, v, Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a));
    F.push(lerp(.6, .16, v)); K.push(0, 1, 0); U.push(i / n * 5, v * 2.6);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + n + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
  return { P, N, F, K, U, I };
}

function toGeo(d, shells) {
  const g = shells ? new T.InstancedBufferGeometry() : new T.BufferGeometry();
  const A = (k, a, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s));
  A('position', d.P, 3); A('normal', d.N, 3); A('aFur', d.F, 1); A('aComb', d.K, 3); A('aFuv', d.U, 2);
  g.setIndex(d.I);
  if (shells) {
    g.setAttribute('aShell', new T.InstancedBufferAttribute(new Float32Array(shells).map((_, i) => (i + 1) / shells), 1));
    g.instanceCount = shells;
  }
  return g;
}

/** Guard hairs: long loose blades scattered over the coat so the outline never looks like a cut shell. */
function buildGuard(d, count) {
  const r = rng(91), g = new T.InstancedBufferGeometry(), S = 4, P = [], I = [];
  for (let i = 0; i <= S; i++) { P.push(-1, i / S, 0, 1, i / S, 0); if (i < S) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  const o = new Float32Array(count * 3), n = new Float32Array(count * 3), k = new Float32Array(count * 3), l = new Float32Array(count * 2);
  // area-weighted triangle picking
  const tri = d.I.length / 3, cum = new Float32Array(tri); let tot = 0;
  for (let t = 0; t < tri; t++) {
    const [a, b, c] = [d.I[t * 3] * 3, d.I[t * 3 + 1] * 3, d.I[t * 3 + 2] * 3], p = d.P;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    tot += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; cum[t] = tot;
  }
  for (let i = 0; i < count; i++) {
    let lo = 0, hi = tri - 1; const x = r() * tot;
    while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < x ? lo = m + 1 : hi = m; }
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
    const [a, b, c] = [d.I[lo * 3], d.I[lo * 3 + 1], d.I[lo * 3 + 2]];
    const mix = (arr, s, q) => arr[a * s + q] * w + arr[b * s + q] * u + arr[c * s + q] * v;
    for (let q = 0; q < 3; q++) { o[i * 3 + q] = mix(d.P, 3, q); n[i * 3 + q] = mix(d.N, 3, q); k[i * 3 + q] = mix(d.K, 3, q) + (r() - .5) * .7; }
    l[i * 2] = mix(d.F, 1, 0) * (.94 + r() * .2); l[i * 2 + 1] = r();
  }
  const A = (nme, a, s) => g.setAttribute(nme, new T.InstancedBufferAttribute(a, s));
  A('gP', o, 3); A('gN', n, 3); A('gK', k, 3); A('gL', l, 2);
  g.instanceCount = count;
  return g;
}

function furTexture() {
  const S = 512, H = new Float32Array(S * S), G = new Float32Array(S * S), B = new Float32Array(S * S), r = rng(5);
  const cell = 6.4, n = Math.floor(S / cell);
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    const x = (cx + r() * .95) * S / n, y = (cy + r() * .95) * S / n, h = .5 + .5 * Math.pow(r(), .7), id = r(), R = 3.1 + r() * 2;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const px = Math.floor(x) + i, py = Math.floor(y) + j, d = Math.hypot(px + .5 - x, py + .5 - y) / R;
      if (d >= 1) continue;
      const q = ((py + S) % S) * S + (px + S) % S, v = h * (1 - Math.pow(d, 1.5));
      if (v > H[q]) { H[q] = v; G[q] = id; }
    }
  }
  const blobs = Array.from({ length: 90 }, () => [r() * S, r() * S, 18 + r() * 46, r() - .5]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let s = 0;
    for (const b of blobs) {
      let dx = Math.abs(x - b[0]), dy = Math.abs(y - b[1]); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy);
      const q = (dx * dx + dy * dy) / (b[2] * b[2]); if (q < 4) s += b[3] * Math.exp(-q * 2);
    }
    B[y * S + x] = clamp(.5 + s * .55);
  }
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { data[i * 4] = H[i] * 255; data[i * 4 + 1] = G[i] * 255; data[i * 4 + 2] = B[i] * 255; data[i * 4 + 3] = 255; }
  const t = new T.DataTexture(data, S, S);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
let FURTEX; export const furTex = () => (FURTEX ??= furTexture());

/* ───────── coats ───────── */
// back, side, belly, stripe colours; p = [back edge, side edge, stripe width, cheek flash]; band = white saddle; ear
export const COATS = {
  tanji:  { back: '#e2b977', side: '#f6ddb0', belly: '#fffaf0', stripe: '#a67d4e', ear: '#cf9a70', p: [5, 2.3, .34, 0], band: 0 }, // a pudding hamster
  sable:  { back: '#6f5a45', side: '#a78a6a', belly: '#f6ead8', stripe: '#2b211b', ear: '#57483c', p: [4.6, 2.9, .42, .6], band: 0 },
  golden: { back: '#a56a30', side: '#cb9250', belly: '#fdf2e2', stripe: '#7b4313', ear: '#6e5a4e', p: [4.4, 2.5, 0, 1], band: 0 },
  pudding:{ back: '#b9702f', side: '#dc9d55', belly: '#fff0d8', stripe: '#7d4517', ear: '#a8714c', p: [4.9, 2.9, .3, 0], band: 0 },
  pearl:  { back: '#e9e4dd', side: '#f5f1ea', belly: '#fffdf8', stripe: '#9b958f', ear: '#cbbfb6', p: [5.4, 3.7, .2, 0], band: 0 },
  panda:  { back: '#262227', side: '#2b272c', belly: '#ece5dc', stripe: '#1a171b', ear: '#2a2629', p: [3, 1.2, 0, 0], band: 1 },
  robo:   { back: '#a8794c', side: '#d3a878', belly: '#fff8ec', stripe: '#8a5f39', ear: '#9b7c62', p: [4.6, 3.2, 0, 0], band: 0, brow: 1 },
  night:  { back: '#1d2750', side: '#2f3f78', belly: '#8d9bd0', stripe: '#0d1330', ear: '#3a4780', p: [4.5, 2.4, .4, 0], band: 0, star: 1 },
};

const POSE_GLSL = /* glsl */`
uniform vec4 uSp, uBd, uCk;
vec3 deform(vec3 p){
  float z0 = p.z, s0 = p.x < 0. ? -1. : 1.;
  float ck = s0 > 0. ? uCk.x : uCk.y;
  vec3 c = (p - vec3(s0 * 1.75, 2.75, 3.1)) / vec3(1.9, 2., 2.7);
  p += vec3(s0 * 1.45, -.12, -.3) * exp(-dot(c, c) * 1.15) * ck;
  vec3 e = (p - vec3(0., 1., 1.)) * vec3(.8, 1., .8); p += vec3(0., -1.25, .3) * exp(-dot(e, e) * .085) * max(uSp.x, 0.);
  vec3 d = p - vec3(0., 3.2, -1.2);
  p += d * uBd.x * .055 * exp(-dot(d, d) * .04);
  float w = smoothstep(-3.4, 3.6, z0), s = smoothstep(-3.8, 1.9, z0);
  vec3 q = p - vec3(0., 3.5, 2.);
  float a = uBd.z * w; q.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xy;
  a = uSp.z * w; q.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.yz;
  a = uSp.w * w; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
  p = q + vec3(0., 3.5, 2.);
  q = p - vec3(0., 2.1, -2.9);
  a = uSp.x * s; q.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.yz;
  a = uSp.y * s; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
  p = q + vec3(0., 2.1, -2.9);
  p.xy += uCk.zw * (1. - smoothstep(-1., 3., z0)) * clamp(p.y * .3, 0., 1.);
  float f = uBd.y; p.y *= f; float g = inversesqrt(max(f, .3)); p.xz = vec2(p.x * mix(1., g, 1.2), p.z * mix(1., g, .5));
  return p;
}`;
const COAT_GLSL = /* glsl */`
uniform vec3 cBack, cSide, cBelly, cStripe; uniform vec4 uPat; uniform vec3 uPat2; uniform float uTime;
float hs(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 coat(vec3 p, float id, float cl, out float glow){
  float j = (id - .5) * .9 + (cl - .5) * 1.5, y = p.y + j - .16 * max(p.z - 3., 0.);
  vec3 c = mix(cBelly, cSide, smoothstep(uPat.y - .9, uPat.y + .7, y));
  c = mix(c, cBack, smoothstep(uPat.x - .9, uPat.x + .8, y));
  // stripe runs from between the ears to the tail and widens into a crown mark
  float cz = (p.z - 3.7) / 1.25, crown = exp(-cz * cz) * smoothstep(4.6, 5.6, p.y);
  float sw = uPat.z * (1. + 1.5 * crown) * (1. - smoothstep(4.9, 6., p.z)), sx = abs(p.x + (cl - .5) * .25);
  c = mix(c, cStripe, step(.01, uPat.z) * smoothstep(sw + .3, sw * .4, sx + (id - .5) * .28) * smoothstep(3.6, 4.8, p.y) * .92);
  // muzzle and chin are pale
  c = mix(c, cBelly, smoothstep(1.9, .7, length((p - vec3(0., 3., 6.3)) * vec3(.8, 1., .8)) + j * .5) * .9);
  // dark cheek flash
  vec3 f = (vec3(abs(p.x), p.yz) - vec3(2.5, 3.6, 2.7)) / vec3(1.4, 1.7, .75); c = mix(c, cStripe, uPat.w * .8 * smoothstep(1.2, .5, length(f) + j * .5));
  // white saddle
  c = mix(c, cBelly, uPat2.x * smoothstep(1.65, 1.15, abs(p.z + .2 + (cl - .5) * .7) + (id - .5) * .4));
  // pale brows
  c = mix(c, cBelly, uPat2.y * smoothstep(.95, .35, length(vec3(abs(p.x), p.yz) - vec3(1.25, 5.3, 4.75)) + j * .3));
  glow = uPat2.z * step(.95, id) * smoothstep(3., 4.5, p.y) * (.5 + .5 * sin(uTime * 2. + id * 900. + p.x * 3. + p.z * 5.));
  return c * (.86 + .28 * id);
}`;

function furMat(U, kind) {
  const m = new T.MeshStandardMaterial({ roughness: .86, metalness: 0, envMapIntensity: .9, side: kind === 'guard' ? T.DoubleSide : T.FrontSide });
  if (kind === 'shell') { m.transparent = true; m.depthWrite = true; }
  m.defines = { ...(m.defines || {}), ['FUR_' + kind.toUpperCase()]: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${kind === 'guard' ? 'attribute vec3 gP, gN, gK; attribute vec2 gL;' : 'attribute float aFur; attribute vec3 aComb; attribute vec2 aFuv;'}
      ${kind === 'shell' ? 'attribute float aShell;' : ''}
      uniform float uLean, uRigid; uniform vec3 uRest;
      varying vec3 vRest, vStr; varying float vH; varying vec2 vFuv; varying float vL; ${POSE_GLSL}
      vec3 dfm(vec3 p){ return uRigid > .5 ? p : deform(p); }`)
      .replace('#include <beginnormal_vertex>', `
      ${kind === 'guard'
        ? 'vec3 P0 = gP, N0 = normalize(gN), K0 = gK; float L = gL.x, h = position.y; vFuv = vec2(gL.y, .5);'
        : `vec3 P0 = position, N0 = normal, K0 = aComb; float L = aFur, h = ${kind === 'shell' ? 'aShell' : '0.'}; vFuv = aFuv;`}
      vRest = uRigid > .5 ? uRest : P0; vH = h; vL = L;
      vec3 off = (N0 * h * (1. - .34 * h) + K0 * uLean * h * h) * L;
      vec3 t1 = normalize(cross(N0, vec3(.31, .95, .07))), t2 = cross(N0, t1);
      vec3 D0 = dfm(P0), D1 = dfm(P0 + t1 * .08) - D0, D2 = dfm(P0 + t2 * .08) - D0;
      vec3 objectNormal = normalize(cross(D1, D2));
      vec3 sd = normalize(N0 * (1. - .68 * h) + K0 * 2. * uLean * h);
      vec3 S0 = normalize((dot(sd, t1) * D1 + dot(sd, t2) * D2) * 12.5 + dot(sd, N0) * objectNormal);
      vec3 tp = dfm(P0 + off); tp.y = max(tp.y, .03);
      ${kind === 'guard' ? `vec4 wp0 = modelMatrix * vec4(tp, 1.); vec3 vd = normalize((inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - tp);
      tp += normalize(cross(S0, vd)) * position.x * .0105 * (1. - h * .85);` : ''}
      vStr = normalize(normalMatrix * S0);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = tp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tFur; uniform vec3 uKey; uniform float uWet; varying vec3 vRest, vStr; varying float vH, vL; varying vec2 vFuv; float fGlow; ${COAT_GLSL}`)
      .replace('#include <color_fragment>', `
      ${kind === 'guard' ? 'vec4 ft = vec4(1., vFuv.x, .5, 1.);' : 'vec4 ft = texture2D(tFur, vFuv);'}
      ${kind === 'shell' ? `float fa = smoothstep(vH - .05, vH + .13, ft.r * (.9 + .25 * (ft.b - .5))); if (fa < .06) discard; diffuseColor.a = fa;` : ''}
      diffuseColor.rgb = coat(vRest, ft.g, ${kind === 'guard' ? 'ft.b' : 'ft.b'}, fGlow);
      diffuseColor.rgb *= mix(.3, 1.06, pow(clamp(vH, 0., 1.), .75)) * mix(1., .55, smoothstep(1.6, .1, vRest.y) * (1. - uRigidF));`)
      .replace('uniform float uWet;', 'uniform float uWet, uRigidF;')
      .replace('#include <normal_fragment_maps>', `
      ${kind === 'guard' ? 'normal = normalize(vNormal);' : ''}
      normal = normalize(normal + vStr * .35 + (ft.g - .5) * .55 * normalize(cross(normal, vStr) + 1e-4));`)
      .replace('#include <opaque_fragment>', `{
        vec3 V = normalize(vViewPosition), S = normalize(vStr + (ft.g - .5) * .25), H = normalize(V + uKey);
        float th = dot(S, H), sp = pow(max(0., 1. - th * th), 28.), sp2 = pow(max(0., 1. - (th + .18) * (th + .18)), 9.);
        vec3 D = reflectedLight.directDiffuse;
        outgoingLight += D * (sp * .55 + sp2 * .22 * diffuseColor.rgb) * clamp(vH, 0., 1.);
        float rim = pow(1. - clamp(dot(normalize(vNormal), V), 0., 1.), 2.6);
        outgoingLight += rim * clamp(vH, 0., 1.) * (reflectedLight.indirectDiffuse * 1.5 + D * .9);
        outgoingLight += fGlow * vec3(.75, 1., .8) * 1.6;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fur-' + kind;
  return m;
}
function furDepth(U) {
  const m = new T.MeshDepthMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aFur; ${POSE_GLSL}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = deform(position + normal * aFur * .3);');
  };
  return m;
}

/* ───────── small parts ───────── */
function handGeo(long) {
  const parts = [];
  const palm = new T.SphereGeometry(.34, 12, 8); palm.scale(1, .5, long ? 1.75 : 1.05); parts.push(palm);
  for (let i = 0; i < (long ? 5 : 4); i++) {
    const n = long ? 5 : 4, a = (i / (n - 1) - .5) * (long ? 1 : 1.35), g = new T.CapsuleGeometry(.075, long ? .34 : .36, 3, 7);
    g.rotateX(Math.PI / 2); g.translate(0, -.02, long ? .72 : .46); g.rotateY(a); parts.push(g);
    const c = new T.ConeGeometry(.032, .14, 5); c.rotateX(Math.PI / 2); c.translate(0, -.02, (long ? .72 : .46) + .3); c.rotateY(a); parts.push(c);
  }
  return merge(parts);
}
function earGeo() {
  const nu = 26, nv = 20, P = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = 1 - Math.pow(1 - j / nv, 1.8), u = (i / nu) * 2 - 1, w = .84 * Math.sqrt(1 - Math.pow(v, 3.4) * .985) * lerp(.74, 1.08, smooth(0, .6, v));
    const x = u * w, y = v * 1.5 - .1 * u * u * v, z = -.44 * (1 - u * u) * (1 - v * v) + .05 * v + .14 * u * u * v * (1 - v);
    P.push(x, y, z); U.push(u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}

export class Hamster {
  constructor(quality) {
    this.group = new T.Group();
    this.U = {
      uSp: { value: new T.Vector4() }, uBd: { value: new T.Vector4(0, 1, 0, 0) }, uCk: { value: new T.Vector4() }, uLean: { value: 1.12 },
      tFur: { value: furTex() }, uKey: { value: v3(0, 1, 0) }, uWet: { value: 0 }, uRigid: { value: 0 }, uRigidF: { value: 0 }, uRest: { value: v3(2, 2.4, 2) }, uTime: { value: 0 },
      cBack: { value: lin('#888') }, cSide: { value: lin('#ccc') }, cBelly: { value: lin('#fff') }, cStripe: { value: lin('#222') }, uPat: { value: new T.Vector4() }, uPat2: { value: v3() },
    };
    const seg = [22, 32, 40][quality], shells = [14, 26, 40][quality], d = buildBody(seg);
    this.skin = new T.Mesh(toGeo(d), furMat(this.U, 'skin'));
    this.skin.castShadow = this.skin.receiveShadow = true; this.skin.customDepthMaterial = furDepth(this.U);
    this.fur = new T.Mesh(toGeo(d, shells), furMat(this.U, 'shell')); this.fur.receiveShadow = true; this.fur.renderOrder = 2;
    this.guard = new T.Mesh(buildGuard(d, [1800, 6000, 11000][quality]), furMat(this.U, 'guard')); this.guard.receiveShadow = true; this.guard.renderOrder = 3;
    for (const m of [this.skin, this.fur, this.guard]) { m.frustumCulled = false; this.group.add(m); }
    this.shellMax = shells; this.shells = shells;

    this.skinMat = new T.MeshPhysicalMaterial({ color: '#d99a92', roughness: .55, sheen: .5, sheenColor: lin('#ffd9cf'), sheenRoughness: .5 });
    this.head = new T.Group(); this.head.matrixAutoUpdate = false; this.group.add(this.head);
    this.buildHead(); this.buildLimbs();
    this.pose = { pitch: 0, yaw: 0, hp: 0, hy: 0, roll: 0, squash: 1, lift: 0, ear: 0, eye: 1, hands: 0, spread: 0 };
    this.t = 0; this.phase = 0; this.blink = 0; this.nextBlink = 2; this.jx = 0; this.jy = 0; this.jvx = 0; this.jvy = 0; this.cheek = [0, 0]; this.speed = 0; this.act = 'idle'; this.actT = 0; this.turn = 0; this.look = [0, 0]; this.vy = 0;
    this.setCoat('tanji');
  }
  buildHead() {
    const eyeM = new T.MeshPhysicalMaterial({ color: '#0b0706', roughness: .06, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.5 });
    this.lidMat = new T.MeshStandardMaterial({ color: '#ccc', roughness: .95 });
    this.eyes = [1, -1].map((s) => {
      const g = new T.Group(); g.position.set(EYE.x * s, EYE.y, EYE.z); g.rotation.set(-.2, s * .86, 0, 'YXZ'); g.translateZ(-.2);
      const ball = new T.Mesh(new T.SphereGeometry(.56, 28, 20), eyeM); ball.scale.set(1, 1, .92); g.add(ball);
      const rim = new T.Mesh(new T.TorusGeometry(.5, .075, 8, 30), new T.MeshStandardMaterial({ color: '#241713', roughness: .6 })); rim.position.z = .2; g.add(rim);
      const hl = new T.Mesh(new T.CircleGeometry(.105, 14), new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.7, 3), transparent: true })); hl.position.set(-s * .1 + .1, .24, .475); hl.rotation.x = -.45; g.add(hl);
      const lidG = new T.SphereGeometry(.625, 24, 12, 0, TAU, 0, Math.PI / 2);
      const up = new T.Mesh(lidG, this.lidMat), lo = new T.Mesh(lidG, this.lidMat); lo.scale.setScalar(.97); g.add(up, lo);
      const lash = new T.Mesh(new T.TorusGeometry(.625, .06, 6, 34, Math.PI), new T.MeshStandardMaterial({ color: '#2a1a15', roughness: .8 })); lash.rotation.x = Math.PI / 2; up.add(lash);
      this.head.add(g); return { g, up, lo, hl };
    });
    const earG = earGeo();
    this.earIn = new T.MeshPhysicalMaterial({ color: '#c58d85', roughness: .8, side: T.FrontSide, sheen: .8, sheenColor: lin('#ffd9cf'), emissive: '#5a241d', emissiveIntensity: .05 });
    this.earOut = new T.MeshPhysicalMaterial({ color: '#777', roughness: .9, side: T.BackSide, sheen: 1, sheenRoughness: .6, sheenColor: lin('#fff') });
    this.ears = [1, -1].map((s) => {
      const g = new T.Group(); g.position.set(EAR.x * s, EAR.y - .12, EAR.z); g.rotation.set(-.3, s * .5, -s * .42, 'YXZ');
      const a = new T.Mesh(earG, this.earIn), b = new T.Mesh(earG, this.earOut); b.castShadow = true; b.scale.setScalar(1.03); g.add(a, b); g.scale.setScalar(1.12); this.head.add(g); return g;
    });
    // nose and mouth
    const nose = new T.SphereGeometry(.3, 18, 12); { const p = nose.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 + y * 1.5) * 1.05); p.setY(i, y * .72); p.setZ(i, p.getZ(i) * .7); } nose.computeVertexNormals(); }
    this.nose = new T.Mesh(nose, new T.MeshPhysicalMaterial({ color: '#d9807b', roughness: .38, clearcoat: .4 })); this.nose.position.copy(NOSE); this.nose.position.z -= .06; this.head.add(this.nose);
    const line = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => v3(...p))), 12, r, 5);
    const mouth = merge([line([[0, 3.42, 6.84], [0, 3.22, 6.86], [0, 3.1, 6.8]], .03), line([[0, 3.1, 6.8], [.18, 2.96, 6.72], [.4, 2.98, 6.52], [.56, 3.08, 6.3]], .034), line([[0, 3.1, 6.8], [-.18, 2.96, 6.72], [-.4, 2.98, 6.52], [-.56, 3.08, 6.3]], .034)]);
    this.mouth = new T.Mesh(mouth, new T.MeshStandardMaterial({ color: '#5c3029', roughness: .8 })); this.head.add(this.mouth);
    // whiskers
    const wk = [], r = rng(3);
    for (const s of [1, -1]) for (let i = 0; i < 11; i++) {
      const row = i % 4, a = (row - 1.4) * .26 + (r() - .5) * .12, L = 2 + r() * 1.7, o = v3(s * (.5 + r() * .3), 3.4 - row * .1, 6.2 - r() * .45);
      const c = new T.CatmullRomCurve3([o, o.clone().add(v3(s * L * .5, Math.sin(-a) * L * .45 + .1, .16 * L)), o.clone().add(v3(s * L * .92, Math.sin(-a) * L * .8 - .12, -.06 * L))]);
      const g = new T.TubeGeometry(c, 9, .016, 3), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const q = Math.floor(k / 4) / 9, m = c.getPoint(q), f = 1 - q * .8; p.setXYZ(k, m.x + (p.getX(k) - m.x) * f, m.y + (p.getY(k) - m.y) * f, m.z + (p.getZ(k) - m.z) * f); }
      wk.push(g);
    }
    this.whisk = new T.Mesh(merge(wk), new T.MeshStandardMaterial({ color: '#efe6da', roughness: .5, transparent: true, opacity: .75 })); this.head.add(this.whisk);
    this.headLight = new T.PointLight('#b8ffcf', 0, 60, 1.4); this.headLight.position.set(0, 3.4, 5.4); this.head.add(this.headLight);
  }
  buildLimbs() {
    const arm = buildArm(), shells = Math.max(8, Math.round(this.shellMax * .5));
    this.UA = { ...this.U, uRigid: { value: 1 }, uRigidF: { value: 1 }, uRest: { value: v3(2.2, 2.3, 2.2) }, uLean: { value: .5 } };
    const hG = handGeo(false), fG = handGeo(true);
    this.arms = [1, -1].map((s) => {
      const g = new T.Group(), a = new T.Mesh(toGeo(arm), furMat(this.UA, 'skin')), b = new T.Mesh(toGeo(arm, shells), furMat(this.UA, 'shell')); b.renderOrder = 2; b.receiveShadow = true;
      const h = new T.Mesh(hG, this.skinMat); h.castShadow = true; for (const m of [a, b]) m.frustumCulled = false; g.add(a, b); this.group.add(g, h); h.scale.setScalar(1.08); return { g, h, s };
    });
    this.feet = [1, -1].map((s) => { const m = new T.Mesh(fG, this.skinMat); m.castShadow = true; m.scale.setScalar(1.25); this.group.add(m); return { m, s }; });
    this.held = new T.Group(); this.group.add(this.held);
  }
  setCoat(id) {
    const c = COATS[id] || COATS.tanji; this.coat = id;
    this.U.cBack.value.set(c.back); this.U.cSide.value.set(c.side); this.U.cBelly.value.set(c.belly); this.U.cStripe.value.set(c.stripe);
    this.U.uPat.value.set(...c.p); this.U.uPat2.value.set(c.band, c.brow || 0, c.star || 0);
    this.lidMat.color.set(c.p[1] > 4 ? c.side : c.back).lerp(lin(c.side), .5).multiplyScalar(.5); this.earOut.color.set(c.ear); this.earOut.sheenColor.set(c.side);
    this.skinMat.color.set(id === 'night' ? '#b98bb6' : '#e59b94');
  }
  /** Tanji's coat over a lifetime: caramel when small, pudding when grown, white in old age. */
  setAge(m) {
    if (this.coat !== 'tanji') return; const K = [[1, '#cc9d64', '#eccd9c', '#fcf2e0', '#86623e'], [5, '#dcb06d', '#f4d8a8', '#fef7ea', '#9a7347'], [11, '#e2b977', '#f6ddb0', '#fffaf0', '#a67d4e'], [15, '#ecdabb', '#f9eed9', '#fffcf5', '#a68d6e'], [19, '#f0eae0', '#faf6ee', '#fffefa', '#99897a']];
    let i = 0; while (i < K.length - 2 && m > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]], k = smooth(a[0], b[0], m); ['cBack', 'cSide', 'cBelly', 'cStripe'].forEach((n, j) => this.U[n].value.copy(lin(a[j + 1]).lerp(lin(b[j + 1]), k)));
  }
  /** CPU mirror of the vertex deformation, used to hang limbs and props on the body. */
  deform(p) {
    const { pitch, yaw, hp, hy, roll, squash } = this.cur, z0 = p.z, w = smooth(-3.4, 3.6, z0), s = smooth(-3.8, 1.9, z0);
    const ey = p.y - 1, ez = p.z - 1, ce = Math.exp(-(p.x * p.x * .64 + ey * ey + ez * ez * .64) * .085) * Math.max(pitch, 0);
    let x = p.x, y = p.y - 3.5 - 1.25 * ce, z = p.z - 2 + .3 * ce, a, c, n, t;
    a = roll * w; c = Math.cos(a); n = Math.sin(a); t = c * x - n * y; y = n * x + c * y; x = t;
    a = hp * w; c = Math.cos(a); n = Math.sin(a); t = c * y + n * z; z = -n * y + c * z; y = t;
    a = hy * w; c = Math.cos(a); n = Math.sin(a); t = c * x + n * z; z = -n * x + c * z; x = t;
    y += 3.5 - 2.1; z += 2 + 2.9;
    a = pitch * s; c = Math.cos(a); n = Math.sin(a); t = c * y + n * z; z = -n * y + c * z; y = t;
    a = yaw * s; c = Math.cos(a); n = Math.sin(a); t = c * x + n * z; z = -n * x + c * z; x = t;
    y += 2.1; z -= 2.9; const g = 1 / Math.sqrt(Math.max(squash, .3));
    return p.set(x * lerp(1, g, 1.2), y * squash, z * lerp(1, g, .5));
  }
  setAct(a) { if (a !== this.act) { this.act = a; this.actT = 0; } }

  /** o: {speed, turn, grounded, vy, cheekL, cheekR, look:[yaw,pitch], glow} */
  update(dt, o = {}) {
    this.t += dt; this.actT += dt; const t = this.t, A = this.act, P = this.pose; this.U.uTime.value = t;
    this.speed = damp(this.speed, o.speed || 0, 12, dt); this.turn = damp(this.turn, o.turn || 0, 7, dt);
    const sp = this.speed, run = smooth(26, 60, sp), walk = smooth(.5, 7, sp);
    this.phase += dt * (sp > .5 ? 5 + sp * .34 : 0); const ph = this.phase;
    const g = { pitch: 0, yaw: this.turn * .5, hp: -.1, hy: this.turn * .35, roll: 0, squash: 1, lift: 0, ear: 0, eye: 1, hands: 0, spread: 0 };
    let rate = 9, hands = null, nib = 0;
    const lookY = clamp((o.look?.[0] || 0), -1, 1), lookP = clamp((o.look?.[1] || 0), -.6, .8);
    const sniff = Math.sin(t * 17) * .5 + Math.sin(t * 23) * .5, br = Math.sin(t * (A === 'sleep' ? 2.1 : 5.2));
    if (A === 'idle') {
      g.hp += lookP + .03 * Math.sin(t * 1.3); g.hy += lookY * .8 + .07 * Math.sin(t * .7); g.yaw += .04 * Math.sin(t * .5);
      g.pitch = .03 * Math.sin(t * .9) + Math.sin(ph * 2) * .07 * run - .05 * run; g.squash = 1 + Math.sin(ph * 2 + 1) * .05 * run + .012 * br;
      g.lift = Math.abs(Math.sin(ph)) * (.16 * walk + .75 * run); g.roll = Math.sin(ph) * .035 * walk; g.yaw += Math.sin(ph) * .055 * walk; g.ear = -run * .5; g.hp -= run * .06;
    } else if (A === 'air') { g.pitch = clamp((o.vy || 0) * .006, -.35, .4); g.squash = 1.05; g.spread = 1; g.ear = -.5; g.eye = 1.05; rate = 14; }
    else if (A === 'eat') { g.pitch = .68; g.hp = -.46 + Math.sin(t * 26) * .025; g.hands = 1; nib = Math.sin(t * 26); g.ear = .1; hands = 'mouth'; }
    else if (A === 'stuff') { g.pitch = .16; g.hp = -.34 + Math.sin(t * 21) * .05; nib = Math.sin(t * 21); hands = 'mouth'; g.hands = .8; }
    else if (A === 'spit') { g.pitch = .1; g.hp = -.4 + Math.sin(t * 15) * .09; hands = 'cheek'; g.hands = 1; }
    else if (A === 'stand') { g.pitch = 1.16; g.hp = -.8 + lookP + .06 * Math.sin(t * 1.6); g.hy = lookY * .55 + .12 * Math.sin(t * .8); g.lift = .35; g.squash = 1.08; hands = 'chest'; g.hands = 1; g.ear = .3; }
    else if (A === 'drink') { g.pitch = .74; g.hp = -.12 + Math.sin(t * 19) * .02; hands = 'chest'; g.hands = .8; }
    else if (A === 'groom') { const c = Math.sin(t * 9); g.pitch = .98; g.hp = -.86 + c * .15; g.hy = Math.sin(t * 2.1) * .28; g.roll = Math.sin(t * 2.1) * .16; hands = 'wash'; g.hands = 1; g.eye = .32; g.ear = -.25 - c * .2; }
    else if (A === 'sleep') { g.pitch = -.05; g.hp = -.5; g.yaw = .62; g.hy = .5; g.squash = .84; g.eye = 0; g.ear = -.65; g.roll = .12; rate = 2.6; }
    else if (A === 'flop') { g.squash = .56; g.hp = .1; g.eye = .4 + .1 * Math.sin(t); g.spread = 1.3; g.ear = -.4; rate = 5; }
    else if (A === 'dig') { g.pitch = -.12 + Math.sin(t * 24) * .05; g.hp = -.24; g.yaw = Math.sin(t * 5) * .1; hands = 'dig'; g.hands = 1; g.roll = Math.sin(t * 12) * .05; g.squash = .97; }
    else if (A === 'roll') { g.squash = .92; g.yaw = Math.sin(t * 6) * .4; g.hy = Math.sin(t * 6 + 1) * .4; g.eye = .3; g.spread = .7; }
    else if (A === 'happy') { g.pitch = .9 + Math.abs(Math.sin(t * 9)) * .1; g.hp = -.7; g.lift = Math.abs(Math.sin(t * 9)) * 1.1; g.eye = .12; hands = 'up'; g.hands = 1; g.ear = .3; }
    if (o.freeze) { g.squash *= .95; g.ear = .5; }
    for (const k in P) P[k] = damp(P[k], g[k], rate, dt);
    this.cur = P;
    // jelly: the back half lags behind changes in speed and landing impacts
    const ax = -this.turn * .5 * walk + Math.sin(ph) * .1 * run, ay = (o.bump || 0) * -1 + Math.sin(ph * 2) * .12 * run;
    this.jvx += (-this.jx * 190 - this.jvx * 11 + ax * 90) * dt; this.jx += this.jvx * dt; this.jvy += (-this.jy * 230 - this.jvy * 11 + ay * 120) * dt; this.jy += this.jvy * dt;
    this.cheek[0] = damp(this.cheek[0], o.cheekL || 0, 8, dt); this.cheek[1] = damp(this.cheek[1], o.cheekR || 0, 8, dt);
    const ckw = 1 + nib * .06;
    this.U.uSp.value.set(P.pitch, P.yaw, P.hp, P.hy); this.U.uBd.value.set(br * (A === 'sleep' ? 1.3 : .55), P.squash, P.roll, 0);
    this.U.uCk.value.set(this.cheek[0] * ckw, this.cheek[1] * ckw, clamp(this.jx, -.6, .6), clamp(this.jy, -.6, .6));
    this.body = this.body || v3(); this.fur.position.y = this.skin.position.y = this.guard.position.y = this.head.position.y = P.lift;
    // head frame
    const o0 = this.deform(v3(0, 3.5, 4)), ox = this.deform(v3(1, 3.5, 4)).sub(o0), oy = this.deform(v3(0, 4.5, 4)).sub(o0), oz = this.deform(v3(0, 3.5, 5)).sub(o0);
    this.head.matrix.makeBasis(ox, oy, oz).setPosition(o0.x, o0.y + P.lift, o0.z).multiply(new T.Matrix4().makeTranslation(0, -3.5, -4)); this.head.matrixWorldNeedsUpdate = true;
    // eyes
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.nextBlink = 1.8 + Math.random() * 4; this.blink = .16; } this.blink = Math.max(0, this.blink - dt);
    const open = clamp(P.eye) * (this.blink > 0 ? Math.abs(this.blink - .08) / .08 : 1), sh = lerp(.74, 1, open);
    for (const e of this.eyes) { e.up.rotation.x = lerp(1.02, -.85, open); e.lo.rotation.x = Math.PI + lerp(-.95, .85, open); e.up.visible = e.lo.visible = open < .97; e.hl.visible = open > .5; { const k = P.eye > 1 ? P.eye : sh; e.g.scale.set(k, k, k * lerp(.3, 1, open)); } }
    this.ears.forEach((e, i) => { const s = i ? -1 : 1, tw = Math.max(0, Math.sin(t * .9 + i * 2.4) - .96) * 6 * Math.sin(t * 40); e.rotation.set(-.3 + P.ear * .7, s * (.5 - P.ear * .3), -s * (.42 - P.ear * .35 + tw * .1), 'YXZ'); });
    this.nose.scale.setScalar(1 + sniff * .05); this.nose.position.y = NOSE.y + sniff * .025; this.whisk.rotation.x = sniff * .015; this.whisk.position.y = sniff * .02;
    this.mouth.position.y = nib * .03 - Math.max(0, nib) * .03;
    this.headLight.intensity = damp(this.headLight.intensity, (o.glow || 0) * 260, 5, dt);
    this.poseLimbs(dt, hands, P, walk, run, ph, t);
    return this;
  }
  poseLimbs(dt, mode, P, walk, run, ph, t) {
    const up = v3(0, 1, 0);
    for (const a of this.arms) {
      const s = a.s, i = s > 0 ? 0 : 1, sh = this.deform(v3(s * 1.5, 2.5, 2.35)); sh.y += P.lift;
      const off = run > .5 ? i * .5 : i * Math.PI, c = ph + off, stride = lerp(1.1, 2.1, run) * walk;
      const ground = v3(s * (1.35 + P.spread * .9), .16 + Math.max(0, Math.sin(c)) * lerp(.45, 1.1, run) * walk, 3.35 + Math.cos(c) * stride + P.spread * .9);
      if (P.spread > .8 && this.act === 'air') ground.y += P.lift + .6;
      let h = ground, pr = 0, fwd = v3(0, 0, 1);
      const H = (x, y, z) => { const p = v3(x, y, z).applyMatrix4(this.head.matrix); return p; };
      if (mode === 'mouth') { h = H(s * .5, 2.6 + Math.sin(t * 26 + i) * .04, 6.75); pr = 1; fwd = v3(-s * .8, .5, .6); }
      else if (mode === 'chest') { h = this.deform(v3(s * .85, 1.5, 4.1)); h.y += P.lift; pr = 1; fwd = v3(-s * .2, -.6, .8); }
      else if (mode === 'wash') { const w = Math.sin(t * 9) * .5 + .5; h = H(s * lerp(.8, 2.15, w), lerp(3.0, 5.9, w), lerp(7.2, 5.7, w)); pr = 1; fwd = v3(-s * .4, .8, .3); }
      else if (mode === 'cheek') { h = H(s * lerp(2.9, 2.1, Math.sin(t * 15) * .5 + .5), 3, lerp(3.4, 5.4, Math.sin(t * 15) * .5 + .5)); pr = 1; fwd = v3(-s, .1, .6); }
      else if (mode === 'dig') { const q = t * 24 + i * Math.PI; h = v3(s * .95, .6 + Math.sin(q) * .75, 5.1 + Math.cos(q) * 1.3); pr = .3; }
      else if (mode === 'up') { h = H(s * 2.6, 3 + Math.sin(t * 18 + i) * .3, 5.6); pr = 1; fwd = v3(s * .4, 1, .3); }
      a.p = a.p || h.clone(); a.p.lerp(h, 1 - Math.exp(-dt * (mode ? 26 : 45)));
      const d = a.p.clone().sub(sh), L = Math.max(.6, d.length()); a.g.position.copy(sh); a.g.quaternion.setFromUnitVectors(up, d.clone().normalize()); a.g.scale.set(1, L, 1);
      a.h.position.copy(a.p); const m = new T.Matrix4(), z = fwd.normalize(), x = v3().crossVectors(up, z).normalize(), y = v3().crossVectors(z, x); m.makeBasis(x, y, z); a.h.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(m), 1 - Math.exp(-dt * 18)); if (pr < .5) a.h.rotation.y += s * .12 * dt;
    }
    for (const f of this.feet) {
      const s = f.s, i = s > 0 ? 1 : 0, off = run > .5 ? 1.4 + i * .4 : i * Math.PI, c = ph + off, st = lerp(1, 2.4, run) * walk;
      f.m.position.set(s * (2.35 + P.spread * .75), .2 + Math.max(0, Math.sin(c)) * lerp(.4, 1.2, run) * walk + (this.act === 'air' ? .5 : 0), -1.1 + Math.cos(c) * st - P.spread * 1.4 + P.pitch * .9);
      f.m.rotation.set(P.spread * .3, s * (.24 + P.spread * .5), 0);
    }
    const m = v3(0, 2.75, 7.15).applyMatrix4(this.head.matrix); this.held.position.copy(m); this.held.quaternion.setFromRotationMatrix(this.head.matrix);
  }
  setShells(n) { this.shells = n; this.fur.geometry.instanceCount = clamp(n, 4, this.shellMax); const a = this.fur.geometry.attributes.aShell; for (let i = 0; i < n; i++) a.setX(i, (i + 1) / n); a.needsUpdate = true; }
}
