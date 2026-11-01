import { Modal } from './Modal.js';
import { FONTS } from '../config/constants.js';
import { SaveManager } from '../systems/SaveManager.js';
import { POINTS } from '../systems/Progress.js';
import { coinTexture, starTexture } from './ItemIcons.js';

/** Steckbrief eines beobachteten Tieres */
export function openAnimalCard(scene, { species, first }, onClose) {
  const m = new Modal(scene, { title: species.name, width: 860, height: 470, onClose });
  const g = scene.add.graphics();
  g.fillStyle(0xe8c98a, 0.45).fillRoundedRect(-390, -130, 300, 290, 16);
  g.lineStyle(2, 0xb8862f, 0.8).strokeRoundedRect(-390, -130, 300, 290, 16);
  const img = scene.add.image(-240, 140, `animal-card-${species.id}`).setOrigin(0.5, 1);
  const k = Math.min(1, 270 / img.width, 260 / img.height);
  img.setScale(k);
  m.content.add([g, img]);
  m.addText(-60, -120, species.fact, { fontSize: '25px', originX: 0, align: 'left', lineSpacing: 8, wordWrap: { width: 430, useAdvancedWrap: true } });
  if (first) {
    m.addText(-60, 70, 'Neu im Tierbuch!', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#2e6a1e', originX: 0, wordWrap: null });
    m.content.add(scene.add.image(-44, 128, starTexture(scene, 28)));
    m.addText(-24, 114, `+${POINTS.animalObserved}`, { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', originX: 0, wordWrap: null });
    m.content.add(scene.add.image(60, 128, coinTexture(scene, 28)));
    m.addText(80, 114, '+1', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', originX: 0, wordWrap: null });
  }
  const seen = (SaveManager.load().animals || []).length;
  m.addText(0, 186, `Tierbuch: ${seen} von 22 Tieren beobachtet`, { fontSize: '18px', fontStyle: 'italic', color: '#7a5a3a', align: 'center', wordWrap: null });
  return m;
}

/** Tierbuch: alle 22 Tiere – unbekannte als Schattenbild */
export function openAnimalBook(scene, speciesList, onClose) {
  const seen = new Set(SaveManager.load().animals || []);
  const m = new Modal(scene, { title: `Tierbuch  ${seen.size} / ${speciesList.length}`, width: 1160, height: 690, onClose });
  const cols = 8;
  const cw = 128;
  const ch = 112;
  const x0 = -((cols - 1) * cw) / 2;
  const detail = m.addText(0, 236, 'Tippe auf ein Tier, das du schon beobachtet hast.', { fontSize: '21px', align: 'center', wordWrap: { width: 1000 } });
  const sel = scene.add.graphics();
  m.content.add(sel);
  speciesList.forEach((sp, i) => {
    const x = x0 + (i % cols) * cw;
    const y = -200 + Math.floor(i / cols) * ch;
    const known = seen.has(sp.id);
    const bg = scene.add.graphics();
    bg.fillStyle(known ? 0xfbf1d8 : 0xd9c39a, known ? 0.9 : 0.45).fillRoundedRect(x - 58, y - 48, 116, 104, 10);
    bg.lineStyle(2, 0xb8862f, known ? 0.9 : 0.4).strokeRoundedRect(x - 58, y - 48, 116, 104, 10);
    const img = scene.add.image(x, y + 26, known ? `animal-card-${sp.id}` : `animal-shadow-${sp.id}`).setOrigin(0.5, 1);
    img.setScale(Math.min(100 / img.width, 66 / img.height));
    const name = scene.add
      .text(x, y + 40, known ? sp.name : '???', { fontFamily: FONTS.heading, fontSize: '14px', fontStyle: '700', color: known ? '#3b2614' : '#8a7458' })
      .setOrigin(0.5);
    const zone = scene.add.zone(x, y + 4, 116, 104).setInteractive({ useHandCursor: known });
    zone.on('pointerup', () => {
      if (!known) {
        detail.setText('Dieses Tier hast du noch nicht beobachtet. Halte die Augen offen!');
        return;
      }
      sel.clear().lineStyle(4, 0xe0b043, 1).strokeRoundedRect(x - 60, y - 50, 120, 108, 12);
      detail.setText(`${sp.name}: ${sp.fact}`);
    });
    m.content.add([bg, img, name, zone]);
  });
  return m;
}
