// The room: enclosure, bed, desk, thesis mountain, slippers, robot vacuum. 1 unit = 1 cm.
import { T, clamp, lerp, smooth, rng, merge, tint, boxUV, bake, texMat, canvasTex, v3, lin, TAU, MOON, WINDOW, furTex } from './gfx.js';
import { Phys } from './physics.js';
import { Bedding } from './bed.js';
import { Camp } from './camp.js';
import { Timber } from './timber.js';

export const CAGE = { x0: -156, x1: -34, z0: -145, z1: -79 };
export const SPOT = {
  nest: v3(-100, 25, -127), bowl: v3(-86, 26, -97), water: v3(-66, 26, -134), wheel: v3(-134, 27, -120), sand: v3(-56, 26, -94),
  door: v3(-34, 25, -110), star1: v3(-143, 21, -91), star2: v3(-50, 24.2, -88), slipper: v3(71, 2.6, 24), under: v3(158, 0, 132), desk: v3(118, 75, -139),
  laptop: v3(110, 75, -112), robot: v3(-152, 0, -8), pillow: v3(140, 53, 78), dock: v3(-168, 0, -8), button: v3(-152, 10, -8), fall: v3(-28, 1.4, 14), corn: v3(146, 2.7, 128),
};

const font = '"Cubic","PingFang TC","Noto Sans TC","Hiragino Sans",sans-serif';

export class World {
  constructor(renderer, scene, quality, txt) {
    this.r = renderer; this.scene = scene; this.q = quality; this.txt = txt; this.phys = new Phys(); this.batches = new Map(); this.fade = []; this.day = 0; this.time = 0; this.seed = 1;
  }
  async build(stage) {
    await stage(3);
    this.textures(); this.lights();
    await stage(4);
    this.shell(); this.cage(); this.bed(); this.desk(); this.floorThings(); this.robot(); this.stars(); this.flush();
    await stage(5);
    this.camp = new Camp(this); this.lodge();
  }
  textures() {
    const r = this.r, big = this.q > 0 ? 2048 : 1024, mid = this.q > 0 ? 1024 : 512, M = this.M = {};
    const WOOD = (a, b, k = 1) => `void tex(vec2 uv, out vec3 c, out float h, out float r){ float n = fbm(uv * vec2(3., 14.), vec2(3., 14.)); float ring = fbm(vec2(uv.x * 2. , uv.y * 10. + n * 2.4), vec2(2., 64.)); float g = fbm(vec2(uv.x * 5., uv.y * 110.), vec2(5., 110.));
      float l = .5 + .5 * sin((uv.y * 10. + n * 5.) * 6.2831); c = mix(vec3(${a}), vec3(${b}), clamp(ring * .55 + g * .45 + l * .16 * ${k.toFixed(2)}, 0., 1.)); h = g * .7 + l * .1; r = .56 + .22 * g; }`;
    const floor = bake(r, big, `void tex(vec2 uv, out vec3 c, out float h, out float r){ vec2 p = uv * vec2(3., 8.); float row = floor(p.y); p.x += h11(row * 7.3 + 1.) ; vec2 id = vec2(mod(floor(p.x), 3.), row), f = fract(p); float t = h21(id + 3.1);
      float n = fbm(vec2(uv.x * 9. + t * 7., uv.y * 40. + t * 31.), vec2(400.)); float g = fbm(vec2(uv.x * 16. + t * 9., uv.y * 420.), vec2(900.)); float k = .5 + .5 * sin((f.y * 3. + n * 4.6 + t * 9.) * 6.2831);
      c = mix(vec3(.155, .078, .038), vec3(.36, .205, .105), clamp(n * .5 + g * .42 + k * .15 + (t - .5) * .34, 0., 1.)); float e = min(min(f.x, 1. - f.x) * 2.67, min(f.y, 1. - f.y)); float gap = smoothstep(.0, .022, e); c *= mix(.22, 1., gap); h = gap * .8 + g * .12; r = mix(.8, .34 + .2 * g + .08 * t, gap); }`);
    M.floor = texMat(floor, { bump: 1.2, envMapIntensity: 1.1 });
    M.pine = texMat(bake(r, mid, WOOD('.29, .098, .029', '.75, .40, .143')), { bump: .7 });
    M.oak = texMat(bake(r, mid, WOOD('.10, .033, .014', '.33, .127, .044')), { bump: .88 });
    M.white = new T.MeshStandardMaterial({ color: '#af7044', roughness: .6 });
    const flake = bake(r, mid, `void tex(vec2 uv, out vec3 c, out float h, out float r){ h = 0.; float best = -1.; vec3 col = vec3(.4, .34, .27);
      for (int l = 0; l < 4; l++) { float s = 9. + float(l) * 2.; vec2 p = uv * s, i = floor(p); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = i + vec2(x, y), m = mod(q, vec2(s)); vec2 o = h22(m + float(l) * 17.); float a = h21(m + 5. + float(l)) * 6.283; vec2 d = p - q - o; d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d; float z = h21(m * 1.7 + float(l) * 3.);
        if (abs(d.x) < .62 && abs(d.y) < .34) { float k = float(l) * .24 + z * .5 + d.x * .2; if (k > best) { best = k; h = k * .7; col = mix(vec3(.55, .47, .37), vec3(.86, .81, .73), z) * (.62 + .4 * k) * smoothstep(.62, .5, abs(d.x)) ; } } } } c = col; r = .95; }`);
    this.flakeTex = flake;
    M.sand = texMat(bake(r, mid, `void tex(vec2 uv, out vec3 c, out float h, out float r){ float n = fbm(uv * 14., vec2(14.)), g = h21(floor(uv * 512.)), w = .5 + .5 * sin((uv.x * 9. + n * 1.6) * 6.283); c = mix(vec3(.60, .47, .31), vec3(.90, .80, .62), g * .6 + n * .5); c = mix(c, vec3(.95), step(.985, g)); h = g * .35 + w * .5 + n * .6; r = .9; }`), { bump: 1.6 });
    M.wall = texMat(bake(r, mid, `void tex(vec2 uv, out vec3 c, out float h, out float r){ float n = fbm(uv * 30., vec2(30.)), m = fbm(uv * 5., vec2(5.)); c = vec3(.50, .47, .43) * (.9 + .2 * m); h = n; r = .88; }`), { bump: .5 });
    const WEAVE = (k) => `void tex(vec2 uv, out vec3 c, out float h, out float r){ vec2 p = uv * ${k}.; vec2 f = fract(p) - .5; float ch = mod(floor(p.x) + floor(p.y), 2.); float a = ch > .5 ? 1. - 2.2 * abs(f.x) * abs(f.x) * 4. * .5 : 1. - 2.2 * abs(f.y) * abs(f.y) * 4. * .5; float n = fbm(uv * 60., vec2(60.)); h = a * .7 + n * .3; c = vec3(.78 + .22 * a) * (.85 + .3 * n); r = .95; }`;
    this.weave = bake(r, mid, WEAVE(96));
    M.sheet = texMat(this.weave, { bump: .5, color: '#d6d2ca' });
    M.card = texMat(bake(r, mid, `void tex(vec2 uv, out vec3 c, out float h, out float r){ float n = fbm(vec2(uv.x * 6., uv.y * 160.), vec2(6., 160.)), g = h21(floor(uv * 300.)); c = mix(vec3(.44, .29, .165), vec3(.60, .42, .26), n * .8 + g * .15); h = n * .6 + .4 * (.5 + .5 * sin(uv.x * 90. * 6.283)) * .3; r = .93; }`), { bump: .5 });
    M.paper = new T.MeshStandardMaterial({ color: '#e8e3d8', roughness: .85 });
    M.black = new T.MeshStandardMaterial({ color: '#17181c', roughness: .45 });
    M.metal = new T.MeshStandardMaterial({ color: '#aeb3bb', roughness: .28, metalness: .9 });
    M.dark = new T.MeshStandardMaterial({ color: '#2b2f3a', roughness: .7 });
    M.ceram = new T.MeshPhysicalMaterial({ color: '#64bbaa', roughness: .22, clearcoat: .8, clearcoatRoughness: .15 });
    M.vc = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 });
    M.vcSoft = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
    M.glass = new T.MeshStandardMaterial({ color: '#cfe4ee', roughness: .03, metalness: 0, transparent: true, opacity: .036, envMapIntensity: 3, depthWrite: false, side: T.DoubleSide });
    M.edge = new T.MeshStandardMaterial({ color: '#9fd0cf', roughness: .2, transparent: true, opacity: .5, envMapIntensity: 1.6 });
  }
  /* ─── builders ─── */
  put(geo, mat, o = {}) {
    const g = geo; if (o.yaw || o.rx || o.rz) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx || 0, o.yaw || 0, o.rz || 0, 'YXZ'))); g.translate(o.x || 0, o.y || 0, o.z || 0);
    const key = mat.uuid + (o.cast === false ? 'n' : 'c'); if (!this.batches.has(key)) this.batches.set(key, { mat, cast: o.cast !== false, list: [] }); this.batches.get(key).list.push(g); return g;
  }
  box(x, y, z, w, h, d, mat, o = {}) {
    const g = new T.RoundedBoxGeometry(w, h, d, o.seg ?? 2, Math.min(o.r ?? .5, w / 2.1, h / 2.1, d / 2.1)); if (o.uv !== 0) boxUV(g, o.uv || 40, o.grain || (w >= d && w >= h ? 'x' : h > d ? 'y' : 'z'), this.seed++); if (o.color) tint(g, o.color);
    this.put(g, mat, { x, y: y + h / 2, z, yaw: o.yaw, cast: o.cast }); return o.solid === false ? null : this.phys.box(x, y, z, w, h, d, { yaw: o.yaw, mat: o.foot || 'wood', ...(o.col || {}) });
  }
  mesh(geo, mat, x = 0, y = 0, z = 0, parent = this.scene) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  flush() { for (const b of this.batches.values()) { const m = new T.Mesh(merge(b.list), b.mat); m.castShadow = b.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); } this.batches.clear(); }

  lights() {
    const s = this.scene, hi = this.q > 1; this.L = {};
    const moon = this.L.moon = new T.DirectionalLight('#a4cfff', 2.7); this.moonDir = MOON; moon.castShadow = true; moon.shadow.mapSize.setScalar(hi ? 2048 : 1024);
    Object.assign(moon.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 520 }); moon.shadow.normalBias = .35; moon.shadow.bias = -.0006; s.add(moon, moon.target);
    s.add(this.L.hemi = new T.HemisphereLight('#93b5e4', '#876450', 1.24));
    const w = this.L.warm = new T.SpotLight('#ffb067', 17000, 210, .98, .75, 2); w.position.set(-86, 92, -92); w.target.position.set(-92, 24, -114); w.castShadow = true; w.shadow.mapSize.setScalar(hi ? 1024 : 512); w.shadow.camera.near = 12; w.shadow.normalBias = .3; w.shadow.bias = -.0008; s.add(w, w.target);
    s.add(this.L.lamp = new T.PointLight('#ff9e4a', 5200, 170, 2)); this.L.lamp.position.set(-10, 19, -119);
    s.add(this.L.fill = new T.PointLight('#a8bcec', 900, 90, 2));
    s.add(this.L.screen = new T.PointLight('#8fc4ff', 2600, 130, 2)); this.L.screen.position.set(112, 90, -108);
    s.add(this.L.human = new T.PointLight('#ffc98a', 0, 420, 1.7)); this.L.human.position.set(166, 88, 40);
    s.add(this.L.decor = new T.PointLight('#ffd7a0', 0, 260, 2));
  }
  followShadow(p) { const m = this.L.moon, q = 170 / m.shadow.mapSize.x; m.target.position.set(Math.round(p.x / q) * q, Math.round((p.y || 0) / q) * q, Math.round(p.z / q) * q); m.position.copy(m.target.position).addScaledVector(this.moonDir, 330); }

  shell() {
    const M = this.M, H = 238, B = 0, R = rng(8);
    const f = boxUV(new T.PlaneGeometry(364, 304).rotateX(-Math.PI / 2), 150, 'x'); this.mesh(f, M.floor).castShadow = false;
    const wall = (w, h, x, y, z, ry) => { const g = new T.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 90, u.getY(i) * h / 90); this.put(g, M.wall, { x, y, z, yaw: ry, cast: false }); };
    wall(208, H, 78, H / 2, -150, 0);
    this.phys.camBox(78, 0, -150, 208, H, 2);
    wall(156, H - 86, -104, (H + 86) / 2, -150, 0); wall(364, H, 0, H / 2, 150, Math.PI); wall(304, H, -180, H / 2, 0, Math.PI / 2);
    // window wall with a real opening so the moonlight is really cut by the frame
    const Z0 = -82, Z1 = 30, Y0 = 84, Y1 = 206;
    const cast = (x, y, z, w, h, d) => { const m = this.mesh(new T.BoxGeometry(w, h, d), this.wallSolid ??= new T.MeshStandardMaterial({ color: '#8a8279', roughness: .9 }), x, y, z); m.castShadow = false; return m; };
    cast(184, H / 2, (-152 + Z0) / 2, 8, H, Z0 + 152); cast(184, H / 2, (Z1 + 152) / 2, 8, H, 152 - Z1); cast(184, Y0 / 2, (Z0 + Z1) / 2, 8, Y0, Z1 - Z0); cast(184, (Y1 + H) / 2, (Z0 + Z1) / 2, 8, H - Y1, Z1 - Z0);
    for (const z of [Z0 + 2, (Z0 + Z1) / 2, Z1 - 2]) this.box(180, Y0, z, 5, Y1 - Y0, 4, M.white, { solid: false }); for (const y of [Y0, 150, Y1 - 4]) this.box(180, y, (Z0 + Z1) / 2, 5, 4, Z1 - Z0, M.white, { solid: false });
    this.box(174, Y0 - 3, (Z0 + Z1) / 2, 16, 3, Z1 - Z0 + 10, M.white, { solid: false });
    // curtains
    for (const [a, b] of [[Z0 - 20, Z0 + 14], [Z1 - 12, Z1 + 24]]) { const g = new T.PlaneGeometry(b - a, 176, 60, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .95 + Math.sin(p.getX(i) * .3)) * 2.6); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.4, u.getY(i) * 5); this.put(g, this.curt ??= texMat(this.weave, { color: '#4d5a78', side: T.DoubleSide, bump: .5 }), { x: 171, y: 126, z: (a + b) / 2, yaw: -Math.PI / 2 }); }
    this.put(new T.CylinderGeometry(1.1, 1.1, 170, 12).rotateX(Math.PI / 2), M.metal, { x: 171, y: 215, z: -26 });
    // the city outside
    const sky = canvasTex(1024, 768, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c1638'); g.addColorStop(.62, '#2a3f78'); g.addColorStop(1, '#5a6aa0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(255,255,255,${R() * .8})`; c.fillRect(R() * w, R() * h * .6, 1.6, 1.6); }
      const m = c.createRadialGradient(640, 210, 20, 640, 210, 210); m.addColorStop(0, 'rgba(255,250,230,.75)'); m.addColorStop(1, 'rgba(190,205,255,0)'); c.fillStyle = m; c.fillRect(0, 0, w, h); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(640, 210, 46, 0, 7); c.fill(); c.fillStyle = 'rgba(200,196,180,.5)'; for (const [x, y, q] of [[622, 200, 12], [652, 226, 9], [656, 190, 7]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
      let x = -10; while (x < w) { const bw = 40 + R() * 90, bh = 120 + R() * 190; c.fillStyle = `rgb(${14 + R() * 10},${20 + R() * 10},${44 + R() * 14})`; c.fillRect(x, h - bh, bw, bh); for (let yy = h - bh + 12; yy < h; yy += 18) for (let xx = x + 7; xx < x + bw - 9; xx += 15) if (R() < .22) { c.fillStyle = R() < .7 ? '#ffcf86' : '#bfe0ff'; c.fillRect(xx, yy, 7, 9); } x += bw + 2; }
    });
    const o = this.mesh(new T.PlaneGeometry(330, 250), this.skyMat = new T.MeshBasicMaterial({ map: sky, color: new T.Color(1.35, 1.35, 1.35), fog: false }), 300, 140, -26); o.rotation.y = -Math.PI / 2; o.castShadow = o.receiveShadow = false;
    const noon = canvasTex(1024, 768, (c, w, h) => {
      const q = rng(8), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fb0ea'); g.addColorStop(.7, '#cfe6f6'); g.addColorStop(1, '#fbeedd'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = q() * w, y = 70 + q() * 260; for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.arc(x + (k - 4) * 22, y + Math.sin(k * 2.1) * 9, 24 + q() * 20, 0, 7); c.fill(); } }
      let x = -10; while (x < w) { const bw = 40 + q() * 90, bh = 120 + q() * 190, v = 150 + q() * 60; c.fillStyle = `rgb(${v},${v + 4},${v + 14})`; c.fillRect(x, h - bh, bw, bh); c.fillStyle = 'rgba(90,120,150,.4)'; for (let yy = h - bh + 12; yy < h; yy += 18) for (let xx = x + 7; xx < x + bw - 9; xx += 15) c.fillRect(xx, yy, 7, 9); x += bw + 2; }
    });
    this.noon = this.mesh(new T.PlaneGeometry(330, 250), new T.MeshBasicMaterial({ map: noon, color: new T.Color(1.7, 1.65, 1.6), fog: false, transparent: true, opacity: 0 }), 299, 140, -26); this.noon.rotation.y = -Math.PI / 2; this.noon.castShadow = this.noon.receiveShadow = false; this.noon.visible = false;
    // the brightest star, kept for the very end
    this.lone = this.mesh(new T.PlaneGeometry(46, 46), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uK, uT; void main(){ vec2 p = (vUv - .5) * 2.; float d = length(p), s = .93 + .07 * sin(uT * 2.); float c = .012 / (d * d + .003) * s, r = .010 / (abs(p.x) + .012) * smoothstep(1., 0., abs(p.y) * 1.25) * smoothstep(.12, 0., abs(p.x)) + .010 / (abs(p.y) + .012) * smoothstep(1., 0., abs(p.x) * 1.25) * smoothstep(.12, 0., abs(p.y)); gl_FragColor = vec4(vec3(1., .95, .80) * (c + r * .55) * smoothstep(1., .55, d) * uK, 1.); }' }), 296, 178, -48); this.lone.rotation.y = -Math.PI / 2; this.lone.castShadow = this.lone.receiveShadow = false; this.lone.visible = false; this.lone.renderOrder = 7;
    // ceiling with glow stars
    this.ceil = this.mesh(new T.PlaneGeometry(364, 304).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#5c5a5e', roughness: 1 }), 0, H, 0); this.ceil.castShadow = false;
    for (const [w, h, d, x, y, z] of [[364, 8, 2, 0, 0, -149], [364, 8, 2, 0, 0, 149], [2, 8, 304, -179, 0, 0], [2, 8, 304, 179, 0, 0]]) this.box(x, y, z, w, h, d, M.white, { solid: false, r: .3 });
    // moonbeam and dust
    const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uK: { value: 1 } }, vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec2 vUv; varying float vD; uniform float uT, uK; float n(vec2 p){ return .5 + .5 * sin(p.x) * sin(p.y); } void main(){ float e = smoothstep(0., .16, vUv.x) * smoothstep(1., .84, vUv.x); float a = e * pow(clamp(1. - vUv.y, 0., 1.), 1.3) * smoothstep(0., .1, vUv.y) * .05 * (.7 + .5 * n(vec2(vUv.x * 19. + uT * .1, vUv.y * 7. - uT * .16))); a *= smoothstep(16., 70., vD); gl_FragColor = vec4(vec3(.62, .74, 1.) * a * uK, 1.); }' });
    this.beam = bm; const d = this.moonDir.clone().multiplyScalar(-300);
    for (let i = 0; i < 5; i++) { const y = lerp(Y0 + 6, Y1 - 8, i / 4), P = [], g = new T.BufferGeometry(); P.push(178, y, Z0 + 6, 178, y, Z1 - 6, 178 + d.x, y + d.y, Z0 + 6 + d.z, 178 + d.x, y + d.y, Z1 - 6 + d.z); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 1, 3, 2]); const m = new T.Mesh(g, bm); m.renderOrder = 8; m.frustumCulled = false; this.scene.add(m); }
    const N = 420, dp = new Float32Array(N * 3), dr = new Float32Array(N); for (let i = 0; i < N; i++) { dp.set([lerp(-170, 150, R()), lerp(2, 120, R()), lerp(-140, 110, R())], i * 3); dr[i] = R(); }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('r', new T.BufferAttribute(dr, 1));
    this.dust = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: 1 } }, vertexShader: 'attribute float r; uniform float uT, uP; varying float a; void main(){ vec3 p = position + vec3(sin(uT * .13 + r * 40.) * 6., sin(uT * .1 + r * 90.) * 4., cos(uT * .11 + r * 60.) * 6.); vec4 m = modelViewMatrix * vec4(p, 1.); a = smoothstep(180., 30., -m.z) * smoothstep(5., 16., -m.z) * (.35 + .65 * r); gl_PointSize = uP * (40. + 70. * r) / -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.75, .84, 1.) * a * .32 * smoothstep(.5, .1, d), 1.); }' });
    const pts = new T.Points(dg, this.dust); pts.frustumCulled = false; pts.renderOrder = 9; this.scene.add(pts);
    // wall clock that shows the in-game time
    const ck = new T.Group(); ck.position.set(20, 168, -148); this.scene.add(ck); this.mesh(new T.CylinderGeometry(17, 17, 3, 48).rotateX(Math.PI / 2), M.white, 0, 0, 0, ck);
    const face = canvasTex(256, 256, (c) => { c.fillStyle = '#f5efe2'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#33302c'; c.font = `600 26px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; c.fillText(i, 128 + Math.sin(a) * 98, 130 - Math.cos(a) * 98); } });
    this.mesh(new T.CircleGeometry(15.4, 40), new T.MeshStandardMaterial({ map: face, roughness: .8 }), 0, 0, 1.6, ck); const hand = (l, w, z) => { const g = new T.BoxGeometry(w, l, .4); g.translate(0, l * .4, 0); return this.mesh(g, M.black, 0, 0, z, ck); }; this.clockH = hand(8, 1.1, 2); this.clockM = hand(12, .8, 2.5);
    // a poster and a calendar
    const post = canvasTex(420, 594, (c, w, h) => { c.fillStyle = '#20304f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,240,200,${.2 + R() * .8})`; c.beginPath(); c.arc(R() * w, R() * h * .8, R() * 2.2, 0, 7); c.fill(); } c.strokeStyle = 'rgba(255,226,160,.8)'; c.lineWidth = 2.4; c.fillStyle = '#ffe9b0'; const P = [[118, 250], [96, 180], [140, 150], [200, 168], [262, 146], [312, 176], [292, 248], [330, 330], [206, 392], [88, 330]]; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.stroke(); for (const [x, y] of P) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } c.font = `700 40px ${font}`; c.textAlign = 'center'; c.fillText(this.txt.poster, w / 2, 500); c.font = `400 20px ${font}`; c.fillText(this.txt.posterSub, w / 2, 540); });
    this.mesh(new T.PlaneGeometry(56, 79), new T.MeshStandardMaterial({ map: post, roughness: .7 }), -92, 160, -149.2).castShadow = false;
  }

  cage() {
    const M = this.M, P = this.phys, { x0, x1, z0, z1 } = CAGE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, H = 45, R = rng(44);
    this.box(cx, 0, cz, W + 3, 3, D + 3, M.pine, { r: .8, solid: false });
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) this.box(x, 0, z, 3, H, 3, M.pine, { r: .6, solid: false });

    this.box(cx, 0, z1, W, 9, 2.4, M.pine, { r: .5, solid: false }); this.box(cx, 0, z0, W, 9, 2.4, M.pine, { r: .5, solid: false }); this.box(x0, 0, cz, 2.4, 9, D, M.pine, { r: .5, solid: false }); this.box(x1, 0, cz, 2.4, 9, D, M.pine, { r: .5, solid: false });
    const pane = (w, h, x, y, z, ry) => { const m = this.mesh(new T.PlaneGeometry(w, h), M.glass, x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = false; m.renderOrder = 6; return m; };
    pane(W, H - 8, cx, H / 2 + 2, z1 + .4, 0);  pane(D, H - 8, x0 - .4, H / 2 + 2, cz, Math.PI / 2); const dz0 = -119, dz1 = -101, dy0 = 24, dy1 = 40;
    pane(dz0 - z0, H - 8, x1 + .4, H / 2 + 2, (z0 + dz0) / 2, Math.PI / 2); pane(z1 - dz1, H - 8, x1 + .4, H / 2 + 2, (dz1 + z1) / 2, Math.PI / 2); pane(dz1 - dz0, H - 6 - dy1, x1 + .4, (H + dy1) / 2 - 2, (dz0 + dz1) / 2, Math.PI / 2); pane(dz1 - dz0, dy0 - 6, x1 + .4, (dy0 + 6) / 2, (dz0 + dz1) / 2, Math.PI / 2);
    this.box(x1, dy0 - 2, (dz0 + dz1) / 2, 3.4, 2, 20, M.pine, { solid: false }); this.box(x1, dy1, (dz0 + dz1) / 2, 3.4, 2, 20, M.pine, { solid: false }); for (const z of [dz0 - .6, dz1 + .6]) this.box(x1, dy0 - 2, z, 3.4, 20, 1.6, M.pine, { solid: false });
    const g = { cam: false, mat: 'glass' }; P.box(cx, 0, z1, W, H, 2, g); P.box(-119, 0, z0, 74, H, 2, g); P.box(-52, 0, z0, 36, H, 2, g); P.box(x0, 0, cz, 2, H, D, g); P.box(x1, 0, (z0 + dz0) / 2, 2, H, dz0 - z0, g); P.box(x1, 0, (dz1 + z1) / 2, 2, H, z1 - dz1, g); P.box(x1, dy1, (dz0 + dz1) / 2, 2, H - dy1, 18, g); P.box(x1, 0, (dz0 + dz1) / 2, 3, dy0, 18, { cam: false, mat: 'wood' });
    // sliding door
    this.door = this.mesh(boxUV(new T.RoundedBoxGeometry(1.6, 15.6, 17.4, 2, .4), 40, 'z'), M.pine, x1, 32, (dz0 + dz1) / 2); const kn = this.mesh(new T.SphereGeometry(1, 16, 12), M.metal, 1.4, 0, 0, this.door); kn.castShadow = false; this.doorSolid = P.box(x1, dy0, (dz0 + dz1) / 2, 2, 16, 18, g); this.doorOpen = 0; this.doorTarget = 0;
    // ramp
    const RL = 62, ang = Math.atan2(24, RL), len = Math.hypot(24, RL), rg = new T.RoundedBoxGeometry(len, 1.6, 15, 2, .4); boxUV(rg, 40, 'x', 3); this.put(rg, M.pine, { x: x1 + RL / 2 + 1, y: 11.3, z: -110, rz: -ang });
    for (let i = 1; i < 12; i++) { const t = i / 12, k = new T.CylinderGeometry(.55, .55, 14, 8).rotateX(Math.PI / 2); boxUV(k, 30, 'z', i); this.put(k, M.oak, { x: x1 + 1 + RL * t, y: 24 * (1 - t) + .55, z: -110 }); }
    P.box(x1 + RL / 2 + 1, 0, -110, RL + 2, 24.5, 15, { mat: 'wood', cam: false, slope: (lx) => clamp(24.4 * (1 - (lx + RL / 2 + 1) / (RL + 2)), 0, 24.4) });
    // bedding
    const base = (x, z) => { let h = 24 + 5.5 * smooth(-116, -136, x) + Math.sin(x * .11 + z * .07) * .8 + Math.sin(x * .05 - z * .16) * .9 + Math.sin(z * .3 + x * .21) * .3; const fl = (px, pz, r, y) => { const d = Math.hypot((x - px) / 1.2, z - pz); h = lerp(y, h, smooth(r, r * 1.55, d)); }; fl(-100, -129, 12, 23.4); fl(-56, -94, 13, 24); fl(-134, -128, 12, 25.4); fl(-36, -110, 8, 24.3); return h; };
    this.bedding = new Bedding(this.scene, { x0: x0 + 1.3, x1: x1 - 1.3, z0: z0 + 1.3, z1: z1 - 1.3, floor: 3, base, skip: (x, z) => Math.hypot(x - SPOT.bowl.x, z - SPOT.bowl.z) < 7 || (Math.abs(x - SPOT.sand.x) < 15.8 && Math.abs(z - SPOT.sand.z) < 12) || (Math.abs(x + 134) < 13 && z < -126 && z > -137) }, this.flakeTex, [2900, 5100, 7400][this.q]);
    P.field(x0 + 1, x1 - 1, z0 + 1, z1 - 1, (x, z) => this.bedding.at(x, z), { mat: 'bedding', deep: 2 });
    this.hide(R); this.wheelBuild(); this.dish(); this.greens(R);
    // Only the two sides carry lights so the camera can cross the front rim.
    const bulbs = [], wire = [];
    for (const x of [x0, x1]) {
      const points = [];
      for (let j = 0; j <= 8; j++) {
        const v = j / 8, z = z0 + D * v, y = H - 1 - Math.sin(Math.PI * v) * 3.6;
        points.push(v3(x, y, z));
        bulbs.push(new T.SphereGeometry(.58, 10, 8).translate(x, y - .46, z));
      }
      wire.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, .085, 4));
    }
    this.fairy = this.mesh(merge(bulbs), new T.MeshBasicMaterial({ color: new T.Color(5.2, 2.9, 1.15) }));
    this.mesh(merge(wire), M.black).receiveShadow = false;
  }
  hide(R) {
    const M = this.M, P = this.phys, c = SPOT.nest, y = 20, w = 30, d = 24, h = 15.5, k = { cam: false }; const cx = c.x, cz = -130;
    this.box(cx - w / 2, y, cz, 1.6, h, d, M.oak, { col: k }); this.box(cx + w / 2, y, cz, 1.6, h, d, M.oak, { col: k }); this.box(cx, y, cz - d / 2, w, h, 1.6, M.oak, { col: k });
    this.box(cx - 11, y, cz + d / 2, 7.6, h, 1.6, M.oak, { col: k }); this.box(cx + 11, y, cz + d / 2, 7.6, h, 1.6, M.oak, { col: k }); this.box(cx, y + 11.6, cz + d / 2, 15, h - 11.6, 1.6, M.oak, { col: { ...k, on: false } });
    const roof = this.roof = new T.Group(), rm = M.oak.clone(); rm.transparent = true; this.roofMat = rm; for (let i = 0; i < 5; i++) { const g = new T.RoundedBoxGeometry(6.9, 1.5, d + 6, 2, .4); boxUV(g, 40, 'z', 50 + i); this.mesh(g, rm, cx - 14 + i * 7, y + h + .75 + (i % 2) * .25, cz + .5, roof); } this.scene.add(roof); P.box(cx, y + h, cz, w + 4, 1.8, d + 5, { cam: false, mat: 'wood' }); P.camBox(cx, y, cz, w + 3, h + 13, d + 3);
    const sign = canvasTex(256, 96, (g) => { g.fillStyle = '#f0b764'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#3b2412'; g.font = `400 48px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(this.txt.nestSign, 128, 52); }); this.mesh(new T.PlaneGeometry(11, 4.1), new T.MeshStandardMaterial({ map: sign, roughness: .8 }), cx, y + 14, cz + d / 2 + .95).castShadow = false;
    // nest fluff
    const fl = []; for (let i = 0; i < 70; i++) { const a = R() * TAU, q = 5.2 + R() * 3.6, g = new T.TorusGeometry(1.3 + R() * 1.4, .13 + R() * .1, 4, 14, 2 + R() * 3); g.rotateX(R() * 3); g.rotateY(R() * 6); g.translate(cx + 5.5 + Math.cos(a) * q * .85, 23.6 + R() * 1.8, cz - 3 + Math.sin(a) * q * .75); fl.push(tint(g, ['#efe6d4', '#e0d3bb', '#f7f1e5'][i % 3])); } this.put(merge(fl), M.vcSoft, {});
    this.nestLight = new T.PointLight('#ffb876', 500, 46, 2); this.nestLight.position.set(cx - 6, 32, cz - 4); this.scene.add(this.nestLight);
    this.box(cx, 27.2, cz - d / 2 + 2.6, w - 3, .8, 4, M.pine, { solid: false });
    this.slots = []; for (let i = 0; i < 8; i++) this.slots.push(v3(cx - 12 + i * 3.45, 28.2, cz - d / 2 + 2.7)); for (let i = 0; i < 7; i++) this.slots.push(v3(cx - w / 2 + 2.6, 24.6, cz - 6 + i * 2.6)); this.starSlots = Array.from({ length: 7 }, (_, i) => v3(cx - 11.4 + i * 3.8, 32.4, cz - d / 2 + 1.2));
  }
  lodge() {
    const b = new Timber(this);
    const wood = '#613929';
    b.at(-100, 0, -130);
    for (const s of [-1, 1]) {
      b.window(s * 11, 29, 13.1, 4, 4.2);
      b.block(s * 14.5, 29, 12.7, 1.34, 13, 1.3, wood);
      b.block(s * 7.4, 29, 12.7, .98, 13, .98, wood);
      this.camp.glow(v3(-100 + s * 11, 29, -116), 13, .44);
    }
    b.flush();
    b.gable(36, 16, 25, '#415586');
    b.flush(this.roof, true);
    // The view into the clearing doubles as the entrance, from both sides.
    for (const [x, z, k, s] of [[-82.5,-142,.86,1],[-116.7,-115,.9,-1],[-39,-121,.82,-1],[-147,-96,.84,1],[-54,-60,2,1],[45,64,1.5,-1],[-139,81,1.4,-1],[66,-137,1.4,1],[-128,-26,1.5,1]]) {
      const y = this.phys.ground(x,z,28).y;
      this.camp.glow(b.lantern(x, y, z, k, s), 19 * k, .86);
    }
    b.at(0, 0, 0);
    for (const x of [-177, -27, 53, 174]) b.block(x, 118, -149, 5, 236, 5, wood);
    for (const h of [83, 214]) b.block(0, h, -147.7, 356, 6, 5, wood);
    for (const s of [-1, 1]) {
      for (const z of [-94, 12, 128]) {
        if (s === 1 && z === 12) continue;
        b.block(178 * s, 117, z, 5, 234, 5, wood);
      }
      for (const y of [9, 79, 209]) b.block(178 * s, y, 0, 4, 4.5, 300, wood);
    }
    // Timber panelling links the indoor route to the clearing.
    for (const [x, z, yaw, span] of [[-179, 0, Math.PI / 2, 296], [0, 149, Math.PI, 356], [78, -149, 0, 205], [179, 0, -Math.PI / 2, 296]]) {
      b.at(x, 0, z, yaw);
      for (let i = 0; i < 6; i++) b.block(0, 4 + i * 5.1, 0, span, 5, 1.6, i % 2 ? '#975634' : '#ae6d40');
      for (let i = -2; i <= 2; i++) b.block(i * span / 5, 16, 1, 2.3, 31, 2.5, '#56352a');
      b.block(0, 32, 1, span, 2.5, 3.4, wood);
      b.block(0, 33.5, 1.2, span, .7, 3.7, '#ce8446');
    }
    b.at(-179, 0, 0, Math.PI / 2);
    for (let i = -1; i <= 1; i++) {
      const dx = i * 96;
      b.beam(dx - 46, 75, dx - 7, 35, 1, 3.1);
      b.beam(dx + 46, 75, dx + 7, 35, 1, 3.1);
      b.window(dx, 56, 1, 13, 21);
      this.camp.glow(v3(-175,56,-dx), 36, .25);
    }
    b.at(0, 0, 0);
    // Timber lintel and a miniature gabled awning over the water bottle.
    for (const s of [-1, 1]) {
      b.block(-66 + 4.9 * s, 40, -143, 1.2, 31, 2, wood);
      b.block(-66 + 3.3 * s, 56, -140.9, 8, 1.2, 12, '#445582', 'stone', -.49 * s);
    }
    b.flush();
    this.hearth = new T.PointLight('#ff9a3b', 570, 48, 2);
    this.hearth.position.set(-109, 34, -110); this.scene.add(this.hearth);
  }

  wheelBuild() {
    const M = this.M, c = v3(SPOT.wheel.x, 41.5, -131.5), g = this.wheel = new T.Group(); g.position.copy(c); this.wheelC = c; this.wheelR = 14.6; const r = this.wheelR;
    const rim = new T.CylinderGeometry(r + .5, r + .5, 10, 64, 1, true).rotateX(Math.PI / 2), inn = new T.CylinderGeometry(r, r, 10, 64, 1, true).rotateX(Math.PI / 2); { const n = inn.attributes.normal; for (let i = 0; i < n.count * 3; i++) n.array[i] *= -1; const ix = inn.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; }
    for (const q of [rim, inn]) { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, u.getY(i) * .3); } this.mesh(rim, M.pine, 0, 0, 0, g); this.mesh(inn, M.pine, 0, 0, 0, g);
    const back = new T.CircleGeometry(r + .4, 64); boxUV(back, 40); this.mesh(back, M.pine, 0, 0, -4.9, g); const b2 = back.clone().rotateY(Math.PI); this.mesh(b2, M.pine, 0, 0, -5.1, g); this.mesh(new T.TorusGeometry(r + .25, .45, 8, 72), M.oak, 0, 0, 5, g); this.mesh(new T.TorusGeometry(r + .25, .45, 8, 72), M.oak, 0, 0, -5, g);
    const rid = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, k = new T.BoxGeometry(.5, .28, 9.6); k.translate(0, -r + .1, 0); k.rotateZ(a); rid.push(k); } const rg = merge(rid); boxUV(rg, 30, 'z'); this.mesh(rg, M.oak, 0, 0, 0, g); this.mesh(new T.CylinderGeometry(1.5, 1.5, 3, 24).rotateX(Math.PI / 2), M.metal, 0, 0, -5.4, g);
    const star = this.starGeo(2.4, .5); this.mesh(star, M.oak, 0, 8, -4.7, g); this.scene.add(g); this.box(c.x, 20, c.z - 7, 5, c.y - 18, 2, M.oak, { solid: false }); this.box(c.x, 20, c.z - 5, 24, 5, 6, M.oak, { solid: false });
    this.phys.box(c.x, 20, c.z - .5, 30, 38, 10, {}); this.wheelV = 0; this.wheelA = 0;
  }
  dish() {
    const M = this.M, b = SPOT.bowl, P = this.phys; const L = (pts, seg = 48) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
    const by = this.bedding.at(b.x, b.z) - .6; this.bowlY = by; this.put(L([[0, .8], [4.6, .9], [5.4, 1.6], [5.9, 3], [6.3, 3.2], [6.7, 3], [6.5, 1.2], [5.8, 0], [0, 0]].reverse()), M.ceram, { x: b.x, y: by, z: b.z }); P.cyl(b.x, by, b.z, 6.4, 1.6, { cam: false, mat: 'ceramic' });
    // sand bath
    const s = SPOT.sand, sy = 22.6; for (const [x, z, w, d] of [[0, -11, 30, 1.2], [0, 11, 30, 1.2], [-15, 0, 1.2, 23], [15, 0, 1.2, 23]]) this.box(s.x + x, sy, s.z + z, w, 3.6, d, M.ceram, { uv: 0, col: { cam: false, mat: 'ceramic' } });
    const g = new T.PlaneGeometry(29, 21.5, 40, 30).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * .5 + 1) * .25 + Math.sin(p.getZ(i) * .42 + p.getX(i) * .2) * .3); g.computeVertexNormals(); boxUV(g, 20); this.mesh(g, M.sand, s.x, sy + 1.9, s.z).castShadow = false; P.box(s.x, sy, s.z, 29, 2, 21, { cam: false, mat: 'sand' });
    // water bottle outside the back glass
    const w = SPOT.water, wx = w.x, wz = -142.2; const bt = new T.MeshPhysicalMaterial({ color: '#a9d4ee', roughness: .05, transparent: true, opacity: .42, envMapIntensity: 2.2 }); const bot = this.mesh(L([[0, 0], [3.4, .2], [4, 1], [4, 15], [3, 17.4], [0, 17.6]]), bt, wx, 38, wz); bot.renderOrder = 5; this.put(L([[0, -2.4], [2.2, -2.2], [2.9, -.4], [2.9, 1.4], [0, 1.6]]), M.black, { x: wx, y: 38, z: wz });
    const tube = new T.TubeGeometry(new T.CatmullRomCurve3([v3(0, 36, 0), v3(0, 34, .4), v3(0, 32.4, 2.6), v3(0, 31.4, 4.6)]), 16, .62, 12); this.put(tube, M.metal, { x: wx, z: wz }); this.put(new T.SphereGeometry(.52, 14, 10), M.metal, { x: wx, y: 31.3, z: wz + 4.75 }); this.nozzle = v3(wx, 31.2, wz + 4.9);
  }
  greens(R) {
    const M = this.M, P = this.phys;
    // cork arch tunnel
    const cx = -112, cz = -92, cy = this.bedding.at(cx, cz) - 1.5; const bark = texMat(bake(this.r, 512, `void tex(vec2 uv, out vec3 c, out float h, out float r){ float n = fbm(uv * vec2(6., 26.), vec2(6., 26.)), m = fbm(uv * 16. + n * 3., vec2(16.)); h = smoothstep(.3, .75, n * .7 + m * .5); c = mix(vec3(.10, .06, .035), vec3(.42, .29, .185), h) * (.8 + .4 * m); r = .95; }`), { bump: 4, side: T.DoubleSide });
    const ag = (r0) => { const g = new T.CylinderGeometry(r0, r0, 24, 30, 10, true, -Math.PI * .56, Math.PI * 1.12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + .06 * Math.sin(a * 5 + p.getY(i) * .3) + .04 * Math.sin(p.getY(i) * .9 + a * 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.4, u.getY(i)); return g; };
    const a1 = ag(7.8); a1.rotateX(0); this.put(a1, bark, { x: cx, y: cy + 1.6, z: cz }); this.put(ag(6.8), bark, { x: cx, y: cy + 1.6, z: cz });
    P.box(cx, cy - 4, cz - 7.3, 24, 9.5, 1.6, { mat: 'wood' }); P.box(cx, cy - 4, cz + 7.3, 24, 9.5, 1.6, { mat: 'wood' }); P.box(cx, cy + 8.6, cz, 24, 1.4, 11, { mat: 'wood' });
    // sprigs of millet and dried flowers
    const stems = []; const sprig = (x, z, h, col, lean, seedy) => { const y = this.bedding.at(x, z) - 1, a = R() * TAU, top = v3(x + Math.cos(a) * lean, y + h, z + Math.sin(a) * lean), c = new T.CatmullRomCurve3([v3(x, y, z), v3(x + Math.cos(a) * lean * .25, y + h * .55, z + Math.sin(a) * lean * .25), top]); stems.push(tint(new T.TubeGeometry(c, 8, .16, 5), '#8c8350'));
      if (seedy) for (let i = 0; i < 46; i++) { const q = c.getPoint(.62 + i / 46 * .38), s = new T.SphereGeometry(.24 + R() * .12, 6, 5); s.translate(q.x + (R() - .5) * 1.1, q.y + (R() - .5) * .5, q.z + (R() - .5) * 1.1); stems.push(tint(s, i % 3 ? '#c99a4e' : '#e0b96e')); }
      else for (let i = 0; i < 12; i++) { const s = new T.SphereGeometry(.5, 6, 4); s.scale(1, .3, .45); s.translate(.62, 0, 0); s.rotateZ(.5); s.rotateY(i / 12 * TAU); s.translate(top.x, top.y, top.z); stems.push(tint(s, col)); } };
    for (const [x, z, h, s, c] of [[-152, -139, 22, 1], [-149, -141, 17, 1], [-150, -136, 13, 0, '#d79ac0'], [-118, -140, 15, 0, '#8fa6dc'], [-79, -141, 20, 1], [-76, -139, 15, 0, '#e2b0c6'], [-41, -139, 19, 1], [-44, -141, 14, 0, '#93a9df'], [-38, -83, 9, 0, '#e2b0c6'], [-153, -84, 10, 1]]) sprig(x, z, h, c, 3.5, s);
    this.put(merge(stems), M.vcSoft, {});
    for (const [x, z, s] of [[-147, -138, 3.4], [-42, -137, 3], [-120, -84, 2.6]]) { const g = new T.IcosahedronGeometry(s, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .12 * Math.sin(p.getX(i) * 2.1 + x) + .1 * Math.sin(p.getY(i) * 3 + p.getZ(i) * 2); p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * .72, p.getZ(i) * k); } g.computeVertexNormals(); const u = new T.BufferAttribute(new Float32Array(p.count * 2), 2); g.setAttribute('uv', u); this.put(tint(g, '#8b8781'), M.vcSoft, { x, y: this.bedding.at(x, z), z }); P.cyl(x, 20, z, s * 1.1, this.bedding.at(x, z) - 20 + s * .7, { cam: false, mat: 'stone' }); }
  }

  bed() {
    const M = this.M, P = this.phys, x0 = 4, x1 = 176, z0 = 60, z1 = 148, R = rng(77);
    for (const [x, z] of [[x0 + 4, z0 + 4], [x1 - 4, z0 + 4], [x0 + 4, z1 - 4], [x1 - 4, z1 - 4], [90, z0 + 4]]) this.box(x, 0, z, 6, 24, 6, M.oak, {});
    this.box((x0 + x1) / 2, 20, (z0 + z1) / 2, x1 - x0, 7, z1 - z0, M.oak, { col: { mat: 'wood' } }); this.box((x0 + x1) / 2, 27, (z0 + z1) / 2, x1 - x0 - 2, 14, z1 - z0 - 2, M.sheet, { r: 4, uv: 24, seg: 4, col: { mat: 'cloth' } }); this.box(178, 0, (z0 + z1) / 2, 4, 78, z1 - z0, M.oak, {});
    // sleeping shape under the duvet
    const E = [[44, 118, 17, 9, 9], [66, 116, 24, 10, 10], [92, 114, 22, 15, 13], [116, 112, 20, 19, 15], [128, 111, 12, 17, 12]]; this.humanUp = 0;
    const hump = (x, z) => { let h = 0; for (const [ex, ez, rx, rz, a] of E) h = Math.max(h, a * Math.exp(-(((x - ex) / rx) ** 2 + ((z - ez) / rz) ** 2) * .9)); return h; };
    const duvet = this.duvetY = (x, z) => 41.6 + hump(x, z) + (Math.sin(x * .17 + Math.sin(z * .12) * 2) * .55 + Math.sin(x * .09 - z * .21) * .7 + Math.sin(x * .4 + z * .3) * .16) * smooth(134, 120, x);
    P.field(x0, 134, z0, z1, duvet, { bot: 20, deep: 33, mat: 'cloth' }); P.field(134, x1 - 2, z0, z1, (x, z) => 41.2 + 8.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - 154) / 20), 3)), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((z - 104) / 40), 4)), .5), { bot: 20, deep: 33, mat: 'cloth' });
    // blanket spilling from the foot of the bed onto the floor: the way up
    const RX0 = -44, rz0 = 88, rz1 = 128; const spill = this.spillY = (x, z) => { const t = clamp((x - RX0) / (x0 + 2 - RX0)); return Math.max(0, 42 * (t * t * (3 - 2 * t) * .35 + t * .65)) + (Math.sin(x * .5 + z * .16) * .5 + Math.sin(z * .45 + x * .1) * .55) * Math.sin(Math.PI * t) + .8; };
    P.field(RX0, x0 + 1, rz0, rz1, spill, { bot: -9, deep: -9, mat: 'cloth' });
    const cloth = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#c8d0de'; c.fillRect(0, 0, w, h); c.fillStyle = '#6f83ab'; for (let i = 0; i < 8; i++) { c.fillRect(i * 64, 0, 26, h); } c.fillStyle = 'rgba(70,88,128,.42)'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 64, w, 26); }, { repeat: true });
    const dm = new T.MeshStandardMaterial({ map: cloth, bumpMap: this.weave.hr, bumpScale: .6, roughness: .96, side: T.DoubleSide });
    const sheet = (nx, nz, fn) => { const pos = [], uv = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, y, z, u, v] = fn(i / nx, j / nz); pos.push(x, y, z); uv.push(u / 46, v / 46); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const drape = 26; this.duvet = this.mesh(sheet(130, 100, (u, v) => { const x = lerp(x0 - 1, 134, u), L = z1 - z0 + drape * 1, s = v * L; if (s < drape) { const q = drape - s, fold = Math.sin(x * .23 + Math.sin(x * .07) * 3) * 1.9; const hem = 1 - .28 * Math.sin(x * .05 + 1); return [x, Math.max(12, duvet(x, z0) - q * hem - .4), z0 - 1.6 - Math.abs(fold) * clamp(q / 8) - .3, x, s]; } const z = z0 + (s - drape), y = duvet(x, z) - .1; return [x, y, z, x, s]; }), dm); this.duvetMat = dm; P.camBox((x0 + 133) / 2, 16, z0 - 2.6, 135 - x0, 25, 4.4);
    this.mesh(sheet(54, 40, (u, v) => { const x = lerp(RX0, x0 + 3, u), z = lerp(rz0 - 1, rz1 + 1, v); const e = Math.min(v, 1 - v) * 40; return [x + Math.sin(z * .4) * (1 - u) * 1.6, Math.max(.15, spill(x, z) * smooth(-.5, 3.2, e) - .1), z + Math.sin(x * .3) * .8, x, z + 14]; }), dm);
    // pillow and hair
    const pg = new T.SphereGeometry(1, 40, 24), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); const x = sg(pp.getX(i), .55) * 20, y = pp.getY(i) * 8.2, z = sg(pp.getZ(i), .5) * 40; pp.setXYZ(i, x, y * (1 - .25 * Math.exp(-(x * x) / 90 - ((z - 7) ** 2) / 160)) + Math.sin(x * .3 + z * .2) * .25, z); } pg.computeVertexNormals(); boxUV(pg, 24); this.put(pg, M.sheet, { x: 154, y: 44, z: 104 });
    const hair = [], hc = v3(143, 53, 110); const hb = new T.SphereGeometry(9.4, 28, 20); hb.scale(1.08, .94, .95); hair.push(hb); for (let i = 0; i < 1100; i++) { const a = R() * TAU, b = Math.acos(lerp(-.35, 1, R())), n = v3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), p = n.clone().multiply(v3(10.1, 8.7, 8.9)), t = v3().crossVectors(n, v3(.2, .3, 1)).normalize().multiplyScalar(4 + R() * 4), t2 = t.clone().multiplyScalar(1.6).add(n.clone().multiplyScalar(-2.4 + R() * 1.5)); hair.push(new T.TubeGeometry(new T.CatmullRomCurve3([p, p.clone().add(t), p.clone().add(t2)]), 5, .1 + R() * .1, 3)); }
    this.hair = this.mesh(merge(hair), new T.MeshPhysicalMaterial({ color: '#1c1618', roughness: .42, sheen: .5, sheenColor: lin('#5a4a48') }), hc.x, hc.y, hc.z); P.cyl(143, 42, 110, 9.5, 19, { cam: true, mat: 'cloth' });
    // bedside lamp
    this.box(168, 0, 40, 22, 46, 26, M.pine, {}); this.put(new T.CylinderGeometry(5, 6, 2, 30), M.ceram, { x: 168, y: 47, z: 40 }); this.put(new T.CylinderGeometry(1, 1, 20, 14), M.metal, { x: 168, y: 58, z: 40 }); this.lampShade = this.mesh(new T.CylinderGeometry(7, 11, 14, 36, 1, true), new T.MeshStandardMaterial({ color: '#e9d8ba', roughness: .9, side: T.DoubleSide, emissive: '#ffb264', emissiveIntensity: 0 }), 168, 74, 40);
    // under the bed
    this.box(40, 0, 132, 44, 15, 26, M.card, { r: .4, uv: 40, foot: 'cardboard' }); this.box(100, 0, 136, 38, 13, 20, M.card, { r: .4, uv: 40, foot: 'cardboard', yaw: .12 });
    const fluff = []; for (let k = 0; k < 9; k++) { const x = 20 + R() * 140, z = 76 + R() * 62; for (let i = 0; i < 34; i++) { const g = new T.TorusGeometry(.6 + R() * 1.5, .035, 3, 10, 3 + R() * 3); g.rotateX(R() * 6); g.rotateY(R() * 6); g.translate(x + (R() - .5) * 1.6, 1 + R() * 1.2, z + (R() - .5) * 1.6); fluff.push(tint(g, '#8a8791')); } } this.put(merge(fluff), M.vcSoft, { cast: false });
  }

  desk() {
    const M = this.M, P = this.phys, R = rng(31); this.box(114, 72, -121, 120, 3, 58, M.pine, { r: .8 }); for (const [x, z] of [[58, -146], [58, -96], [170, -146], [170, -96]]) this.box(x, 0, z, 4.5, 72, 4.5, M.black, { uv: 0 }); this.box(152, 34, -122, 34, 38, 46, M.pine, {});
    // laptop
    const lx = 110, lz = -116, y = 75; this.box(lx, y, lz, 34, 1.5, 24, M.metal, { r: .7, uv: 0, foot: 'plastic' }); const keys = canvasTex(680, 480, (c, w, h) => { c.fillStyle = '#9ba0a8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1c21'; for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { c.beginPath(); c.roundRect(30 + i * 48, 26 + j * 48, 42, 42, 6); c.fill(); } c.fillStyle = '#f2b45a'; c.beginPath(); c.roundRect(30 + 12 * 48, 26 + 2 * 48, 42, 42, 6); c.fill(); c.fillStyle = '#1b1c21'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('↵', 627, 154); c.fillStyle = '#8b9098'; c.beginPath(); c.roundRect(220, 300, 240, 150, 12); c.fill(); });
    const kb = this.mesh(new T.PlaneGeometry(33, 23).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: keys, roughness: .5 }), lx, y + 1.54, lz); kb.castShadow = false; this.enterKey = v3(lx - 16.5 + 627 / 680 * 33, y + 1.6, lz - 11.5 + 143 / 480 * 23);
    const sc = this.screenC = document.createElement('canvas'); sc.width = 768; sc.height = 480; this.screenTex = new T.CanvasTexture(sc); this.screenTex.colorSpace = T.SRGBColorSpace; const lid = new T.Group(); lid.position.set(lx, y + 1.4, lz - 12); lid.rotation.x = -.26; this.scene.add(lid); this.mesh(new T.RoundedBoxGeometry(34, 22, .8, 2, .35), M.metal, 0, 11, -.3, lid); const sm = this.mesh(new T.PlaneGeometry(32, 20), new T.MeshBasicMaterial({ map: this.screenTex, color: new T.Color(1.5, 1.5, 1.6) }), 0, 11.2, .16, lid); sm.castShadow = sm.receiveShadow = false; P.box(lx, y, lz - 14.5, 34, 22, 3, { mat: 'plastic' }); this.progress = 99; this.drawScreen();
    // bubble tea, lamp, noodles, notes
    const cup = new T.MeshPhysicalMaterial({ color: '#b98a63', roughness: .25, clearcoat: .6 }), L = (pts, s = 40) => new T.LatheGeometry(pts.map(([x, v]) => new T.Vector2(x, v)), s); this.put(L([[0, 0], [3.5, 0], [4.6, 13.6], [4.7, 14], [0, 14.1]]), cup, { x: 82, y: 75, z: -108 }); this.put(new T.CylinderGeometry(.6, .6, 19, 12), new T.MeshStandardMaterial({ color: '#d2594a', roughness: .4 }), { x: 82.6, y: 85.5, z: -108.4, rz: -.12 }); P.cyl(82, 75, -108, 4.6, 14.5, { mat: 'plastic' }); const pearls = []; for (let i = 0; i < 60; i++) { const a = R() * TAU, q = 3.5 + R() * .3; const g = new T.SphereGeometry(.55, 8, 6); g.translate(Math.cos(a) * q, .8 + R() * 3, Math.sin(a) * q); pearls.push(g); } this.put(merge(pearls), M.black, { x: 82, y: 75, z: -108 });
    this.put(L([[0, 0], [5, 0], [7.4, 7], [7.8, 7.2], [7.4, 6.4], [0, 5.6]]), M.ceram, { x: 72, y: 75, z: -134 }); P.cyl(72, 75, -134, 7, 7, { mat: 'ceramic' });
    this.paperStack(140, 75, -106, 21, 4.5, 29, .1, this.txt.thesis[5]); this.paperStack(141, 79.5, -108, 21, 5.5, 29, -.14, this.txt.thesis[6]);
    // the thesis mountain
    const S = [[51, 0, -33, 22, 6.5, 30, .04], [70, 0, -31, 21, 13, 30, -.05], [88, 0, -33, 21, 19.5, 30, .06], [106, 0, -31, 21, 26, 30, -.04], [124, 0, -33, 21, 32.5, 30, .05], [143, 0, -33, 22, 39, 30, -.03], [146, 0, -58, 24, 44, 22, .03]]; S.forEach((s, i) => this.paperStack(...s, i % 7 === 3 ? null : this.txt.thesis[i % this.txt.thesis.length], i));
    // chair
    const cx = 112, cz = -66; this.box(cx, 43, cz, 46, 6, 42, M.dark, { r: 2.6, seg: 4, uv: 0, foot: 'cloth' }); this.box(cx - 24.5, 50, cz, 3, 42, 30, M.dark, { r: 1.5, uv: 0, foot: 'cloth' }); this.put(new T.CylinderGeometry(2.4, 2.4, 34, 20), M.metal, { x: cx, y: 26, z: cz }); P.cyl(cx, 8, cz, 3, 36, {}); P.camBox(cx, 8.2, cz, 40, 1.6, 40); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3, g = new T.RoundedBoxGeometry(26, 3, 4, 2, 1); g.translate(13, 0, 0); this.put(g, M.black, { x: cx, y: 9, z: cz, yaw: a }); const w = new T.SphereGeometry(2.8, 16, 12); this.put(w, M.black, { x: cx + Math.cos(a) * 25, y: 2.8, z: cz - Math.sin(a) * 25 }); P.cyl(cx + Math.cos(a) * 25, 0, cz - Math.sin(a) * 25, 2.6, 6, { cam: false, mat: 'plastic' }); }
    const books = [[99, 49, -72, 17, 6.5, 23, .05, '#a5483f'], [115, 49, -74, 16, 6.5, 22, -.04, '#3e6a5e'], [115, 55.5, -75, 15, 6.5, 21, .06, '#c8953c'], [127, 49, -77, 12, 13, 20, 0, '#5a4a7c'], [127, 62, -81.2, 13, 6.5, 22, 0, '#3f5f93']]; for (const b of books) this.book(...b);
  }
  paperStack(x, y, z, w, h, d, yaw, title, i = 0) {
    const g = new T.BoxGeometry(w, h, d, 1, 1, 1), n = Math.max(2, Math.round(h * 5)); const side = this.sideTex ??= canvasTex(128, 256, (c, W, H) => { const R = rng(9); for (let k = 0; k < H; k++) { const v = 196 + R() * 52; c.fillStyle = `rgb(${v},${v - 5},${v - 16})`; c.fillRect(0, k, W, 1); } }, { repeat: true });
    const u = g.attributes.uv, nn = g.attributes.normal; for (let k = 0; k < u.count; k++) if (Math.abs(nn.getY(k)) < .5) u.setXY(k, u.getX(k), u.getY(k) * h / 12);
    const top = canvasTex(384, 540, (c, W, H) => { c.fillStyle = '#f2ede1'; c.fillRect(0, 0, W, H); c.fillStyle = '#2b2a2e'; c.textAlign = 'center'; if (title) { c.font = `700 34px ${font}`; const L = title.split('\n'); L.forEach((t, k) => c.fillText(t, W / 2, 150 + k * 48)); c.font = `400 18px ${font}`; c.fillText(this.txt.author, W / 2, 400); } else { c.fillStyle = 'rgba(40,40,50,.55)'; const R = rng(i + 3); for (let k = 0; k < 22; k++) c.fillRect(40, 50 + k * 20, 300 * (k % 6 === 5 ? .5 : .92 + R() * .08), 5); c.fillStyle = 'rgba(214,60,50,.85)'; c.font = `700 44px ${font}`; c.save(); c.translate(250, 210); c.rotate(-.2); c.fillText(this.txt.redo, 0, 0); c.restore(); c.strokeStyle = 'rgba(214,60,50,.8)'; c.lineWidth = 5; c.beginPath(); c.ellipse(180, 330, 130, 34, -.04, 0, 7); c.stroke(); } });
    const sm = this.sideMat ??= new T.MeshStandardMaterial({ map: side, roughness: .92 }), tm = new T.MeshStandardMaterial({ map: top, roughness: .9 }); const m = new T.Mesh(g, [sm, sm, tm, sm, sm, sm]); m.position.set(x, y + h / 2, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; this.scene.add(m); this.phys.box(x, y, z, w, h, d, { yaw, mat: 'paper' });
  }
  book(x, y, z, w, h, d, yaw, col) { const g = []; const c = new T.RoundedBoxGeometry(w, h, d, 2, .5); g.push(tint(c, col)); const p = new T.BoxGeometry(w - .8, h - 1.4, d + .1); p.translate(.6, 0, 0); g.push(tint(p, '#e9e2d2')); this.put(merge(g), this.M.vc, { x, y: y + h / 2, z, yaw }); this.phys.box(x, y, z, w, h, d, { yaw, mat: 'paper' }); }
  drawScreen() {
    const c = this.screenC.getContext('2d'), w = 768, h = 480, done = this.progress >= 100; c.fillStyle = done ? '#12352c' : '#141a28'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, 0, w, 40); ['#ff6b5e', '#ffc04a', '#5fd068'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(26 + i * 26, 20, 8, 0, 7); c.fill(); }); c.textAlign = 'left'; c.font = '20px Menlo, monospace'; c.fillStyle = '#7ea2d8'; c.fillText('$ python train.py --final --really-final', 40, 90); c.fillStyle = '#d8e3f5'; c.fillText(`epoch 300/300`, 40, 126); c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(40, 210, 688, 54, 12); c.fill(); c.fillStyle = done ? '#66e39b' : '#ffb65c'; c.beginPath(); c.roundRect(46, 216, 676 * this.progress / 100, 42, 8); c.fill(); c.font = `700 62px ${font}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(this.progress + '%', w / 2, 346); c.font = `500 28px ${font}`; c.fillStyle = done ? '#a8f5c8' : '#aab8d2'; c.fillText(done ? this.txt.screenDone : this.txt.screenWait, w / 2, 402); this.screenTex.needsUpdate = true;
  }

  floorThings() {
    const M = this.M, P = this.phys, R = rng(63);
    // rug: layered tufts with a moon-phase pattern, parts under the hamster
    const n = [8, 12, 18][this.q], g = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(150, 96, 60, 38).rotateX(-Math.PI / 2); g.setAttribute('position', pl.attributes.position); g.setAttribute('normal', pl.attributes.normal); g.setAttribute('uv', pl.attributes.uv); g.setIndex(pl.index); g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(n).map((_, i) => i / (n - 1)), 1)); g.instanceCount = n;
    const U = this.rugU = { tFur: { value: furTex() }, uHam: { value: v3(0, -99, 0) } }, m = new T.MeshStandardMaterial({ roughness: .97, transparent: true, envMapIntensity: .7 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; uniform vec3 uHam; varying float vS; varying vec2 vP;').replace('#include <begin_vertex>', `vec3 transformed = position; vS = aS; vP = position.xz; vec2 d = position.xz + vec2(-25., 0.) - uHam.xz; float k = exp(-dot(d, d) * .05) * smoothstep(6., 0., uHam.y); transformed.y += .1 + aS * 1.5 * (1. - k * .72); transformed.xz += d * k * aS * .16 + vec2(sin(position.x * .3) , cos(position.z * .26)) * .22 * aS;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFur; uniform vec3 uA, uB, uC, uD; varying float vS; varying vec2 vP;').replace('#include <color_fragment>', `vec4 t = texture2D(tFur, vP * .115); float a = vS < .01 ? 1. : smoothstep(vS - .1, vS + .16, t.r); if (a < .05) discard; diffuseColor.a = a; vec2 q = vP + (t.ba - .5).x * 1.6; vec2 e = vec2(75., 48.) - abs(q); float b = min(e.x, e.y); vec3 c = uA;
        c = mix(c, uB, smoothstep(.5, 0., abs(b - 5.) - 1.1)); c = mix(c, uC, smoothstep(.4, 0., abs(b - 8.6) - .5)); for (int i = 0; i < 5; i++) { float x = (float(i) - 2.) * 25.; vec2 p = q - vec2(x, 0.); float ph = (float(i) - 2.) * 4.4; float d = length(p) - 8.; float cut = length(p - vec2(sign(ph) * (15. - abs(ph) * 1.0) , 0.)) - 9.; float mo = i == 2 ? d : max(d, -cut); c = mix(c, uD, smoothstep(.5, -.3, mo)); } diffuseColor.rgb = c * (.42 + .75 * vS) * (.8 + .4 * t.g);`); };
    Object.assign(U, { uA: { value: lin('#0e2f31') }, uB: { value: lin('#9e8a69') }, uC: { value: lin('#6b301a') }, uD: { value: lin('#b39a6e') } }); const rug = new T.Mesh(g, m); rug.position.set(-25, 0, 0); rug.receiveShadow = true; rug.frustumCulled = false; rug.renderOrder = 1; this.scene.add(rug); P.box(-25, 0, 0, 150, 1.3, 96, { mat: 'rug', cam: false });
    this.slipper(70, 0, 32, .18, 1); this.slipper(96, 0, 40, -.5, -1);
    // parcel with a chewed doorway
    const bx = -118, bz = 104, bw = 44, bh = 27, bd = 34, th = .7; for (const [x, z, w, d] of [[-bw / 2, 0, th, bd], [0, -bd / 2, bw, th], [0, bd / 2, bw, th]]) this.box(bx + x, 0, bz + z, w, bh, d, M.card, { r: .2, uv: 40, foot: 'cardboard' }); this.box(bx + bw / 2, 0, bz - 12, th, bh, 10, M.card, { r: .2, foot: 'cardboard' }); this.box(bx + bw / 2, 0, bz + 12, th, bh, 10, M.card, { r: .2, foot: 'cardboard' }); this.box(bx + bw / 2, 12.5, bz, th, bh - 12.5, 14, M.card, { r: .2, solid: false }); P.box(bx, bh, bz, bw, .8, bd, { mat: 'cardboard' });
    this.box(bx, bh, bz - bd / 4, bw, .7, bd / 2, M.card, { r: .2, solid: false }); this.box(bx, bh + .1, bz + bd / 4, bw, .7, bd / 2, M.card, { r: .2, solid: false }); const lab = canvasTex(360, 220, (c, w, h) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = `700 34px ${font}`; c.fillText(this.txt.parcel[0], 24, 56); c.font = `500 25px ${font}`; c.fillText(this.txt.parcel[1], 24, 104); c.fillText(this.txt.parcel[2], 24, 142); for (let i = 0; i < 60; i++) { c.fillRect(24 + i * 5, 164, R() < .5 ? 2 : 4, 38); } }); const lm = this.mesh(new T.PlaneGeometry(17, 10.4).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: lab, roughness: .7 }), bx + 6, bh + .95, bz + 4); lm.rotation.y = .2; lm.castShadow = false;
    // bookshelf
    const sx = -166, sz = 58; for (const y of [0, 6, 42, 78, 114]) this.box(sx, y, sz - 0, 26, y ? 2.4 : 6, 74, M.oak, {}); for (const z of [sz - 38, sz + 38]) this.box(sx, 0, z, 26, 150, 2.4, M.oak, {}); const cols = ['#8d3b36', '#2f5a63', '#c18a3b', '#4b4770', '#7a8a62', '#c9bfa8', '#30384f', '#a65f3c']; for (const y of [44.4, 80.4, 116.4]) { let z = sz - 35; while (z < sz + 30) { const w = 2.4 + R() * 4.2, h = 20 + R() * 10; if (R() < .1) { z += 6; continue; } this.put(tint(new T.RoundedBoxGeometry(18 + R() * 3, h, w - .2, 1, .3), cols[(R() * 8) | 0]), M.vc, { x: sx, y: y + h / 2, z: z + w / 2 }); z += w; } P.box(sx, y, sz, 20, 28, 70, {}); }
    let z = sz - 35; while (z < sz - 8) { const w = 3 + R() * 4, h = 22 + R() * 8; this.put(tint(new T.RoundedBoxGeometry(19, h, w - .2, 1, .3), cols[(R() * 8) | 0]), M.vc, { x: sx, y: 8.4 + h / 2, z: z + w / 2 }); z += w; } P.box(sx, 8.4, sz - 21.5, 20, 28, 28, {}); this.box(-148, 0, sz + 22, 12, 4.4, 20, M.paper, { foot: 'paper' });
    // mushroom night light
    const mx = -10, mz = -134; this.put(new T.CylinderGeometry(4.6, 6, 2, 30), M.pine, { x: mx, y: 1, z: mz }); this.put(new T.LatheGeometry([[0, 0], [2.7, 0], [2.2, 5], [2.6, 10], [0, 10]].map(([a, b]) => new T.Vector2(a, b)), 28), new T.MeshStandardMaterial({ color: '#f5e6cc', emissive: '#ff9e4a', emissiveIntensity: .9, roughness: .6 }), { x: mx, y: 2, z: mz, cast: false }); const cap = new T.LatheGeometry([[0, 7.4], [3, 6.9], [6.4, 4.6], [8.4, 1.2], [8.6, 0], [7.6, -.5], [2.4, .4]].map(([a, b]) => new T.Vector2(a, b)), 40); this.cap = this.mesh(cap, new T.MeshStandardMaterial({ color: '#d9684a', emissive: '#ff6a2a', emissiveIntensity: .85, roughness: .5 }), mx, 11.4, mz); this.cap.castShadow = false; P.cyl(mx, 0, mz, 7, 18, { mat: 'plastic' });
    // socks, cable, snack bag
    const sock = (x, zz, yaw, c) => { const c1 = new T.CatmullRomCurve3([v3(-9, 1.7, 0), v3(-2, 2.1, .4), v3(4, 1.9, 0), v3(6.4, 1.8, 3), v3(6, 1.6, 8)]), g1 = new T.TubeGeometry(c1, 26, 2.4, 14), pp = g1.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, Math.max(.1, pp.getY(i) * .75)); g1.computeVertexNormals(); this.put(tint(g1, c), M.vcSoft, { x, z: zz, yaw }); P.box(x + 1, 0, zz + 1, 17, 3, 8, { yaw, mat: 'cloth', cam: false }); }; sock(18, 52, .5, '#d9d2c4'); sock(46, 92, 2.2, '#c25a46');
    const cab = new T.TubeGeometry(new T.CatmullRomCurve3([v3(62, .5, -146), v3(40, .5, -120), v3(48, .5, -84), v3(24, .5, -66), v3(34, .5, -58), v3(44, .5, -68)]), 80, .42, 7); this.put(cab, M.white, {});
    const bag = new T.SphereGeometry(1, 26, 18), bp = bag.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), zz = bp.getZ(i), e = Math.pow(1 - Math.pow(Math.abs(x), 5), .6); bp.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), .6) * 12, y * 5 * e + Math.sin(x * 9) * .2, Math.sign(zz) * Math.pow(Math.abs(zz), .6) * 8.5); } bag.computeVertexNormals(); const bagT = canvasTex(256, 256, (c) => { c.fillStyle = '#3f9a52'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f6e27a'; c.font = `400 48px ${font}`; c.textAlign = 'center'; for (const x of [64, 192]) c.fillText(this.txt.snack, x, 100); c.fillStyle = '#fff'; c.font = `500 20px ${font}`; for (const x of [64, 192]) c.fillText(this.txt.snackSub, x, 140); }); this.put(bag, new T.MeshStandardMaterial({ map: bagT, roughness: .26, metalness: .25 }), { x: -64, y: 4.6, z: 84, yaw: .4 }); P.box(-64, 0, 84, 22, 8.6, 15, { yaw: .4, mat: 'plastic' });
    // rolling ball
    const ball = this.ball = { m: this.mesh(new T.SphereGeometry(2, 28, 20), new T.MeshStandardMaterial({ color: '#f0a64a', roughness: .5 }), -40, 3.3, -30), v: v3(), r: 2 }; const stripe = this.mesh(new T.TorusGeometry(2, .06, 6, 40), M.black, 0, 0, 0, ball.m); stripe.castShadow = false;
    // corn plush, the hamster's friend
    const cp = this.corn = new T.Group(), ker = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { const v = j / 8, y = v * 7, q = 2.5 * Math.sqrt(1 - Math.pow(Math.abs(v * 1.7 - .72), 2.6) * .8), k = new T.SphereGeometry(.76, 8, 6); k.translate(Math.cos((i + j * .5) / 12 * TAU) * q, y, Math.sin((i + j * .5) / 12 * TAU) * q); ker.push(tint(k, (i + j) % 5 ? '#f3c64a' : '#f9dc7c')); } const co = new T.SphereGeometry(2.4, 18, 14); co.scale(1, 1.6, 1); co.translate(0, 3.3, 0); ker.push(tint(co, '#eab93c')); for (let i = 0; i < 4; i++) { const l = new T.SphereGeometry(1, 14, 10); l.scale(1.7, 3.1, .3); l.translate(0, 1.2, 2.5); l.rotateX(.18); l.rotateY(i / 4 * TAU + .78); ker.push(tint(l, i % 2 ? '#6da04a' : '#86b85c')); } for (const s of [1, -1]) { const e = new T.SphereGeometry(.34, 10, 8); e.translate(s * 1, 5.2, 2.95); ker.push(tint(e, '#2a1c16')); const b = new T.SphereGeometry(.46, 8, 6); b.scale(1, .6, .4); b.translate(s * 1.6, 4.5, 2.8); ker.push(tint(b, '#f08f6a')); } const mo = new T.TorusGeometry(.4, .09, 5, 12, Math.PI); mo.rotateZ(Math.PI); mo.translate(0, 4.75, 3.2); ker.push(tint(mo, '#2a1c16')); this.mesh(merge(ker), M.vcSoft, 0, 0, 0, cp); cp.scale.setScalar(.62); this.scene.add(cp);
  }
  slipper(x, y, z, yaw, side) {
    const shp = new T.Shape(); shp.moveTo(-3.6, -12.5); shp.bezierCurveTo(-4.6, -6, -4.4, 1, -5, 6); shp.bezierCurveTo(-5.4, 12, -2, 14, .6, 13.8); shp.bezierCurveTo(4.6, 13.4, 5.4, 9, 4.8, 4); shp.bezierCurveTo(4.2, -2, 4, -7, 3.8, -11.5); shp.bezierCurveTo(2.6, -14.4, -2.6, -14.4, -3.6, -12.5);
    const sole = new T.ExtrudeGeometry(shp, { depth: 1.7, bevelEnabled: true, bevelSize: .4, bevelThickness: .35, bevelSegments: 3, curveSegments: 22 }); sole.rotateX(Math.PI / 2); sole.scale(side * 1.22, 1, -1.12); if (side > 0) { const ix = sole.index?.array; if (ix) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } sole.computeVertexNormals(); sole.translate(0, 2.2, 0); const S = this.solM ??= new T.MeshStandardMaterial({ color: '#e9e7df', roughness: .62, side: T.DoubleSide }), B = this.strM ??= new T.MeshStandardMaterial({ color: '#2f6fc0', roughness: .46, side: T.DoubleSide }); this.put(sole.toNonIndexed ? sole : sole, S, { x, y, z, yaw });
    const W = 6.6, st = new T.PlaneGeometry(1, 1, 26, 10), p = st.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, a = Math.PI * u; p.setXYZ(i, -Math.cos(a) * W, 1.6 + Math.pow(Math.sin(a), .72) * lerp(7.4, 6.4, v), lerp(1.6, 9.4 + Math.sin(a) * 2.2, v)); } st.computeVertexNormals(); this.put(st, B, { x, y, z, yaw }); const e1 = []; for (const v of [0, 1]) { const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; pts.push(v3(-Math.cos(a) * W, 1.6 + Math.pow(Math.sin(a), .72) * lerp(7.4, 6.4, v), lerp(1.6, 9.4 + Math.sin(a) * 2.2, v))); } e1.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, .34, 7)); } this.put(merge(e1), B, { x, y, z, yaw });
    const P = this.phys; P.box(x, y, z, 12, 2.4, 30, { yaw, mat: 'plastic', cam: false }); const c = Math.cos(yaw), s = Math.sin(yaw); for (const k of [-6.4, 6.4]) P.box(x + c * k + s * 6, y, z - s * k + c * 6, 1, 6.5, 8, { yaw, mat: 'plastic', cam: false }); P.box(x + s * 6, y + 8.8, z + c * 6, 9, .8, 8, { yaw, mat: 'plastic', cam: false });
  }
  robot() {
    const g = this.bot = new T.Group(), M = this.M, L = (p) => new T.LatheGeometry(p.map(([a, b]) => new T.Vector2(a, b)), 64); const wm = new T.MeshPhysicalMaterial({ color: '#e6e5e2', roughness: .3, clearcoat: .7 }); this.mesh(L([[0, 1], [16, 1], [17, 2], [17, 7.4], [16.2, 8.6], [15, 9], [0, 9]]), wm, 0, 0, 0, g); this.mesh(L([[17.05, 2.4], [17.5, 2.8], [17.5, 6.6], [17.05, 7]]), M.black, 0, 0, 0, g); this.mesh(L([[0, 0], [3.8, 0], [3.8, 1.7], [3.3, 2.2], [0, 2.2]]), M.black, 0, 9, 6.6, g);
    this.botLed = new T.MeshBasicMaterial({ color: new T.Color(.25, 1.3, 1.6) }); const ring = this.mesh(new T.TorusGeometry(2.5, .22, 8, 36).rotateX(Math.PI / 2), this.botLed, 0, 9.05, -7, g); ring.castShadow = false; this.mesh(new T.CylinderGeometry(2, 2.1, .5, 30), wm, 0, 9.1, -7, g); const br = []; for (let i = 0; i < 3; i++) { const b = new T.BoxGeometry(6, .15, .5); b.translate(3, 0, 0); b.rotateY(i / 3 * TAU); br.push(b); } this.brush = this.mesh(merge(br), M.dark, 11.5, .5, 12, g); g.position.copy(SPOT.robot); this.scene.add(g);
    this.botSolid = this.phys.cyl(SPOT.robot.x, 0, SPOT.robot.z, 17, 9, { mat: 'plastic', cam: false, bot: true }); this.botPath = [[-152, -8], [-108, 40], [-60, 56], [0, 30], [22, 6], [14, -58], [-26, -30], [-80, -52], [-120, -34], [-152, -8]].map(([x, z]) => v3(x, 0, z)); this.botCurve = new T.CatmullRomCurve3(this.botPath.slice(0, -1), true, 'catmullrom', .5); this.botT = 0; this.botOn = false; this.botV = 0;
    this.box(-174, 0, -8, 8, 14, 18, M.black, { uv: 0, r: 1.4 });
  }
  starGeo(r, th) { const s = new T.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? r * .52 : r, x = Math.cos(a) * q, y = Math.sin(a) * q; i ? s.lineTo(x, y) : s.moveTo(x, y); } const g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: r * .13, bevelThickness: th * .5, bevelSegments: 3 }); g.translate(0, 0, -th / 2); return g; }
  stars() {
    this.starMat = new T.MeshStandardMaterial({ color: '#dcffd0', emissive: '#9dff9a', emissiveIntensity: 1.7, roughness: .5 }); const g = this.starGeo(1.75, .45); this.starMesh = [SPOT.star1, SPOT.star2, SPOT.slipper, SPOT.under, SPOT.desk, SPOT.robot, SPOT.fall].map((p, i) => { const m = new T.Mesh(g, this.starMat); m.position.copy(p); m.rotation.set(-Math.PI / 2 + .3, 0, i * 1.7); m.visible = false; m.home = p.clone(); this.scene.add(m); return m; });
    // ceiling constellation
    const R = rng(12), cg = this.starGeo(3.1, .3).rotateX(Math.PI / 2); this.cm = new T.MeshBasicMaterial({ color: new T.Color(.5, .95, .55) }); const bg = new T.InstancedMesh(cg, this.cm, 26), m4 = new T.Matrix4(); for (let i = 0; i < 26; i++) { m4.makeRotationY(R() * 6).scale(v3(1, 1, 1).multiplyScalar(.45 + R() * .4)); let sx, sz; do { sx = lerp(-150, 170, R()); sz = lerp(-120, 140, R()); } while (Math.hypot(sx - 90, (sz - 66) * 1.1) < 56); m4.setPosition(sx, 236.6, sz); bg.setMatrixAt(i, m4); } this.scene.add(bg);
    const C = [[-24, 10], [-32, -14], [-16, -24], [16, -24], [32, -14], [24, 10], [0, 24]]; this.cmH = new T.MeshBasicMaterial({ color: new T.Color(1.4, 2.6, 1.5) }); this.ceilStars = C.map(([x, z], i) => { const m = new T.Mesh(cg, this.cmH); m.position.set(90 + x * 1.15, 236.4, 70 + z * 1.15); m.scale.setScalar(1.3); m.visible = false; this.scene.add(m); return m; });
    // seven stars joined into a hamster's face: ears, cheeks, eyes and nose are drawn between them
    const V = (x, z) => v3(90 + x * 1.15, 236, 70 + z * 1.15), arc = (cx, cz, r, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const q = lerp(a, b, i / n); return V(cx + Math.cos(q) * r, cz + Math.sin(q) * r); }), tube = (p, seg) => new T.TubeGeometry(new T.CatmullRomCurve3(p), seg, .26, 5), parts = [];
    parts.push(tube([V(-24, 10), V(-31, 0), V(-32, -14)], 16), tube([V(24, 10), V(31, 0), V(32, -14)], 16), tube([V(-24, 10), V(-14, 20), V(0, 24), V(14, 20), V(24, 10)], 30), tube([V(-16, -24), V(0, -21), V(16, -24)], 16));
    for (const s of [-1, 1]) { parts.push(tube([V(s * 32, -14), V(s * 37, -26), V(s * 27, -34), V(s * 16, -24)], 22), tube(arc(s * 12, -3, 2.3, 0, TAU), 20), tube([V(0, 8.5), V(s * 2.6, 11), V(s * 5.4, 9.4)], 10), tube([V(s * 25, 3), V(s * 38, 1)], 4), tube([V(s * 24, 7), V(s * 37, 9)], 4)); }
    parts.push(tube([V(-2, 5), V(2, 5), V(0, 7.8), V(-2, 5)], 12)); this.ceilLine = new T.Mesh(merge(parts.map((g) => tint(g, '#fff'))), new T.MeshBasicMaterial({ color: new T.Color(.55, 1.15, .68), transparent: true, opacity: 0 })); this.scene.add(this.ceilLine);
  }

  /** 0 is deep night, 1 is a bright afternoon. */
  setDay(k) {
    if (Math.abs(k - this.day) < .002) return; this.day = k; const L = this.L; L.moon.color.set('#a4cfff').lerp(lin('#fff0d4'), k); L.moon.intensity = lerp(2.7, 5.1, k); L.hemi.color.set('#93b5e4').lerp(lin('#dfeaf6'), k); L.hemi.groundColor.set('#876450').lerp(lin('#b59a7c'), k); L.hemi.intensity = lerp(1.24, 2.5, k); L.lamp.intensity = lerp(5200, 700, k); L.screen.intensity = lerp(2600, 500, k);
    this.scene.fog.color.set('#687698').lerp(lin('#edf3ed'), k); this.noon.visible = k > .01; this.noon.material.opacity = k; this.beam.uniforms.uK.value = lerp(1, 1.7, k); this.cm.color.setRGB(.5, .95, .55).multiplyScalar(1 - k * .75); this.fairy.material.color.setRGB(5.2, 2.9, 1.15).multiplyScalar(lerp(1, .35, k));
  }
  setDoor(open) { this.doorTarget = open ? 1 : 0; }
  update(dt, ham, clock) {
    this.time += dt; const t = this.time; for (const m of this.fade) m.opacity = this.roofMat.opacity; if (this.lone.visible) this.lone.material.uniforms.uT.value = t; this.beam.uniforms.uT.value = this.dust.uniforms.uT.value = t; this.bedding.U.uHam.value.set(ham.x, ham.y, ham.z, 4.6); this.rugU.uHam.value.set(ham.x, ham.y - 1.3, ham.z); if (this.bedding.dirty) this.bedding.sync();
    this.doorOpen = lerp(this.doorOpen, this.doorTarget, 1 - Math.exp(-dt * 3)); this.door.position.y = 32 + this.doorOpen * 15.6; this.doorSolid.on = this.doorOpen < .6;
    this.wheelA += this.wheelV * dt; this.wheel.rotation.z = this.wheelA; const br = Math.sin(t * 1.25) * .5 + .5; this.duvet.scale.y = 1 + (br * .012 + this.humanUp * .05); this.duvet.position.y = -(this.duvet.scale.y - 1) * 41; this.hair.position.y = 53 + br * .4 + this.humanUp * 7;
    const a = clock / 720 * TAU; this.clockH.rotation.z = -a; this.clockM.rotation.z = -(clock % 60) / 60 * TAU; this.lampShade.material.emissiveIntensity = this.L.human.intensity / 26000 * 1.8; this.starMat.emissiveIntensity = 1.5 + Math.sin(t * 2.2) * .35;
    for (const s of this.starMesh) if (s.visible && !s.fixed) s.rotation.z += dt * .4;
    // robot
    this.botV = lerp(this.botV, this.botOn ? 1 : 0, 1 - Math.exp(-dt * 1.6)); const s = this.botSolid, px = s.x, pz = s.z; if (this.botV > .01) { const L = this.botCurve.getLength(); this.botT = (this.botT + dt * 24 * this.botV / L); if (this.botT >= 1) { this.botT = 0; this.botLap = true; if (!this.botKeep) this.botOn = false; } const p = this.botCurve.getPointAt(this.botT % 1), d = this.botCurve.getTangentAt(this.botT % 1); this.bot.position.set(p.x, Math.abs(Math.sin(t * 30)) * .05 + (Math.abs(p.x + 25) < 80 && Math.abs(p.z) < 52 ? 1.1 : 0), p.z); this.bot.rotation.y = Math.atan2(d.x, d.z); s.x = p.x; s.z = p.z; s.y1 = 9 + this.bot.position.y; this.brush.rotation.y += dt * 16; } this.botDelta = [s.x - px, s.z - pz]; const lk = this.botOn ? 1.6 : .5 + .5 * Math.sin(t * 2); this.botLed.color.setRGB(this.botOn ? .4 : .2 * lk, (this.botOn ? 2.2 : 1.1) * lk, (this.botOn ? 1 : 1.5) * lk);
    // ball
    const b = this.ball, p = b.m.position; if (b.v.lengthSq() > .01) { const g = this.phys.ground(p.x, p.z, p.y - b.r, 1.2); p.addScaledVector(b.v, dt); const o = { x: p.x, z: p.z }; const h = this.phys.resolve(p, b.r, p.y - b.r, 4, 1.4); if (h) { const nx = p.x - o.x, nz = p.z - o.z, l = Math.hypot(nx, nz) || 1, q = (b.v.x * nx + b.v.z * nz) / l; if (q < 0) { b.v.x -= 1.7 * q * nx / l; b.v.z -= 1.7 * q * nz / l; } } p.y = lerp(p.y, g.y + b.r, 1 - Math.exp(-dt * 12)); b.m.rotation.x += b.v.z * dt / b.r; b.m.rotation.z -= b.v.x * dt / b.r; b.v.multiplyScalar(Math.exp(-dt * (g.mat === 'rug' ? 1.6 : .6))); }
    const garden = smooth(-86, -160, ham.z);
    this.scene.fog.near = lerp(94, 54, garden);
    this.scene.fog.far = lerp(360, 244, garden);
    this.followShadow(ham); this.L.fill.position.set(ham.x - 8, ham.y + 26, ham.z + 14);
  }
}
