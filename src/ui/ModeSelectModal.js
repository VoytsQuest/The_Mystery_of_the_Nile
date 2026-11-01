import { Modal } from './Modal.js';
import { FONTS } from '../config/constants.js';

/** Auswahl beim neuen Spiel: Abenteuer (mit Punkten und Urkunde) oder Erkundungsmodus (alles offen) */
export function openModeSelect(scene, { onPick, onClose }) {
  const m = new Modal(scene, { title: 'Wie möchtest du spielen?', width: 1000, height: 560, onClose });
  const card = (x, title, lines, label, mode, primary) => {
    const g = scene.add.graphics();
    g.fillStyle(0xfbf1d8, 0.92).fillRoundedRect(x - 225, -190, 450, 360, 16);
    g.lineStyle(primary ? 4 : 2, primary ? 0xd9a53a : 0xb8862f, 1).strokeRoundedRect(x - 225, -190, 450, 360, 16);
    m.content.add(g);
    m.addText(x, -150, title, { fontFamily: FONTS.heading, fontSize: '30px', fontStyle: '700', color: '#7a4a14', wordWrap: null });
    m.addText(x, -60, lines.map((l) => `•  ${l}`).join('\n'), { fontSize: '20px', align: 'left', lineSpacing: 8, wordWrap: { width: 390 } });
    m.addButton(x, 112, label, () => {
      m.onClose = null;
      m.close();
      onPick(mode);
    }, { width: 300, height: 58, fontSize: 22, style: primary ? undefined : 'secondary' });
  };
  card(-240, 'Abenteuer', ['Stationen nacheinander freischalten', 'Punkte und Goldmünzen sammeln', 'Bestenliste', 'Urkunde am Ende'], 'Abenteuer starten', 'adventure', true);
  card(240, 'Erkundungsmodus', ['Alle 16 Stationen sind sofort offen', 'Frei üben und entdecken', 'Keine Punkte und Münzen', 'Keine Urkunde am Ende'], 'Frei erkunden', 'explore', false);
  m.addText(0, 222, 'Tipp: Der Erkundungsmodus eignet sich zum Wiederholen einzelner Themen im Unterricht.', { fontSize: '17px', fontStyle: 'italic', color: '#7a5a3a', align: 'center' });
  return m;
}
