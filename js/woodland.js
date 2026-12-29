// Forest floor, thickets, flowers and trees. Leaves and blades are cutouts
// anchored in world space. Their stems stay planted as the wind changes.
import { T, rng, canvasTex, tint, merge, v3, TAU, lin } from './gfx.js';
import { flecks } from './timber.js';

function canopy() {
  const r = rng(672);
  const tex = canvasTex(96, 80, c => {
    for (let i = 0; i < 380; i++) {
      const t = r() * TAU, R = Math.sqrt(r());
      const x = Math.round(48 + Math.cos(t) * 36 * R), y = Math.round(40 + Math.sin(t) * 27 * R);
      const val = .22 + (68 - y) * .009 + r() * .36;
      for (let j = 0; j < 14; j++) {
        const dx = r() * 16 - 8 | 0, dy = r() * 16 - 8 | 0;
        const col = val - dy * .032 + r() * .25;
        c.fillStyle = 'rgb(' + [col * 220, col * 245, col * 193].join(',') + ')';
        const w = 2 + (r() * 3 | 0);
        c.fillRect(x + dx, y + dy, w, 2); c.fillRect(x + dx + 1, y + dy - 1, w - 1, 4);
      }
    }
  });
  tex.magFilter = T.NearestFilter;
  return tex;
}

function tuft() {
  const r = rng(127);
  const tex = canvasTex(48, 32, c => {
    for (let i = 0; i < 26; i++) {
      const x = 7 + r() * 34, dx = r() * 16 - 8, h = 6 + r() * 25, val = .58 + r() * .54;
      for (let j = 0; j < h; j++) {
        const v = j / h, u = val * (v * .69 + .47);
        c.fillStyle = 'rgb(' + [u * 252, u * 255, u * 220].join(',') + ')';
        c.fillRect(Math.round(x + dx * v * v), 31 - j, v > .55 ? 1 : 2, 1);
      }
    }
  });
  tex.magFilter = T.NearestFilter;
  return tex;
}

function wind(material, clock, sway, bed) {
  material.onBeforeCompile = shader => {
    shader.uniforms.windTime = clock;
    if (bed) Object.assign(shader.uniforms, bed.U);
    const bedUniform = bed ? 'uniform vec4 uHam, uBox; uniform sampler2D tH;' : '';
    const bedOffset = bed ? `
      vec2 base = instanceMatrix[3].xz;
      float floorY = texture2D(tH, (base - uBox.xy + .5) / uBox.zw).r;
      transformed.y += (floorY - instanceMatrix[3].y) / length(instanceMatrix[1].xyz);
      transformed.y -= uv.y * (1. - smoothstep(2.5, 5., length(uHam.xz - base))) * .85;` : '';
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;');
    shader.vertexShader = 'uniform float windTime; ' + bedUniform + '\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vec2 xz = instanceMatrix[3].xz;
      float wave = sin(windTime * 1.47 + dot(xz, vec2(.13, .09))) + .3 * cos(windTime * 2.5 + xz.y * .28);
      transformed.x += wave * uv.y * ${sway.toFixed(3)}; ${bedOffset}`);
  };
  material.customProgramCacheKey = () => 'leaves' + sway + !!bed;
}

function cutouts(scene, texture, items, clock, sway, bed) {
  const material = new T.MeshLambertMaterial({ map: texture, alphaTest: .44, side: T.DoubleSide });
  wind(material, clock, sway, bed);
  const pl = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
  const n = pl.attributes.normal;
  for (let i = 0; i < 4; i++) n.setXYZ(i, i % 2 ? .24 : -.24, .97, .04);
  const mesh = new T.InstancedMesh(pl, material, items.length);
  const obj = new T.Object3D();
  items.forEach(([x, y, z, width, height, yaw, color, pitch = 0], i) => {
    obj.position.set(x, y, z); obj.scale.set(width, height, width);
    obj.rotation.set(pitch, yaw, 0, 'YXZ'); obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix); mesh.setColorAt(i, color);
  });
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function branch(parts, a, b, base, tip, col) {
  const d = b.clone().sub(a);
  const g = new T.CylinderGeometry(tip, base, d.length(), 7);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  parts.push(tint(g, col));
}

export function woodland(w, clock, terrain, path) {
  const r = rng(725), wood = [], crowns = [], grass = [], lawn = [], flowers = [], rocks = [];
  const tree = (x, z, h) => {
    const y = terrain(x, z) - 2, start = v3(x, y, z), fork = v3(x + h * (r() - .5) * .17, y + h * .46, z + h * (r() - .5) * .17);
    const c = ['#4a362c', '#694733', '#544038'][r() * 3 | 0];
    if (z > -274 && x > -160 && x < -29) w.phys.cyl(x, y, z, h * .07, h * .5);
    branch(wood, start, fork, h * .071, h * .04, c);
    const light = ['#96a34b', '#648048', '#378155', '#899d50', '#d9933b'][r() * 5 | 0];
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4, dx = Math.cos(a) * h, dz = Math.sin(a) * h;
      branch(wood, v3(x + dx * .145, y, z + dz * .145), v3(x, y + h * .24, z), h * .04, h * .026, c);
      const top = fork.clone().add(v3(dx * .2, h * (.22 + r() * .26), dz * .2));
      branch(wood, fork, top, h * .034, h * .017, c);
      for (let j = 0; j < 9; j++) {
        const k = .27 + r() * .32;
        crowns.push([top.x + (r() - .5) * h * .25, top.y - h * (.17 - r() * .22), top.z + (r() - .5) * h * .24, h * k, h * k * .77, j * 2.4, lin(light).multiplyScalar(.47 + r() * .9), (r() - .5) * 1.3]);
      }
    }
  };
  for (let i = 0; i < 50; i++) {
    const x = -235 + r() * 335, z = -435 + r() * 137;
    tree(x, z, 28 + r() * 54);
  }
  for (const t of [[-149,-213,57],[-138,-225,54],[-41,-206,49],[-21,-221,73],[-128,-181,56],[-52,-164,54],[-148,-155,41],[-164,-258,72],[-14,-268,69],[-109,-289,49],[-45,-287,48]]) tree(...t);
  for (let i = 0; i < 220; i++) {
    const x = -184 + r() * 216, z = -164 - r() * 180;
    if (x > -127 && x < -40 && z > -271) continue;
    const size = 6 + r() * 9;
    for (let j = 0; j < 3; j++) crowns.push([x, terrain(x, z) - 1, z, size * 1.3, size * .7, j * 2.1, lin('#689546').multiplyScalar(.6 + r()), .18]);
  }
  const bark = new T.MeshLambertMaterial({ vertexColors: true, map: flecks(4, true) });
  const trees = w.mesh(merge(wood), bark);
  trees.castShadow = true;
  cutouts(w.scene, canopy(), crowns, clock, .022);
  const herb = (array, x, z, y, density, stalk) => {
    const h = (.55 + r() * 2.7) * density;
    const c = lin(['#607d35', '#97ac51', '#648346', '#c2b448', '#56834c'][r() * 5 | 0]).multiplyScalar(.65 + r() * .65);
    const a = r() * TAU;
    for (let j = 0; j < 2; j++) array.push([x, y - .36, z, h * 1.74, h, a + j * 1.57, c, r() * .38]);
    if (stalk) {
      const s = .19 + r() * .2, top = y + h + .42;
      const color = ['#ffbb35', '#fffcd2', '#ff9760', '#ddd9ff', '#fff4db'][r() * 5 | 0];
      flowers.push(tint(new T.BoxGeometry(.085, h + 1.02, .085).translate(x, top - (h + 1.02) * .5, z), '#819749'));
      const b = new T.BoxGeometry(s * 2.6, s, s).rotateY(a).translate(x, top, z);
      flowers.push(tint(b, color), tint(new T.BoxGeometry(s, s * 1.9, s * 1.9).translate(x, top, z), color));
      flowers.push(tint(new T.BoxGeometry(s, s, s).translate(x, top + s, z + s * .5), '#ffa126'));
    }
  };
  const num = [4400, 7400, 10200][w.q];
  for (let i = 0; i < num; i++) {
    const x = r() * 164 - 163, z = -147 - r() * 155;
    const v = path(x, z);
    if (v < .4 && r() < .97) continue;
    herb(grass, x, z, terrain(x, z), .25 + .98 * v, r() < .037 && v > .6);
  }
  const bed = w.bedding;
  for (let i = 0; i < num / 5; i++) {
    const x = r() * 116 - 153, z = -82 - r() * 60, v = bed.verge(x, z);
    if (v < .45 || r() > v || (Math.abs(x + 56) < 17 && Math.abs(z + 94) < 13) ||
        (Math.abs(x + 134) < 14 && z < -124) || Math.hypot(x + 86, z + 97) < 8) continue;
    herb(lawn, x, z, bed.at(x, z), v * .97, false);
  }
  const blade = tuft();
  cutouts(w.scene, blade, grass, clock, .092);
  cutouts(w.scene, blade, lawn, clock, .092, bed);
  const blossom = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#49362e' });
  w.mesh(merge(flowers), blossom).castShadow = false;
  for (let i = 0; i < 1150; i++) {
    const x = r() * 134 - 152, z = -146 - r() * 139, green = path(x, z);
    const k = (.12 + Math.pow(r(), 4) * 1.18) * (.52 + green);
    const col = ['#755944', '#b89761', '#897763', '#685a53', '#684939'][i % 5];
    rocks.push(tint(new T.IcosahedronGeometry(k, 0).scale(1.45, .47, 1).rotateY(r() * 6).translate(x, terrain(x, z) + .04, z), col));
  }
  w.mesh(merge(rocks), bark).castShadow = false;
}
