import { Modal } from './Modal.js';
import { FONTS } from '../config/constants.js';
import { Highscores } from '../systems/Highscores.js';
import { coinTexture, starTexture } from './ItemIcons.js';

/** Bestenliste (Top 10, in diesem Browser gespeichert) */
export function openHighscores(scene, { currentRunId = null, characters = [], onClose } = {}) {
  const m = new Modal(scene, { title: 'Bestenliste', width: 880, height: 640, onClose });
  const list = Highscores.list();
  const cols = { rank: -360, name: -300, char: -60, st: 150, coins: 250, pts: 380 };
  const head = { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#7d4019', wordWrap: null };
  m.addText(cols.rank, -214, 'Platz', { ...head, originX: 0.5 });
  m.addText(cols.name, -214, 'Name', { ...head, originX: 0 });
  m.addText(cols.char, -214, 'Figur', { ...head, originX: 0 });
  m.addText(cols.st, -214, 'Stationen', { ...head, originX: 0.5 });
  m.content.add(scene.add.image(cols.coins, -202, coinTexture(scene, 26)));
  m.content.add(scene.add.image(cols.pts - 10, -202, starTexture(scene, 26)));
  if (!list.length) {
    m.addText(0, -60, 'Noch keine Einträge.\nLöse Aufgaben und sammle Punkte – dann erscheint dein Name hier!', {
      fontSize: '24px',
      align: 'center',
    });
  }
  list.forEach((e, i) => {
    const y = -178 + i * 40;
    const mine = e.runId === currentRunId;
    const g = scene.add.graphics();
    g.fillStyle(mine ? 0xf6d77a : i % 2 ? 0xfbf1d8 : 0xefe0bc, mine ? 0.7 : 0.6).fillRoundedRect(-390, y - 2, 800, 36, 8);
    m.content.add(g);
    const row = { fontSize: '21px', fontStyle: mine ? '700' : '400', wordWrap: null };
    const medal = ['#d9a53a', '#a8a8a8', '#b87333'][i];
    if (medal) {
      const c = scene.add.circle(cols.rank, y + 16, 14, Phaser_color(medal)).setStrokeStyle(2, 0x3d2412);
      m.content.add(c);
    }
    m.addText(cols.rank, y + 3, String(i + 1), { ...row, fontFamily: FONTS.heading, fontStyle: '700', originX: 0.5 });
    m.addText(cols.name, y + 3, e.name, { ...row, originX: 0 });
    const ch = characters.find((c) => c.id === e.characterId);
    m.addText(cols.char, y + 3, ch ? ch.name.replace(/^(Junger?|Young|Юна|Юний) /, '') : '', { ...row, fontSize: '18px', color: '#5c4128', originX: 0 });
    m.addText(cols.st, y + 3, `${e.stations} / 16`, { ...row, originX: 0.5 });
    m.addText(cols.coins, y + 3, String(e.coins), { ...row, originX: 0.5 });
    m.addText(cols.pts + 30, y + 3, String(e.score), { ...row, fontFamily: FONTS.heading, fontStyle: '700', originX: 1 });
  });
  m.addText(0, 252, 'Die Bestenliste wird nur auf diesem Gerät gespeichert.', { fontSize: '17px', fontStyle: 'italic', color: '#7a5a3a', align: 'center' });
  return m;
}

function Phaser_color(hex) {
  return parseInt(hex.slice(1), 16);
}
