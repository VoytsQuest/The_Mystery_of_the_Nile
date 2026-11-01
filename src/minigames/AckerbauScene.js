import { StationScene, PANEL } from './StationScene.js';
import { selectGrid, orderCards } from './Parts.js';
import { prepareIcons } from './Icons.js';
import { paintBackground, paintFieldStates, paintDikes, FIELD_BOX } from './NilfloodPainter.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

/** Level 6 – Ackerbau und Viehzucht (Bauernhof, Minispiel „Der Bauernhof“) */
export class AckerbauScene extends StationScene {
  constructor() {
    super('AckerbauScene', { stationId: 6, minigameId: 'ackerbau', subtitle: 'Minispiel: Der Bauernhof' });
  }

  buildBackdrop() {
    this.bucketFull = false;
    prepareIcons(this, ['gerste', 'kartoffel', 'zwiebel', 'mais', 'melone', 'tomate', 'kakao', 'datteln']);
    paintBackground(this);
    const keys = paintFieldStates(this);
    paintDikes(this);
    this.add.image(0, 0, 'nf-bg').setOrigin(0).setDepth(0).setInteractive();
    [[60, 236, 0.32], [420, 238, 0.3], [700, 234, 0.27], [930, 238, 0.33], [1160, 236, 0.3]].forEach(([x, y, s]) => this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s).setDepth(1));
    // Nil im Hintergrund (Wasser, in das der Schaduf taucht)
    const river = this.add.graphics().setDepth(2);
    river.fillStyle(0x7a6036, 1).fillRect(0, 336, 1280, 8);
    river.fillStyle(0x3f95cf, 1).fillRect(0, 252, 1280, 86);
    river.fillStyle(0x2468a8, 0.5).fillRect(0, 266, 1280, 40);
    const fx = FIELD_BOX.x;
    const fy = FIELD_BOX.y;
    this.fieldDry = this.add.image(fx, fy, keys.trocken).setOrigin(0).setDepth(10);
    this.fieldWet = this.add.image(fx, fy, keys.schlamm).setOrigin(0).setDepth(11).setAlpha(0);
    this.fieldGreen = this.add.image(fx, fy, keys.gruen).setOrigin(0).setDepth(12).setAlpha(0);
    this.fieldRipe = this.add.image(fx, fy, keys.reif).setOrigin(0).setDepth(13).setAlpha(0);
    this.add.image(fx, fy, 'nf-dikes').setOrigin(0).setDepth(16);
    // Schaduf: Pfosten fest, Hebelbaum mit Eimer beweglich
    this.buildShaduf(540, 392);
    this.add.image(1000, 600, 'rind').setOrigin(0.5, 1).setScale(0.9).setDepth(80);
    this.add.image(1180, 640, 'animal-esel').setOrigin(0.5, 1).setScale(0.85).setDepth(81);
    this.add.image(1130, 470, 'speicher').setOrigin(0.5, 1).setScale(0.7).setDepth(40);
  }

  buildShaduf(x, y) {
    const g = this.add.graphics().setDepth(20);
    g.lineStyle(3, 0x3d2412, 1);
    g.fillStyle(0x8a5a2c, 1);
    g.fillRect(x - 22, y - 120, 14, 120).strokeRect(x - 22, y - 120, 14, 120);
    g.fillRect(x + 8, y - 120, 14, 120).strokeRect(x + 8, y - 120, 14, 120);
    g.fillStyle(0xb88a52, 1).fillRect(x - 34, y - 6, 68, 14).strokeRect(x - 34, y - 6, 68, 14);
    this.beam = this.add.container(x, y - 118).setDepth(21);
    const bg = this.add.graphics();
    bg.lineStyle(10, 0x6b3f1d, 1).lineBetween(-150, 0, 120, 0);
    bg.lineStyle(5, 0xa26b36, 1).lineBetween(-150, 0, 120, 0);
    bg.fillStyle(0x9c8a72, 1).fillCircle(-150, 12, 20);
    bg.lineStyle(3, 0x3d2412, 1).strokeCircle(-150, 12, 20);
    this.rope = this.add.graphics();
    this.beam.add([bg, this.rope]);
    this.bucket = this.add.graphics().setDepth(22);
    this.beamAngle = -12;
    this.drawShaduf();
  }

  /** Eimer hängt immer senkrecht am Ende des Balkens */
  drawShaduf() {
    this.beam.setAngle(this.beamAngle);
    const a = (this.beamAngle * Math.PI) / 180;
    const ex = this.beam.x + Math.cos(a) * 120;
    const ey = this.beam.y + Math.sin(a) * 120;
    const by = ey + 70;
    this.rope.clear();
    this.bucket.clear();
    this.bucket.lineStyle(2, 0x3d2412, 1).lineBetween(ex, ey, ex, by - 14);
    this.bucket.fillStyle(0x7a4a24, 1).fillRoundedRect(ex - 14, by - 14, 28, 24, 6);
    this.bucket.lineStyle(3, 0x3d2412, 1).strokeRoundedRect(ex - 14, by - 14, 28, 24, 6);
    if (this.bucketFull) this.bucket.fillStyle(0x3f95cf, 1).fillRect(ex - 11, by - 12, 22, 6);
    this.bucketPos = { x: ex, y: by };
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await selectGrid(this, { ...this.cfg.plants, cols: 4, tileW: 88, tileH: 112 });
    await this.shaduf();
    await this.banner('Das Getreide wächst und wird reif …', 600);
    await this.tween({ targets: this.fieldRipe, alpha: 1, duration: 1400 });
    await orderCards(this, this.cfg.harvest);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  shaduf() {
    const c = this.cfg.schaduf;
    this.showPanel(c.title, c.step, c.text);
    const total = c.scoops;
    let done = 0;
    let busy = false;
    const barY = this.textBottom() + 40;
    const bar = this.add.graphics();
    const label = this.add.text(0, barY + 30, '', { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#3b2614' }).setOrigin(0.5, 0);
    this.pBody.add([bar, label]);
    const drawBar = () => {
      bar.clear().fillStyle(0x7a5a3a, 0.2).fillRoundedRect(-160, barY, 320, 22, 11);
      bar.fillStyle(0x3f95cf, 1).fillRoundedRect(-160, barY, Math.max(22, (320 * done) / total), 22, 11);
      bar.lineStyle(2, 0x2f6aa6, 1).strokeRoundedRect(-160, barY, 320, 22, 11);
      label.setText(`Bewässert: ${done} von ${total} Eimern`);
    };
    drawBar();
    return new Promise((resolve) => {
      const scoop = async () => {
        if (busy || done >= total) return;
        busy = true;
        this.sfx('klick', 0.4);
        // Eimer sinkt in den Nil, wird gefüllt und gehoben, Wasser fließt in den Kanal
        await this.tween({ targets: this, beamAngle: 22, duration: 420, ease: 'Sine.InOut', onUpdate: () => this.drawShaduf() });
        this.bucketFull = true;
        this.sfx('muenze', 0.25);
        await this.tween({ targets: this, beamAngle: -30, duration: 520, ease: 'Sine.InOut', onUpdate: () => this.drawShaduf() });
        const drop = this.add.circle(this.bucketPos.x, this.bucketPos.y, 9, 0x3f95cf).setDepth(23);
        this.tweens.add({ targets: drop, x: 470, y: 420, alpha: 0.4, duration: 380, onComplete: () => drop.destroy() });
        this.bucketFull = false;
        this.drawShaduf();
        done++;
        drawBar();
        const p = done / total;
        this.tweens.add({ targets: this.fieldWet, alpha: Math.min(1, p * 2), duration: 400 });
        this.tweens.add({ targets: this.fieldGreen, alpha: Math.max(0, p * 1.4 - 0.4), duration: 400 });
        await this.tween({ targets: this, beamAngle: -12, duration: 300, onUpdate: () => this.drawShaduf() });
        busy = false;
        if (done === total) {
          btn.destroy();
          this.input.keyboard.off('keydown-SPACE', scoop);
          lever.destroy();
          this.tweens.add({ targets: this.fieldGreen, alpha: 1, duration: 400 });
          this.npcNod();
          this.sfx('richtig');
          this.award(1);
          this.bubble(c.done, 'good');
          await this.continueButton();
          this.hideBubble();
          resolve();
        }
      };
      const btn = new Button(this, 0, PANEL.h / 2 - 110, 'Wasser schöpfen', { width: 280, height: 64, fontSize: 25, onClick: scoop });
      this.pBody.add(btn);
      this.input.keyboard.on('keydown-SPACE', scoop);
      const lever = this.add.zone(540, 330, 300, 200).setInteractive({ useHandCursor: true }).setDepth(30);
      lever.on('pointerup', scoop);
    });
  }
}
