/**
 * LanguagePicker – wiederverwendbare Sprachauswahl beim Spielstart (VoytsQuest).
 *
 *   import { pickLanguage } from './components/language-picker/LanguagePicker.js';
 *   const lang = await pickLanguage({
 *     languages: [{ code: 'de', name: 'Deutsch' }, { code: 'en', name: 'English' }, { code: 'uk', name: 'Українська' }],
 *     current: 'de',
 *   });
 *
 * - Liegt als HTML-Ebene über dem Spielbereich (nicht über dem Footer) und verschwindet nach der Wahl.
 * - Farben und Schriften kommen aus den CSS-Variablen des Spiels (--game-bg, --game-text, --game-accent,
 *   --game-font-display, --game-font-body).
 * - Bedienung mit Maus, Finger oder Tastatur (Pfeiltasten, Eingabetaste, Ziffern 1–3).
 */

const STYLE_ID = 'vq-language-picker-style';
const CSS = `
.vq-lang {
  position: fixed; left: 0; right: 0; top: 0; bottom: var(--brand-footer-h, 0px);
  z-index: 50; display: flex; align-items: center; justify-content: center;
  background: radial-gradient(ellipse at 50% 40%, #3a2614 0%, var(--game-bg, #1b120b) 70%);
  font-family: var(--game-font-body, Georgia, serif); color: var(--game-text, #e8d6b0);
  opacity: 0; transition: opacity .45s ease; -webkit-user-select: none; user-select: none;
}
.vq-lang.is-visible { opacity: 1; }
.vq-lang__box {
  width: min(560px, calc(100vw - 32px)); padding: clamp(18px, 4vh, 40px) clamp(18px, 4vw, 44px);
  box-sizing: border-box; text-align: center; border-radius: 18px;
  background: linear-gradient(180deg, rgba(251,241,216,.07), rgba(251,241,216,.02));
  border: 1px solid color-mix(in srgb, var(--game-accent, #e0b043) 55%, transparent);
  box-shadow: 0 20px 60px rgba(0,0,0,.45), inset 0 0 0 1px rgba(0,0,0,.35);
}
.vq-lang__icon { width: clamp(34px, 7vh, 54px); height: auto; margin-bottom: clamp(6px, 1.5vh, 14px); }
.vq-lang__title {
  margin: 0; font-family: var(--game-font-display, Georgia, serif); font-weight: 700;
  font-size: clamp(17px, 3.4vh, 26px); line-height: 1.5; letter-spacing: .04em;
  color: var(--game-accent, #e0b043);
}
.vq-lang__title span { display: block; }
.vq-lang__title span + span { font-size: .78em; opacity: .8; }
.vq-lang__list { display: grid; gap: clamp(8px, 1.8vh, 14px); margin-top: clamp(14px, 3.5vh, 30px); }
.vq-lang__btn {
  appearance: none; cursor: pointer; width: 100%; padding: clamp(10px, 2.2vh, 16px) 18px;
  border-radius: 12px; border: 2px solid color-mix(in srgb, var(--game-accent, #e0b043) 70%, transparent);
  background: linear-gradient(180deg, #8a4e22, #5e3215); color: #fbf1d8;
  font-family: var(--game-font-display, Georgia, serif); font-weight: 700; font-size: clamp(18px, 3.4vh, 26px);
  letter-spacing: .05em; box-shadow: 0 4px 0 rgba(0,0,0,.35); transition: transform .12s, filter .12s, box-shadow .12s;
}
.vq-lang__btn:hover, .vq-lang__btn:focus-visible { filter: brightness(1.15); outline: none; box-shadow: 0 0 0 3px rgba(224,176,67,.55), 0 4px 0 rgba(0,0,0,.35); }
.vq-lang__btn:active { transform: translateY(2px); box-shadow: 0 2px 0 rgba(0,0,0,.35); }
.vq-lang__btn.is-current { background: linear-gradient(180deg, #b0762d, #7d4019); }
@media (max-height: 420px) { .vq-lang__icon { display: none; } .vq-lang__list { grid-template-columns: repeat(3, 1fr); } }
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

const ANKH = `<svg class="vq-lang__icon" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><ellipse cx="32" cy="17" rx="9" ry="11"/><path d="M32 28v28M17 33h30"/></g></svg>`;

export function pickLanguage({
  languages,
  current = null,
  titles = ['Sprache wählen', 'Choose your language', 'Оберіть мову'],
  target = document.body,
} = {}) {
  ensureStyle();
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'vq-lang';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', titles.join(' · '));
    root.innerHTML = `<div class="vq-lang__box" style="color: var(--game-accent, #e0b043)">${ANKH}
      <h1 class="vq-lang__title">${titles.map((t) => `<span>${t}</span>`).join('')}</h1>
      <div class="vq-lang__list"></div></div>`;
    const list = root.querySelector('.vq-lang__list');
    const buttons = languages.map((l, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vq-lang__btn' + (l.code === current ? ' is-current' : '');
      b.lang = l.code;
      b.textContent = l.name;
      b.dataset.code = l.code;
      b.addEventListener('click', () => choose(l.code));
      list.appendChild(b);
      return b;
    });
    let done = false;
    const onKey = (e) => {
      const i = buttons.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') buttons[(i + 1) % buttons.length].focus();
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') buttons[(i - 1 + buttons.length) % buttons.length].focus();
      else if (/^[1-9]$/.test(e.key) && buttons[Number(e.key) - 1]) choose(buttons[Number(e.key) - 1].dataset.code);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    function choose(code) {
      if (done) return;
      done = true;
      window.removeEventListener('keydown', onKey, true);
      root.classList.remove('is-visible');
      setTimeout(() => root.remove(), 450);
      resolve(code);
    }
    window.addEventListener('keydown', onKey, true);
    target.appendChild(root);
    requestAnimationFrame(() => root.classList.add('is-visible'));
    const start = buttons.find((b) => b.dataset.code === current) || buttons[0];
    setTimeout(() => start.focus({ preventScroll: true }), 50);
  });
}
