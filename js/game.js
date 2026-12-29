// Rules of the night: movement, cheeks, noise, seven chapters, collecting, photo mode.
import { T, v3, clamp, lerp, damp, smooth, rng, merge, tint, TAU, wrapAngle, lin } from './gfx.js';
import { SPOT, CAGE } from './world.js';
import { FIRE, GATE, groundY } from './camp.js';
import { unlock, WHEEL_GOAL } from './achievements.js';
import { movementYaw } from './input.js';
import { poses } from './outfit.js';
import { resumeChapter } from './journey.js';
import { Trail } from './trail.js';
import { Auto } from './auto.js';
import { Film } from './film.js';
import { Decor } from './decor.js';
import { FINDS, NOTES, t, nightText, stepText, starText, endText, findText, noteText } from './i18n.js';

const CAP = 7;
const NIGHTS = [
  [['drink', 1, SPOT.water], ['eat', 1, SPOT.bowl], ['stuff', 6, SPOT.bowl], ['stash', 6, SPOT.nest], ['star1', 1, SPOT.star1], ['home', 1, SPOT.nest], ['sleep', 1, SPOT.nest]],
  [['wheel', 60, SPOT.wheel], ['sand', 1, SPOT.sand], ['star2', 1, SPOT.star2], ['home', 1, SPOT.nest], ['sleep', 1, SPOT.nest]],
  [['exit', 1, v3(26, 0, -110)], ['rug', 1, v3(-10, 1, -30)], ['star3', 1, SPOT.slipper], ['home', 1, SPOT.nest], ['sleep', 1, SPOT.nest]],
  [['under', 1, v3(70, 0, 92)], ['corn', 1, SPOT.corn], ['star4', 1, SPOT.under], ['home4', 2, SPOT.nest], ['sleep', 1, SPOT.nest]],
  [['climb', 1, v3(112, 49, -56)], ['desk', 1, v3(120, 75, -98)], ['enter', 1, null], ['star5', 1, SPOT.desk], ['home', 1, SPOT.nest], ['sleep', 1, SPOT.nest]],
  [['robot', 1, null], ['ride', 1, null], ['star6', 1, null], ['home', 1, SPOT.nest], ['sleep', 1, SPOT.nest]],
  [['star7', 1, SPOT.fall], ['home7', 1, SPOT.nest], ['all', 7, SPOT.nest], ['bed', 1, v3(20, 43, 108)], ['give', 1, SPOT.pillow]],
];
const FIND_AT = { coin: [58, .2, 128], usb: [162, 75.2, -104], cap: [-60, .2, 62], button: [124, .2, 118], band: [22, .2, -92], sticky: [92, 75.1, -98], eraser: [-140, .2, 24], pearl: [88, 75.6, -100], clip: [106, 26.2, -31], earbud: [-148, 4.7, 84], marble: [-118, .8, 104], receipt: [150, .2, -72] };
const CEN = v3((CAGE.x0 + CAGE.x1) / 2, 0, (CAGE.z0 + CAGE.z1) / 2);
const inCage = (p) => p.x > CAGE.x0 && p.x < CAGE.x1 && p.z < CAGE.z1 && p.y > 8;
const inNest = (p) => Math.abs(p.x + 100) < 14.5 && p.z < -117.5 && p.z > -142 && p.y > 15 && p.y < 34;

export { fresh, load } from './progress.js';

export class Game {
  constructor({ scene, camera, world, ham, sound, ui, post, save, quality, slot }) {
    Object.assign(this, { scene, camera, world, ham, sound, ui, post, S: save, quality, slot }); this.P = world.phys; this.mode = 'title'; this.pos = SPOT.bowl.clone().add(v3(9, 2, 4)); this.vel = v3(); this.face = 0; this.grounded = true; this.mat = 'bedding';
    this.cheek = []; this.carry = null; this.stam = 1; this.noise = 0; this.human = 'sleep'; this.humanT = 0; this.clock = 23 * 60; this.act = null; this.actT = 0; this.actKey = null; this.footD = 0; this.idleT = 0; this.air = 0; this.fallFrom = 0; this.cute = 0; this.bump = 0; this.digSnd = 0;
    this.cam = { yaw: -.4, pit: .3, dist: 36, cur: 36, tgt: this.pos.clone(), pos: v3(), man: 0 }; this.input = { x: 0, y: 0, run: false, keys: new Set(), look: [0, 0] }; this.photo = { on: false, look: 0, blur: 1, pose: 0, fov: 34 };
    this.wh = { on: false, th: 0, loop: false }; this.ride = 0; this.fx = []; this.makeItems(); this.makeFinds(); this.makeFx(); this.life = null; this.steer = null; this.auto = new Auto(this); this.trail = new Trail(this); this.film = ui.film = new Film(this, ui); this.decor = new Decor(world); this.decor.apply(save.room); this.restore();
  }
  save(event) {
    if (this.film?.solo || this.mode === 'title' || this.slot.sealed) return true;
    this.life?.keep();
    const earned = unlock(this.S, event);
    const saved = this.slot.write(this.S);
    this.ui.saves?.notify();
    for (const b of earned) this.ui.award(b);
    return saved;
  }
  get byFire() { return Math.hypot(this.pos.x - FIRE.x, this.pos.z - FIRE.z) < 12 && Math.abs(this.pos.y - FIRE.y) < 7; }

  /* ─── things on the ground ─── */
  makeItems() {
    const G = (f) => f(), seed = G(() => { const g = new T.SphereGeometry(1, 12, 10); g.scale(.36, .24, .72); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * (1 - .35 * p.getZ(i))); const s = Math.abs(Math.sin(p.getX(i) * 15)) > .62 ? .8 : .09; c.set([s, s * .95, s * .86], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; });
    const el = (x, y, z, c) => { const g = new T.SphereGeometry(1, 12, 9); g.scale(x, y, z); return tint(g, c); };
    const kernel = G(() => { const g = el(.46, .34, .5, '#f0b632'), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - .45 * p.getZ(i))); g.computeVertexNormals(); return g; }), pellet = tint(new T.CapsuleGeometry(.36, .7, 4, 12).rotateX(Math.PI / 2), '#a87d4e');
    this.kinds = [seed, el(.42, .13, .62, '#e6dcb8'), kernel, el(.2, .18, .52, '#d8b779'), el(.42, .42, .42, '#7fae52'), pellet]; const r = rng(17), I = this.items = [], b = SPOT.bowl, by = this.world.bowlY;
    for (let i = 0; i < 44; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 4.4; I.push({ k: r() * 6 | 0, p: v3(b.x + Math.cos(a) * q, by + 1.35 + r() * 1.3 * (1 - q / 6), b.z + Math.sin(a) * q), bowl: true }); }
    for (let i = 0; i < 30; i++) { const x = lerp(-150, -40, r()), z = lerp(-136, -84, r()); if (Math.hypot(x - b.x, z - b.z) < 9 || inNest(v3(x, 25, z)) || (Math.abs(x + 56) < 17 && Math.abs(z + 94) < 13)) continue; I.push({ k: r() * 6 | 0, p: v3(x, this.world.bedding.at(x, z) + .5, z), bed: true }); }
    for (const [x, y, z, n] of [[-20, 1.6, -20, 3], [-70, 1.6, 20, 4], [30, .4, -4, 3], [90, .4, 60, 3], [150, .4, 100, 4], [-100, .8, 110, 6], [-128, .8, 98, 4], [150, 75.4, -132, 5], [76, 75.4, -112, 3], [-164, 8.8, 74, 5], [70, 13.4, -30, 2], [124, 33, -34, 3], [60, 43, 80, 3], [-130, .4, 130, 3]]) for (let i = 0; i < n; i++) I.push({ k: r() * 6 | 0, p: v3(x + (r() - .5) * 9, y, z + (r() - .5) * 9) });
    for (const it of I) { it.q = new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * .6, r() * TAU, (r() - .5) * .6)); it.s = .9 + r() * .3; it.on = true; }
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); this.im = this.kinds.map((g, k) => { const n = I.filter((i) => i.k === k).length + 2, q = new T.InstancedMesh(g, m, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; this.scene.add(q); return q; });
    this.pile = this.kinds.map((g) => { const q = new T.InstancedMesh(g, m, 46); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.count = 0; this.scene.add(q); return q; }); this.heldM = this.kinds.map((g) => { const q = new T.Mesh(g, m); q.visible = false; q.castShadow = true; this.ham.held.add(q); return q; }); this.syncItems();
  }
  syncItems() { const n = this.kinds.map(() => 0), M = new T.Matrix4(); for (const i of this.items) { if (!i.on) continue; if (i.bed) i.p.y = this.world.bedding.at(i.p.x, i.p.z) + .45; M.compose(i.p, i.q, v3(i.s, i.s, i.s)); this.im[i.k].setMatrixAt(n[i.k]++, M); } this.im.forEach((q, k) => { q.count = n[k]; q.instanceMatrix.needsUpdate = true; }); }
  syncPile() { const N = Math.min(this.S.seeds, 230), n = this.kinds.map(() => 0), r = rng(5), M = new T.Matrix4(), Q = new T.Quaternion(); for (let i = 0; i < N; i++) { const k = i % 6; if (n[k] >= 46) continue; const a = r() * TAU, layer = Math.floor(i / 42), q = Math.sqrt(r()) * (5.6 - layer * .75), x = -108 + Math.cos(a) * q * .9, z = -134.5 + Math.sin(a) * q * .8; Q.setFromEuler(new T.Euler(r() * .8, r() * 6, r() * .8)); M.compose(v3(x, 24.2 + layer * .62 + r() * .4, z), Q, v3(1, 1, 1)); this.pile[k].setMatrixAt(n[k]++, M); } this.pile.forEach((q, k) => { q.count = n[k]; q.instanceMatrix.needsUpdate = true; }); }
  makeFinds() {
    const M = (c, r = .5, m = 0, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, ...o }), G = {};
    const mk = (id, parts) => { const g = new T.Group(); for (const [geo, mat, x = 0, y = 0, z = 0] of parts) { const q = new T.Mesh(geo, mat); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); } G[id] = g; }; const cyl = (r, h, s = 36) => new T.CylinderGeometry(r, r, h, s);
    mk('coin', [[cyl(1.3, .2), M('#c9ccd0', .25, 1), 0, .1], [new T.TorusGeometry(1.2, .06, 6, 40).rotateX(Math.PI / 2), M('#e4e6ea', .2, 1), 0, .22]]); mk('usb', [[new T.RoundedBoxGeometry(1.7, .8, 4.2, 2, .25), M('#23262e', .4), 0, .4], [new T.BoxGeometry(1.2, .45, 1.2), M('#c5c9d0', .2, 1), 0, .4, 2.6]]); mk('cap', [[new T.CylinderGeometry(1.5, 1.6, .6, 21, 1), M('#c8372d', .35, .4), 0, .3]]);
    const bt = new T.Shape(); bt.absarc(0, 0, 1.05, 0, TAU); for (const [x, y] of [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]]) { const h = new T.Path(); h.absarc(x, y, .15, 0, TAU, true); bt.holes.push(h); } mk('button', [[new T.ExtrudeGeometry(bt, { depth: .2, bevelSize: .06, bevelThickness: .06, curveSegments: 24 }).rotateX(-Math.PI / 2), M('#f4efe4', .25, 0, { clearcoat: .8 }), 0, .1]]);
    mk('band', [[new T.TubeGeometry(new T.CatmullRomCurve3([v3(2, .15, 0), v3(.8, .2, 1.4), v3(-1.6, .15, .9), v3(-1.9, .2, -.7), v3(.4, .15, -1.3)], true), 50, .12, 6, true), M('#d9a24a', .6)]]); const nt = new T.PlaneGeometry(5, 5, 8, 8).rotateX(-Math.PI / 2); { const p = nt.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .1 + Math.pow(clamp((p.getZ(i) + 2.5) / 5), 3) * .9); nt.computeVertexNormals(); } mk('sticky', [[nt, M('#f6e27a', .8, 0, { side: T.DoubleSide })]]);
    mk('eraser', [[new T.RoundedBoxGeometry(2, 1, 3.8, 3, .15), M('#f3f3f0', .8), 0, .5], [new T.BoxGeometry(2.06, 1.06, 2.4), M('#2f5fb0', .5), 0, .5, .7]]); mk('pearl', [[new T.SphereGeometry(.7, 24, 18), M('#2a1712', .12, 0, { clearcoat: 1 }), 0, .6]]); const tri = new T.CylinderGeometry(.95, .95, 2.8, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 6 * 1); mk('clip', [[tri, M('#1c1d22', .35, .3), 0, .6], [new T.TorusGeometry(.8, .07, 6, 24), M('#d0d4da', .2, 1), 0, 1.3, .4]]);
    mk('earbud', [[new T.SphereGeometry(.75, 20, 14), M('#f5f5f3', .2, 0, { clearcoat: 1 }), 0, .7], [new T.CapsuleGeometry(.28, 1.6, 4, 12).rotateX(1.25), M('#f5f5f3', .2, 0, { clearcoat: 1 }), 0, .45, -1.1]]); mk('marble', [[new T.SphereGeometry(1, 32, 24), M('#5fb0c8', .05, 0, { clearcoat: 1, transparent: true, opacity: .72 }), 0, 1], [new T.TorusKnotGeometry(.36, .14, 40, 6), M('#1f5f8a', .4), 0, 1]]); const rc = new T.PlaneGeometry(3.4, 7, 4, 14).rotateX(-Math.PI / 2); { const p = rc.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .15 + Math.abs(Math.sin(p.getZ(i) * .8)) * .5); rc.computeVertexNormals(); } mk('receipt', [[rc, M('#f0ece2', .8, 0, { side: T.DoubleSide })]]);
    this.finds = Object.keys(FINDS).map((id, i) => { const g = G[id]; g.home = v3(...FIND_AT[id]); g.position.copy(g.home); g.rotation.y = i * 1.3; g.id_ = id; this.scene.add(g); return g; });
  }
  makeFx() {
    const n = this.fxN = 180, g = new T.PlaneGeometry(1, 1), m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }); this.fxM = new T.InstancedMesh(g, m, n); this.fxM.frustumCulled = false; this.fxM.setColorAt(0, lin('#fff')); this.scene.add(this.fxM); this.fx = Array.from({ length: n }, () => ({ l: 0, p: v3(), v: v3(), r: v3(), s: 1, c: lin('#fff') })); this.fxI = 0;
    const gl = this.gl = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uP: { value: 1 } }, vertexShader: 'attribute float a; varying float k; uniform float uP; void main(){ k = a; vec4 m = modelViewMatrix * vec4(position, 1.); gl_PointSize = uP * 150. * (.4 + a) / -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.65, 1., .7) * k * (smoothstep(.5, 0., d) * .5 + smoothstep(.14, 0., d)), 1.); }' })); this.glP = new Float32Array(90 * 3); this.glA = new Float32Array(90); gl.geometry.setAttribute('position', new T.BufferAttribute(this.glP, 3)); gl.geometry.setAttribute('a', new T.BufferAttribute(this.glA, 1)); gl.frustumCulled = false; gl.renderOrder = 10; this.scene.add(gl); this.ring = new T.Mesh(new T.RingGeometry(2.1, 2.7, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.35, .7), transparent: true, depthWrite: false })); this.ring.renderOrder = 9; this.ring.visible = false; this.scene.add(this.ring); this.ringT = 0; this.glI = 0; this.glV = Array.from({ length: 90 }, () => v3());
  }
  puff(p, n, col, sp = 14, up = 10, size = .7) { for (let i = 0; i < n; i++) { const f = this.fx[this.fxI++ % this.fxN]; f.l = .5 + Math.random() * .6; f.p.copy(p).add(v3((Math.random() - .5) * 3, Math.random(), (Math.random() - .5) * 3)); f.v.set((Math.random() - .5) * sp, Math.random() * up + 3, (Math.random() - .5) * sp); f.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); f.s = size * (.5 + Math.random()); f.c.set(col); } }
  sparkle(p, n = 24) { for (let i = 0; i < n; i++) { const k = this.glI++ % 90; this.glP.set([p.x + (Math.random() - .5) * 3, p.y + Math.random() * 2, p.z + (Math.random() - .5) * 3], k * 3); this.glA[k] = 1; this.glV[k].set((Math.random() - .5) * 9, 4 + Math.random() * 9, (Math.random() - .5) * 9); } }
  stepFx(dt) {
    if (this.ringT > 0 || this.ring.visible) { const hold = this.auto.goal?.tap; this.ringT = Math.max(hold ? .45 : 0, this.ringT - dt * 1.6); this.ring.visible = this.ringT > 0; this.ring.scale.setScalar(1 + this.ringT * .8 + Math.sin(this.world.time * 6) * .05); this.ring.material.opacity = Math.min(1, this.ringT * 1.6); }
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(); this.fx.forEach((f, i) => { if (f.l > 0) { f.l -= dt; f.v.y -= 42 * dt; f.v.multiplyScalar(1 - dt * 1.6); f.p.addScaledVector(f.v, dt); f.r.x += dt * 6; f.r.y += dt * 4; } const s = f.l > 0 ? f.s * Math.min(1, f.l * 3) : 0; Q.setFromEuler(E.set(f.r.x, f.r.y, f.r.z)); M.compose(f.p, Q, v3(s, s, s)); this.fxM.setMatrixAt(i, M); this.fxM.setColorAt(i, f.c); }); this.fxM.instanceMatrix.needsUpdate = true; this.fxM.instanceColor.needsUpdate = true;
    for (let k = 0; k < 90; k++) { this.glA[k] = Math.max(0, this.glA[k] - dt * .9); const v = this.glV[k]; this.glP[k * 3] += v.x * dt; this.glP[k * 3 + 1] += v.y * dt; this.glP[k * 3 + 2] += v.z * dt; v.multiplyScalar(1 - dt); } this.gl.geometry.attributes.position.needsUpdate = this.gl.geometry.attributes.a.needsUpdate = true;
  }

  /** A tap or click on the picture: find the spot, mark it, walk over and do the obvious thing. */
  tap(nx, ny) {
    if (this.film.on) { this.film.peek(); return; }
    if (this.mode !== 'play' || this.photo.on) return; const C = this.camera, o = C.position, d = v3(nx, ny, .5).unproject(C).sub(o).normalize();
    if (this.life) { let best = null, bd = .012; for (const [k, p] of [['hand', this.pos], ['feed', SPOT.bowl], ['water', v3(-66, 44, -142)]]) { const e = p.clone(); e.y += k === 'hand' ? 4 : 1; const q = 1 - e.sub(o).normalize().dot(d); if (q < bd * (k === 'hand' ? 1.4 : 1)) { bd = q; best = k; } } if (best) this.life.care(best); return; }
    if (!this.S.set.tap || this.wh.on) return; const P = this.P; let hit = null; for (let t = 5; t < 420 && !hit; t += t < 90 ? 1.1 : 2.2) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (x < P.bounds[0] || x > P.bounds[1] || z < P.bounds[2] || z > P.bounds[3]) break; if (y <= .2) { hit = v3(x, 0, z); break; } for (const f of P.fields) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && y > f.bot && y < f.fn(x, z)) { hit = v3(x, f.fn(x, z), z); break; } if (hit) break; for (const s of P.solids) { if (!s.on || s.mat === 'glass' || y < s.y0 || Math.abs(x - s.x) > s.rad || Math.abs(z - s.z) > s.rad) continue; let top; if (s.t) { if (Math.hypot(x - s.x, z - s.z) > s.r) continue; top = s.y1; } else { const [a, b] = P.local(s, x, z); if (Math.abs(a) > s.hx || Math.abs(b) > s.hz) continue; top = P.topOf(s, a, b); } if (y <= top) { hit = v3(x, top - y < 5 ? top : y, z); break; } } }
    if (!hit) return; let spot = false; for (const [q, r] of [[SPOT.bowl, 9], [SPOT.water, 9], [SPOT.sand, 13], [SPOT.wheel, 15]]) if (Math.hypot(hit.x - q.x, hit.z - q.z) < r && hit.y > 15 && hit.y < 58) { hit.set(q.x, q.y, q === SPOT.water ? -131 : q === SPOT.wheel ? -121 : q.z); spot = true; break; } if (!spot) { const q = this.auto.nav.near(hit); hit.set(q.x, q.y, q.z); }
    if (this.auto.on) this.auto.set(false); const b = Math.hypot(hit.x - this.pos.x, hit.z - this.pos.z) > 55; this.auto.go(hit, { tol: hit.distanceTo(SPOT.bowl) < 2 ? 8.5 : 3.4, run: b, tap: true }); this.ring.position.set(hit.x, hit.y + .5, hit.z); this.ringT = 1; this.sound.ui(); this.act = null;
  }
  /* ─── chapters ─── */
  get steps() { return this.S.done || this.life ? null : NIGHTS[this.S.night]; }
  get step() { return this.steps?.[this.S.step]; }
  restore() {
    const S = this.S, W = this.world; W.starMesh.forEach((m, i) => { const have = S.stars.includes(i); m.fixed = have; m.visible = have && !S.done; m.scale.setScalar(have ? .82 : 1); if (have) { m.position.copy(W.starSlots[i]); m.rotation.set(0, 0, i * .4); } else { m.position.copy(m.home); m.rotation.set(-Math.PI / 2 + .3, 0, i * 1.7); } });
    this.finds.forEach((g, i) => { g.scale.setScalar(1); if (S.finds.includes(g.id_)) { g.position.copy(W.slots[i]); g.scale.setScalar(.78); } else g.position.copy(g.home); g.visible = true; });
    W.corn.position.copy(S.corn ? v3(-88.4, 24, -121.5) : SPOT.corn); W.corn.rotation.set(S.corn ? 0 : -1.2, S.corn ? .2 : .8, 0); W.setDoor(S.done || S.night >= 2); W.progress = S.done || S.night > 4 ? 100 : 99; W.drawScreen(); W.ceilStars.forEach((m) => { m.visible = S.done; }); W.ceilLine.material.opacity = S.done ? .8 : 0; if (S.done) W.starMesh.forEach((m) => { m.visible = false; }); W.botOn = false; W.botT = 0; W.bot.position.copy(SPOT.robot); W.botSolid.x = SPOT.robot.x; W.botSolid.z = SPOT.robot.z; this.starCarried = -1; this.allCarried = false; this.syncPile(); this.showStar();
  }
  showStar() { const n = this.S.night, st = this.step?.[0]; if (this.S.done) return; const m = this.world.starMesh[n]; if (this.S.stars.includes(n) || this.starCarried === n) return; m.fixed = false; m.visible = st === 'star' + (n + 1) && (n > 0 || this.found1); if (n === 5) m.position.set(this.world.bot.position.x + 28, 1.2, this.world.bot.position.z + 8); }
  beginNight() {
    { const w = this.world.L.warm; w.position.set(-86, 92, -92); w.target.position.set(-92, 24, -114); w.intensity = 17000; this.world.L.fill.intensity = 1100; }
    this.pos.set(-93, 27, -111); this.face = .3; this.auto.stop(); this.world.setDay(0); this.vel.set(0, 0, 0); this.clock = 23 * 60; this.noise = 0; this.human = 'sleep'; this.wh.on = false; this.cheek = []; this.carry = null; this.act = null; this.stam = 1; this.ride = 0; for (const i of this.items) i.on = true; this.world.bedding.settle(1); this.syncItems(); const S = this.S;
    if (!S.done) resumeChapter(S, NIGHTS[S.night].map(q => q[0]));
    this.found1 = false; this.dig1 = 0; this.heldM.forEach((m) => { m.visible = false; }); this.restore(); this.cam.yaw = -.19; this.cam.pit = .32; this.cam.dist = 59; this.face = .46; this.snap = true; this.leftNest = false; this.mode = 'play'; this.trail.reset(); this.ui.enter(S.done ? { k: t('freeN'), t: t('trail'), i: t('freeHint') } : { k: (S.round === 2 ? t('run2') + ' · ' : '') + t('night', S.night + 1), ...nightText(S.night) }); this.ui.step(this); this.save();
  }
  hit(id, n = 1) { const s = this.step; if (!s || s[0] !== id) return; this.S.prog = Math.min(s[1], this.S.prog + n); if (this.S.prog >= s[1]) this.next(); else this.ui.step(this); }
  next() {
    const s = this.S;
    s.step++;
    if (this.step?.[0] === 'star4' && s.stars.includes(3)) s.step++;
    s.prog = this.step?.[0] === 'home4' ? Number(s.corn) + Number(s.stars.includes(3)) : 0; this.sound.done(); this.ui.step(this, true); this.showStar(); this.save(); const id = this.step?.[0]; if (id === 'stuff' && this.cheek.length) this.hit('stuff', this.cheek.filter((c) => c.seed != null).length); if (id === 'all' ) this.showAll = true; }
  note(k) { if (this.S.notes.includes(k)) return; this.S.notes.push(k); this.sound.note(); this.ui.note(k); this.save(); }
  get load() { return this.cheek.reduce((a, c) => a + c.w, 0); }

  // The roof overhang extends past the area that counts as a nest delivery.
  get underRoof() {
    const p = this.pos;
    return Math.abs(p.x - SPOT.nest.x) < 18 && p.z < -113 && p.z > -145 && p.y > 15 && p.y < 35;
  }
  get full() { return this.load >= CAP; }
  get unloadFirst() {
    const id = this.step?.[0];
    if (!this.cheek.length || this.allCarried) return false;
    return id === 'all' || id === 'sleep' || (id === 'stuff' || id?.startsWith('star')) && this.full;
  }
  get refill() { return this.step?.[0] === 'stash' && !this.cheek.length; }

  /* ─── what can be done here ─── */
  options() {
    const p = this.pos, S = this.S, W = this.world, o = [], near = (q, r, h = 7) => Math.hypot(p.x - q.x, p.z - q.z) < r && Math.abs(p.y - q.y) < h, add = (key, id, label, x = {}) => o.push({ key, id, label, ...x });
    if (this.wh.on) return [{ key: 'E', id: 'off', label: t('a_off') }];
    if (this.byFire) add('E', 'camp', t('a_camp'));
    const st = W.starMesh[S.night]; if (this.step?.[0] === 'star' + (S.night + 1) && st.visible && !st.fixed && this.starCarried < 0 && near(st.position, 7.5, 13) && !(S.night === 0 && !this.found1)) add('E', 'star', t('a_star'));
    if (!this.allCarried) for (const g of this.finds) if (!S.finds.includes(g.id_) && !this.cheek.some((c) => c.find === g.id_) && near(g.position, 6.4)) { add('E', 'find', t('a_take'), { g }); break; }
    if (this.step?.[0] === 'corn' && !S.corn && !this.carry && near(W.corn.position, 9, 12)) add('E', 'corn', t('a_corn'));
    if (this.step?.[0] === 'all' && inNest(p)) add('E', 'all', t('a_all'));
    if (this.step?.[0] === 'give' && near(SPOT.pillow, 17, 14)) add('E', 'give', t('a_give'));
    if (this.step?.[0] === 'enter' && near(W.enterKey, 6) && W.progress < 100) add('E', 'enter', t('a_enter'));
    if (Math.hypot(p.x - W.bot.position.x, p.z - W.bot.position.z) < 15 && p.y > 7 && p.y < 13 && !W.botOn && (S.done || S.night >= 5)) add('E', 'robot', t('a_robot'));
    if (near(SPOT.wheel, 11, 9)) add('E', 'wheel', t('a_wheel')); if (near(SPOT.water, 9)) add('E', 'drink', t('a_drink'), { hold: true }); if (Math.abs(p.x - SPOT.sand.x) < 14 && Math.abs(p.z - SPOT.sand.z) < 10.5 && p.y > 20 && p.y < 30) add('E', 'sand', t('a_sand'), { hold: true });
    let best = null, bd = 6.2; for (const i of this.items) { if (!i.on || Math.abs(i.p.y - p.y) > 6) continue; const fx = p.x + Math.sin(this.face) * 3.5, fz = p.z + Math.cos(this.face) * 3.5, d = Math.hypot(i.p.x - fx, i.p.z - fz); if (d < bd) { bd = d; best = i; } } if (!best && near(SPOT.bowl, 10)) best = this.items.find((i) => i.on && i.bowl) || null;
    if (best) { if (!this.allCarried) add('E', 'stuff', t('a_stuff'), { i: best, hold: true }); add('R', 'eat', t('a_eat'), { i: best, hold: true }); }
    if ((this.step?.[0] === 'sleep' || S.done && !this.life) && inNest(p) && !this.cheek.length) add('E', 'sleep', t('a_sleep'));
    if (this.cheek.length && (inNest(p) || this.load >= CAP) && !this.allCarried) add('Q', 'spit', t('a_empty'), { hold: true }); else if (this.cheek.length && !this.allCarried) add('Q', 'spit', t('a_empty'), { hold: true, quiet: true });
    if (this.mat === 'bedding' && this.grounded) add('F', 'dig', t('a_dig'), { hold: true, quiet: this.step?.[0] !== 'star1' || Math.hypot(p.x - SPOT.star1.x, p.z - SPOT.star1.z) > 14 });
    const seen = new Set(); return o.filter((x) => !seen.has(x.key) && seen.add(x.key));
  }
  begin(op) {
    if (!op) return; const S = this.S, W = this.world, id = op.id; this.idleT = 0; this.cute = 0;
    if ((id === 'star' || id === 'find') && this.full || id === 'all' && this.cheek.length) {
      this.ui.say(t(id === 'all' ? 'emptyFirst' : 'full'));
      this.sound.squeak();
      return;
    }
    if (['drink', 'sand', 'stuff', 'eat', 'spit', 'dig'].includes(id)) { this.act = { id, key: op.key, i: op.i, t: 0, d: 0 }; if (id === 'stuff' && this.load >= CAP) { (this.input.used ??= new Set()).add(op.key); this.ui.say(t('full')); this.sound.squeak(); this.act = null; } return; }
    if (id === 'camp') {
      this.stam = 1; this.happy = 2; this.sound.squeak();
      this.sparkle(FIRE.clone().add(v3(0, 6, 0)), 54);
      this.ui.say(t('rested'), 2.4);
      this.save(this.cheek.filter(c => c.seed != null).length === CAP ? 'picnic' : 'warm');
    }
    if (id === 'star') { const m = W.starMesh[S.night]; this.starCarried = S.night; m.visible = false; this.cheek.push({ w: 1, star: S.night }); this.sparkle(m.position, 34); this.sound.star(); this.ui.star(starText(S.night), S.night + 1); this.hit('star' + (S.night + 1)); this.happy = 1.4; }
    if (id === 'find') { op.g.visible = false; this.cheek.push({ w: 1, find: op.g.id_ }); this.sound.find(); this.sparkle(op.g.position, 8); const [a, b] = findText(op.g.id_); this.ui.find(a, b); }
    if (id === 'corn') { this.carry = 'corn'; this.sound.squeak(); this.hit('corn'); this.happy = 1.4; }
    if (id === 'all') { this.allCarried = true; W.starMesh.forEach((m) => { m.visible = false; }); this.cheek = Array.from({ length: CAP }, (_, i) => ({ w: 1, star: i })); this.sound.star(); this.sparkle(v3(-100, 30, -136), 50); this.hit('all', 7); }
    if (id === 'give') this.finale();
    if (id === 'enter') { W.progress = 100; W.drawScreen(); this.sound.click(); this.sound.done(); this.bump = 1; this.hit('enter'); }
    if (id === 'robot') { W.botOn = true; W.botLap = false; W.botKeep = false; this.ride = 0; this.sound.click(); this.note('sound'); this.hit('robot'); this.bump = 1; }
    if (id === 'wheel') { this.wh.on = true; this.wh.th = 0; W.wheelV = 0; this.vel.set(0, 0, 0); this.sound.jump(); } if (id === 'off') this.leaveWheel(); if (id === 'sleep') this.sleep();
  }
  leaveWheel() { this.wh.on = false; this.pos.set(SPOT.wheel.x + 2, this.world.bedding.at(SPOT.wheel.x, -119) + .5, -119.5); this.face = 0; }
  runAct(dt) {
    const a = this.act, K = this.input.keys, W = this.world; if (!a) return; a.t += dt; a.d += dt; if (!K.has(a.key) || (this.moving && a.id !== 'dig')) { if (a.id === 'eat' && a.left) this.heldM.forEach((m) => { m.visible = false; }); this.act = null; return; }
    if (a.id === 'drink') { if (a.d > .22) { a.d = 0; this.sound.sip(); } this.face = damp(this.face, this.nearA(Math.PI), 9, dt); if (a.t > (this.film.on ? 4.2 : 1.7) && !a.ok) { a.ok = 1; this.stam = 1; this.hit('drink'); } }
    if (a.id === 'sand') { if (a.d > .13) { a.d = 0; this.sound.burst(4600, .7, .12, .09); this.puff(this.pos, 4, '#e6cda0', 20, 12, .26); } if (a.t > (this.film.on ? 4.5 : 2.2) && !a.ok) { a.ok = 1; this.note('sand'); this.hit('sand'); } }
    if (a.id === 'dig') {
      if (a.d > .12) { a.d = 0; this.sound.dig(); const fx = this.pos.x + Math.sin(this.face) * 4.4, fz = this.pos.z + Math.cos(this.face) * 4.4, m = W.bedding.dig(fx, fz, 4.8, .85); this.puff(v3(this.pos.x - Math.sin(this.face) * 2, this.pos.y + 1.5, this.pos.z - Math.cos(this.face) * 2), 3, Math.random() < .5 ? '#d9cdb8' : '#b9a586', 22, 16, 1.1); this.syncItems(); const s1 = W.starMesh[0]; if (this.step?.[0] === 'star1' && !this.found1 && Math.hypot(fx - s1.position.x, fz - s1.position.z) < 9.5) { this.dig1 = (this.dig1 || 0) + 1; this.sparkle(v3(fx, W.bedding.at(fx, fz) + 1, fz), 1); if (this.dig1 > 13) { this.found1 = true; s1.visible = true; s1.position.set(fx, W.bedding.at(fx, fz) + 1.4, fz); this.sparkle(s1.position, 26); this.sound.find(); } } if (m > 1) this.dug = (this.dug || 0) + 1; if (this.dug > 6) this.note('dig'); if (m < .6 && this.dug > 12) this.note('depth'); }
    }
    if (a.id === 'stuff') { if (a.i) this.face = this.faceTo(a.i.p, dt); if (a.t > .3) { a.t = 0; const i = a.i; if (!i?.on) { this.act = null; return; } if (this.load >= CAP) { this.ui.say(t('half')); this.note('cheek'); this.act = null; return; } i.on = false; this.syncItems(); this.cheek.push({ w: 1, seed: i.k }); this.sound.stuff(); this.hit('stuff'); if (this.load >= CAP) { this.note('cheek'); this.ui.say(t('half')); (this.input.used ??= new Set()).add(a.key); this.act = null; return; } a.i = this.options().find((o) => o.id === 'stuff')?.i; if (!a.i) this.act = null; } }
    if (a.id === 'eat') { if (!a.left) { if (!a.i?.on) { this.act = null; return; } a.left = 1.5; a.i.on = false; this.syncItems(); this.heldM.forEach((m, k) => { m.visible = k === a.i.k; m.scale.setScalar(1.5); m.rotation.set(1.2, 0, .3); }); this.eatK = a.i.k; } a.left -= dt; if (a.d > .1) { a.d = 0; this.sound.crunch(); if (Math.random() < .4) this.puff(this.ham.held.getWorldPosition(v3()), 1, '#dcc39a', 6, 3, .2); } this.heldM[this.eatK].scale.setScalar(Math.max(.2, a.left)); if (a.left <= .05) { this.heldM[this.eatK].visible = false; this.S.st.eat++; this.stam = 1; this.hit('eat'); if (this.S.st.eat >= 5) this.note('teeth'); a.left = 0; a.i = this.options().find((o) => o.id === 'eat')?.i; if (!a.i) this.act = null; } }
    if (a.id === 'spit') { if (a.d > .2) { a.d = 0; this.spitOne(); if (!this.cheek.length) this.act = null; } }
  }
  spitOne() {
    const c = this.cheek.pop(); if (!c) return; const S = this.S, W = this.world, home = inNest(this.pos); this.sound.spit(); this.bump = .5;
    if (c.seed != null) { if (home) { S.seeds++; if (!this.life) S.money += 10; this.syncPile(); this.hit('stash'); this.note('hoard'); this.ui.seeds(S.seeds); } else { const i = this.items.find((q) => !q.on && q.k === c.seed && !q.bowl); if (i) { i.on = true; i.bed = false; i.p.set(this.pos.x + Math.sin(this.face) * 6.5 + (Math.random() - .5) * 2, this.pos.y + .4, this.pos.z + Math.cos(this.face) * 6.5 + (Math.random() - .5) * 2); this.syncItems(); } } }
    if (c.find) { const g = this.finds.find((q) => q.id_ === c.find), i = this.finds.indexOf(g); g.visible = true; if (home) { S.finds.push(c.find); S.money += 100; g.position.copy(W.slots[i]); g.scale.setScalar(.78); this.ui.toast(t('newFind', S.finds.length, this.finds.length)); this.sound.find(); } else g.position.set(this.pos.x + Math.sin(this.face) * 7, this.pos.y + .2, this.pos.z + Math.cos(this.face) * 7); }
    if (c.star != null) { const m = W.starMesh[c.star]; m.visible = true; this.starCarried = -1; if (home) { S.stars.push(c.star); S.money += 300; m.fixed = true; m.scale.setScalar(.82); m.position.copy(W.starSlots[c.star]); m.rotation.set(0, 0, c.star * .4); this.sparkle(m.position, 30); this.sound.star(); this.ui.toast(t('starN', S.stars.length)); this.hit('home'); this.hit('home4'); this.hit('home7'); } else { m.position.set(this.pos.x + Math.sin(this.face) * 7, this.pos.y + 1, this.pos.z + Math.cos(this.face) * 7); S.step = this.steps.findIndex((q) => q[0] === 'star' + (S.night + 1)); S.prog = 0; this.ui.step(this); } } this.save();
  }
  sleep() { this.mode = 'sleep'; this.act = null; this.sleepT = 0; this.note('sleep'); this.save(); }
  finale() {
    const S = this.S, W = this.world; this.mode = 'end'; this.endT = 0; this.endI = -1; this.cheek = []; this.allCarried = false; W.starMesh.forEach((m, i) => { m.visible = true; m.fixed = true; m.scale.setScalar(1); const a = i / 7 * TAU; const sx = this.pos.x - 5 + Math.cos(a) * 5, sz = this.pos.z - 9.5 + Math.sin(a) * 2.6; m.position.set(sx, W.phys.ground(sx, sz, 90, 0).y + .8, sz); m.rotation.set(-Math.PI / 2, 0, i); }); this.sound.star(); this.sparkle(this.pos, 60); this.S.step = 99; S.done = true; this.trail.reset(); S.stars = [0, 1, 2, 3, 4, 5, 6]; this.note('life'); this.save(); this.ui.hud(false);
  }

  /* ─── the human ─── */
  addNoise(n) { if (this.S.set.quiet || this.mode !== 'play' || this.life) return; this.noise = Math.min(1.2, this.noise + n); }
  hidden() { return this.P.ceiling(this.pos.x, this.pos.z, this.pos.y + 6) < this.pos.y + 46; }
  humanStep(dt) {
    const L = this.world.L.human; this.humanT += dt; this.noise = Math.max(0, this.noise - dt * .055); const lampOn = this.human === 'awake'; L.intensity = damp(L.intensity, lampOn ? 26000 : 0, 5, dt); this.world.humanUp = damp(this.world.humanUp, this.human === 'sleep' ? 0 : lampOn ? 1 : .35, 2.5, dt);
    if (this.human === 'sleep' && this.noise >= 1) { this.human = 'stir'; this.humanT = 0; this.noise = .55; this.sound.murmur(); this.ui.say(t('stir'), 3.2); }
    else if (this.human === 'stir') { if (this.noise > .9) { this.human = 'awake'; this.humanT = 0; this.S.st.woken++; this.sound.lamp(); this.seen = 0; this.ui.say(inCage(this.pos) ? t('cageAwake') : t('woke'), 4); } else if (this.humanT > 9) this.human = 'sleep'; }
    else if (this.human === 'awake') { this.noise = Math.min(this.noise, .5); if (!inCage(this.pos) && this.humanT > 2.2 && !this.hidden()) { this.seen += dt * (this.vel.lengthSq() > 20 ? 1.1 : .16); if (this.seen > 1) { this.caught(); return; } } if (this.humanT > 9.5) { this.human = 'sleep'; this.noise = 0; this.sound.lamp(); this.ui.say(t('slept'), 3); } }
  }
  caught() { this.mode = 'fade'; this.sound.thud(); this.ui.fade(true); setTimeout(() => { this.pos.set(-70, 28, -108); this.face = -1.2; this.vel.set(0, 0, 0); this.human = 'sleep'; this.noise = 0; this.clock = Math.min(this.clock + 18, 29 * 60); this.world.botOn = false; this.snap = true; if (this.step?.[0] === 'ride') { this.S.step--; this.ui.step(this); } this.mode = 'play'; this.ui.fade(false); this.ui.say(t('caught'), 5); }, 900); }

  /* ─── movement ─── */
  nearA(a) { return this.face + wrapAngle(a - this.face); }
  faceTo(p, dt) { return damp(this.face, this.nearA(Math.atan2(p.x - this.pos.x, p.z - this.pos.z)), 10, dt); }
  move(dt) {
    const I = this.input, W = this.world, P = this.P, p = this.pos, v = this.vel; let ix = I.x, iy = I.y, m = Math.min(1, Math.hypot(ix, iy)); const st = m < .15 ? this.steer : null; if (st) m = st.turn ? .13 : st.slow ? .4 : st.m || .93; const busy = this.act && this.act.id !== 'dig'; if (this.act && this.act.id === 'dig') m *= .35; const cam = this.cam; this.moving = m > .12;
    const runWanted = (st ? st.run : I.run || I.push) && this.stam > .02 && m > .3, load = 1 - this.load * .018, sp = m * (runWanted && !this.act ? 78 : 34) * load * (this.carry ? .85 : 1) * (this.life?.pace ?? 1); this.running = runWanted && !this.act; this.stam = clamp(this.stam + (this.running ? -dt / 11 : dt / 5));
    let tx = 0, tz = 0; if (this.moving && !busy) { const a = st ? Math.atan2(st.x, st.z) : movementYaw(ix, iy, cam.yaw); tx = Math.sin(a) * sp; tz = Math.cos(a) * sp; const want = Math.atan2(tx, tz), d = wrapAngle(want - this.face); this.turn = damp(this.turn || 0, clamp(d * 1.2, -1, 1), 10, dt); this.face += d * (1 - Math.exp(-dt * (this.grounded ? 11 : 5))); this.idleT = 0; this.cute = 0; } else { this.turn = damp(this.turn || 0, 0, 8, dt); this.idleT += dt; }
    const k = this.grounded ? 12 : 3.2; v.x = damp(v.x, tx, k, dt); v.z = damp(v.z, tz, k, dt); v.y -= 210 * dt; const ox = p.x, oz = p.z, n = Math.max(1, Math.ceil(Math.hypot(v.x, v.y, v.z) * dt / 1.2)), h = dt / n; let landed = null;
    for (let i = 0; i < n; i++) {
      const bx = p.x, bz = p.z; p.x += v.x * h; if (P.blocked(p.x, p.z, p.y, 6)) p.x = bx; p.z += v.z * h; if (P.blocked(p.x, p.z, p.y, 6)) p.z = bz; P.resolve(p, 2.7, p.y, 6.2); const g = P.ground(p.x, p.z, p.y, this.grounded ? 2.6 : .6); p.y += v.y * h; if (v.y > 0) { const c = P.ceiling(p.x, p.z, p.y + 6); if (p.y + 6.4 > c) { p.y = c - 6.4; v.y = 0; } }
      const stick = this.grounded && v.y <= 0 ? 2.6 : 0; if (p.y <= g.y + stick) { if (!this.grounded) landed = g; p.y = this.grounded ? damp(p.y, g.y, 26, h) : g.y; if (p.y < g.y - 2.6) p.y = g.y; v.y = 0; this.grounded = true; this.mat = g.mat; this.src = g.src; this.air = 0; } else if (this.grounded && p.y > g.y + 2.6) { this.grounded = false; this.fallFrom = p.y; }
    }
    if (!this.grounded) { this.air += dt; this.fallFrom = Math.max(this.fallFrom, p.y); }
    if (landed) { const f = this.fallFrom - p.y; this.bump = clamp(f / 14, .2, 1.4); this.sound.land(this.mat, clamp(f / 20, .15, 1)); if (this.mat === 'bedding') this.puff(p, 5, '#d9cdb8', 16, 9, .9); if (f > 10 && this.mat !== 'bedding') this.addNoise(this.mat === 'rug' || this.mat === 'cloth' ? .04 : .2); if (f > 24) this.note('eyes'); this.fallFrom = p.y; }
    if ((this.src === W.botSolid) && this.grounded) { p.x += W.botDelta[0]; p.z += W.botDelta[1]; p.y = this.src.y1; }
    const d = Math.hypot(p.x - ox, p.z - oz) - ((this.src === W.botSolid) ? Math.hypot(...W.botDelta) : 0), out = !inCage(p); if (d > 0 && this.grounded) { this.footD += d; this.S.st.walk += d; if (out) { this.S.st.out += d; if (this.S.st.out > 10000) this.note('scent'); } const stride = this.running ? 15 : 6.5; if (this.footD > stride) { this.footD = 0; this.sound.foot(this.mat, this.running); if (this.running) { this.addNoise({ floor: .042, wood: .03, plastic: .03, paper: .014, cardboard: .02 }[this.mat] || 0); if (this.mat === 'bedding') this.puff(p, 2, '#d9cdb8', 12, 8, .8); if (this.mat === 'sand') this.puff(p, 3, '#e6cda0', 12, 6, .25); } } }
    // nudge the ball
    const b = W.ball.m.position, bx = b.x - p.x, bz = b.z - p.z, bd = Math.hypot(bx, bz); if (bd < 6 && Math.abs(b.y - p.y) < 6) { const s = Math.hypot(v.x, v.z) * 1.15 + 14; W.ball.v.x = bx / bd * s; W.ball.v.z = bz / bd * s; this.sound.burst(900, 4, .05, .1); }
  }
  jump() { if (this.mode !== 'play' || this.wh.on) return; if (this.grounded || this.air < .1) { this.vel.y = 64; this.grounded = false; this.air = 1; this.fallFrom = this.pos.y; this.sound.jump(); this.act = null; this.cute = 0; } }
  wheelStep(dt) {
    const W = this.world, I = this.input, go = Math.max(Math.abs(I.x), Math.abs(I.y)) > .3 || this.life?.act?.id === 'wheel', R = W.wheelR; const max = this.life ? 5.4 * this.life.pace : I.run || I.push || this.auto.on ? 7.2 : 4.6; if (go && !this.wh.loop) { W.wheelV = damp(W.wheelV, max, .9, dt); if (Math.abs(I.x) > .3) this.wh.dir = Math.sign(I.x); } else W.wheelV = damp(W.wheelV, 0, this.wh.loop ? .7 : .55, dt); this.wh.dir ??= 1;
    if (!go && W.wheelV > 5.2 && !this.wh.loop) { this.wh.loop = true; this.sound.squeak(); } if (this.wh.loop) { this.wh.th += W.wheelV * dt; if (W.wheelV < 3 && Math.cos(this.wh.th) > .97) { this.wh.loop = false; this.wh.th = 0; } } else this.wh.th = damp(wrapAngle(this.wh.th), go ? .18 + W.wheelV * .012 : 0, 4, dt);
    const dir = this.wh.dir, th = this.wh.th * dir; const spin = W.wheelV; W.wheelA += (-dir - 1) * spin * dt; const c = W.wheelC, r = R - .3; this.pos.set(c.x + Math.sin(th) * r, c.y - Math.cos(th) * r, c.z + 1); this.wh.roll = th; this.face = damp(this.face, this.nearA(dir * Math.PI / 2), 12, dt);
    const m = spin * R / 100 * dt * 2.2; const before = this.S.st.wheel; this.S.st.wheel += m;
    if (before < WHEEL_GOAL && this.S.st.wheel >= WHEEL_GOAL) this.save();
    if (go && spin > 1) this.hit('wheel', m); if (this.S.st.wheel >= 60) this.note('wheel9'); if (spin > 6.6) this.note('wheelsize'); this.footD += spin * R * dt; if (this.footD > 13) { this.footD = 0; this.sound.foot('wood', spin > 4); } this.addNoise(spin > 5 ? dt * .062 : 0); if (this.step?.[0] === 'wheel') this.ui.step(this); this.stam = 1;
  }

  /* ─── main tick ─── */
  update(dt) {
    // Short steps keep steering and collision checks in sync on slow frames.
    const steps = this.mode === 'play' ? Math.max(1, Math.ceil(dt * 30)) : 1;
    for (let i = 0; i < steps; i++) this.tick(dt / steps);
  }
  tick(dt) {
    const W = this.world, S = this.S, p = this.pos, H = this.ham, I = this.input; let act = 'idle', ho = {};
    if (this.mode === 'title') {
      p.set(-84, groundY(-84, -204), -204);
      this.face = this.camera.aspect < .95 ? .16 : 0;
      act = ['idle', 'eat', 'idle', 'groom', 'idle', 'stand'][Math.floor(W.time / 4.2) % 6];
      W.L.warm.position.set(-96, 63, -186); W.L.warm.target.position.copy(p);
      W.L.warm.intensity = 4900; W.L.fill.intensity = 620;
    }
    else if (this.mode === 'play' && !this.photo.on && !this.ui.blocking) {
      if (this.life) this.life.tick(dt); else this.clock += dt * .62; this.auto.step(dt); if (this.mode !== 'play') return; this.opt = this.options(); for (const o of this.opt) if (I.keys.has(o.key) && !I.used?.has(o.key) && !this.act) { if (!o.hold) (I.used ??= new Set()).add(o.key); this.begin(o); break; } if (I.used) for (const k of I.used) if (!I.keys.has(k)) I.used.delete(k);
      if (this.wh.on) this.wheelStep(dt); else { this.runAct(dt); this.move(dt); W.wheelV = damp(W.wheelV, 0, .5, dt); } if (this.life) this.ui.prompts([], null); else { this.humanStep(dt); this.checks(dt); this.ui.prompts(this.opt, this.act); }
      if (!this.life && this.clock >= 29.5 * 60) { this.clock = 23 * 60; this.mode = 'fade'; S.days++; this.ui.fade(true, t('dawn')); setTimeout(() => { this.ui.fade(false); this.beginNight(); }, 3200); }
    } else if (this.mode === 'sleep') { this.sleepT += dt; act = 'sleep'; p.lerp(v3(-94.5, 24.2, -132), 1 - Math.exp(-dt * 3)); this.face = damp(this.face, this.nearA(.4), 3, dt); if (this.sleepT > 2.6 && !this.sleepF) { this.sleepF = true; this.ui.fade(true); } if (this.sleepT > 4.2) { this.sleepF = false; S.days++; if (!S.done) { S.night = Math.min(6, S.night + 1); S.step = 0; S.prog = 0; } this.ui.fade(false); this.beginNight(); } }
    else if (this.mode === 'end') this.endStep(dt);
    if (this.mode === 'play') {
      const A = this.act?.id; if (this.photo.on) act = poses[this.photo.pose]; else if (this.wh.on) act = 'idle'; else if (!this.grounded && this.air > .06) act = 'air'; else if (A) act = { drink: 'drink', sand: 'roll', stuff: 'stuff', eat: 'eat', spit: 'spit', dig: 'dig' }[A]; else if (this.life?.pose && !this.moving) act = this.life.pose; else if (this.happy > 0) { this.happy -= dt; if (!this.moving) act = 'happy'; } else if (this.cute && !this.moving) act = [, 'groom', 'stand', 'flop', 'wave', 'kiss'][this.cute]; else if (this.idleT > 9 && this.mat !== 'plastic' && !this.life) act = ['groom', 'stand', 'idle', 'flop'][Math.floor((this.idleT - 9) / 5) % 4]; if (act === 'groom' && this.cute) this.note('groom');
      const look = Math.atan2(this.camera.position.x - p.x, this.camera.position.z - p.z); ho = { speed: this.wh.on ? W.wheelV * W.wheelR * (this.wh.loop ? 0 : 1) : Math.hypot(this.vel.x, this.vel.z) * (this.moving ? 1 : .4), turn: this.turn, vy: this.vel.y, look: this.photo.on ? [clamp(wrapAngle(look - this.face), -.9, .9), clamp((this.camera.position.y - p.y - 6) / 60, -.2, .45)] : [Math.sin(W.time * .5) * .3 * clamp(this.idleT), 0], freeze: this.human === 'awake' };
    }
    const seedN = this.cheek.length; let L = 0, R = 0; this.cheek.forEach((c, i) => { i % 2 ? R++ : L++; }); const glow = this.cheek.some((c) => c.star != null) ? (this.allCarried ? 1.4 : .85) : this.mode === 'play' && S.night === 3 && !inCage(p) && !S.done && !this.life ? .8 : 0; H.setAct(act); this.bump = damp(this.bump, 0, 9, dt);
    H.update(dt, { ...ho, gear: S.gear, busy: !!this.carry || this.wh.on, cheekL: L / 3.5 * 1.05, cheekR: R / 3.5 * 1.05, bump: this.bump, glow });
    H.group.position.copy(p); H.group.rotation.set(0, this.face, 0); if (this.wh.on) { H.group.rotation.set(0, 0, 0); H.group.quaternion.setFromEuler(new T.Euler(0, 0, this.wh.roll)).multiply(new T.Quaternion().setFromAxisAngle(v3(0, 1, 0), this.face)); } else if (this.grounded && (this.src?.slope || this.src?.fn) && this.src !== W.botSolid) H.group.rotateX(this.slopeA = damp(this.slopeA || 0, this.slopePitch(), 9, dt)); else if (this.slopeA) H.group.rotateX(this.slopeA = damp(this.slopeA, 0, 9, dt)); if (act === 'roll') { H.group.rotateZ(Math.sin(W.time * 5) * 1.5); H.group.position.y += 1; } if (this.act?.id === 'dig') H.group.position.y -= .6;
    this.spriteRoll = act === 'roll' ? Math.sin(W.time * 5) * 1.5 : 0;
    if (this.carry === 'corn') { W.corn.position.copy(H.held.getWorldPosition(v3())).add(v3(Math.sin(this.face) * 1.4, -1.8, Math.cos(this.face) * 1.4)); W.corn.rotation.set(1.2, this.face, 0); if (inNest(p)) { this.carry = null; S.corn = true; W.corn.position.set(-88.4, 24, -121.5); W.corn.rotation.set(0, .2, 0); this.note('alone'); this.sound.find(); this.hit('home4'); this.save(); } }
    W.update(dt, p, this.clock); this.stepFx(dt); this.moveCam(dt); const cp = this.camera.position, inside = this.mode !== 'title' && (this.life?.peek || this.underRoof && !this.life?.wide || (p.y < 35 && Math.abs(cp.x + 100) < 21 && cp.z < -110 && cp.y > 34)); W.roofMat.opacity = damp(W.roofMat.opacity, inside ? 0 : 1, 8, dt); W.roof.visible = W.roofMat.opacity > .02;
    this.sound.tick(dt, { wheel: W.wheelV, robot: W.botV * clamp(1.4 - p.distanceTo(W.bot.position) / 260, .15, 1), rustle: this.mat === 'bedding' && this.moving && this.mode === 'play' && !this.wh.on ? 1 : 0, tense: this.human !== 'sleep', title: this.mode === 'title' });
    this.ui.frame(this, dt);
  }
  slopePitch() { const f = 3, a = this.P.ground(this.pos.x + Math.sin(this.face) * f, this.pos.z + Math.cos(this.face) * f, this.pos.y + 3, 2).y, b = this.P.ground(this.pos.x - Math.sin(this.face) * f, this.pos.z - Math.cos(this.face) * f, this.pos.y + 3, 2).y; return clamp(-Math.atan2(a - b, f * 2), -.7, .7); }
  checks(dt) {
    this.trail.tick();
    const p = this.pos, W = this.world, S = this.S, id = this.step?.[0]; if (!inNest(p)) this.leftNest = true; else if (this.leftNest) this.note('nest'); if (!inCage(p) && p.y < 24 && p.x > -30) { this.note('cage'); if (id === 'exit' && p.y < 4) this.hit('exit'); } if (id === 'rug' && this.mat === 'rug') this.hit('rug'); if (id === 'under' && p.x > 8 && p.z > 66 && p.y < 12) this.hit('under'); if (id === 'climb' && p.y > 47 && p.x > 88 && p.z < -42) this.hit('climb'); if (id === 'desk' && p.y > 73.5) this.hit('desk'); if (id === 'bed' && p.y > 38 && p.x > 2) this.hit('bed');
    if (W.botOn && (this.src === W.botSolid) && this.grounded) { this.ride += dt; this.addNoise(dt * .012); } if (id === 'ride' && W.botLap) { W.botLap = false; if (this.ride > 12) this.hit('ride'); else { S.step--; this.ui.step(this); } this.ride = 0; this.showStar(); }
    if (id === 'star1' && !this.found1 && (this.hintT = (this.hintT || 0) - dt) < 0) { this.hintT = .5; const s = W.starMesh[0].position; this.sparkle(v3(s.x, W.bedding.at(s.x, s.z) + .6, s.z), 2); }
    if (this.idleT > 7 && this.grounded) { const q = this.moonAt(p); if (q) this.note('temp'); }
  }
  moonAt(p) { const M = W_MOON, t = (177 - p.x) / M.x, y = p.y + 4 + M.y * t, z = p.z + M.z * t; return y > 88 && y < 202 && z > -69 && z < 19; }
  guideTarget() { return this.trail.active ? this.waypoint(this.trail.active.pos) : this.target(); }
  target() {
    if (this.unloadFirst) return this.waypoint(SPOT.nest);
    if (this.refill) return this.waypoint(SPOT.bowl);
    const id = this.step?.[0], W = this.world, p = this.pos; if (!id) return null; let q = this.step[2]; if (id === 'enter') q = W.enterKey; if (id === 'robot') q = W.bot.position.clone().add(v3(0, 10, 0)); if (id === 'ride') return null; if (id.startsWith('star') && this.S.night === 5) q = W.starMesh[5].position; else if (id.startsWith('star')) q = W.starMesh[this.S.night].position; if (id === 'corn') q = W.corn.position; if (id === 'home4' && !this.carry && !this.S.corn) q = W.corn.position; else if (id === 'home4' && this.starCarried < 0 && !this.S.stars.includes(3)) q = W.starMesh[3].position;
    return this.waypoint(q);
  }
  waypoint(q) {
    const p = this.pos;
    if (q.z < GATE.z && inCage(p)) return p.z < GATE.z ? q : v3(GATE.x, 25, GATE.z - 5);
    if (p.z < GATE.z - 1) return v3(GATE.x, 25, GATE.z + 5);
    const tc = inCage(q), pc = inCage(p); if (pc && !tc) return v3(-31, 27, -110); if (!pc && tc) { if (p.x > -36 && p.x < 30 && Math.abs(p.z + 110) < 8 && p.y > 1) return v3(-40, 27, -110); return p.y > 40 && p.x > 60 && p.z < -60 ? v3(40, 20, -90) : v3(28, 1, -110); }
    if (q.y > 40 && q.x > 60 && q.z < -40 && p.y < q.y - 5) { const C = [[51, 6.5, -33], [70, 13, -31], [88, 19.5, -33], [106, 26, -31], [124, 32.5, -33], [143, 39, -33], [146, 44, -58], [118, 49, -56], [99, 55.5, -72], [115, 62, -75], [127, 68.5, -82], [122, 75, -98]]; for (const c of C) if (c[1] > p.y + 1.5) return v3(c[0], c[1] + 1, c[2]); }
    if (q.y > 40 && q.z > 60 && p.y < 36) return p.x < -34 && p.y < 3 ? v3(-30, 8, 108) : p.y < 3 ? v3(-54, 1, 108) : v3(6, 43, 108); return q;
  }
  moveCam(dt) {
    const c = this.cam, p = this.pos, I = this.input, C = this.camera, S = this.S.set;
    if (this.mode === 'title') {
      const time = S.calm ? 0 : this.world.time;
      const port = C.aspect < .95;
      const distance = port ? 43 : 45;
      C.fov = port ? 54 : 42;
      const yaw = port ? .37 : 0;
      C.position.set(p.x + Math.sin(yaw) * distance + 1.8 * Math.sin(time * .087),
        p.y + (port ? 9.5 : 10.2) + .38 * Math.sin(time * .13), p.z + Math.cos(yaw) * distance);
      C.lookAt(p.x, p.y + (port ? 6.1 : 7.2), p.z);
      C.updateProjectionMatrix();
      this.post.focus.value.set(distance, 15, .29, 0);
      return;
    }
    if (this.mode === 'end') return; if (this.film.camera(dt) || this.life?.camera(dt)) return;
    const k = S.sens * (this.photo.on ? .6 : 1); c.yaw -= I.look[0] * .0042 * k; c.pit = clamp(c.pit + I.look[1] * .0036 * k * (S.inv ? -1 : 1), this.photo.on ? -.12 : .02, 1.25); if (I.look[0] || I.look[1]) c.man = 1.6; I.look[0] = I.look[1] = 0; c.man = Math.max(0, c.man - dt); if (c.re) { const d = wrapAngle(this.face + Math.PI - c.yaw); c.yaw += d * (1 - Math.exp(-dt * 9)); c.pit = damp(c.pit, .3, 6, dt); if (Math.abs(d) < .03 || c.man || (c.re += dt) > 2) c.re = 0; }
    if (this.steer && this.moving && !c.man && !this.photo.on && !this.wh.on && this.mode === 'play') { const d = wrapAngle(this.face + Math.PI - c.yaw); if (Math.abs(d) < 2.5) c.yaw += d * (1 - Math.exp(-dt * (this.running ? 1.5 : .85))); }
    if (this.wh.on && !c.man) { c.yaw = damp(c.yaw, c.yaw + wrapAngle(.35 - c.yaw), 2, dt); c.pit = damp(c.pit, .14, 2, dt); }
    const w = this.wh.on ? this.world.wheelC : p, ty = this.wh.on ? w.y - 5 : p.y + (this.photo.on ? 5 : 6.4), g = v3(w.x, ty, w.z); if (this.snap) { c.tgt.copy(g); } else { c.tgt.x = damp(c.tgt.x, g.x, 14, dt); c.tgt.z = damp(c.tgt.z, g.z, 14, dt); c.tgt.y = damp(c.tgt.y, g.y, 7, dt); }
    let D = c.dist * (this.wh.on ? 1.25 : 1) * (innerWidth < innerHeight * .8 ? 1.38 : 1); const nest = inNest(p); if (nest && !this.photo.on) { D = clamp(D, 36, 44); } this.nestP = damp(this.nestP || 0, nest && !this.photo.on ? 1 : 0, 5, dt); if (this.snap) this.nestP = nest ? 1 : 0; let pit = lerp(c.pit, Math.max(c.pit, 1.02), this.nestP); { const want = Math.min(D, 26), ray = (a) => this.P.ray(c.tgt.x, c.tgt.y, c.tgt.z, Math.sin(c.yaw) * Math.cos(a), Math.sin(a), Math.cos(c.yaw) * Math.cos(a), D); let up = 0, bf = -1; for (let k = 0; k < 7; k++) { const a = Math.min(1.45, pit + k * .2), f = ray(a); if (f > bf + 2) { bf = f; up = a - pit; } if (f >= want || a >= 1.45) break; } c.lift = this.snap ? up : damp(c.lift || 0, up, up > (c.lift || 0) ? 6 : 1.8, dt); if (!this.photo.on) pit = Math.min(1.45, pit + c.lift); } const dx = Math.sin(c.yaw) * Math.cos(pit), dy = Math.sin(pit), dz = Math.cos(c.yaw) * Math.cos(pit); const free = Math.max(9, this.P.ray(c.tgt.x, c.tgt.y, c.tgt.z, dx, dy, dz, D) - .5); c.cur = this.snap ? free : free < c.cur ? damp(c.cur, free, 22, dt) : damp(c.cur, free, 3, dt); this.snap = false;
    C.position.set(c.tgt.x + dx * c.cur, c.tgt.y + dy * c.cur, c.tgt.z + dz * c.cur); C.lookAt(c.tgt); const fov = this.photo.on ? this.photo.fov : 46 + (this.running && !S.calm ? 4 : 0); if (Math.abs(C.fov - fov) > .05) { C.fov = damp(C.fov, fov, 6, dt); C.updateProjectionMatrix(); }
    const f = C.position.distanceTo(p.clone().add(v3(0, 4, 0))) - 2; this.post.focus.value.set(f, this.photo.on ? 5 : 11, this.photo.on ? this.photo.blur * 1.3 : .35, damp(this.post.focus.value.w, this.human === 'awake' ? .5 : clamp(this.noise - .55) * .6, 5, dt));
  }
  endStep(dt) {
    const E = [[0, 4.6], [5.6, 6.6], [12.8, 5.2], [18.6, 6.4]], W = this.world, C = this.camera, T0 = this.endT += dt, L = W.L; const p = this.pos; this.face = damp(this.face, this.nearA(-2.55), 3, dt); this.ham.setAct(T0 < 2.4 ? 'spit' : 'happy'); const txt = endText();
    if (T0 < 5.4) { C.position.lerp(v3(p.x - 14, p.y + 13, p.z - 27), T0 < .05 ? 1 : 1 - Math.exp(-dt * 1.2)); C.lookAt(p.x - 1, p.y + 3, p.z); const dawn = smooth(1, 4.5, T0); L.hemi.intensity = 1.15 + dawn * 1.7; L.hemi.color.set('#6f86c0').lerp(lin('#ffd9b0'), dawn); this.post.focus.value.set(27, 12, .9, 0); }
    else { this.world.starMesh.forEach((m) => { m.visible = false; }); L.hemi.intensity = .75; L.hemi.color.set('#6f86c0'); const lit = clamp((T0 - 7.4) / 4.6) * 7; W.ceilStars.forEach((m, i) => { m.visible = i < lit; }); W.ceilLine.material.opacity = smooth(12.6, 15, T0) * .8; const a = (T0 - 5.4) * .012; C.fov = 46; C.updateProjectionMatrix(); C.up.set(0, 0, -1); C.position.set(90, 62, 104 - a * 60); C.lookAt(90, 236, 70); C.rotateZ(.06 - a * .5); this.post.focus.value.set(165, 60, .5, 0); }
    E.forEach(([s, d], i) => { if (T0 > s && this.endI < i) { this.endI = i; this.ui.caption(txt[i], d); if (i === 1) this.sound.star(); if (i === 2) this.sound.done(); } }); if (T0 > 4.8 && T0 < 6 && !this.endF) { this.endF = 1; this.ui.fade(true); setTimeout(() => this.ui.fade(false), 700); } if (T0 > 25.4) { this.endF = 0; L.hemi.intensity = 1.15; this.S.night = 6; this.save(); C.up.set(0, 1, 0); this.ui.credits(this); this.mode = 'fade'; }
  }
}
const W_MOON = v3(240, 128, 45).normalize();
