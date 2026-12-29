import { t } from './i18n.js';
import { starSvg } from './icons.js';
import { MAX_BACKUP, backupText, parseBackup, SAVE_KEY } from './progress.js';

// Keep the picker, file verification and replacement confirmation separate.
// Recheck the stored copy before committing, even after previewing a file.
export class SaveDialog {
  constructor(game) {
    this.g = game;
    this.slot = game.slot;
    const modal = this.modal = document.createElement('dialog');
    modal.className = 'save-dialog';
    modal.setAttribute('aria-labelledby', 'save-title');
    modal.innerHTML = `
      <header><h2 id="save-title">${starSvg}${t('saves')}</h2>
        <button class="leave" aria-label="${t('close')}" autofocus>×</button></header>
      <div class="contents">
        <p class="warning" role="alert" hidden></p>
        <section class="current"></section>
        <section class="incoming" hidden></section>
        <p class="info"></p>
        <p class="feedback" role="status"></p>
        <div class="options">
          <button class="backup">${t('backup')}</button>
          <button class="pick primary">${t('restoreFile')}</button>
          <button class="retry primary">${t('retrySave')}</button>
          <button class="reload primary">${t('reloadSave')}</button>
          <button class="cancel">${t('saveCancel')}</button>
          <button class="replace">${t('confirmRestore')}</button>
        </div>
        <button class="continue">${t('saveKeep')}</button>
        <button class="discard">${t('leaveUnsaved')}</button>
        <input type="file" accept=".json,application/json" hidden>
      </div>`;
    document.body.append(modal);
    const q = this.q = selector => modal.querySelector(selector);
    this.titleButton = document.querySelector('#saves');
    this.titleButton.hidden = false;
    this.titleButton.onclick = () => this.show();
    q('.leave').onclick = q('.continue').onclick = () => modal.close();
    q('.reload').onclick = q('.discard').onclick = () => {
      this.slot.sealed = true;
      location.reload();
    };
    q('.retry').onclick = () => {
      this.slot.write(game.S);
      this.render(this.slot.issue ? '' : t('savedNow'));
    };
    q('.backup').onclick = () => this.download();
    const input = q('input');
    q('.pick').onclick = () => { input.value = ''; input.click(); };
    input.onchange = () => this.preview(input.files[0]);
    q('.cancel').onclick = () => { this.pending = null; this.render(); q('.pick').focus(); };
    q('.replace').onclick = () => {
      if (!this.pending || this.slot.sealed) return;
      if (this.slot.write(this.pending, true)) {
        q('.replace').disabled = true;
        q('.feedback').textContent = t('saveComplete');
        location.reload();
      } else {
        this.pending = null;
        this.render();
      }
    };
    modal.onclose = () => { this.pending = null; this.reading = null; input.value = ''; };
    this.notify();
    window.addEventListener('storage', e => {
      if ((e.key == null || e.key === SAVE_KEY) && !game.film.solo) this.check();
    });
    window.addEventListener('pageshow', e => { if (e.persisted) this.check(); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !game.film.solo) this.check();
    });
  }
  check() {
    if (!this.slot.sealed && !this.slot.issue && !this.slot.current()) this.slot.issue ||= 'changed';
    this.notify();
  }
  notify() {
    const issue = this.slot.issue;
    this.titleButton.textContent = t(issue ? 'unsaved' : 'saves');
    const settings = this.g.ui.el.sheet.querySelector('.manage-save');
    if (settings) settings.textContent = t(issue ? 'unsaved' : 'saves');
    if (!issue) { this.notified = ''; return; }
    if (document.hidden || this.notified === issue) return;
    if (this.modal.open) {
      this.pending = null;
      this.reading = null;
      this.render();
      this.notified = issue;
    } else if (this.g.ui.playing && !this.g.film.solo) this.show();
  }
  show(leaving = false) {
    if (this.g.film.solo || this.slot.sealed) return;
    this.leaving = leaving;
    this.g.ui.input?.clear();
    this.g.life?.keep();
    this.notified = this.slot.issue;
    this.pending = null;
    this.render();
    if (!this.modal.open) this.modal.showModal();
  }
  summary(target, save, label) {
    const round = t(save.round === 2 ? 'run2' : 'run1');
    const story = save.done ? t('roundClear', round) : round + ' · ' + t('night', save.night + 1);
    const pet = save.life;
    const lines = [t(label), story, t('saveCount', save.badges.length, save.mail.length)];
    if (pet && !pet.fresh) lines.push(pet.name + ' · ' + t('months', pet.m));
    target.replaceChildren(...lines.map((text, i) => {
      const el = document.createElement(['strong', 'b', 'span', 'span'][i]);
      el.textContent = text;
      return el;
    }));
  }
  render(message = '') {
    const q = this.q, issue = this.slot.issue, confirm = !!this.pending;
    this.summary(q('.current'), this.g.S, 'here');
    q('.incoming').hidden = !confirm;
    if (confirm) this.summary(q('.incoming'), this.pending, 'incoming');
    q('.info').textContent = confirm ? t('overwrite') : issue ? '' : t('saveHint');
    q('.feedback').textContent = message;
    q('.warning').hidden = !issue;
    q('.warning').textContent = issue ? t(issue) : '';
    q('.pick').hidden = confirm || issue === 'changed';
    q('.retry').hidden = confirm || issue !== 'unavailable';
    q('.reload').hidden = issue !== 'changed';
    q('.cancel').hidden = q('.replace').hidden = !confirm;
    q('.discard').hidden = !issue || !this.leaving || confirm || issue === 'changed';
    q('.continue').hidden = !issue || confirm || !this.g.ui.playing;
    q('.backup').textContent = t(this.slot.unreadable && !this.g.ui.playing ? 'originalSave' : 'backup');
    q('.backup').hidden = confirm;
  }
  async preview(file) {
    if (!file) return;
    this.reading = file;
    try {
      if (file.size > MAX_BACKUP) throw new Error();
      const data = await file.text();
      if (this.reading !== file || !this.modal.open || this.slot.issue === 'changed') return;
      this.pending = parseBackup(data);
      this.render();
      this.q('.cancel').focus({ preventScroll: true });
      this.q('.contents').scrollTop = 0;
    } catch {
      if (this.reading === file) this.render(t('wrongSave'));
    }
  }
  download() {
    try {
      const link = document.createElement('a');
      const original = this.slot.unreadable && !this.g.ui.playing;
      const text = original ? this.slot.previous : backupText(this.g.S);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      link.href = url;
      link.download = (original ? 'tanji-original-' : 'tanji-') + new Date().toISOString().slice(0, 19).replaceAll(':', '-') + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { this.render(t('backupError')); }
  }
}
