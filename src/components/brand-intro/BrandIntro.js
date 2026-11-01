/**
 * BrandIntro – kurzes Logo-Video vor dem Spiel (VoytsQuest), wiederverwendbar.
 *
 *   import { playBrandIntro } from './components/brand-intro/BrandIntro.js';
 *   await playBrandIntro({ sources: [{ src: 'assets/intro/voytsquest-intro.webm', type: 'video/webm' }, …] });
 *
 * - Liegt über dem Spielbereich (nicht über dem Footer). Antippen, Klick, Leertaste, Eingabe oder ESC überspringen.
 * - Das Video beginnt auf hellem Papier und blendet am Ende ins Dunkle ab; die Ränder folgen der Farbe.
 * - Spielt das Video nicht (z. B. Autoplay blockiert, Datei fehlt), endet das Intro sofort – das Spiel startet trotzdem.
 * - Gibt ein Versprechen zurück, das nach dem Ende (oder Überspringen) erfüllt wird.
 */

const STYLE_ID = 'vq-brand-intro-style';
const CSS = `
.vq-intro {
  position: fixed; left: 0; right: 0; top: 0; bottom: var(--brand-footer-h, 0px); z-index: 60;
  display: flex; align-items: center; justify-content: center; overflow: hidden;
  background: #fdfbf6; transition: background-color .8s ease, opacity .5s ease; cursor: pointer;
}
.vq-intro.is-dark { background: var(--game-bg, #1b120b); }
.vq-intro.is-leaving { opacity: 0; }
.vq-intro video { width: 100%; height: 100%; object-fit: contain; display: block; background: transparent; }
.vq-intro__skip {
  position: absolute; right: clamp(10px, 2vw, 22px); bottom: clamp(10px, 2vh, 20px);
  appearance: none; cursor: pointer; padding: 8px 16px; border-radius: 999px;
  border: 1px solid rgba(122, 90, 58, .45); background: rgba(253, 251, 246, .75); color: #5a3a1e;
  font-family: var(--game-font-body, Georgia, serif); font-size: clamp(13px, 2.2vh, 16px); letter-spacing: .03em;
  opacity: 0; transition: opacity .4s ease .6s, background .2s;
}
.vq-intro.is-ready .vq-intro__skip { opacity: .85; }
.vq-intro__skip:hover, .vq-intro__skip:focus-visible { opacity: 1; background: #fff; outline: none; }
.vq-intro.is-dark .vq-intro__skip { background: rgba(27, 18, 11, .6); color: #e8d6b0; border-color: rgba(224, 176, 67, .4); }
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export function playBrandIntro({ sources, skipLabel = 'Skip ▸', muted = false, darkAt = 4.7, target = document.body, maxWait = 12000 } = {}) {
  ensureStyle();
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'vq-intro';
    root.setAttribute('aria-label', 'VoytsQuest – Learn. Play. Explore.');
    const video = document.createElement('video');
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'auto';
    video.muted = muted;
    (sources || []).forEach((s) => {
      const el = document.createElement('source');
      el.src = s.src;
      if (s.type) el.type = s.type;
      video.appendChild(el);
    });
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'vq-intro__skip';
    skip.textContent = skipLabel;
    root.append(video, skip);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      window.removeEventListener('keydown', onKey, true);
      root.classList.add('is-dark', 'is-leaving');
      setTimeout(() => {
        video.pause();
        root.remove();
      }, 520);
      resolve();
    };
    const onKey = (e) => {
      if ([' ', 'Enter', 'Escape'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    };
    root.addEventListener('click', finish);
    window.addEventListener('keydown', onKey, true);
    video.addEventListener('ended', finish);
    // Erst aufgeben, wenn auch die letzte Videoquelle nicht abspielbar ist
    const last = video.querySelector('source:last-of-type');
    (last || video).addEventListener('error', finish);
    video.addEventListener('timeupdate', () => {
      if (video.currentTime >= darkAt) root.classList.add('is-dark');
    });
    video.addEventListener('playing', () => root.classList.add('is-ready'));
    // Sicherheitsnetz: nie länger als maxWait warten
    const guard = setTimeout(finish, maxWait);

    target.appendChild(root);
    const p = video.play();
    if (p && p.catch) {
      p.catch(() => {
        // Mit Ton blockiert? Stumm noch einmal versuchen, sonst überspringen.
        video.muted = true;
        video.play().catch(finish);
      });
    }
  });
}
