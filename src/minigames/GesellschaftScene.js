import { StationScene } from './StationScene.js';
import { dropSort, trueFalse } from './Parts.js';
import { paintVillage } from './Backdrops.js';

const TIERS = 4;
const TOP = -92;
const TIER_H = 50;
const GAP = 4;
const HALF_TOP = 26;
const HALF_BOTTOM = 186;

function half(y) {
  const t = (y - TOP) / (TIERS * (TIER_H + GAP));
  return HALF_TOP + (HALF_BOTTOM - HALF_TOP) * t;
}

/** Stufen der Gesellschaftspyramide als Ablagebereiche */
function tierZones() {
  const fills = [0xe0b043, 0x2f6aa6, 0x5e9a3a, 0x9a6a3a];
  return [...Array(TIERS).keys()].map((i) => {
    const y1 = TOP + i * (TIER_H + GAP);
    const y2 = y1 + TIER_H;
    const yc = (y1 + y2) / 2;
    return {
      x: 0,
      y: yc,
      w: half(y2) * 2,
      h: TIER_H,
      label: String(i + 1),
      labelX: -half(yc) - 18,
      labelY: yc - 10,
      perRow: i === 0 ? 1 : i === 1 ? 2 : 3,
      chipW: i === 1 ? 104 : 108,
      chipTop: yc,
      chipScale: 0.6,
      draw: (g, state) => {
        const col = state === 'good' ? 0x7fc04a : state === 'bad' ? 0xc0503a : fills[i];
        g.fillStyle(col, 0.85);
        g.lineStyle(3, 0x3d2412, 1);
        g.beginPath();
        g.moveTo(-half(y1), y1);
        g.lineTo(half(y1), y1);
        g.lineTo(half(y2), y2);
        g.lineTo(-half(y2), y2);
        g.closePath();
        g.fillPath();
        g.strokePath();
        // Nummer der Stufe am linken Rand
        g.fillStyle(0x1d2f4f, 1).fillCircle(-half(yc) - 18, yc, 13);
        g.lineStyle(2, 0xe0b043, 1).strokeCircle(-half(yc) - 18, yc, 13);
      },
    };
  });
}

/** Level 5 – Die ägyptische Gesellschaft (Dorfplatz, Minispiel „Die Gesellschaftspyramide“) */
export class GesellschaftScene extends StationScene {
  constructor() {
    super('GesellschaftScene', { stationId: 5, minigameId: 'gesellschaft', subtitle: 'Minispiel: Die Gesellschaftspyramide' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintVillage(this)).setOrigin(0).setDepth(0).setInteractive();
    [[90, 300, 0.7], [1210, 300, 0.75], [700, 296, 0.5], [880, 300, 0.55]].forEach(([x, y, s]) => this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s).setDepth(2));
    [[300, 470, 0.95, 'haus-a'], [880, 470, 0.9, 'haus-b'], [1120, 480, 1.0, 'haus-a'], [520, 420, 0.6, 'tempel']].forEach(([x, y, s, k]) =>
      this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s).setDepth(y / 10),
    );
    [[760, 600, 0.9], [1000, 620, 0.8]].forEach(([x, y, s]) => this.add.image(x, y, 'marktstand').setOrigin(0.5, 1).setScale(s).setDepth(60));
    // Dorfbewohner aus verschiedenen Schichten
    [['char-big-bauer', 960, 560, 0.45, true], ['char-big-adlige', 820, 520, 0.4, false], ['char-big-schreiber', 1180, 600, 0.47, true]].forEach(([k, x, y, s, f]) =>
      this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s).setDepth(y / 10 + 1).setFlipX(f),
    );
    this.add.image(560, 650, 'animal-esel').setOrigin(0.5, 1).setScale(0.9).setDepth(66);
    [[440, 660, 0.9], [680, 520, 0.7]].forEach(([x, y, s]) => this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s).setDepth(y / 10));
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    const zones = tierZones();
    await dropSort(this, {
      ...this.cfg.pyramid,
      zones,
      cardLayout: { top: TOP + TIERS * (TIER_H + GAP) + 10, cols: 3, w: 116, h: 36, gap: 6 },
    });
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
