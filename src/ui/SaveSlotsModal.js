import { Modal, openConfirm } from './Modal.js';
import { Button } from './Button.js';
import { showToast } from './Toast.js';
import { SaveManager } from '../systems/SaveManager.js';
import { I18n, T } from '../systems/I18n.js';
import { FONTS } from '../config/constants.js';

/** Spielstand als Datei herunterladen (z. B. um auf einem anderen Gerät weiterzuspielen) */
export function downloadSave(scene, slot = SaveManager.slot) {
  const text = SaveManager.exportSlot(slot);
  if (!text) return false;
  const s = JSON.parse(text);
  const safe = (s.playerName || 'Spielstand').replace(/[^\p{L}\p{N}_-]+/gu, '_');
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${I18n.lang !== 'de' ? 'Secret-of-the-Nile' : 'Geheimnis-des-Nils'}_${safe}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(scene, 'Spielstand als Datei gesichert.', 2200);
    return true;
  } catch (e) {
    showToast(scene, 'Die Datei konnte nicht gespeichert werden.', 2600);
    return false;
  }
}

/** Datei auswählen und in einen Speicherplatz laden */
function pickFile(onText) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.style.display = 'none';
  document.body.appendChild(input);
  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onText(String(reader.result || ''));
    reader.readAsText(file);
  });
  input.click();
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const time = d.toLocaleTimeString(I18n.locale, { hour: '2-digit', minute: '2-digit' });
  return I18n.lang !== 'de' ? `${d.toLocaleDateString(I18n.locale)}, ${time}` : `${d.toLocaleDateString('de-DE')}, ${time} Uhr`;
}

/**
 * Auswahl der drei Speicherplätze.
 * mode 'load': einen Spielstand fortsetzen · mode 'new': Platz für ein neues Abenteuer wählen
 */
export function openSaveSlots(scene, { mode, characters, onPick, onClose }) {
  const m = new Modal(scene, { title: mode === 'new' ? 'Neues Abenteuer – Speicherplatz wählen' : 'Spielstand laden', width: 1020, height: 640, onClose });
  const rowH = 132;
  const top = -150;
  const reopen = () => {
    m.onClose = null;
    m.close();
    openSaveSlots(scene, { mode, characters, onPick, onClose });
  };
  SaveManager.listSlots().forEach(({ slot, save }, i) => {
    const y = top + i * (rowH + 12);
    const box = scene.add.graphics();
    box.fillStyle(0xfbf1d8, 0.9).fillRoundedRect(-470, y - rowH / 2, 940, rowH, 14);
    box.lineStyle(slot === SaveManager.slot && save ? 4 : 2, slot === SaveManager.slot && save ? 0xd9a53a : 0xb8862f, 1).strokeRoundedRect(-470, y - rowH / 2, 940, rowH, 14);
    m.content.add(box);
    m.addText(-446, y - 40, `Platz ${slot}`, { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#9a6a1c', originX: 0, wordWrap: null });
    if (save) {
      const ch = characters.find((c) => c.id === save.characterId);
      if (ch && scene.textures.exists(`char-card-${ch.id}`)) {
        const img = scene.add.image(-318, y + rowH / 2 - 8, `char-card-${ch.id}`).setOrigin(0.5, 1);
        img.setScale((rowH - 20) / img.height);
        m.content.add(img);
      }
      m.addText(-270, y - 44, save.playerName, { fontFamily: FONTS.heading, fontSize: '28px', fontStyle: '700', originX: 0, wordWrap: null });
      const fin = save.flags && save.flags.finaleDone ? ' · Finale geschafft' : '';
      m.addText(-270, y - 6, `${ch ? ch.name : ''} · ${save.completedStations.length} von 16 Stationen · ${save.mode === 'explore' ? T('Erkundungsmodus') : T('{0} Punkte', [save.score])}${T(fin)}`, { fontSize: '19px', originX: 0, wordWrap: null });
      m.addText(-270, y + 24, `Zuletzt gespeichert: ${formatDate(save.updatedAt)}`, { fontSize: '17px', fontStyle: 'italic', color: '#7a5a3a', originX: 0, wordWrap: null });
    } else {
      m.addText(-270, y - 16, 'leer', { fontSize: '24px', fontStyle: 'italic', color: '#9a8a6a', originX: 0, wordWrap: null });
    }
    // Hauptknopf
    const mainLabel = mode === 'new' ? 'Hier beginnen' : 'Weiterspielen';
    const main = new Button(scene, 330, y - 24, mainLabel, {
      width: 210,
      height: 50,
      fontSize: 20,
      onClick: () => {
        const go = () => {
          m.onClose = null;
          m.close();
          onPick(slot);
        };
        if (mode === 'new' && save) {
          openConfirm(scene, {
            title: 'Platz überschreiben?',
            text: `Auf Platz ${slot} spielt schon „${save.playerName}“.\nDieser Spielstand wird überschrieben.`,
            confirmLabel: 'Überschreiben',
            onConfirm: go,
          });
        } else go();
      },
    });
    if (mode === 'load' && !save) main.setEnabled(false).setAlpha(0.45);
    m.content.add(main);
    // kleine Knöpfe: Datei sichern, Datei laden, löschen
    const small = { height: 40, fontSize: 15, style: 'secondary', font: FONTS.body };
    const exp = new Button(scene, 186, y + 34, 'Als Datei sichern', { ...small, width: 150, onClick: () => downloadSave(scene, slot) });
    const imp = new Button(scene, 340, y + 34, 'Datei laden', {
      ...small,
      width: 130,
      onClick: () =>
        pickFile((text) => {
          const incoming = SaveManager.readExport(text);
          if (!incoming) {
            showToast(scene, 'Diese Datei ist kein Spielstand von „Das Geheimnis des Nils“.', 2800);
            return;
          }
          const doImport = () => {
            SaveManager.importSlot(slot, text);
            showToast(scene, `Spielstand von „${incoming.playerName}“ auf Platz ${slot} geladen.`, 2800);
            reopen();
          };
          if (save) {
            openConfirm(scene, { title: 'Platz überschreiben?', text: `Der Spielstand von „${save.playerName}“ auf Platz ${slot}\nwird durch „${incoming.playerName}“ aus der Datei ersetzt.`, confirmLabel: 'Ersetzen', onConfirm: doImport });
          } else doImport();
        }),
    });
    const del = new Button(scene, 448, y + 34, '✕', {
      ...small,
      width: 44,
      font: 'Arial, sans-serif',
      onClick: () =>
        openConfirm(scene, {
          title: 'Spielstand löschen?',
          text: `Der Spielstand von „${save.playerName}“ auf Platz ${slot}\nwird endgültig gelöscht.`,
          confirmLabel: 'Löschen',
          onConfirm: () => {
            SaveManager.deleteSlot(slot);
            reopen();
          },
        }),
    });
    if (!save) {
      exp.setVisible(false);
      del.setVisible(false);
    }
    m.content.add([exp, imp, del]);
  });
  m.addText(0, 268, 'Tipp: Mit „Als Datei sichern“ kannst du dein Abenteuer auf einem anderen Gerät mit „Datei laden“ fortsetzen.', {
    fontSize: '17px',
    fontStyle: 'italic',
    color: '#7a5a3a',
    align: 'center',
  });
  return m;
}
