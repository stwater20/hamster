import { T, lin, v3, clamp } from './gfx.js';
import { Hamster } from './hamster.js';
import { World } from './world.js';
import { Post } from './post.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { Input, isTouch } from './input.js';
import { Game } from './game.js';
import { ProgressSlot, takeShortcut } from './progress.js';
import { SaveDialog } from './saveui.js';
import { t, setNamer, careLabel } from './i18n.js';
import { bindMv } from './icons.js';

bindMv(document.querySelector('main') || document.body);

const $ = (s) => document.querySelector(s), canvas = $('#scene'), go = $('#start'), params = new URLSearchParams(location.search), wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));

function lights(renderer) {
  const s = new T.Scene(), p = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = lin('#1b2338'); p('#b9ccff', 7, 60, 30, -10, 40, 40); p('#ffb469', 7, -30, 14, -40, 16, 12); p('#39456a', 1.2, 0, 80, 0, 160, 160); p('#4a3526', .8, 0, -40, 0, 200, 200); return new T.PMREMGenerator(renderer).fromScene(s, .03).texture;
}
function guess(gl) {
  if (isTouch) return (navigator.deviceMemory || 4) >= 6 || /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 1 : 0; const d = gl.getExtension('WEBGL_debug_renderer_info'), n = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; if (/SwiftShader|llvmpipe|Basic Render/i.test(n)) return 0; if (/Intel/i.test(n) && !/Arc/i.test(n)) return 1; return 2;
}
// One star per real startup stage. Yield before each heavy batch so the
// browser can paint the label and handle touches even on slower phones.
const lamps = [...go.querySelectorAll('.lamps svg')];
async function stage(n) {
  performance.mark('tanji-stage-' + n);
  go.querySelector('span').textContent = t('lighting')[n - 2];
  lamps.forEach((l, i) => { l.className.baseVal = i < n - 1 ? 'lit' : i === n - 1 ? 'now' : ''; });
  if (!document.hidden) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
}
async function boot() {
  const font = document.fonts?.load('36px Cubic', '碳吉論文final倉鼠座').catch(() => {});
  await stage(2);
  const slot = new ProgressSlot(), S = slot.open(); setNamer(() => S.name); let renderer; try { renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false }); if (!renderer.capabilities.isWebGL2) throw 0; } catch { document.documentElement.classList.add('nogl'); go.querySelector('span').textContent = t('nogl'); go.disabled = true; return; }
  const set = S.set.q, Q = params.has('q') ? +params.get('q') : set === 'auto' ? guess(renderer.getContext()) : +set; renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping;

  const scene = new T.Scene(); scene.background = lin('#0a0f1e'); scene.fog = new T.Fog('#687698', 62, 248); const camera = new T.PerspectiveCamera(36, 1, .65, 940); scene.environment = lights(renderer); scene.environmentIntensity = .62;
  const world = new World(renderer, scene, Q, t('world'));
  await world.build(stage);
  await stage(6);
  await Promise.race([font, wait(180)]);
  const ham = new Hamster(); ham.setCoat(S.coat); scene.add(ham.group); const post = new Post(renderer, Q), sound = new Sound(), ui = new UI(); post.mOut.uniforms.uExp.value = 1.08; Object.assign(sound, { musicOn: S.set.music, sfxOn: S.set.sfx, vol: S.set.vol });
  const game = new Game({ scene, camera, world, ham, sound, ui, post, save: S, quality: Q, slot }); game.renderer = renderer; ui.g = game; ui.layout(); const input = ui.input = new Input(canvas, game, ui); setNamer(() => (game.life ? game.life.L.name : game.S.name));
  ui.saves = new SaveDialog(game);

  /* resolution follows the frame rate */
  let scale = 1, W = 0, H = 0; const cap = [.7e6, 1.5e6, 2.9e6][Q]; const size = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt(cap / (w * h * d * d))) * scale; W = Math.max(2, Math.round(w * d * k)); H = Math.max(2, Math.round(h * d * k)); renderer.setSize(W, H, false); post.setSize(W, H); camera.aspect = w / h; camera.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const draw = (time) => { camera.updateMatrixWorld(); world.camp.update(world.time, world.day, camera); ham.faceCamera(camera, game.face, game.wh.on ? game.wh.roll : game.spriteRoll, world.day, world.camp.fireLight); post.render(scene, camera, time); };
  game.draw = draw; game.capture = () => { const s0 = scale; scale = 1; size(); draw(1); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(canvas, 0, 0); scale = s0; size(); draw(1); return c; };
  let last = performance.now(), acc = 0, n = 0, hero = true, slow = 0; new IntersectionObserver(([e]) => { hero = e.isIntersecting; }).observe($('#hero'));
  const frame = (now) => {
    requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (!ui.playing && !hero || document.hidden || ui.saves.modal.open) return; const dt = Math.min(raw, .05); input.poll(dt); if (!(ui.blocking && !game.photo.on)) { game.update(dt); } else ui.frame(game, dt); draw(now / 1000);
    if (raw < .2) { acc += raw; if (++n === 40) { const ms = acc / n * 1000; acc = n = 0; if (ms > 23 && scale > .52) { if (++slow > 1) { slow = 0; scale = Math.max(.5, scale * .84); size(); } } else slow = 0; } }
  };
  // compile every shader before the button appears, so the first step never stutters
  await stage(7);
  world.starMesh.forEach(m => { m.visible = true; });
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  else renderer.compile(scene, camera);
  game.update(.016); draw(0); game.restore(); requestAnimationFrame(frame);
  performance.mark('tanji-ready');
  document.documentElement.classList.add('ready');
  window.readyMs = performance.now();
  go.querySelector('span').textContent = S.done ? t('free') : S.round === 2
    ? t('run2') + ' · ' + t('night', S.night + 1)
    : S.night || S.step ? t('cont', S.night + 1) : t('start');
  const raise = $('#raise'), film = $('#film');
  if (S.life && !S.life.fresh) {
    const memoir = S.life.ending === 'memo';
    const long = careLabel(S.life);
    raise.querySelector('span').textContent = long;
    raise.setAttribute('aria-label', long);
    raise.classList.add('returning');
    const short = document.createElement('span');
    short.className = 'compact';
    short.textContent = t(memoir ? 'openMemo' : 'careContinue');
    raise.append(short);
  }
  go.disabled = raise.disabled = film.disabled = false;
  const begin = (mode) => {
    if (ui.playing || ui.saves.modal.open) return;
    if (mode !== 'film') {
      ui.saves.check();
      if (slot.issue === 'changed') { ui.saves.show(); return; }
    }
    scrollTo(0, 0);
    sound.start();
    document.documentElement.classList.add('playing');
    ui.playing = true;
    ui.fade(true);
    setTimeout(() => {
      if (mode === 'life') ui.raise();
      else {
        if (mode === 'film') game.film.start(true);
        game.beginNight();
      }
      ui.fade(false);
    }, 650);
    canvas.focus({ preventScroll: true });
  };
  go.onclick = () => begin('story');
  raise.onclick = () => begin('life');
  film.onclick = () => begin('film');
  document.addEventListener('visibilitychange', () => {
    sound.suspend(document.hidden);
    last = performance.now();
    if (document.hidden && ui.playing) { game.save(); input.clear(); }
  });
  addEventListener('pagehide', () => { if (ui.playing) game.save(); });
  document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    begin(b.dataset.play || 'story');
  }));
  const url = new URL(location.href), shortcut = takeShortcut(url);
  if (shortcut) {
    history.replaceState(history.state, '', url);
    begin(shortcut);
  }
  if (params.has('dev')) Object.assign(window, { game, world, ham, post, ui, input, scene, camera, renderer, T, v3, clamp, draw, info: () => ({ W, H, Q, scale }) });
}
boot().catch((e) => { console.error(e); document.documentElement.classList.add('load-error'); });
