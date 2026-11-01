import { makeDockTexture } from './TerrainPainter.js';

export const PIER = 86; // Länge eines Stegs ins Wasser

/**
 * Fähre über den Nil. Im Alten Ägypten gab es keine Brücken über den Nil –
 * man setzte mit Booten über. Jede Fähre hat einen Steg an beiden Ufern.
 */
export class Ferry {
  constructor(scene, def, rivers) {
    this.scene = scene;
    this.id = def.id;
    this.y = def.y;
    const b = rivers.banks(def.channel, def.y);
    this.west = b.west;
    this.east = b.east;
    this.side = 'west'; // wo das Boot gerade liegt
    this.busy = false;
  }

  /** Ausgeschnittene Bereiche für die Wasserkollision (begehbare Stege) */
  carveRects() {
    const y1 = this.y - 14;
    const h = 36;
    return [
      { x: this.west - 40, y: y1, w: PIER + 40, h },
      { x: this.east - PIER, y: y1, w: PIER + 40, h },
    ];
  }

  /** Landepunkte an Land (für Wege) */
  landing(side) {
    return side === 'west' ? [this.west - 70, this.y + 4] : [this.east + 70, this.y + 4];
  }

  /** Spitze des Stegs (dort steht man zum Einsteigen) */
  tip(side) {
    return side === 'west' ? { x: this.west + PIER - 24, y: this.y + 4 } : { x: this.east - PIER + 24, y: this.y + 4 };
  }

  create() {
    const s = this.scene;
    const key = makeDockTexture(s, PIER);
    s.add.image(this.west - 40, this.y + 10, key).setOrigin(0, 0.5).setDepth(this.y - 60);
    s.add.image(this.east + 40, this.y + 10, key).setOrigin(1, 0.5).setFlipX(true).setDepth(this.y - 60);
    this.boat = s.add.image(this.boatX(this.side), this.y + 30, 'boot').setOrigin(0.5, 0.85).setScale(0.62).setDepth(this.y - 50);
    this.boat.setFlipX(this.side === 'east');
    // Pfosten-Schild „Fähre“
    ['west', 'east'].forEach((side) => {
      const lx = side === 'west' ? this.west - 70 : this.east + 70;
      s.add
        .text(lx, this.y - 40, 'Fähre', {
          fontFamily: '"Cinzel", Georgia, serif',
          fontSize: '18px',
          fontStyle: '700',
          color: '#fbf1d8',
          backgroundColor: 'rgba(29,47,79,0.85)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(this.y + 1);
    });
  }

  boatX(side) {
    return side === 'west' ? this.west + PIER + 62 : this.east - PIER - 62;
  }

  /** Überfahrt: Boot holen (falls nötig), Spielfigur übersetzen */
  ride(fromSide, player, onDone) {
    if (this.busy) return;
    this.busy = true;
    const s = this.scene;
    const toSide = fromSide === 'west' ? 'east' : 'west';
    const fetch = (next) => {
      if (this.side === fromSide) return next();
      this.boat.setFlipX(fromSide === 'east');
      s.tweens.add({ targets: this.boat, x: this.boatX(fromSide), duration: 1300, ease: 'Sine.InOut', onComplete: next });
    };
    fetch(() => {
      player.beginRide();
      const tip = this.tip(fromSide);
      const ride = { x: tip.x };
      this.boat.setFlipX(toSide === 'west');
      const startBoat = this.boat.x;
      const endBoat = this.boatX(toSide);
      const endTip = this.tip(toSide);
      s.tweens.add({
        targets: ride,
        x: 1,
        duration: Math.abs(endBoat - startBoat) * 9 + 600,
        ease: 'Sine.InOut',
        onUpdate: (tw) => {
          const t = tw.progress;
          this.boat.x = startBoat + (endBoat - startBoat) * t;
          this.boat.y = this.y + 30 + Math.sin(t * Math.PI * 4) * 2;
          player.rideAt(this.boat.x, this.y + 18);
        },
        onComplete: () => {
          this.side = toSide;
          player.endRide(endTip.x, endTip.y);
          this.busy = false;
          onDone && onDone();
        },
      });
    });
  }
}
