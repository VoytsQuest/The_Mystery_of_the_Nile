import { StationScene } from './StationScene.js';
import { selectGrid, pairMatch } from './Parts.js';
import { paintThroneRoom, paintThrone, paintFan, paintCrowns } from './Backdrops.js';

/** Level 2 – Der Pharao als Gottkönig (Thronsaal, Minispiel „Symbole der Macht“) */
export class PharaoScene extends StationScene {
  constructor() {
    super('PharaoScene', { stationId: 2, minigameId: 'pharao', subtitle: 'Minispiel: Symbole der Macht' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintThroneRoom(this)).setOrigin(0).setDepth(0).setInteractive();
    paintCrowns(this);
    // Thron mit Pharao, Fächerträger, Wachen, Standarten
    this.add.image(640, 436, paintThrone(this)).setOrigin(0.5, 1).setScale(0.9).setDepth(20);
    this.pharao = this.add.image(640, 448, 'npc-pharao-gross').setOrigin(0.5, 1).setScale(0.78).setDepth(21);
    this.tweens.add({ targets: this.pharao, scaleY: { from: 0.78, to: 0.788 }, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    [[520, 450, -6], [760, 450, 6]].forEach(([x, y, a]) => {
      const f = this.add.image(x, y, paintFan(this)).setOrigin(0.5, 1).setScale(0.85).setDepth(19).setAngle(a);
      this.tweens.add({ targets: f, angle: a + (a > 0 ? 5 : -5), duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    [[420, 530], [860, 530]].forEach(([x, y]) => this.add.image(x, y, 'standarte').setOrigin(0.5, 1).setScale(1.1).setDepth(18));
    this.add.image(1010, 640, `char-big-waechter`).setOrigin(0.5, 1).setScale(0.62).setDepth(60).setFlipX(true);
    this.add.image(1150, 650, `char-big-waechter`).setOrigin(0.5, 1).setScale(0.66).setDepth(61).setFlipX(true);
    [[330, 640, 0.9], [960, 470, 0.7]].forEach(([x, y, s]) => this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s).setDepth(40));
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await selectGrid(this, { ...this.cfg.select, cols: 3, tileW: 112, tileH: 110 });
    await this.banner('Die Kronen des Pharaos', 900);
    await pairMatch(this, this.cfg.crowns);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
