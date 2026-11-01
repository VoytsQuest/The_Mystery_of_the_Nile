import { StationScene, PANEL } from './StationScene.js';
import { choiceSeries, trueFalse, Tile } from './Parts.js';
import { paintStudy, paintNightSky } from './Backdrops.js';
import { prepareIcons } from './Icons.js';
import { Button } from '../ui/Button.js';
import { I18n } from '../systems/I18n.js';
import { FONTS } from '../config/constants.js';

const UNITS = [1000, 100, 10, 1];
const PAPYRUS = { x: 540, y: 270, w: 520, h: 200 };

/** Zerlegt eine Zahl in ägyptische Zeichen (größte zuerst, keine Null) */
function toGlyphs(n) {
  const out = [];
  UNITS.forEach((u) => {
    for (let k = 0; k < Math.floor(n / u) % 10; k++) out.push(u);
  });
  return out;
}

/** Level 15 – Wissenschaft im alten Ägypten (Haus der Gelehrten, Minispiel „Zahlen, Zeit und Sterne“) */
export class WissenschaftScene extends StationScene {
  constructor() {
    super('WissenschaftScene', { stationId: 15, minigameId: 'wissenschaft', subtitle: 'Minispiel: Zahlen, Zeit und Sterne' });
  }

  buildBackdrop() {
    prepareIcons(this, ['zahl-1', 'zahl-10', 'zahl-100', 'zahl-1000']);
    this.day = this.add.container(0, 0).setDepth(0);
    this.day.add(this.add.image(0, 0, paintStudy(this)).setOrigin(0).setInteractive());
    this.night = this.add.container(0, 0).setDepth(0).setVisible(false);
    this.night.add(this.add.image(0, 0, paintNightSky(this)).setOrigin(0).setInteractive());
    this.papyrus = this.add.container(0, 0).setDepth(60).setVisible(false);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    for (let r = 0; r < this.cfg.build.rounds.length; r++) await this.buildNumber(r);
    await choiceSeries(this, { ...this.cfg.read, onQuestion: (i, q) => this.drawNumber(toGlyphs(q.number)) });
    this.papyrus.setVisible(false);
    await this.say(this.cfg.timeIntro);
    await choiceSeries(this, this.cfg.time);
    await this.toNight();
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  async toNight() {
    this.panel.setVisible(false);
    this.night.setVisible(true).setAlpha(0).setDepth(1);
    await this.tween({ targets: this.night, alpha: 1, duration: 900 });
    this.day.setVisible(false);
    await this.banner(this.cfg.nightBanner, 1000);
    await this.say(this.cfg.nightIntro);
  }

  /** Zeichnet Zahlzeichen auf das Papyrusblatt (wie im Buch: gleiche Zeichen nebeneinander) */
  drawNumber(units) {
    this.papyrus.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(0xf2e2b6, 1).lineStyle(4, 0x7a4a24, 1);
    g.fillRoundedRect(PAPYRUS.x - PAPYRUS.w / 2, PAPYRUS.y - PAPYRUS.h / 2, PAPYRUS.w, PAPYRUS.h, 12).strokeRoundedRect(PAPYRUS.x - PAPYRUS.w / 2, PAPYRUS.y - PAPYRUS.h / 2, PAPYRUS.w, PAPYRUS.h, 12);
    this.papyrus.add(g);
    const n = units.length;
    const size = n > 9 ? Math.max(34, (PAPYRUS.w - 40) / n) : 56;
    units.forEach((u, i) => {
      const img = this.add.image(PAPYRUS.x - ((n - 1) * size) / 2 + i * size, PAPYRUS.y, `ic-zahl-${u}`).setDisplaySize(size + 4, size + 4);
      this.papyrus.add(img);
    });
    if (!n) this.papyrus.add(this.add.text(PAPYRUS.x, PAPYRUS.y, this.cfg.build.empty, { fontFamily: FONTS.body, fontSize: '20px', fontStyle: 'italic', color: '#9a7a4a' }).setOrigin(0.5));
    this.papyrus.setVisible(true);
  }

  /** Zahlenbaukasten: eine Zahl aus Zeichen zusammensetzen */
  buildNumber(r) {
    const c = this.cfg.build;
    const target = c.rounds[r];
    let units = [];
    let attempts = 0;
    this.drawNumber(units);
    this.showPanel(c.title, `Teil 1 von 4 · Zahl ${r + 1} von ${c.rounds.length}`, c.text);
    const top = this.textBottom() + 6;
    const num = this.add.text(0, top, String(target), { fontFamily: FONTS.heading, fontSize: '44px', fontStyle: '700', color: '#2f6aa6' }).setOrigin(0.5, 0);
    this.pBody.add(num);
    const tw = 86;
    const th = 100;
    const ty = top + 66 + th / 2;
    return new Promise((resolve) => {
      UNITS.forEach((u, i) => {
        const t = new Tile(this, -((UNITS.length - 1) * (tw + 6)) / 2 + i * (tw + 6), ty, { w: tw, h: th, key: `ic-zahl-${u}`, label: String(u), iconH: th - 34 });
        t.on('pointerup', () => {
          if (units.length >= 24) return;
          this.sfx('klick', 0.3);
          units.push(u);
          units.sort((a, b) => b - a);
          this.drawNumber(units);
        });
        this.pBody.add(t);
      });
      const back = new Button(this, 0, ty + th / 2 + 36, c.undo, {
        width: 230,
        height: 46,
        fontSize: 18,
        style: 'secondary',
        onClick: () => {
          // Das kleinste Zeichen (ganz rechts) wieder wegnehmen
          units.pop();
          this.drawNumber(units);
        },
      });
      this.pBody.add(back);
      const check = new Button(this, 0, PANEL.h / 2 - 40, 'Überprüfen', {
        width: 220,
        height: 54,
        fontSize: 22,
        onClick: async () => {
          const sum = units.reduce((a, b) => a + b, 0);
          if (!units.length) {
            this.bubble(c.emptyHint, 'info');
            return;
          }
          attempts++;
          if (sum === target) {
            this.sfx('richtig');
            this.npcNod();
            this.award(attempts);
            this.bubble(c.done.replace('{n}', target).replace('{parts}', this.describe(target)), 'good');
            check.destroy();
            back.destroy();
            await this.continueButton(PANEL.h / 2 - 36);
            this.hideBubble();
            resolve();
            return;
          }
          this.sfx('falsch');
          this.npcShake();
          const msg = c.wrong.replace('{sum}', sum).replace('{n}', target);
          this.bubble(attempts >= 2 ? `${msg} ${c.reveal.replace('{parts}', this.describe(target))}` : msg, 'bad');
        },
      });
      this.pBody.add(check);
    });
  }

  describe(n) {
    if (I18n.lang === 'uk') {
      // Ukrainisch: drei Mehrzahlformen (1 риска, 2–4 риски, 5+ рисок)
      const uk = { 1000: ['квітка лотоса', 'квітки лотоса', 'квіток лотоса'], 100: ['завиток', 'завитки', 'завитків'], 10: ['дужка', 'дужки', 'дужок'], 1: ['риска', 'риски', 'рисок'] };
      return UNITS.map((u) => {
        const k = Math.floor(n / u) % 10;
        return k ? `${k} ${uk[u][k === 1 ? 0 : k < 5 ? 1 : 2]}` : null;
      })
        .filter(Boolean)
        .join(', ');
    }
    const names =
      I18n.lang === 'en'
        ? { 1000: ['lotus flower', 'lotus flowers'], 100: ['coil', 'coils'], 10: ['arch', 'arches'], 1: ['stroke', 'strokes'] }
        : { 1000: ['Lotusblume', 'Lotusblumen'], 100: ['Schnörkel', 'Schnörkel'], 10: ['Bogen', 'Bögen'], 1: ['Strich', 'Striche'] };
    return UNITS.map((u) => {
      const k = Math.floor(n / u) % 10;
      return k ? `${k} ${names[u][k === 1 ? 0 : 1]}` : null;
    })
      .filter(Boolean)
      .join(', ');
  }
}
