/**
 * Lebendige Atmosphäre: fließendes Wasser, segelnde Boote, Vögel.
 * Bewusst sparsam, damit Tablets flüssig bleiben.
 */
import { makeWaterTextures } from './TerrainPainter.js';

export function createWater(scene, rivers, map) {
  makeWaterTextures(scene);
  const maskShape = scene.make.graphics({ add: false });
  maskShape.fillStyle(0xffffff);
  rivers.channels.forEach((c) => maskShape.fillPoints(c.outline({ pad: -4 }), true));
  rivers.lakes.forEach((l) => maskShape.fillEllipse(l.x, l.y, l.rx * 2 - 8, l.ry * 2 - 8));
  maskShape.fillPoints(rivers.seaPolygon(map.width), true);
  const mask = maskShape.createGeometryMask();

  // Bildschirmgroße Ebenen, die mit der Kamera mitlaufen (spart Speicher gegenüber kartengroßen Ebenen)
  const cam = scene.cameras.main;
  const w = scene.scale.gameSize.width;
  const h = scene.scale.gameSize.height;
  const ripples = scene.add.tileSprite(0, 0, w, h, 'water-ripples').setOrigin(0, 0).setScrollFactor(0).setDepth(-5).setAlpha(0.8).setMask(mask);
  const glints = scene.add.tileSprite(0, 0, w, h, 'water-glints').setOrigin(0, 0).setScrollFactor(0).setDepth(-4).setAlpha(0.7).setBlendMode('ADD').setMask(mask);
  let flowA = 0;
  let flowB = 0;

  return {
    update(dt) {
      // Der Nil fließt nach Norden -> Muster wandert nach oben
      flowA += dt * 0.02;
      flowB += dt * 0.033;
      ripples.tilePositionX = cam.scrollX + Math.sin(scene.time.now / 2400) * 6;
      ripples.tilePositionY = cam.scrollY + flowA;
      glints.tilePositionX = cam.scrollX;
      glints.tilePositionY = cam.scrollY + flowB;
      glints.setAlpha(0.45 + Math.sin(scene.time.now / 700) * 0.2);
    },
  };
}

/** Segelboote auf dem Nil. In der Nähe der Fähren blenden sie aus, damit sie nicht durch Stege fahren. */
export function createBoats(scene, rivers, map, ferries = []) {
  const boats = (map.boats || []).map((b) => {
    const img = scene.add.image(0, 0, 'boot').setOrigin(0.5, 0.85).setScale(b.scale || 0.5);
    return { img, ch: rivers.channel(b.channel), d: b.d, speed: b.speed || 18, dir: b.dir || 1, lane: b.lane || 0, phase: Math.random() * 6 };
  });
  return {
    update(dt) {
      const t = scene.time.now / 1000;
      boats.forEach((b) => {
        // dir 1 = flussabwärts nach Norden (Strömung), -1 = flussaufwärts nach Süden (Wind)
        b.d += (b.dir * b.speed * dt) / 1000;
        if (b.d > b.ch.length - 40) b.d = 40;
        if (b.d < 40) b.d = b.ch.length - 40;
        const p = b.ch.pointAt(b.d);
        b.img.x = p.x + p.nx * b.lane;
        b.img.y = p.y + Math.sin(t * 1.6 + b.phase) * 2;
        b.img.angle = Math.sin(t * 1.2 + b.phase) * 1.5;
        b.img.setFlipX(b.dir < 0);
        b.img.setDepth(b.img.y - 40);
        let near = 999;
        ferries.forEach((f) => (near = Math.min(near, Math.abs(f.y - p.y) + (Math.abs((f.west + f.east) / 2 - p.x) > 400 ? 999 : 0))));
        b.img.setAlpha(Math.max(0, Math.min(1, (near - 60) / 80)));
      });
    },
  };
}

export function createBirds(scene, map) {
  if (!scene.textures.exists('bird')) {
    const g = scene.make.graphics({ add: false });
    g.lineStyle(3, 0x2e1a0b, 0.85);
    g.beginPath();
    g.moveTo(0, 6);
    g.lineTo(9, 1);
    g.lineTo(18, 6);
    g.lineTo(27, 1);
    g.lineTo(36, 6);
    g.strokePath();
    g.generateTexture('bird', 38, 10);
    g.destroy();
  }
  const birds = [];
  for (let i = 0; i < 4; i++) {
    const img = scene.add.image(-100, 0, 'bird').setDepth(5000).setAlpha(0.8);
    birds.push({ img, speed: 70 + Math.random() * 40, flap: Math.random() * 6 });
    resetBird(birds[i], map, true);
  }
  return {
    update(dt) {
      const t = scene.time.now / 1000;
      birds.forEach((b) => {
        b.img.x += (b.speed * dt) / 1000;
        b.img.y += (b.speed * 0.25 * dt) / 1000;
        b.img.scaleY = 0.6 + Math.abs(Math.sin(t * 6 + b.flap)) * 0.6;
        if (b.img.x > map.width + 100) resetBird(b, map, false);
      });
    },
  };
}

function resetBird(b, map, initial) {
  b.img.x = initial ? Math.random() * map.width : -80 - Math.random() * 400;
  b.img.y = Math.random() * map.height * 0.8;
}
