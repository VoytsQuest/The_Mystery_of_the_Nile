import * as Phaser from 'phaser';
import { StationScene, PANEL } from './StationScene.js';
import { selectGrid } from './Parts.js';
import { paintCamp, paintTarget } from './Backdrops.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

/** Level 4 – Eine mächtige Armee (Militärlager, Minispiele „Die Ausrüstung“ und Bogenschießen) */
export class ArmeeScene extends StationScene {
  constructor() {
    super('ArmeeScene', { stationId: 4, minigameId: 'armee', subtitle: 'Minispiel: Die Ausrüstung' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintCamp(this)).setOrigin(0).setDepth(0).setInteractive();
    [[300, 350, 0.9], [1000, 370, 1.0], [1180, 380, 0.9]].forEach(([x, y, s]) => this.add.image(x, y, 'zelt').setOrigin(0.5, 1).setScale(s).setDepth(5));
    [[860, 400], [1240, 420]].forEach(([x, y]) => this.add.image(x, y, 'standarte').setOrigin(0.5, 1).setScale(1).setDepth(6));
    // Übende Soldaten im Hintergrund
    [[900, 470, 0.42], [960, 480, 0.42], [1060, 470, 0.42]].forEach(([x, y, s], i) => {
      const sol = this.add.image(x, y, 'char-big-waechter').setOrigin(0.5, 1).setScale(s).setDepth(10).setFlipX(i % 2 === 0);
      this.tweens.add({ targets: sol, y: y - 4, duration: 500 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    // Zielscheibe auf einer Schiene
    this.target = this.add.image(590, 470, paintTarget(this)).setOrigin(0.5, 1).setScale(0.75).setDepth(30);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await selectGrid(this, { ...this.cfg.select, cols: 4, tileW: 88, tileH: 128 });
    await this.archery();
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  /** Bogenschießen: Die Scheibe pendelt; der Pfeil fliegt geradeaus zur Mitte der Bahn. */
  archery() {
    const a = this.cfg.archery;
    this.showPanel(a.title, a.step, a.text);
    const aimX = 590;
    const aimY = 420; // Höhe der Scheibenmitte
    const startX = 590;
    const startY = 690;
    let arrows = a.arrows;
    let total = 0;
    let shots = 0;
    let busy = false;
    // Ziellinie: gestrichelt von der Schussposition bis zur Scheibe
    const aimLine = this.add.graphics().setDepth(29);
    aimLine.lineStyle(4, 0xb0302a, 0.55);
    for (let y = startY - 30; y > aimY + 10; y -= 26) aimLine.lineBetween(aimX, y, aimX, y - 13);
    const marker = this.add.triangle(aimX, 662, 0, 24, 14, 0, 28, 24, 0xe0b043).setStrokeStyle(3, 0x3d2412).setDepth(40);
    const scoreText = this.add
      .text(0, this.textBottom() + 40, '', { fontFamily: FONTS.heading, fontSize: '26px', fontStyle: '700', color: '#3b2614', align: 'center' })
      .setOrigin(0.5, 0);
    const quiver = this.add.text(0, this.textBottom() + 90, '', { fontFamily: FONTS.body, fontSize: '20px', color: '#5c4128', align: 'center' }).setOrigin(0.5, 0);
    this.pBody.add([scoreText, quiver]);
    const update = () => {
      scoreText.setText(`Treffer-Punkte: ${total}`);
      quiver.setText(`Pfeile übrig: ${arrows} von ${a.arrows}`);
    };
    update();
    // Scheibe bewegt sich hin und her, mit jedem Pfeil etwas schneller
    let speed = 0.0012;
    let phase = 0;
    const mover = this.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        phase += 16 * speed;
        this.target.x = aimX + Math.sin(phase) * 160;
      },
    });
    const self = this;
    return new Promise((resolve) => {
      const shoot = () => {
        if (busy || arrows <= 0) return;
        busy = true;
        arrows--;
        shots++;
        update();
        self.sfx('klick', 0.5);
        const arrow = self.add.rectangle(startX, startY, 7, 64, 0x6b3f1d).setStrokeStyle(2, 0x3d2412).setDepth(35);
        const tip = self.add.triangle(startX, startY - 38, 0, 16, 9, 0, 18, 16, 0xc9c2b4).setStrokeStyle(2, 0x3d2412).setDepth(35);
        self.tweens.add({
          targets: [arrow, tip],
          y: `-=${startY - aimY}`,
          scale: 0.6,
          duration: 420,
          ease: 'Quad.Out',
          onComplete: () => {
            const d = Math.abs(self.target.x - aimX);
            const pts = d < 10 ? 10 : d < 24 ? 6 : d < 38 ? 3 : d < 50 ? 1 : 0;
            if (pts) {
              total += pts;
              arrow.x = tip.x = aimX;
              // Pfeil steckt in der Scheibe und bewegt sich mit ihr
              const off = aimX - self.target.x;
              self.time.addEvent({ delay: 16, loop: true, callback: () => { arrow.x = tip.x = self.target.x + off; } });
              self.sfx(pts >= 6 ? 'richtig' : 'muenze', 0.5);
              self.floatText(pts === 10 ? 'Volltreffer! +10' : `+${pts}`, pts === 10 ? '#b0302a' : '#2f6aa6', aimX, aimY - 60);
              if (pts === 10) self.bonus(10, 1);
              else self.bonus(pts, 0);
            } else {
              self.sfx('falsch', 0.4);
              self.tweens.add({ targets: [arrow, tip], y: '-=60', alpha: 0, duration: 300 });
              self.floatText('daneben', '#8a3a1a', aimX, aimY - 60);
            }
            update();
            speed += 0.00025;
            busy = false;
            if (arrows === 0) end();
          },
        });
      };
      const shootBtn = new Button(self, 0, PANEL.h / 2 - 96, 'Schießen!', { width: 240, height: 64, fontSize: 26, onClick: shoot });
      self.pBody.add(shootBtn);
      const keyShoot = () => shoot();
      self.input.keyboard.on('keydown-SPACE', keyShoot);
      // Tippen auf die Schießbahn schießt ebenfalls
      const lane = self.add.zone(540, 520, 560, 300).setInteractive().setDepth(36);
      lane.on('pointerup', shoot);
      const end = async () => {
        mover.remove();
        lane.destroy();
        self.input.keyboard.off('keydown-SPACE', keyShoot);
        shootBtn.destroy();
        marker.destroy();
        aimLine.destroy();
        const rating = total >= 30 ? 'Meisterschütze!' : total >= 14 ? 'Gut gezielt!' : 'Übung macht den Meister!';
        self.npcNod();
        self.bubble(`${rating} ${total} Punkte mit ${shots} Pfeilen. ${a.done}`, 'good');
        await self.continueButton();
        self.hideBubble();
        resolve();
      };
      void Phaser;
    });
  }
}
