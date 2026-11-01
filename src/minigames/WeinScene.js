import { StationScene } from './StationScene.js';
import { orderCards, dropSort } from './Parts.js';
import { paintVineyard, paintSwamp } from './Backdrops.js';
import { FONTS } from '../config/constants.js';

/** Level 8 – Die Jagd und ägyptischer Wein (Weinberg und Sumpf) */
export class WeinScene extends StationScene {
  constructor() {
    super('WeinScene', { stationId: 8, minigameId: 'wein', subtitle: 'Minispiel: Vom Weinberg zum Krug' });
  }

  buildBackdrop() {
    this.vineyard = this.add.container(0, 0).setDepth(0);
    const bg = this.add.image(0, 0, paintVineyard(this)).setOrigin(0).setInteractive();
    this.vineyard.add(bg);
    [[160, 470], [380, 470], [1000, 470], [1210, 470]].forEach(([x, y]) => this.vineyard.add(this.add.image(x, y, 'weinlaube').setOrigin(0.5, 1).setScale(1.1)));
    [[930, 640, 1.0], [1050, 650, 0.9], [470, 650, 0.85]].forEach(([x, y, s]) => this.vineyard.add(this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s)));
    // Zwei Weinbauern stampfen Trauben
    [['char-big-bauer', 650, 520], ['char-big-baeuerin', 750, 520]].forEach(([k, x, y], i) => {
      const p = this.add.image(x, y, k).setOrigin(0.5, 1).setScale(0.4);
      this.vineyard.add(p);
      this.tweens.add({ targets: p, y: y - 8, duration: 380, yoyo: true, repeat: -1, delay: i * 190, ease: 'Sine.InOut' });
    });
    this.swamp = this.add.container(0, 0).setDepth(0).setAlpha(0).setVisible(false);
    this.swamp.add(this.add.image(0, 0, paintSwamp(this)).setOrigin(0).setInteractive());
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await orderCards(this, this.cfg.wine);
    await this.toSwamp();
    await this.hunt();
    await dropSort(this, {
      ...this.cfg.sort,
      zones: this.huntZones(),
      cardLayout: { top: 64, cols: 4, w: 84, h: 38, gap: 6 },
    });
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  async toSwamp() {
    this.panel.setVisible(false);
    this.swamp.setVisible(true);
    await this.tween({ targets: this.swamp, alpha: 1, duration: 700 });
    this.vineyard.setVisible(false);
    await this.banner('In den Sümpfen des Deltas', 900);
  }

  /** Versteckte Tiere im Papyrus finden */
  hunt() {
    const c = this.cfg.hunt;
    this.showPanel(c.title, c.step, c.text);
    const species = Object.fromEntries(this.cache.json.get('animals').species.map((s) => [s.id, s]));
    const list = this.add.container(0, this.textBottom() + 20);
    this.pBody.add(list);
    const rows = c.animals.map((a, i) => {
      const y = i * 38;
      const img = this.add.image(-140, y + 14, `animal-shadow-${a.species}`).setDisplaySize(44, 30);
      const t = this.add.text(-110, y + 4, '???', { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#8a7458' });
      list.add([img, t]);
      return { img, t };
    });
    let found = 0;
    const self = this;
    return new Promise((resolve) => {
      c.animals.forEach((a, i) => {
        const sp = species[a.species];
        const spr = this.add.image(a.x, a.y, `animal-${a.species}`).setOrigin(0.5, a.swim ? 0.58 : 1).setScale(a.scale).setDepth(10 + a.y / 10);
        if (a.swim) spr.setCrop(0, 0, spr.width, spr.height * 0.58);
        this.swamp.add(spr);
        this.tweens.add({ targets: spr, y: a.y - 3, duration: 1200 + i * 150, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        // Papyrus davor, damit die Tiere nur teilweise sichtbar sind
        [-50, 0, 50].forEach((dx, k) => {
          const p = this.add.image(a.x + dx + (k === 1 ? 10 : 0), a.y + 18, 'papyrus').setOrigin(0.5, 1).setScale(0.75 + k * 0.1).setDepth(11 + a.y / 10);
          this.swamp.add(p);
        });
        const hit = this.add.zone(a.x, a.y - (a.swim ? 0 : spr.displayHeight / 2), Math.max(110, spr.displayWidth), Math.max(90, spr.displayHeight)).setInteractive({ useHandCursor: true }).setDepth(60);
        this.swamp.add(hit);
        hit.on('pointerup', async () => {
          if (hit.found) return;
          hit.found = true;
          found++;
          self.sfx('fund', 0.5);
          const ring = self.add.circle(a.x, a.y - spr.displayHeight * 0.4, 50).setStrokeStyle(5, 0xf6d77a).setDepth(70);
          self.tweens.add({ targets: ring, scale: 1.4, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
          rows[i].img.setTexture(`animal-card-${a.species}`).setDisplaySize(44, 30);
          rows[i].t.setText(sp.name).setColor('#2e6a1e');
          self.bubble(`${sp.name}: ${sp.fact}`, 'info');
          if (found === c.animals.length) {
            self.npcNod();
            self.award(1);
            self.time.delayedCall(400, async () => {
              self.bubble(c.done, 'good');
              await self.continueButton();
              self.hideBubble();
              resolve();
            });
          }
        });
      });
    });
  }

  huntZones() {
    const mk = (x, color, label) => ({
      x,
      y: -20,
      w: 176,
      h: 140,
      label,
      labelY: -88,
      fontSize: '18px',
      perRow: 2,
      chipW: 84,
      chipTop: -48,
      chipRowH: 36,
      chipScale: 0.9,
      draw: (g, state) => {
        const col = state === 'good' ? 0x7fc04a : state === 'bad' ? 0xc0503a : color;
        g.fillStyle(col, 0.85).fillRoundedRect(x - 88, -90, 176, 140, 14);
        g.lineStyle(3, 0x3d2412, 1).strokeRoundedRect(x - 88, -90, 176, 140, 14);
      },
    });
    return [mk(-92, 0xc9964e, 'Wüste'), mk(92, 0x3f8aa0, 'Sumpf')];
  }
}
