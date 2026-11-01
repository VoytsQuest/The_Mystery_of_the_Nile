import { StationScene } from './StationScene.js';
import { dragAssign, selectGrid, trueFalse, pairMatch } from './Parts.js';
import { paintHealer } from './Backdrops.js';
import { prepareIcons } from './Icons.js';

/** Level 16 – Medizin und Magie (Haus des Heilers, Minispiel „Im Haus des Heilers“) */
export class MedizinScene extends StationScene {
  constructor() {
    super('MedizinScene', { stationId: 16, minigameId: 'medizin', subtitle: 'Minispiel: Im Haus des Heilers' });
  }

  buildBackdrop() {
    prepareIcons(this, ['knochen', 'zahn', 'auge', 'mohn', 'honig', 'skarabaeus', 'feigen', 'weizen', 'kartoffel', 'kakao']);
    this.add.image(0, 0, paintHealer(this)).setOrigin(0).setDepth(0).setInteractive();
    // Patientinnen und Patienten im Raum
    [['char-big-baeuerin', 450, 620, 0.46, false], ['char-big-bauer', 600, 640, 0.47, true], ['npc-mutter-gross', 740, 625, 0.5, true]].forEach(([k, x, y, s, f]) =>
      this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s).setDepth(y / 10).setFlipX(f),
    );
    [[1080, 600, 0.8]].forEach(([x, y, s]) => this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s).setDepth(y / 10));
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await dragAssign(this, this.cfg.patients);
    await this.say(this.cfg.remedyIntro);
    await selectGrid(this, { ...this.cfg.remedies, cols: 4, tileW: 92, tileH: 128 });
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.amuletIntro);
    await pairMatch(this, this.cfg.amulets);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
