import { T, canvasTex, v3 } from './gfx.js';
import { groundY } from './camp.js';
import { letters, canVisit, receive, routes, routeCount } from './journey.js';
import { LI, t } from './i18n.js';

function envelope(reply) {
  const map = canvasTex(20, 16, c => {
    const rect = (color, ...args) => { c.fillStyle = color; c.fillRect(...args); };
    const ink = '#442636', fold = reply ? '#4d88c3' : '#d98639';
    rect(ink, 1, 3, 18, 12);
    rect(reply ? '#a7e8ff' : '#ffde82', 2, 4, 16, 10);
    for (let i = 0; i < 8; i++) {
      rect('#fff8d8', 2 + i, 4, 16 - 2 * i, i * .6 | 0);
      for (const j of [2 + i, 17 - i]) {
        rect(fold, j, 4 + Math.floor(i * .6), 1, 1);
        rect(fold, j, 13 - Math.floor(i * .6), 1, 1);
      }
    }
    rect(ink, 8, 7, 4, 4); rect('#f15052', 8, 7, 4, 3); rect('#fff4c7', 9, 7, 1, 1);
    rect('#fffbe0', 15, 0, 1, 5); rect('#fffbe0', 13, 2, 5, 1);
  });
  map.magFilter = T.NearestFilter;
  return new T.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
}

// The real letters live on the ground. The HUD compass and the optional
// walking assist use the very same destinations, independently of story auto.
export class Trail {
  constructor(g) {
    this.g = g;
    const mats = [envelope(false), envelope(true)];
    this.spots = letters.map((letter, i) => {
      const [x, y, z] = letter.at, pos = v3(x, z < -145 ? groundY(x,z) : y, z);
      const sprite = new T.Sprite(mats[+(i >= routes[0].length)]);
      sprite.scale.set(5.7,4.56,1); sprite.position.copy(pos); sprite.visible = false;
      g.scene.add(sprite);
      return { letter, pos, sprite };
    });
  }
  reset() {
    this.active = null;
    const { mode, S, life, film } = this.g;
    for (const {sprite, letter} of this.spots) {
      sprite.visible = mode === 'play' && !life && !film?.on && canVisit(S, letter) && !S.mail.includes(letter.id);
    }
  }
  track(id, assist = false) {
    const g = this.g;
    const spot = this.spots.find(q => q.letter.id === id && q.sprite.visible);
    if (g.mode !== 'play' || g.life || g.film.on || (id && !spot)) return;
    if (g.auto.on) g.auto.set(false);
    g.auto.stop();
    this.active = spot;
    g.ui.step(g);
    if (!spot) return;
    if (assist) {
      if (g.wh.on) g.leaveWheel();
      // Plan one gate or stair at a time. On the first frame of night
      // three the sliding door has only just started to open.
      const walk = () => {
        if (this.active !== spot) return;
        const q = g.waypoint(spot.pos), last = q === spot.pos;
        g.auto.go(q, {tol: last ? 4 : 2.6, after: last ? null : walk});
      };
      if (g.world.doorTarget && g.world.doorSolid.on && spot.pos.z > -145) {
        g.auto.go(v3(-41,25,-110), {tol: 3, after: walk});
      } else walk();
    }
    g.ui.say(t(assist ? 'onRoute' : 'findLetter'), 3);
  }
  tick() {
    const g = this.g;
    if (g.film.on || g.mode !== 'play') return;
    for (const {letter, pos, sprite} of this.spots) {
      if (!sprite.visible) continue;
      sprite.position.y = pos.y + 4.5 + (g.S.set.calm ? 0 : .45 * Math.sin(g.world.time * 2.7 + pos.x));
      if (!g.grounded || g.pos.distanceToSquared(pos) > 6.5 ** 2 || !receive(g.S, letter)) continue;
      sprite.visible = false;
      if (this.active?.letter === letter) this.track(null);
      const r = routes[0].includes(letter) ? 0 : 1;
      g.sound.find(); g.sparkle(sprite.position, 26); g.happy = 1.2;
      g.ui.push({ c: 'letter', k: t(r ? 'route2' : 'route1') + '  ' + routeCount(g.S,r) + '/3',
        t: letter.place[LI], s: letter.note[LI], d: 4.5 });
      g.save();
    }
  }
}
