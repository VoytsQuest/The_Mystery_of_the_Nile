import { Modal } from './Modal.js';
import { stationBadgeTexture } from './StationIcons.js';
import { SaveManager } from '../systems/SaveManager.js';
import { FONTS } from '../config/constants.js';

/**
 * Weltkarte: verkleinerte Ansicht der echten Spielwelt mit allen 16 Stationen,
 * Fähren und der eigenen Position. Entdeckte Stationen können per Schnellreise besucht werden.
 */
export function openWorldMap(scene, worldScene, { onClose, onTravel }) {
  const world = worldScene.world;
  const map = world.map;
  const stations = worldScene.stationsData;
  const save = SaveManager.load();

  const m = new Modal(scene, { title: 'Weltkarte', width: 1200, height: 700, onClose });
  m.title.y += 6;

  // Kartenbild aus dem gemalten Boden erzeugen (einmalig)
  const MW = 404;
  const MH = Math.round((MW * map.height) / map.width);
  const key = 'minimap-' + map.id;
  if (!scene.textures.exists(key)) {
    const t = scene.textures.createCanvas(key, MW, MH);
    const ctx = t.getContext();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(world.terrain.canvas, 0, 0, MW, MH);
    t.refresh();
  }
  const k = MW / map.width;
  const mx = -330;
  const my = 30;
  const left = mx - MW / 2;
  const top = my - MH / 2;
  const frame = scene.add.graphics();
  frame.fillStyle(0x2e1a0b, 1).fillRoundedRect(left - 8, top - 8, MW + 16, MH + 16, 8);
  const img = scene.add.image(mx, my, key);
  frame.lineStyle(3, 0xe0b043, 1).strokeRoundedRect(left - 8, top - 8, MW + 16, MH + 16, 8);
  m.content.add([frame, img]);

  // Fähren
  const fg = scene.add.graphics();
  world.ferries.forEach((f) => {
    const x = left + ((f.west + f.east) / 2) * k;
    const y = top + f.y * k;
    fg.lineStyle(2, 0xfbf1d8, 1);
    fg.lineBetween(left + f.west * k - 4, y, left + f.east * k + 4, y);
    fg.fillStyle(0x7d4019, 1).fillCircle(x, y, 5);
    fg.lineStyle(1.5, 0xfbf1d8, 1).strokeCircle(x, y, 5);
  });
  m.content.add(fg);

  // Nord-Pfeil
  const n = scene.add.text(left + 22, top + 40, 'N', { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#fbf1d8', stroke: '#2e1a0b', strokeThickness: 4 }).setOrigin(0.5);
  const na = scene.add.triangle(left + 22, top + 20, 0, 12, 7, 0, 14, 12, 0xe0b043).setOrigin(0.5);
  m.content.add([na, n]);

  const travel = (id) => {
    if (!save.discoveredStations.includes(id)) return;
    m.onClose = null;
    m.close();
    onClose && onClose();
    onTravel && onTravel(id);
  };

  // Stationen auf der Karte
  map.stations.forEach((pos) => {
    const st = stations.find((s) => s.id === pos.id);
    const state = SaveManager.stationState(st.id);
    const b = scene.add.image(left + pos.x * k, top + pos.y * k - 6, stationBadgeTexture(scene, st, 84, state)).setScale(0.36);
    if (!save.discoveredStations.includes(st.id)) b.setAlpha(0.75);
    b.setInteractive({ useHandCursor: true }).on('pointerup', () => travel(st.id));
    m.content.add(b);
  });

  // Eigene Position
  const px = left + worldScene.player.x * k;
  const py = top + worldScene.player.y * k;
  const me = scene.add.graphics();
  me.fillStyle(0xffffff, 1).fillCircle(px, py, 8);
  me.fillStyle(0xb0302a, 1).fillCircle(px, py, 5.5);
  const ring = scene.add.circle(px, py, 10).setStrokeStyle(3, 0xffffff, 1);
  scene.tweens.add({ targets: ring, scale: 2.2, alpha: 0, duration: 1100, repeat: -1 });
  const meLabel = scene.add.text(px + 12, py, 'Du', { fontFamily: FONTS.heading, fontSize: '15px', fontStyle: '700', color: '#fbf1d8', stroke: '#2e1a0b', strokeThickness: 4 }).setOrigin(0, 0.5);
  m.content.add([ring, me, meLabel]);

  // Liste der Stationen (rechts)
  const listX = 30;
  m.addText(listX + 255, -268, 'Tippe auf eine entdeckte Station, um dorthin zu reisen.', {
    fontSize: '19px',
    fontStyle: 'italic',
    color: '#7a5a3a',
    align: 'center',
    wordWrap: null,
  });
  stations.forEach((st, i) => {
    const col = i < 8 ? 0 : 1;
    const row = i % 8;
    const x = listX + col * 268;
    const y = -222 + row * 62;
    const discovered = save.discoveredStations.includes(st.id);
    const state = SaveManager.stationState(st.id);
    const g = scene.add.graphics();
    g.fillStyle(discovered ? 0xfbf1d8 : 0xe7d5ae, discovered ? 0.95 : 0.6).fillRoundedRect(x, y, 256, 54, 10);
    g.lineStyle(2, discovered ? 0xb8862f : 0xc9b48a, 1).strokeRoundedRect(x, y, 256, 54, 10);
    const badge = scene.add.image(x + 30, y + 27, stationBadgeTexture(scene, st, 84, state)).setScale(0.48);
    const title = scene.add.text(x + 60, y + 9, st.short, { fontFamily: FONTS.heading, fontSize: '17px', fontStyle: '700', color: '#3b2614' });
    const sub = scene.add.text(x + 60, y + 31, discovered ? 'Reisen ▸' : 'noch nicht entdeckt', {
      fontFamily: FONTS.body,
      fontSize: '15px',
      fontStyle: discovered ? '700' : 'italic',
      color: discovered ? '#7d4019' : '#8a7458',
    });
    const zone = scene.add.zone(x + 128, y + 27, 256, 54).setInteractive({ useHandCursor: discovered });
    zone.on('pointerup', () => travel(st.id));
    zone.on('pointerover', () => discovered && g.setAlpha(0.8));
    zone.on('pointerout', () => g.setAlpha(1));
    m.content.add([g, badge, title, sub, zone]);
  });
  return m;
}

/** Infofenster einer Station (Phase 2: Vorschau; spielbar ab der angegebenen Phase) */
export function openStationInfo(scene, { station, state }, onClose, { hasContent = false, onStart = null } = {}) {
  const m = new Modal(scene, { title: `Station ${station.id}`, width: 820, height: 500, onClose });
  const badge = scene.add.image(-270, 10, stationBadgeTexture(scene, station, 84, state)).setScale(1.6);
  m.content.add(badge);
  const x = -150;
  m.addText(x, -150, station.title, {
    fontFamily: FONTS.heading,
    fontSize: '30px',
    fontStyle: '700',
    originX: 0,
    align: 'left',
    wordWrap: { width: 520, useAdvancedWrap: true },
  });
  m.addText(x, -50, `Ort: ${station.place}`, { fontSize: '22px', originX: 0, align: 'left', wordWrap: { width: 520 } });
  m.addText(x, -8, station.teaser, { fontSize: '23px', fontStyle: 'italic', originX: 0, align: 'left', wordWrap: { width: 520 } });
  const status =
    state === 'done'
      ? 'Abgeschlossen – du hast dieses Wissensfragment schon gefunden.'
      : state === 'open'
        ? 'Freigeschaltet – hier beginnt dein nächstes Abenteuer.'
        : `Noch gesperrt – schließe zuerst Station ${station.id - 1} ab.`;
  m.addText(x, 70, status, {
    fontSize: '21px',
    fontStyle: '700',
    color: state === 'locked' ? '#8a5a3a' : '#3f7a26',
    originX: 0,
    align: 'left',
    wordWrap: { width: 520 },
  });
  if (!hasContent) {
    m.addText(x, 120, `Die Aufgaben dieser Station werden in Entwicklungsphase ${station.phase} gebaut.`, {
      fontSize: '18px',
      color: '#7a5a3a',
      originX: 0,
      align: 'left',
      wordWrap: { width: 520 },
    });
  }
  const canStart = hasContent && state !== 'locked' && onStart;
  if (canStart) {
    m.addButton(-150, 196, 'Weiter erkunden', () => m.close(), { style: 'secondary' });
    m.addButton(150, 196, state === 'done' ? 'Wiederholen' : 'Station beginnen', () => {
      m.onClose = null;
      m.close();
      onStart();
    });
  } else {
    m.addButton(0, 196, 'Weiter erkunden', () => m.close());
  }
  return m;
}
