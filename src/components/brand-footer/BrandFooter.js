/**
 * BrandFooter – wiederverwendbarer Footer für Lernspiele (VoytsQuest).
 *
 * Einsatz in einem neuen Spiel:
 *   import { mountBrandFooter } from './components/brand-footer/BrandFooter.js';
 *   mountBrandFooter({ gameSelector: '#game' });
 *
 * - Der Footer liegt unter dem Spielbereich und verkleinert diesen um seine eigene Höhe
 *   (CSS-Variable --brand-footer-h). So überdeckt er nie Spielinhalte oder Bedienelemente.
 * - Farben und Schriften übernimmt er automatisch aus dem Spiel: aus den CSS-Variablen
 *   --game-bg, --game-text, --game-accent, --game-font-display, --game-font-body
 *   (falls vorhanden), sonst aus der Hintergrundfarbe von <body>.
 * - Alle Texte lassen sich überschreiben (z. B. für andere Sprachen).
 */

const DEFAULTS = {
  brand: 'VoytsQuest',
  slogan: 'Learn. Play. Explore.',
  year: new Date().getFullYear(),
  rights: 'Alle Rechte vorbehalten.',
  gameSelector: '#game',
  target: null, // Standard: document.body
  theme: {}, // { background, text, accent, fontDisplay, fontBody }
};

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function resolveTheme(theme) {
  const bodyBg = getComputedStyle(document.body).backgroundColor || '#1b120b';
  return {
    background: theme.background || cssVar('--game-bg') || bodyBg,
    text: theme.text || cssVar('--game-text') || '#e8d6b0',
    accent: theme.accent || cssVar('--game-accent') || '#e0b043',
    fontDisplay: theme.fontDisplay || cssVar('--game-font-display') || 'Georgia, serif',
    fontBody: theme.fontBody || cssVar('--game-font-body') || 'Georgia, serif',
  };
}

export function mountBrandFooter(options = {}) {
  const o = { ...DEFAULTS, ...options, theme: { ...DEFAULTS.theme, ...(options.theme || {}) } };
  const t = resolveTheme(o.theme);
  const footer = document.createElement('footer');
  footer.className = 'brand-footer';
  footer.setAttribute('role', 'contentinfo');
  footer.style.setProperty('--bf-bg', t.background);
  footer.style.setProperty('--bf-text', t.text);
  footer.style.setProperty('--bf-accent', t.accent);
  footer.style.setProperty('--bf-font-display', t.fontDisplay);
  footer.style.setProperty('--bf-font-body', t.fontBody);
  footer.innerHTML = `
    <div class="brand-footer__inner">
      <span class="brand-footer__brand"></span>
      <span class="brand-footer__sep" aria-hidden="true">·</span>
      <span class="brand-footer__slogan"></span>
      <span class="brand-footer__sep" aria-hidden="true">·</span>
      <span class="brand-footer__copy"></span>
    </div>`;
  const set = (sel, text) => (footer.querySelector(sel).textContent = text);
  const render = () => {
    set('.brand-footer__brand', o.brand);
    set('.brand-footer__slogan', o.slogan);
    set('.brand-footer__copy', `© ${o.year} ${o.brand}. ${o.rights}`);
  };
  render();
  (o.target || document.body).appendChild(footer);
  document.documentElement.classList.add('has-brand-footer');

  // Spielbereich oberhalb des Footers halten (die Engine skaliert sich beim Größenwechsel selbst)
  const sync = () => {
    document.documentElement.style.setProperty('--brand-footer-h', `${footer.offsetHeight}px`);
    window.dispatchEvent(new Event('resize'));
  };
  sync();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
  if (ro) ro.observe(footer);
  else window.addEventListener('resize', () => document.documentElement.style.setProperty('--brand-footer-h', `${footer.offsetHeight}px`));

  return {
    element: footer,
    /** Texte ändern, z. B. beim Sprachwechsel */
    update(texts = {}) {
      Object.assign(o, texts);
      render();
    },
    destroy() {
      if (ro) ro.disconnect();
      footer.remove();
      document.documentElement.classList.remove('has-brand-footer');
      document.documentElement.style.removeProperty('--brand-footer-h');
      window.dispatchEvent(new Event('resize'));
    },
  };
}
