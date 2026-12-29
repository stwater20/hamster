// Shared maths, geometry helpers and GPU-baked procedural textures. Units are centimetres.
export const T = window.THREE;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export const wrapAngle = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const lin = (hex) => new T.Color(hex);

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Merge geometries (position, normal, uv, optional color) into one indexed geometry. */
export function merge(list) {
  let nv = 0, ni = 0, hasColor = false;
  for (const g of list) {
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
    if (g.attributes.color) hasColor = true;
  }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2);
  const C = hasColor ? new Float32Array(nv * 3).fill(1) : null, I = new Uint32Array(ni);
  let v = 0, i = 0;
  for (const g of list) {
    const a = g.attributes, c = a.position.count;
    if (!a.normal) g.computeVertexNormals();
    P.set(a.position.array.subarray(0, c * 3), v * 3);
    N.set(g.attributes.normal.array.subarray(0, c * 3), v * 3);
    if (a.uv) U.set(a.uv.array.subarray(0, c * 2), v * 2);
    if (C && a.color) C.set(a.color.array.subarray(0, c * 3), v * 3);
    if (g.index) for (let k = 0; k < g.index.count; k++) I[i++] = g.index.array[k] + v;
    else for (let k = 0; k < c; k++) I[i++] = k + v;
    v += c;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(P, 3));
  out.setAttribute('normal', new T.BufferAttribute(N, 3));
  out.setAttribute('uv', new T.BufferAttribute(U, 2));
  if (C) out.setAttribute('color', new T.BufferAttribute(C, 3));
  out.setIndex(new T.BufferAttribute(I, 1));
  return out;
}

export function tint(geo, hex) {
  const c = lin(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T.BufferAttribute(a, 3));
  return geo;
}

/** Project UVs from position by dominant normal axis, in centimetres / scale. grain: axis the texture's x runs along. */
export function boxUV(geo, scale = 40, grain = 'x', seed = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  const o = rng(seed * 7919 + 13), ox = o() * 9, oy = o() * 9;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let a, b;
    if (ay >= ax && ay >= az) [a, b] = grain === 'z' ? [z, x] : [x, z];
    else if (ax >= az) [a, b] = grain === 'y' ? [y, z] : [z, y];
    else [a, b] = grain === 'y' ? [y, x] : [x, y];
    uv[i * 2] = a / scale + ox; uv[i * 2 + 1] = b / scale + oy;
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return geo;
}

export const NOISE = /* glsl */`
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(mod(i, per)), h21(mod(i + vec2(1, 0), per)), f.x), mix(h21(mod(i + vec2(0, 1), per)), h21(mod(i + vec2(1, 1), per)), f.x), f.y); }
float fbm(vec2 p, vec2 per){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vnoise(p, per); p *= 2.; per *= 2.; a *= .5; } return s; }
`;

const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new T.BufferGeometry();
quadGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
quadGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const quadScene = new T.Scene(), quadMesh = new T.Mesh(quadGeo);
quadMesh.frustumCulled = false; quadScene.add(quadMesh);
export function drawQuad(renderer, material, target) {
  quadMesh.material = material;
  renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam);
}
export const quadVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** Bake a tiling material from GLSL: `void tex(vec2 uv, out vec3 col, out float h, out float r)` in linear colour. */
export function bake(renderer, size, body) {
  const out = {};
  const mat = new T.ShaderMaterial({
    uniforms: { w: { value: 0 } }, vertexShader: quadVert, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 vUv; uniform float w; ${NOISE} ${body}
      void main(){ vec3 c = vec3(.5); float h = 0., r = .7; tex(fract(vUv), c, h, r); gl_FragColor = w < .5 ? vec4(max(c, 0.), 1.) : vec4(h, r, 0., 1.); }`,
  });
  for (const k of ['map', 'hr']) {
    const rt = new T.WebGLRenderTarget(size, size, {
      depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter,
      wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8, colorSpace: k === 'map' ? T.SRGBColorSpace : T.NoColorSpace,
    });
    mat.uniforms.w.value = k === 'map' ? 0 : 1;
    drawQuad(renderer, mat, rt);
    out[k] = rt.texture;
  }
  renderer.setRenderTarget(null);
  mat.dispose();
  return out;
}
export const texMat = (b, o = {}) => {
  const { bump = 1, ...rest } = o;
  return new T.MeshStandardMaterial({ map: b.map, bumpMap: b.hr, roughnessMap: b.hr, bumpScale: bump, roughness: 1, ...rest });
};

/** Draw onto a canvas and return a texture. */
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = opts.linear ? T.NoColorSpace : T.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

/* Moonlight only enters through the window: every lit material traces back to the opening,
   so light patches stay crisp near the frame and soften with distance, with no shadow-map leaks. */
export const MOON = new T.Vector3(240, 128, 45).normalize();
export const WINDOW = { x: 177, y0: 84, y1: 206, z0: -82, z1: 30 };
{
  const f = (n) => n.toFixed(4), W = WINDOW, C = T.ShaderChunk;
  C.lights_pars_begin += `
float moonMask(vec3 vp){ vec3 p = cameraPosition - transpose(mat3(viewMatrix)) * vp; vec3 d = vec3(${f(MOON.x)}, ${f(MOON.y)}, ${f(MOON.z)});
  if (p.z < -146.) return 1.;
  float t = (${f(W.x)} - p.x) / d.x; if (t < 0.) return 1.; vec2 q = p.yz + d.yz * t; float s = .7 + t * .009;
  float m = smoothstep(${f(W.y0 + 4)} - s, ${f(W.y0 + 4)} + s, q.x) * smoothstep(${f(W.y1 - 4)} + s, ${f(W.y1 - 4)} - s, q.x) * smoothstep(${f(W.z0 + 13)} - s, ${f(W.z0 + 13)} + s, q.y) * smoothstep(${f(W.z1 - 11)} + s, ${f(W.z1 - 11)} - s, q.y);
  m *= smoothstep(1.6 - s, 1.6 + s, abs(q.x - 152.)) * smoothstep(1.7 - s, 1.7 + s, abs(q.y + 26.)); return m; }`;
  C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= moonMask(vViewPosition);');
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
