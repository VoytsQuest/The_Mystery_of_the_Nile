import { StationScene } from './StationScene.js';
import { pairMatch, choiceSeries, orderCards, trueFalse } from './Parts.js';
import { paintTempleWall } from './Backdrops.js';
import { glyphKey } from '../world/Hieroglyphs.js';

/** Blickrichtung der Zeichen in der Vorlage (siehe Hieroglyphs.js) */
const NATURAL = { falke: 'L', ibis: 'L', eule: null, mann: 'R', frau: 'R', schakal: 'R', 'mann-stab': 'R', kobra: 'L', geier: 'L' };

/** Level 13 – Hieroglyphen: mit Bildzeichen schreiben (Schrifttempel, Minispiel „Die Sprache der Bilder“) */
export class HieroglyphenScene extends StationScene {
  constructor() {
    super('HieroglyphenScene', { stationId: 13, minigameId: 'hieroglyphen', subtitle: 'Minispiel: Die Sprache der Bilder' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintTempleWall(this)).setOrigin(0).setDepth(0).setInteractive();
    this.strip = this.add.container(0, 0).setDepth(50);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await pairMatch(this, this.cfg.signs);
    await this.say(this.cfg.directionIntro);
    await choiceSeries(this, { ...this.cfg.direction, onQuestion: (i, q) => this.showGlyphLine(q.line) });
    this.strip.removeAll(true);
    await orderCards(this, this.cfg.scripts);
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  /** Zeigt eine Zeile oder Spalte aus Hieroglyphen auf einem Papyrusblatt */
  showGlyphLine(line) {
    this.strip.removeAll(true);
    const vertical = line.vertical;
    const n = line.glyphs.length;
    const size = 92;
    const w = vertical ? 150 : n * (size + 16) + 50;
    const h = vertical ? n * (size + 12) + 40 : 160;
    const cx = 520;
    const cy = vertical ? 344 : 330;
    const g = this.add.graphics();
    g.fillStyle(0xf2e2b6, 1).lineStyle(4, 0x7a4a24, 1);
    g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 12).strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 12);
    this.strip.add(g);
    line.glyphs.forEach((name, i) => {
      const img = this.add.image(0, 0, glyphKey(name));
      img.setScale(Math.min(size / img.width, size / img.height));
      const nat = NATURAL[name];
      if (nat && nat !== line.face) img.setFlipX(true);
      if (vertical) img.setPosition(cx, cy - h / 2 + 20 + size / 2 + i * (size + 12));
      else img.setPosition(cx - w / 2 + 25 + size / 2 + i * (size + 16), cy);
      this.strip.add(img);
    });
    this.strip.setAlpha(0);
    this.tweens.add({ targets: this.strip, alpha: 1, duration: 300 });
  }
}
