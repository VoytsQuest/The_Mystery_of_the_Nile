/**
 * Platziert Gebäude, Pflanzen und Felsen aus den Kartendaten und erzeugt
 * passende Kollisionsflächen am Fuß der Objekte (nicht für das ganze Bild!).
 * So kann die Spielfigur hinter Häuser und Palmen laufen (Tiefensortierung nach y).
 */

// body: Breite/Höhe der Kollisionsfläche am Boden (in Pixeln bei scale 1)
export const OBJECT_TYPES = {
  palme: { texture: 'palme', body: { w: 26, h: 14 }, sway: 1.2, shadow: 90, occluder: true },
  'haus-a': { texture: 'haus-a', body: { w: 244, h: 64 }, shadow: 290, occluder: true },
  'haus-b': { texture: 'haus-b', body: { w: 188, h: 60 }, shadow: 230, occluder: true },
  tempel: { texture: 'tempel', body: { w: 362, h: 72 }, shadow: 390, occluder: true },
  obelisk: { texture: 'obelisk', body: { w: 66, h: 26 }, shadow: 90, occluder: true },
  felsen: { texture: 'felsen', body: { w: 136, h: 40 }, shadow: 170 },
  papyrus: { texture: 'papyrus', body: null, sway: 2.5, shadow: 0 },
  kruege: { texture: 'kruege', body: { w: 104, h: 24 }, shadow: 120 },
  wegweiser: { texture: 'wegweiser', body: { w: 22, h: 12 }, shadow: 60, scale: 0.75 },
  pyramide: { texture: 'pyramide', body: { w: 470, h: 90 }, shadow: 0, occluder: true },
  'pyramide-2': { texture: 'pyramide-2', body: { w: 470, h: 90 }, shadow: 0, occluder: true },
  sphinx: { texture: 'sphinx', body: { w: 260, h: 50 }, shadow: 290 },
  palast: { texture: 'palast', body: { w: 520, h: 70 }, shadow: 560, occluder: true },
  saeulenhaus: { texture: 'saeulenhaus', body: { w: 290, h: 60 }, shadow: 320, occluder: true },
  speicher: { texture: 'speicher', body: { w: 180, h: 50 }, shadow: 220, occluder: true },
  zelt: { texture: 'zelt', body: { w: 140, h: 40 }, shadow: 170 },
  standarte: { texture: 'standarte', body: { w: 20, h: 12 }, shadow: 50, occluder: true },
  marktstand: { texture: 'marktstand', body: { w: 170, h: 40 }, shadow: 200 },
  weinlaube: { texture: 'weinlaube', body: { w: 220, h: 30 }, shadow: 240, occluder: true },
  rind: { texture: 'rind', body: { w: 110, h: 24 }, shadow: 130 },
  berg: { texture: 'berg', body: { w: 400, h: 110 }, shadow: 0, occluder: true },
  'pyramiden-tor': { texture: 'pyramiden-tor', body: { w: 150, h: 28 }, shadow: 170, occluder: true },
  'boot-anker': { texture: 'boot', body: null, shadow: 0, scale: 0.45, water: true },
};

export function makeShadowTexture(scene) {
  if (scene.textures.exists('soft-shadow')) return;
  const t = scene.textures.createCanvas('soft-shadow', 128, 48);
  const ctx = t.getContext();
  ctx.save();
  ctx.scale(1, 48 / 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(40,22,8,0.55)');
  g.addColorStop(0.6, 'rgba(40,22,8,0.3)');
  g.addColorStop(1, 'rgba(40,22,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.restore();
  t.refresh();
}

export function placeObjects(scene, map, river, staticGroup) {
  const created = [];
  (map.objects || []).forEach((o) => {
    const def = OBJECT_TYPES[o.type];
    if (!def) {
      console.warn('Unbekannter Objekttyp:', o.type);
      return;
    }
    let x = o.x;
    if (o.bank) {
      const b = river.banks(o.channel || 'main', o.y);
      x = (o.bank === 'west' ? b.west : b.east) + (o.offset || 0);
    }
    const scale = (o.scale || 1) * (def.scale || 1);
    const obj = createObject(scene, def, x, o.y, scale, staticGroup);
    obj.type = o.type;
    if (o.flip) obj.setFlipX(true);
    created.push(obj);
  });
  return created;
}

export function createObject(scene, def, x, y, scale, staticGroup) {
  if (def.shadow) {
    scene.add
      .image(x, y - 2, 'soft-shadow')
      .setDisplaySize(def.shadow * scale, def.shadow * scale * 0.28)
      .setDepth(y - 1);
  }
  const img = scene.add.image(x, y, def.texture).setOrigin(0.5, 1).setScale(scale).setDepth(def.water ? y - 200 : y);
  img.occluder = !!def.occluder;
  if (def.sway) {
    // Wiegen im Wind wird zentral in updateSway() berechnet (nur sichtbare Objekte)
    img.sway = def.sway;
    img.swayPhase = Math.random() * Math.PI * 2;
    img.swaySpeed = 0.0016 + Math.random() * 0.0012;
  }
  if (def.body && staticGroup) {
    const w = def.body.w * scale;
    const h = def.body.h * scale;
    const zone = scene.add.zone(x, y - h / 2, w, h);
    staticGroup.add(zone);
  }
  return img;
}

/**
 * Macht hohe Objekte (Palmen, Häuser …) halb durchsichtig, wenn die Spielfigur
 * dahinter steht – so geht sie nie „verloren“.
 */
export function updateSway(objects, view, time) {
  for (let i = 0; i < objects.length; i++) {
    const o = objects[i];
    if (!o.sway) continue;
    if (o.x < view.x - 200 || o.x > view.right + 200 || o.y < view.y || o.y > view.bottom + 400) continue;
    o.angle = Math.sin(time * o.swaySpeed + o.swayPhase) * o.sway * 0.5;
  }
}

export function updateOccluders(objects, player) {
  const px = player.x;
  const py = player.y;
  objects.forEach((o) => {
    if (!o.occluder) return;
    const halfW = o.displayWidth * 0.42;
    const behind =
      py < o.y && py > o.y - o.displayHeight + 30 && px > o.x - halfW && px < o.x + halfW;
    const target = behind ? 0.5 : 1;
    if (o.alpha !== target) o.alpha += (target - o.alpha) * 0.25;
    if (Math.abs(o.alpha - target) < 0.02) o.alpha = target;
  });
}
