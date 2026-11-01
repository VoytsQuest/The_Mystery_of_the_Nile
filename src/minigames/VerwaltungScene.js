import { StationScene } from './StationScene.js';
import { dragAssign, orderCards } from './Parts.js';
import { paintOffice } from './Backdrops.js';

/** Level 3 – Eine perfekt organisierte Verwaltung (Schreibstube, Minispiel „Wer macht was?“) */
export class VerwaltungScene extends StationScene {
  constructor() {
    super('VerwaltungScene', { stationId: 3, minigameId: 'verwaltung', subtitle: 'Minispiel: Wer macht was?' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintOffice(this)).setOrigin(0).setDepth(0).setInteractive();
    // Hintergrund: Boote auf dem Nil, Obelisk, Vorräte, arbeitende Schreiber
    this.boat = this.add.image(700, 300, 'boot').setOrigin(0.5, 0.85).setScale(0.3).setDepth(2);
    this.tweens.add({ targets: this.boat, x: 1180, duration: 26000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.add.image(1100, 330, 'obelisk').setOrigin(0.5, 1).setScale(0.7).setDepth(3);
    this.add.image(980, 520, 'speicher').setOrigin(0.5, 1).setScale(0.8).setDepth(30);
    [[880, 610, 0.9], [1180, 640, 1.0], [470, 640, 0.8]].forEach(([x, y, s]) => this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s).setDepth(40));
    this.add.image(700, 470, 'npc-schreiber').setOrigin(0.5, 1).setScale(0.5).setDepth(25).setFlipX(true);
    this.add.image(560, 640, 'animal-esel').setOrigin(0.5, 1).setScale(0.9).setDepth(45);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    for (const round of this.cfg.rounds) {
      await dragAssign(this, { ...round, targets: this.cfg.targets });
    }
    await orderCards(this, this.cfg.order);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
