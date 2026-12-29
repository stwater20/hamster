import { routes, canVisit, routeCount, nextRound } from './journey.js';
import { LI, t } from './i18n.js';
import { stamp } from './stamps.js';

export const roundName = s => t(s.round === 2 ? 'run2' : 'run1');
export const nextLabel = s => t(s.round === 2 ? 'replay' : 'nextRun');

export function confirmRound(ui, back) {
  const g = ui.g, s = g.S;
  if (!s.done || g.life || g.film.solo) return;
  const e = ui.shell(nextLabel(s), `<div class="round-confirm">${stamp('twice')}<p>${t('keep')}</p>
    ${g.cheek.length ? `<p>${t('emptyFirst')}</p>` : ''}
    <footer><button class="btn go" ${g.cheek.length ? 'disabled' : ''}>${nextLabel(s)}</button>
    <button class="btn ghost cancel">${t('stay')}</button></footer></div>`);
  e.querySelector('.cancel').onclick = back;
  e.querySelector('.go').onclick = () => {
    if (g.cheek.length || !nextRound(s)) return;
    g.auto.on = false; g.auto.stop(); ui.autoState(); ui.shut();
    ui.queue = []; ui.cardT = 0; ui.el.card.classList.remove('on');
    g.sound.star(); g.beginNight();
  };
}

export function trailBook(ui, page) {
  const g = ui.g, s = g.S, active = g.trail.active?.letter;
  const r = page ?? (active ? +routes[1].includes(active) : s.round - 1);
  const count = routeCount(s,r), open = !r || s.round === 2;
  const gift = t(r ? 'comet' : 'feather');
  const row = l => {
    const found = s.mail.includes(l.id), here = l === active, available = canVisit(s,l);
    const buttons = `<div class="letter-actions"><button data-pin="${here ? '' : l.id}" aria-pressed="${here}">${t(here ? 'unpin' : 'guideMe')}</button>
      <button data-walk="${l.id}">${t('takeMe')}</button></div>`;
    return `<li class="${found ? 'found' : here ? 'pinned' : ''}">
      <div class="postmark">${stamp(found ? 'star' : r ? 'echo' : 'letters')}</div>
      <div><b>${l.place[LI]}</b><p>${(found ? l.note : l.clue)[LI]}</p>
      ${found ? '' : available ? buttons : `<small>${t('opensOn', l.night)}</small>`}</div></li>`;
  };
  const tabs = routes.map((_, i) => `<button data-route="${i}" aria-pressed="${r === i}">${t('route' + (i+1))} <small>${routeCount(s,i)}/3</small></button>`).join('');
  const e = ui.shell(t('trail'), `
    <div class="trail-heading">${stamp(r ? 'echo' : 'letters')}<div><small>${t('run' + (r+1))}</small>
      <b>${t(count === 3 ? 'gearGift' : 'trailGift', gift)}</b></div></div>
    <div class="badge-groups routes">${tabs}</div>
    ${s.done ? `<button class="btn go embark">${nextLabel(s)}</button>` : ''}
    ${open ? `<p class="hint">${t('trailHint')}</p><ol class="mail-path">${routes[r].map(row).join('')}</ol>`
      : `<div class="locked-route">${stamp('moon')}<p>${t('trailOpen')}</p></div>`}
    <footer>${active ? `<button class="btn ghost" data-pin="">${t(s.done ? 'unpin' : 'backStory')}</button>` : ''}
      <button class="btn ghost book-link">${t('journal')}</button>
      <button class="btn ghost prizes">${t('badges')}</button></footer>`);
  e.querySelectorAll('[data-route]').forEach(b => {
    b.onclick = () => { g.sound.ui(); trailBook(ui, +b.dataset.route); };
  });
  e.querySelectorAll('[data-pin],[data-walk]').forEach(b => {
    b.onclick = () => { ui.shut(); g.sound.ui(); g.trail.track(b.dataset.walk || b.dataset.pin, !!b.dataset.walk); };
  });
  e.querySelector('.book-link').onclick = () => ui.open('journal');
  e.querySelector('.prizes').onclick = () => { ui.badgePage = 1; ui.open('badges'); };
  const start = e.querySelector('.embark');
  if (start) start.onclick = () => confirmRound(ui, () => trailBook(ui, r));
}
