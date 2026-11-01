import { Modal } from './Modal.js';
import { FONTS } from '../config/constants.js';
import { itemTexture, coinTexture } from './ItemIcons.js';
import { SaveManager } from '../systems/SaveManager.js';
import { AudioManager } from '../systems/AudioManager.js';

/** Inventar: Gegenstände und Wissensfragmente mit Beschreibung */
export function openInventory(scene, catalog, onClose) {
  const save = SaveManager.load();
  const m = new Modal(scene, { title: 'Inventar', width: 960, height: 620, onClose });
  m.content.add(scene.add.image(-400, -228, coinTexture(scene, 34)));
  m.addText(-374, -244, `${save.coins} Goldmünzen`, { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', originX: 0, align: 'left', wordWrap: null });

  const owned = Object.entries(save.inventory)
    .filter(([id, n]) => n > 0 && catalog[id])
    .map(([id, n]) => ({ item: catalog[id], n }))
    .sort((a, b) => (a.item.kind === b.item.kind ? a.item.id.localeCompare(b.item.id, 'de', { numeric: true }) : a.item.kind === 'fragment' ? 1 : -1));

  const cols = 8;
  const size = 88;
  const gap = 12;
  const startX = -((cols * size + (cols - 1) * gap) / 2) + size / 2;
  const detailName = m.addText(0, 128, '', { fontFamily: FONTS.heading, fontSize: '24px', fontStyle: '700', align: 'center' });
  const detailText = m.addText(0, 166, '', { fontSize: '21px', align: 'center', wordWrap: { width: 780 } });
  let selected = null;
  const g = scene.add.graphics();
  m.content.add(g);
  const slots = [];
  for (let i = 0; i < cols * 3; i++) {
    const x = startX + (i % cols) * (size + gap);
    const y = -150 + Math.floor(i / cols) * (size + gap);
    slots.push({ x, y });
  }
  const drawSlots = () => {
    g.clear();
    slots.forEach((s, i) => {
      const sel = selected === i;
      g.fillStyle(sel ? 0xf6d77a : 0x7a5a3a, sel ? 0.5 : 0.16).fillRoundedRect(s.x - size / 2, s.y - size / 2, size, size, 10);
      g.lineStyle(sel ? 3 : 2, 0xb8862f, sel ? 1 : 0.6).strokeRoundedRect(s.x - size / 2, s.y - size / 2, size, size, 10);
    });
  };
  const select = (i) => {
    selected = i;
    drawSlots();
    const o = owned[i];
    AudioManager.sfx('klick', 0.4);
    detailName.setText(o.item.name + (o.n > 1 ? ` (×${o.n})` : ''));
    detailText.setText(o.item.text);
  };
  drawSlots();
  owned.slice(0, slots.length).forEach((o, i) => {
    const s = slots[i];
    const img = scene.add.image(s.x, s.y, itemTexture(scene, o.item.icon, 72, o.item.station || null)).setInteractive({ useHandCursor: true });
    img.on('pointerup', () => select(i));
    m.content.add(img);
    if (o.n > 1) m.content.add(scene.add.text(s.x + 34, s.y + 32, `×${o.n}`, { fontFamily: FONTS.heading, fontSize: '16px', fontStyle: '700', color: '#3b2614' }).setOrigin(1));
  });
  if (!owned.length) {
    detailText.setText('Noch leer. Sammle Fundstücke in der Welt und löse Stationen, um Wissensfragmente zu bekommen.');
  } else {
    detailText.setText('Tippe auf einen Gegenstand, um mehr darüber zu erfahren.');
  }
  return m;
}
