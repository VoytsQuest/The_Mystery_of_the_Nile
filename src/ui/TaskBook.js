import { Modal } from './Modal.js';
import { FONTS } from '../config/constants.js';
import { stationBadgeTexture } from './StationIcons.js';
import { itemTexture, coinTexture, starTexture } from './ItemIcons.js';
import { SaveManager } from '../systems/SaveManager.js';

/**
 * Aufgabenbuch: aktuelle Mission mit Hinweis, Wissensfragmente, Münzen/Punkte
 * und die Liste aller 16 Missionen (erledigt / aktuell / gesperrt).
 */
export function openTaskBook(scene, { stations, goal, objectiveText, onClose, onAnimalBook }) {
  const save = SaveManager.load();
  const m = new Modal(scene, { title: 'Aufgabenbuch', width: 1200, height: 690, onClose });
  const g = scene.add.graphics();
  // Buchfalz in der Mitte
  g.fillStyle(0x7a5a3a, 0.18).fillRect(-8, -250, 16, 560);
  g.lineStyle(2, 0xb8862f, 0.6).lineBetween(0, -250, 0, 310);
  m.content.add(g);

  const head = (x, y, text) =>
    m.addText(x, y, text, { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#7d4019', originX: 0, align: 'left', wordWrap: null });

  // ---- linke Seite
  const L = -560;
  head(L, -250, 'Aktuelle Mission');
  if (goal) {
    const b = scene.add.image(L + 46, -168, stationBadgeTexture(scene, goal, 84, SaveManager.stationState(goal.id)));
    m.content.add(b);
    m.addText(L + 100, -206, `Station ${goal.id}: ${goal.title}`, {
      fontFamily: FONTS.heading,
      fontSize: '21px',
      fontStyle: '700',
      originX: 0,
      align: 'left',
      wordWrap: { width: 420, useAdvancedWrap: true },
    });
    m.addText(L + 100, -138, `Tipp: ${goal.hint || ''}`, { fontSize: '19px', fontStyle: 'italic', color: '#5c4128', originX: 0, align: 'left', wordWrap: { width: 420 } });
  } else {
    m.addText(L, -206, objectiveText || '', { fontSize: '21px', originX: 0, align: 'left', wordWrap: { width: 520 } });
  }

  const fragCount = stations.filter((s) => save.inventory[`fragment-${s.id}`]).length;
  head(L, -40, `Wissensfragmente  ${fragCount} / 16`);
  stations.forEach((st, i) => {
    const has = !!save.inventory[`fragment-${st.id}`];
    const x = L + 32 + (i % 8) * 66;
    const y = 30 + Math.floor(i / 8) * 70;
    const img = scene.add.image(x, y, itemTexture(scene, 'fragment', 60, st, !has));
    const num = scene.add.text(x + 22, y + 22, String(st.id), { fontFamily: FONTS.heading, fontSize: '13px', fontStyle: '700', color: has ? '#7d4019' : '#a08a6a' }).setOrigin(0.5);
    m.content.add([img, num]);
  });

  head(L, 140, 'Deine Schätze');
  const stat = (x, icon, text) => {
    m.content.add(scene.add.image(x + 18, 200, icon));
    m.addText(x + 44, 186, text, { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', originX: 0, align: 'left', wordWrap: null });
  };
  if (save.mode === 'explore') {
    m.addText(L, 186, 'Erkundungsmodus – ohne Punkte', { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#7a4a14', originX: 0, align: 'left', wordWrap: null });
  } else {
    stat(L, coinTexture(scene, 34), `${save.coins}`);
    stat(L + 160, starTexture(scene, 34), `${save.score} Punkte`);
  }
  const finds = Object.entries(save.inventory).filter(([k]) => !k.startsWith('fragment')).reduce((a, [, v]) => a + v, 0);
  const animalsSeen = (save.animals || []).length;
  m.addButton(L + 120, 282, `Tierbuch  ${animalsSeen} / 22`, () => {
    m.onClose = null;
    m.close();
    onAnimalBook && onAnimalBook();
  }, { width: 240, height: 50, fontSize: 19, style: 'secondary' });
  m.addText(L, 228, `Fundstücke im Inventar: ${finds}   ·   Entdeckte Orte: ${save.discoveredStations.length} / 16`, {
    fontSize: '18px',
    color: '#5c4128',
    originX: 0,
    align: 'left',
    wordWrap: null,
  });

  // ---- rechte Seite: alle Missionen
  const R = 40;
  head(R, -250, 'Missionen');
  stations.forEach((st, i) => {
    const col = i < 8 ? 0 : 1;
    const row = i % 8;
    const x = R + col * 262;
    const y = -206 + row * 62;
    const state = SaveManager.stationState(st.id);
    const isGoal = goal && goal.id === st.id;
    const bg = scene.add.graphics();
    bg.fillStyle(isGoal ? 0xf6d77a : 0xfbf1d8, isGoal ? 0.55 : state === 'locked' ? 0.35 : 0.8).fillRoundedRect(x, y, 250, 54, 10);
    bg.lineStyle(2, isGoal ? 0xb8862f : 0xd9c39a, 1).strokeRoundedRect(x, y, 250, 54, 10);
    const badge = scene.add.image(x + 30, y + 27, stationBadgeTexture(scene, st, 84, state)).setScale(0.48);
    const t = scene.add.text(x + 60, y + 8, st.short, { fontFamily: FONTS.heading, fontSize: '16px', fontStyle: '700', color: state === 'locked' ? '#8a7458' : '#3b2614' });
    const label = state === 'done' ? 'erledigt ✓' : isGoal ? 'aktuelle Mission ▸' : state === 'open' ? 'freigeschaltet' : 'gesperrt';
    const color = state === 'done' ? '#2e6a1e' : isGoal ? '#7d4019' : '#8a7458';
    const s = scene.add.text(x + 60, y + 30, label, { fontFamily: FONTS.body, fontSize: '15px', fontStyle: state === 'locked' ? 'italic' : '700', color });
    m.content.add([bg, badge, t, s]);
  });
  return m;
}
