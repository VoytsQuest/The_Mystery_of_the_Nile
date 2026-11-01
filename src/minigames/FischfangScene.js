import * as Phaser from 'phaser';
import { StationScene, PANEL } from './StationScene.js';
import { pairMatch, orderCards } from './Parts.js';
import { prepareIcons } from './Icons.js';
import { paintHarbor } from './Backdrops.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

// Wasserfläche für das Bootsspiel (links vom Pergamentfenster)
const WATER = { x1: 40, x2: 800, y1: 300, y2: 620 };

function boatTexture(scene) {
  if (scene.textures.exists('papyrusboot')) return 'papyrusboot';
  const t = scene.textures.createCanvas('papyrusboot', 200, 90);
  const c = t.getContext();
  c.strokeStyle = '#3d2412';
  c.lineWidth = 3;
  c.lineJoin = 'round';
  // Boot aus gebündeltem Papyrus mit hochgezogenen Enden
  c.beginPath();
  c.moveTo(6, 20);
  c.quadraticCurveTo(30, 66, 100, 68);
  c.quadraticCurveTo(170, 66, 194, 20);
  c.quadraticCurveTo(176, 46, 100, 46);
  c.quadraticCurveTo(24, 46, 6, 20);
  c.closePath();
  const g = c.createLinearGradient(0, 20, 0, 70);
  g.addColorStop(0, '#e8c86a');
  g.addColorStop(1, '#b8902f');
  c.fillStyle = g;
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(110,80,20,0.7)';
  c.lineWidth = 2;
  for (let x = 30; x < 180; x += 16) {
    c.beginPath();
    c.moveTo(x, 46 + Math.abs(100 - x) * 0.05);
    c.lineTo(x - 4, 64 - Math.abs(100 - x) * 0.08);
    c.stroke();
  }
  t.refresh();
  return 'papyrusboot';
}

function fishTexture(scene) {
  if (scene.textures.exists('fischlein')) return 'fischlein';
  const t = scene.textures.createCanvas('fischlein', 60, 30);
  const c = t.getContext();
  c.strokeStyle = '#1d3a4f';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(4, 15);
  c.quadraticCurveTo(22, 0, 44, 15);
  c.quadraticCurveTo(22, 30, 4, 15);
  c.fillStyle = '#9bb8c8';
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(42, 15);
  c.lineTo(58, 5);
  c.lineTo(58, 25);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#1b120b';
  c.beginPath();
  c.arc(12, 13, 2, 0, Math.PI * 2);
  c.fill();
  t.refresh();
  return 'fischlein';
}

/** Level 7 – Fischfang (Fischerhafen, Minispiel „Fischen im Nil“) */
export class FischfangScene extends StationScene {
  constructor() {
    super('FischfangScene', { stationId: 7, minigameId: 'fischfang', subtitle: 'Minispiel: Fischen im Nil' });
  }

  buildBackdrop() {
    prepareIcons(this, ['netz', 'harpune', 'angel', 'reuse']);
    this.add.image(0, 0, paintHarbor(this)).setOrigin(0).setDepth(0).setInteractive();
    [[70, 236, 0.3], [300, 232, 0.27], [640, 236, 0.3], [1000, 234, 0.32], [1220, 236, 0.28]].forEach(([x, y, s]) => this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s).setDepth(1));
    // Papyrus am Ufer vorne
    [[30, 668, 0.75], [360, 672, 0.6], [770, 670, 0.7], [880, 672, 0.6], [1250, 668, 0.7]].forEach(([x, y, s]) => this.add.image(x, y, 'papyrus').setOrigin(0.5, 1).setScale(s).setDepth(90));
    // Steg und Fischkörbe
    const dock = this.add.graphics().setDepth(5);
    dock.fillStyle(0xa26b36, 1).fillRect(0, 640, 330, 22);
    dock.lineStyle(3, 0x3d2412, 1).strokeRect(0, 640, 330, 22);
    this.add.image(1180, 660, 'kruege').setOrigin(0.5, 1).setScale(0.8).setDepth(80);
    this.boat = this.add.image(420, 470, boatTexture(this)).setOrigin(0.5, 0.6).setDepth(50);
    this.boatFisher = this.add.image(420, 450, 'npc-fischer-gross').setOrigin(0.5, 1).setScale(0.32).setDepth(49);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await this.fishing();
    await pairMatch(this, this.cfg.tools);
    await orderCards(this, this.cfg.keep);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  // ------------------------------------------------------------------ Bootsspiel
  fishing() {
    const c = this.cfg.boat;
    this.showPanel(c.title, c.step, c.text);
    fishTexture(this);
    const top = this.textBottom() + 24;
    const stats = this.add.text(0, top, '', { fontFamily: FONTS.heading, fontSize: '24px', fontStyle: '700', color: '#3b2614', align: 'center' }).setOrigin(0.5, 0);
    const hint = this.add.text(0, top + 40, '', { fontFamily: FONTS.body, fontSize: '18px', color: '#5c4128', align: 'center', wordWrap: { width: 340 } }).setOrigin(0.5, 0);
    this.pBody.add([stats, hint]);
    let caught = 0;
    let bumps = 0;
    let netBusy = false;
    let stunned = 0;
    const update = () => stats.setText(`Fische: ${caught} von ${c.goal}`);
    update();
    hint.setText('Tipp: Fahre zu den Fischen und wirf das Netz aus.');

    const boat = { x: 420, y: 470, tx: null, ty: null, vx: 0, vy: 0 };
    const keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    const fishes = [];
    const spawnFish = () => {
      const dir = Math.random() > 0.5 ? 1 : -1;
      const f = this.add.image(dir > 0 ? WATER.x1 - 30 : WATER.x2 + 30, Phaser.Math.Between(WATER.y1 + 20, WATER.y2 - 20), 'fischlein').setDepth(40).setAlpha(0.85);
      f.setFlipX(dir > 0);
      f.vx = dir * Phaser.Math.FloatBetween(0.03, 0.06);
      f.phase = Math.random() * 6;
      fishes.push(f);
    };
    for (let i = 0; i < 6; i++) {
      spawnFish();
      fishes[i].x = Phaser.Math.Between(WATER.x1 + 40, WATER.x2 - 40);
    }
    // Gefahren: Nilpferd taucht auf, Krokodil schwimmt am Rand
    const hippo = this.add.image(0, 0, 'animal-nilpferd').setOrigin(0.5, 0.58).setDepth(45).setVisible(false);
    hippo.setCrop(0, 0, hippo.width, hippo.height * 0.58);
    const croc = this.add.image(WATER.x1, WATER.y2 - 10, 'animal-krokodil').setOrigin(0.5, 0.7).setScale(0.9).setDepth(44);
    croc.vx = 0.05;
    let hippoTimer = 3500;

    const water = this.add.zone((WATER.x1 + WATER.x2) / 2, (WATER.y1 + WATER.y2) / 2, WATER.x2 - WATER.x1, WATER.y2 - WATER.y1).setInteractive().setDepth(30);
    water.on('pointerdown', (p) => {
      boat.tx = p.x;
      boat.ty = p.y;
    });
    water.on('pointermove', (p) => {
      if (p.isDown) {
        boat.tx = p.x;
        boat.ty = p.y;
      }
    });

    const self = this;
    return new Promise((resolve) => {
      const castNet = () => {
        if (netBusy || caught >= c.goal) return;
        netBusy = true;
        self.sfx('klick', 0.4);
        const net = self.add.circle(boat.x, boat.y + 10, 10).setStrokeStyle(4, 0xd9c49a).setFillStyle(0xd9c49a, 0.25).setDepth(46);
        self.tweens.add({
          targets: net,
          radius: 90,
          duration: 380,
          ease: 'Cubic.Out',
          onComplete: () => {
            let got = 0;
            for (let i = fishes.length - 1; i >= 0; i--) {
              const f = fishes[i];
              if (Phaser.Math.Distance.Between(f.x, f.y, boat.x, boat.y + 10) < 95) {
                fishes.splice(i, 1);
                got++;
                self.tweens.add({ targets: f, x: boat.x, y: boat.y, scale: 0.3, alpha: 0, duration: 300, onComplete: () => f.destroy() });
              }
            }
            self.tweens.add({ targets: net, alpha: 0, duration: 300, onComplete: () => net.destroy() });
            if (got) {
              caught = Math.min(c.goal, caught + got);
              self.sfx('muenze', 0.5);
              self.floatText(got > 1 ? `+${got} Fische!` : '+1 Fisch', '#2f6aa6', boat.x, boat.y - 70);
              hint.setText(got > 1 ? 'Super, gleich mehrere auf einmal!' : 'Gefangen!');
            } else {
              hint.setText('Daneben – fahre näher an die Fische heran.');
            }
            update();
            netBusy = false;
            if (caught >= c.goal) end();
          },
        });
      };
      const btn = new Button(self, 0, PANEL.h / 2 - 110, 'Netz auswerfen', { width: 280, height: 64, fontSize: 25, onClick: castNet });
      self.pBody.add(btn);
      self.input.keyboard.on('keydown-SPACE', castNet);

      const bump = (from) => {
        bumps++;
        stunned = 900;
        caught = Math.max(0, caught - 1);
        update();
        self.sfx('falsch');
        self.cameras.main.shake(250, 0.006);
        const dx = boat.x - from.x;
        const dy = boat.y - from.y;
        const d = Math.hypot(dx, dy) || 1;
        boat.vx = (dx / d) * 0.45;
        boat.vy = (dy / d) * 0.45;
        boat.tx = null;
        hint.setText(from === hippo ? 'Achtung, Nilpferd! Das Boot wackelt – ein Fisch ist ins Wasser gefallen.' : 'Vorsicht, Krokodil! Halte Abstand.');
      };

      const tick = self.time.addEvent({
        delay: 16,
        loop: true,
        callback: () => {
          const dt = 16;
          const t = self.time.now;
          // Steuerung
          let ix = 0;
          let iy = 0;
          if (keys.A.isDown || keys.LEFT.isDown) ix -= 1;
          if (keys.D.isDown || keys.RIGHT.isDown) ix += 1;
          if (keys.W.isDown || keys.UP.isDown) iy -= 1;
          if (keys.S.isDown || keys.DOWN.isDown) iy += 1;
          if (ix || iy) boat.tx = null;
          if (boat.tx !== null) {
            const dx = boat.tx - boat.x;
            const dy = boat.ty - boat.y;
            const d = Math.hypot(dx, dy);
            if (d > 6) {
              ix = dx / d;
              iy = dy / d;
            } else boat.tx = null;
          }
          if (stunned > 0) {
            stunned -= dt;
            ix = 0;
            iy = 0;
          }
          boat.vx = boat.vx * 0.9 + ix * 0.022;
          boat.vy = boat.vy * 0.9 + iy * 0.018;
          boat.x = Phaser.Math.Clamp(boat.x + boat.vx * dt, WATER.x1 + 60, WATER.x2 - 60);
          boat.y = Phaser.Math.Clamp(boat.y + boat.vy * dt, WATER.y1 + 10, WATER.y2 - 30);
          if (Math.abs(boat.vx) > 0.02) self.boat.setFlipX(boat.vx < 0);
          self.boat.setPosition(boat.x, boat.y + Math.sin(t / 300) * 2).setAngle(Math.sin(t / 400) * 2 + (stunned > 0 ? Math.sin(t / 40) * 6 : 0));
          self.boatFisher.setPosition(boat.x + (self.boat.flipX ? 12 : -12), boat.y + 8 + Math.sin(t / 300) * 2).setFlipX(self.boat.flipX);
          self.boat.setDepth(50 + boat.y / 10);
          self.boatFisher.setDepth(49 + boat.y / 10);
          // Fische
          fishes.forEach((f) => {
            f.x += f.vx * dt;
            f.y += Math.sin(t / 500 + f.phase) * 0.3;
            if (f.x < WATER.x1 - 50 || f.x > WATER.x2 + 50) {
              f.destroy();
              f.gone = true;
            }
          });
          for (let i = fishes.length - 1; i >= 0; i--) if (fishes[i].gone) fishes.splice(i, 1);
          while (fishes.length < 6) spawnFish();
          // Nilpferd
          hippoTimer -= dt;
          if (!hippo.visible && hippoTimer <= 0) {
            const hx = Phaser.Math.Clamp(boat.x + Phaser.Math.Between(-260, 260), WATER.x1 + 80, WATER.x2 - 80);
            const hy = Phaser.Math.Clamp(boat.y + Phaser.Math.Between(-120, 120), WATER.y1 + 30, WATER.y2 - 40);
            hippo.setPosition(hx, hy).setVisible(true).setAlpha(0).setScale(0.8);
            hippo.vx = (boat.x > hx ? 1 : -1) * 0.025;
            self.tweens.add({ targets: hippo, alpha: 1, duration: 600 });
            hippo.life = 5000;
          }
          if (hippo.visible) {
            hippo.life -= dt;
            hippo.x += hippo.vx * dt;
            hippo.setFlipX(hippo.vx < 0);
            hippo.setDepth(45 + hippo.y / 10);
            if (hippo.life <= 0 && hippo.alpha === 1) {
              self.tweens.add({ targets: hippo, alpha: 0, duration: 600, onComplete: () => hippo.setVisible(false) });
              hippoTimer = Phaser.Math.Between(3500, 6000);
              hippo.alpha = 0.99;
            }
            if (stunned <= 0 && hippo.alpha > 0.6 && Math.abs(hippo.x - boat.x) < 95 && Math.abs(hippo.y - boat.y) < 50) bump(hippo);
          }
          // Krokodil patrouilliert am unteren Rand
          croc.x += croc.vx * dt;
          if (croc.x > WATER.x2 - 60 || croc.x < WATER.x1 + 60) croc.vx *= -1;
          croc.setFlipX(croc.vx < 0);
          if (stunned <= 0 && Math.abs(croc.x - boat.x) < 90 && Math.abs(croc.y - boat.y) < 45) bump(croc);
        },
      });

      const end = async () => {
        tick.remove();
        self.input.keyboard.off('keydown-SPACE', castNet);
        water.destroy();
        btn.destroy();
        fishes.forEach((f) => f.destroy());
        self.tweens.add({ targets: [hippo], alpha: 0, duration: 300 });
        self.npcNod();
        self.sfx('richtig');
        self.award(bumps === 0 ? 1 : bumps <= 2 ? 2 : 3);
        self.bonus(c.goal * 5, 0);
        hint.setText('');
        self.bubble(`${c.done}${bumps ? ` Du bist ${bumps}-mal einem Tier zu nahe gekommen.` : ' Und du bist keinem Nilpferd zu nahe gekommen!'}`, 'good');
        await self.continueButton();
        self.hideBubble();
        resolve();
      };
    });
  }
}
