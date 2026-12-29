// The trail from the nest opens into the same clearing seen on the title screen.
import { T, smooth, rng, canvasTex, v3, TAU, lin } from './gfx.js';
import { Timber, flecks } from './timber.js';
import { woodland } from './woodland.js';

export const FIRE = v3(-98, 24, -215);
export const GATE = v3(-76, 24, -145);
export function groundY(x, z) {
  const h = Math.sin(x * .13) + Math.sin(z * .15) * .68 + Math.cos(z * .22 + x * .14) * .5;
  return 24 + h * smooth(-145, -171, z) * .76 + smooth(-254, -381, z) * (24 + Math.sin(x * .06) * 9)
    + smooth(63, 130, Math.abs(x + 84)) * 18;
}
function verge(x, z) {
  const lane = Math.abs(x + 81 + 4 * Math.sin(z * .061) + 3 * Math.cos(z * .13)) - 5.5;
  const cross = Math.abs(z + 229 + Math.sin(x * .081) * 10) - 5.5;
  const yard = Math.hypot((x + 90) * .76, z + 213) - 11;
  return smooth(-2, 3, Math.min(lane, cross, yard) + Math.sin(x * .64 + z * .4) + Math.sin(x * 1.4 - z));
}

function sky(scene, day) {
  const stars = canvasTex(2048, 768, c => {
    const r = rng(143);
    c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 768);
    for (let i = 0; i < 2900; i++) {
      const x = r() * 2048, y = r() * 768;
      c.fillStyle = 'rgba(255,255,255,' + (.3 + r() * .7) + ')'; c.fillRect(x, y, 1.8, 1.8);
      if (i % 31 === 0) { c.fillRect(x - 2, y, 6, 1); c.fillRect(x, y - 2, 1, 6); }
    }
  }, { repeat: true });
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { day, stars: { value: stars } },
    vertexShader: 'varying vec3 ray; void main(){ ray = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.); }',
    fragmentShader: `varying vec3 ray; uniform float day; uniform sampler2D stars;
      void main() {
        vec3 p = normalize(ray);
        vec3 night = mix(vec3(.58,.255,.126),vec3(.10,.162,.338), smoothstep(-.08,.18,p.y));
        night = mix(night, vec3(.009,.027,.093), smoothstep(.10,.45,p.y));
        float d = length(p - normalize(vec3(-.38,.234,-1.)));
        float moon = 1. - smoothstep(.048,.049,d);
        night += vec3(1.,.8,.49) * (moon * 2.4 + .4 * exp(-d * 12.));
        night += texture2D(stars, vec2(atan(p.x,p.z),p.y * 2.)).rgb * smoothstep(.04,.29,p.y);
        vec3 noon = mix(vec3(1.3,1.1,.8),vec3(.15,.53,1.),smoothstep(.0,.7,p.y));
        gl_FragColor = vec4(mix(night,noon,day),1.);
      }`
  });
  const dome = new T.Mesh(new T.SphereGeometry(700, 36, 24), mat);
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
}

function glowMap() {
  return canvasTex(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [stop, a] of [[0,1],[.1,.73],[.24,.34],[.52,.097],[1,0]]) g.addColorStop(stop, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
}

export class Camp {
  constructor(w) {
    this.world = w; this.clock = { value: 0 }; this.day = { value: 0 };
    this.glowTex = glowMap();
    this.lights = [];
    sky(w.scene, this.day);
    const r = rng(12), b = new Timber(w);
    const P = w.phys;
    P.bounds[2] = -274;
    P.field(-160, -29, -282, -143, groundY, { mat: 'grass' });
    // A continuous collision boundary keeps the player on the path even
    // when approaching the clearing from the bedroom floor.
    const barrier = (x, z, a, d) => P.box(x, 0, z, a, 80, d, { mat: 'glass', cam: false });
    barrier(-159, -211, 2, 133); barrier(-31, -211, 2, 133);
    barrier(75, -149, 212, 4); barrier(-170, -149, 24, 4);
    const floor = new T.PlaneGeometry(356, 342, 260, 228).rotateX(-Math.PI / 2).translate(-75, 0, -314);
    const p = floor.attributes.position, uv = floor.attributes.uv, colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const k = verge(x, z);
      p.setY(i, groundY(x, z) - (z > -147 && (x < -157 || x > -33) ? 25 : 0));
      uv.setXY(i, x / 23, z / 23);
      const col = lin('#ba855a').lerp(lin('#799442'), k).multiplyScalar(.68 + r() * .47 + Math.sin(x * .3) * .08);
      colors.push(col.r, col.g, col.b);
    }
    floor.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); floor.computeVertexNormals();
    w.mesh(floor, new T.MeshLambertMaterial({ map: flecks(47), vertexColors: true })).castShadow = false;
    woodland(w, this.clock, groundY, verge);
    // The two inns frame the trail, with smaller roofs poking up from the mist.
    for (const [x, z, yaw, k, color] of [[-36,-253,-.64,1.04,'#485589'],[-137,-258,.51,.93,'#834733'],[-74,-334,.12,.88,'#535b78'],[-12,-334,-.27,1.2,'#95452f'],[-156,-338,.31,.74,'#387574']]) {
      const y = groundY(x, z) - .6;
      b.cottage(x, y, z, yaw, k, color);
      if (z > -274) P.box(x, y - 3, z, 32 * k, 34 * k, 27 * k, { yaw });
      for (const dx of [-10, 10]) this.glow(v3(dx, 8.6, 15.5).applyMatrix4(b.origin), 23 * k, .47);
    }
    for (const [x, z, size, side] of [[-111,-200,.92,1],[-59,-215,1.02,-1],[-116,-229,.9,-1],[-64,-252,.9,-1],[-109,-265,1,1],[-67,-283,1.1,1],[-86,-151,.83,1],[-72,-166,.92,-1],[-143,-171,1,1],[-133,-211,1,1]]) {
      const y = groundY(x, z);
      this.glow(b.lantern(x, y, z, size, side), 20 * size, .92);
      P.cyl(x, y - 2, z, .68 * size, 17 * size, { cam: false });
    }
    b.at(0, 0, 0);
    const fence = (x, z, n, yaw) => {
      for (let i = 0; i <= n; i++) {
        const xx = x + 9 * Math.cos(yaw) * i, zz = z - 9 * Math.sin(yaw) * i;
        b.at(xx, groundY(xx,zz), zz, yaw);
        b.block(0, 3, 0, 1.25, 8 + r(), 1.27, '#664130');
        b.block(0, 6.7, 0, 1.46, .5, 1.45, '#513730');
        if (i < n) for (const h of [2,5]) b.block(4.5, h, -.3, 9.5, 1.25, .41, '#945632');
      }
    };
    fence(-158,-149,14,1.57); fence(-32,-149,14,1.57); fence(-158,-274,14,0);
    fence(-154,-146,8,0); fence(-70,-146,4,0);
    // Fire pit, seating logs and a low amber glow.
    b.at(FIRE.x, groundY(FIRE.x, FIRE.z), FIRE.z);
    for (let i = 0; i < 12; i++) {
      const a = TAU * i / 12;
      b.put(new T.DodecahedronGeometry(1.5).scale(1, .71, .93).rotateY(a).translate(Math.sin(a) * 4.55, .3, Math.cos(a) * 4.55), i % 3 ? '#695d59' : '#958882', 'stone');
      if (i % 2 === 0) b.put(new T.CylinderGeometry(.58,.82,6,7).rotateZ(.46).translate(2,2.41,0).rotateY(a), '#713721');
    }
    P.cyl(FIRE.x, 22, FIRE.z, 4.6, 14, { cam: false });
    for (const [x,z,yaw] of [[-111,-214,1.28],[-94,-226,-.25]]) {
      b.at(x, groundY(x,z), z, yaw);
      b.put(new T.CylinderGeometry(1.82,1.82,13,12).rotateZ(1.57).translate(0,1.5,0), '#784229');
      for (const s of [-1,1]) b.put(new T.CircleGeometry(1.4,12).rotateY(s * 1.57).translate(s * 6.53,1.5,0), '#de954e');
      P.box(x, 22, z, 12, 5, 3, { yaw, cam: false });
    }
    b.flush();
    const flame = this.flame = new T.Group();
    flame.position.set(FIRE.x, groundY(FIRE.x, FIRE.z), FIRE.z);
    w.scene.add(flame);
    const embers = [new T.Color(4, .44, .018), new T.Color(5.4, 1.4, .06), new T.Color(6, 3.2, .26)].map(color => new T.MeshBasicMaterial({ color }));
    for (let i = 0; i < 16; i++) {
      // Layers taper and curl above the wood, with a shorter white-hot core.
      const tongue = new T.LatheGeometry([[.06,-1],[.82,-.68],[1,-.34],[.78,.05],[.33,.51],[.02,1]].map(([x,y]) => new T.Vector2(x,y)), 7);
      const p = tongue.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const h = p.getY(j);
        p.setX(j, p.getX(j) + Math.sin(4 * h + i) * .24 + h * h * .25);
      }
      const q = new T.Mesh(tongue, embers[i % 3]);
      flame.add(q);
    }
    this.fireGlow = this.glow(flame.position.clone().add(v3(0,5,0)), 34, 1.06);
    this.fireLight = new T.PointLight('#ff842b', 1300, 63, 2);
    this.fireLight.position.copy(flame.position).y += 7; w.scene.add(this.fireLight);
    this.motes(r);
  }
  glow(point, size, intensity) {
    const mat = new T.SpriteMaterial({ map: this.glowTex, color: '#ff993e', blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
    const sprite = new T.Sprite(mat);
    sprite.scale.set(size, size, 1); sprite.position.copy(point); sprite.renderOrder = 4;
    this.world.scene.add(sprite); this.lights.push([sprite, intensity]);
    return sprite;
  }
  motes(r) {
    const geom = new T.BufferGeometry(), coords = [];
    for (let i = 0; i < 530; i++) {
      if (i < 65) coords.push(FIRE.x + (r() - .5) * 6, 5 + r() * 24, FIRE.z + (r() - .5) * 6);
      else coords.push(-165 + r() * 143, 25 + r() * 42, -301 + r() * 222);
    }
    geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    const shader = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time: this.clock },
      vertexShader: `uniform float time; varying float light;
        void main(){
          vec3 p = position; float k = float(gl_VertexID);
          if (k < 65.) {
            float rise = mod(time * 7. + p.y, 22.);
            light = (1. - rise/22.) * 1.6;
            p.y = 28. + rise; p.x += rise * .28 + sin(k + time * 3.);
          } else {
            light = .52 + .48 * sin(k * 1.35 + time * 1.8);
            p.x += 1.7 * sin(k + time * .43); p.y += 1.6 * cos(k + time * .69);
          }
          vec4 eye = modelViewMatrix * vec4(p, 1.);
          light *= smoothstep(5.,22.,-eye.z) * (1. - smoothstep(80.,176.,-eye.z));
          gl_Position = projectionMatrix * eye; gl_PointSize = clamp(360. / -eye.z, 2., 9.);
        }`,
      fragmentShader: `varying float light;
        void main() {
          vec2 p = abs(gl_PointCoord - .5);
          float glint = (1. - smoothstep(.08,.5,length(p))) + .54 * step(min(p.x,p.y),.086);
          gl_FragColor = vec4(vec3(2.6,1.5,.42) * glint * light, 1.);
        }` });
    const points = new T.Points(geom, shader); points.renderOrder = 5; this.world.scene.add(points);
  }
  update(t, k, camera) {
    this.clock.value = t; this.day.value = k;
    const pulse = Math.sin(t * 9) * .075 + Math.sin(t * 6.5) * .08;
    this.fireLight.intensity = (1500 + 1300 * pulse) * (1 - .65 * k);
    for (const [light, strength] of this.lights) {
      const d = camera.position.distanceTo(light.position);
      light.material.opacity = strength * (light === this.fireGlow ? 1 + pulse : 1) * smooth(3, 14, d) * smooth(226, 90, d) * (1 - k * .76);
    }
    this.flame.children.forEach((m, i) => {
      const a = i * 2.4, s = Math.sin(t * (6 + i % 4) + a);
      const h = (i < 4 ? 3.85 : 2.26) + 1.18 * s;
      m.position.set(Math.sin(a) * 1.68, .84 + h * .96, Math.cos(a) * 1.8);
      m.scale.set(1.32, h, 1.24); m.rotation.z = s * .19 - .13;
    });
  }
}
