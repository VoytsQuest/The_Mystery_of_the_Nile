import { StationScene } from './StationScene.js';
import { choiceSeries, trueFalse } from './Parts.js';
import { paintHome } from './Backdrops.js';

/** Tageszeiten: Farbschleier über dem Innenhof */
const TIMES = {
  morgen: { color: 0xffb070, alpha: 0.18, label: 'Früh am Morgen' },
  vormittag: { color: 0xfff0c0, alpha: 0.06, label: 'Am Vormittag' },
  mittag: { color: 0xffffff, alpha: 0, label: 'Zur Mittagszeit' },
  nachmittag: { color: 0xf0a040, alpha: 0.14, label: 'Am Nachmittag' },
  abend: { color: 0x2a2a6a, alpha: 0.34, label: 'Am Abend' },
};

/** Level 10 – Familie und Kinder (Wohnviertel, Minispiel „Ein Tag im Alten Ägypten“) */
export class FamilieScene extends StationScene {
  constructor() {
    super('FamilieScene', { stationId: 10, minigameId: 'familie', subtitle: 'Minispiel: Ein Tag im Alten Ägypten' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintHome(this)).setOrigin(0).setDepth(0).setInteractive();
    [[480, 600, 0.9], [1000, 620, 0.8]].forEach(([x, y, s]) => this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s).setDepth(y / 10));
    this.family = [
      this.add.image(720, 600, 'char-big-bauer').setOrigin(0.5, 1).setScale(0.48).setDepth(61).setFlipX(true),
      this.add.image(400, 560, 'npc-spielkind-gross').setOrigin(0.5, 1).setScale(0.62).setDepth(57),
    ];
    this.tint = this.add.rectangle(0, 0, 1280, 720, 0xffffff, 0).setOrigin(0).setDepth(70);
    this.time0 = null;
  }

  setTime(key) {
    if (key === this.time0) return;
    this.time0 = key;
    const t = TIMES[key];
    this.tweens.add({ targets: this.tint, fillAlpha: t.alpha, duration: 900 });
    this.tint.fillColor = t.color;
    this.banner(t.label, 1100);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await choiceSeries(this, { ...this.cfg.day, onQuestion: (i, q) => this.setTime(q.time) });
    this.setTime('mittag');
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
