import { Modal, openConfirm } from './Modal.js';
import { Button } from './Button.js';
import { Settings } from '../systems/Settings.js';
import { SaveManager } from '../systems/SaveManager.js';
import { FONTS } from '../config/constants.js';
import { I18n, LANGUAGES } from '../systems/I18n.js';

/** Anleitung mit Steuerung für Tastatur und Tablet */
export function openHelpModal(scene, onClose) {
  const m = new Modal(scene, { title: 'Anleitung', width: 940, height: 640, onClose });
  m.addText(
    0,
    -190,
    'Eine wertvolle Schriftrolle ist verschwunden! Reise durch das Alte Ägypten und löse die 16 Stationen. Mit allen 16 Wissensfragmenten öffnet sich das Tor zur großen Pyramide.',
    { align: 'center', fontSize: '23px' },
  );
  const rows = [
    ['Laufen', 'W A S D / Pfeiltasten', 'Joystick links unten'],
    ['Sprechen / Benutzen', 'E', 'Sprechblasen-Knopf'],
    ['Dialog weiter', 'Leertaste oder Klick', 'Auf das Textfenster tippen'],
    ['Aufgabenbuch · Inventar · Karte', 'B · I · M', 'Knöpfe oben rechts'],
    ['Tierbuch', 'T', 'im Aufgabenbuch'],
    ['Pause', 'ESC', 'Zahnrad oben rechts'],
    ['Speichern', 'ESC → Spiel speichern', 'Zahnrad → Spiel speichern'],
  ];
  const head = { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#7d4019' };
  m.addText(-250, -70, 'Aktion', { ...head, originX: 0.5 });
  m.addText(30, -70, 'Computer', { ...head, originX: 0.5 });
  m.addText(290, -70, 'Tablet', { ...head, originX: 0.5 });
  rows.forEach((r, i) => {
    const y = -40 + i * 36;
    m.addText(-250, y, r[0], { fontSize: '21px', fontStyle: '700', wordWrap: null });
    m.addText(30, y, r[1], { fontSize: '21px', wordWrap: null });
    m.addText(290, y, r[2], { fontSize: '21px', wordWrap: null });
  });
  m.addText(0, 210, 'Goldmünzen und Punkte sind nur Spielbelohnungen – echte Münzen gab es lange nicht (mehr an Station 9).', {
    fontSize: '18px',
    fontStyle: 'italic',
    color: '#7a5a3a',
    align: 'center',
  });
  m.addButton(0, 262, 'Verstanden', () => m.close());
  return m;
}

/** Einstellungen: Musik, Geräusche, Textgeschwindigkeit, Spielstand löschen */
export function openSettingsModal(scene, { onClose, allowDelete = true, onDeleted } = {}) {
  const m = new Modal(scene, { title: 'Einstellungen', width: 760, height: allowDelete ? 680 : 600, onClose });
  const s = Settings.get();
  const rowY = [-180, -105, -30];

  const toggle = (y, label, key) => {
    m.addText(-300, y - 16, label, { fontSize: '26px', originX: 0, wordWrap: null });
    const b = m.addButton(200, y, Settings.get()[key] ? 'An' : 'Aus', () => {
      const v = !Settings.get()[key];
      Settings.set({ [key]: v });
      b.setLabel(v ? 'An' : 'Aus');
    }, { width: 180, height: 58, style: 'secondary' });
  };
  toggle(rowY[0], 'Musik', 'music');
  toggle(rowY[1], 'Geräusche', 'sound');

  m.addText(-300, rowY[2] - 16, 'Textgeschwindigkeit', { fontSize: '26px', originX: 0, wordWrap: null });
  const order = ['langsam', 'normal', 'schnell'];
  const speedBtn = m.addButton(200, rowY[2], cap(s.textSpeed), () => {
    const next = order[(order.indexOf(Settings.get().textSpeed) + 1) % order.length];
    Settings.set({ textSpeed: next });
    speedBtn.setLabel(cap(next));
  }, { width: 180, height: 58, style: 'secondary' });

  m.addText(-300, rowY[2] + 59, 'Lautstärke Musik', { fontSize: '26px', originX: 0, wordWrap: null });
  const vols = ['leise', 'mittel', 'laut'];
  const volBtn = m.addButton(200, rowY[2] + 75, cap(Settings.get().musicVolume || 'mittel'), () => {
    const nextV = vols[(vols.indexOf(Settings.get().musicVolume) + 1) % vols.length];
    Settings.set({ musicVolume: nextV });
    volBtn.setLabel(cap(nextV));
  }, { width: 180, height: 58, style: 'secondary' });

  // Sprache: Deutsch / English / Українська – das Spiel startet danach neu, der Spielstand bleibt erhalten
  m.addText(-300, rowY[2] + 134, 'Sprache · Language · Мова', { fontSize: '24px', originX: 0, wordWrap: null });
  m.addButton(200, rowY[2] + 150, LANGUAGES[I18n.lang], () => openLanguageChoice(scene), { width: 200, height: 58, style: 'secondary' });

  if (allowDelete) {
    const del = new Button(scene, 0, 250, `Spielstand löschen (Platz ${SaveManager.slot})`, {
      width: 320,
      height: 58,
      fontSize: 22,
      onClick: () => {
        if (!SaveManager.exists()) {
          del.setLabel('Kein Spielstand');
          return;
        }
        openConfirm(scene, {
          title: 'Spielstand löschen?',
          text: 'Der gespeicherte Fortschritt geht dabei verloren.',
          confirmLabel: 'Löschen',
          onConfirm: () => {
            SaveManager.clear();
            del.setLabel('Gelöscht');
            onDeleted && onDeleted();
          },
        });
      },
    });
    m.content.add(del);
  }
  return m;
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const RESTART_TEXT = {
  de: { title: 'Auf Deutsch umstellen?', text: 'Das Spiel startet neu auf Deutsch.\nDein Spielstand bleibt erhalten.', ok: 'Deutsch' },
  en: { title: 'Switch to English?', text: 'The game restarts in English.\nYour saved progress is kept.', ok: 'English' },
  uk: { title: 'Перейти на українську?', text: 'Гра перезапуститься українською.\nТвоє збереження залишиться.', ok: 'Українська' },
};

/** Sprachwahl in den Einstellungen: drei Knöpfe, danach Neustart in der neuen Sprache */
function openLanguageChoice(scene) {
  const m = new Modal(scene, { title: 'Sprache · Language · Мова', width: 620, height: 470, depth: 1050 });
  Object.entries(LANGUAGES).forEach(([code, name], i) => {
    const b = m.addButton(0, -95 + i * 82, name, () => {
      if (code === I18n.lang) {
        m.close();
        return;
      }
      const t = RESTART_TEXT[code];
      m.close();
      openConfirm(scene, {
        title: t.title,
        text: t.text,
        confirmLabel: t.ok,
        onConfirm: () => {
          const ui = scene.scene.get('UIScene');
          if (ui && ui.sys.isActive() && ui.saveGame) ui.saveGame(true);
          I18n.setLanguage(code);
          // Nach dem Sprachwechsel nicht erneut Sprachauswahl und Intro zeigen
          try {
            sessionStorage.setItem('geheimnis-des-nils.direktstart', '1');
          } catch (e) {
            /* egal */
          }
          window.location.reload();
        },
      });
    }, { width: 340, height: 64, fontSize: 26, style: code === I18n.lang ? undefined : 'secondary' });
    b.label && (b.label.noTranslate = true);
  });
}
