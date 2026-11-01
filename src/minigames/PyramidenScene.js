import { StationScene } from './StationScene.js';
import { selectGrid, trueFalse } from './Parts.js';
import { paintGiza, paintSite, SITE } from './Backdrops.js';
import { panelTexture } from '../ui/UiTextures.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

/* Querschnitt der Cheops-Pyramide nach der Schemazeichnung der Buchvorlage (S. 95) */
const PY = { cx: 600, base: 500, apex: 170, half: 240 };
function faceLeft(t) {
  return { x: PY.cx - PY.half + PY.half * t, y: PY.base - (PY.base - PY.apex) * t };
}
const ENTRY = faceLeft(0.13);
const DEEP = { x: 640, y: 550 };
const BRANCH = { x: ENTRY.x + (DEEP.x - ENTRY.x) * 0.3, y: ENTRY.y + (DEEP.y - ENTRY.y) * 0.3 };
const ASC_END = { x: 520, y: 420 };
const GAL_END = { x: 594, y: 345 };
const QUEEN = { x: 606, y: 416 };
const KING = { x: 640, y: 337 };
const MARKERS = {
  eingang: ENTRY,
  grabkammer: { x: DEEP.x + 2, y: DEEP.y - 2 },
  koeniginnenkammer: QUEEN,
  galerie: { x: (ASC_END.x + GAL_END.x) / 2, y: (ASC_END.y + GAL_END.y) / 2 },
  koenigskammer: KING,
};

/** Level 12 – Die Pyramiden von Giseh (Minispiel „Baumeister der Pyramide“) */
export class PyramidenScene extends StationScene {
  constructor() {
    super('PyramidenScene', { stationId: 12, minigameId: 'pyramiden', subtitle: 'Minispiel: Baumeister der Pyramide' });
  }

  buildBackdrop() {
    this.giza = this.add.container(0, 0).setDepth(0);
    this.giza.add(this.add.image(0, 0, paintGiza(this)).setOrigin(0).setInteractive());
    this.giza.add(this.add.image(250, 420, 'pyramide-2').setOrigin(0.5, 1).setScale(0.62));
    this.giza.add(this.add.image(600, 440, 'pyramide').setOrigin(0.5, 1).setScale(0.95));
    this.giza.add(this.add.image(960, 420, 'pyramide-2').setOrigin(0.5, 1).setScale(0.42));
    this.giza.add(this.add.image(430, 540, 'sphinx').setOrigin(0.5, 1).setScale(0.8));
    [[1180, 470, 0.7], [90, 440, 0.6]].forEach(([x, y, s]) => this.giza.add(this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s)));
    this.site = this.add.container(0, 0).setDepth(0).setVisible(false);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await selectGrid(this, { ...this.cfg.tools, cols: 4, tileW: 92, tileH: 132 });
    await this.say(this.cfg.transportIntro);
    await this.transport();
    await this.swap(this.site, this.giza);
    await this.say(this.cfg.insideIntro);
    await this.inside();
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  async swap(from, to, title) {
    this.panel.setVisible(false);
    to.setVisible(true).setAlpha(0);
    to.setDepth(1);
    await this.tween({ targets: to, alpha: 1, duration: 600 });
    from.setVisible(false);
    to.setDepth(0);
    if (title) await this.banner(title, 900);
  }

  // ------------------------------------------------------------------ Teil 2: Steinblöcke transportieren
  rampPoint(s) {
    // s in Pixeln entlang der Rampe, danach waagerecht über die oberste Lage
    const dx = SITE.rampX1 - SITE.rampX0;
    const dy = SITE.rampY1 - SITE.rampY0;
    const len = Math.hypot(dx, dy);
    if (s <= len) return { x: SITE.rampX0 + (dx * s) / len, y: SITE.rampY0 + (dy * s) / len, ang: Math.atan2(dy, dx) };
    return { x: SITE.rampX1 + (s - len), y: SITE.rampY1, ang: 0 };
  }

  get rampLen() {
    return Math.hypot(SITE.rampX1 - SITE.rampX0, SITE.rampY1 - SITE.rampY0);
  }

  buildSite() {
    this.site.add(this.add.image(0, 0, paintSite(this)).setOrigin(0).setInteractive());
    this.rope = this.add.graphics();
    this.sled = this.add.container(0, 0);
    const g = this.add.graphics();
    g.fillStyle(0x8a5a2c, 1).lineStyle(3, 0x3d2412, 1);
    g.fillRoundedRect(-44, 0, 88, 10, 4).strokeRoundedRect(-44, 0, 88, 10, 4);
    g.fillStyle(0xd9c08a, 1).fillRect(-38, -40, 76, 40).strokeRect(-38, -40, 76, 40);
    g.lineStyle(2, 0x9a7a4a, 0.8).lineBetween(-38, -20, 38, -20).lineBetween(-6, -40, -6, -20).lineBetween(14, -20, 14, 0);
    this.sled.add(g);
    this.sled.setScale(1.25);
    this.workers = [0, 1, 2].map(() => this.add.image(0, 0, 'char-big-bauer').setOrigin(0.5, 1).setScale(0.34));
    this.placed = this.add.container(0, 0);
    this.site.add([this.placed, this.rope, this.sled, ...this.workers]);
    // Hinweistafel oben
    const w = 760;
    this.siteInfo = this.add.container(640, 128);
    this.siteInfo.add(this.add.image(0, 0, panelTexture(this, w, 96, 9)));
    this.siteInfoText = this.add
      .text(0, 0, '', { fontFamily: FONTS.body, fontSize: '19px', fontStyle: '700', color: '#3b2614', align: 'center', wordWrap: { width: w - 60 } })
      .setOrigin(0.5);
    this.siteInfo.add(this.siteInfoText);
    this.site.add(this.siteInfo);
  }

  placeSled(s) {
    this.sledS = s;
    const p = this.rampPoint(s);
    this.sled.setPosition(p.x, p.y - 4).setRotation(p.ang);
    const pts = [78, 122, 166].map((d) => this.rampPoint(s + d));
    this.workers.forEach((wk, i) => wk.setPosition(pts[i].x, pts[i].y + 2));
    const front = this.rampPoint(s + 50);
    this.rope.clear().lineStyle(5, 0xb8853f, 1).lineBetween(front.x, front.y - 16, pts[2].x + 8, pts[2].y - 56);
  }

  transport() {
    const c = this.cfg.transport;
    if (!this.site.length) this.buildSite();
    return new Promise((resolve) => {
      (async () => {
        await this.swap(this.giza, this.site, c.banner);
        let blocks = 0;
        const goal = this.rampLen + 4;
        const setInfo = () => this.siteInfoText.setText(`${c.text}\nBlöcke gesetzt: ${blocks} von 3`);
        setInfo();
        this.placeSled(0);
        let busy = false;
        const advance = async (ds) => {
          if (busy || blocks >= 3) return;
          const s = Math.min(goal, this.sledS + ds);
          this.placeSled(s);
          this.workers.forEach((wk, i) => this.tweens.add({ targets: wk, angle: { from: 0, to: 6 }, duration: 120, yoyo: true, delay: i * 40 }));
          if (s < goal) return;
          busy = true;
          // Block auf seinen Platz schieben
          const slotX = SITE.topX0 + 14 + blocks * 58 + 27;
          const block = this.add.graphics();
          block.fillStyle(0xd9c08a, 1).lineStyle(3, 0x3d2412, 1).fillRect(-27, -40, 54, 40).strokeRect(-27, -40, 54, 40);
          block.setPosition(this.sled.x, this.sled.y);
          this.placed.add(block);
          this.sled.setVisible(false);
          this.sfx('fund', 0.5);
          await this.tween({ targets: block, x: slotX, y: SITE.topY, duration: 500, ease: 'Cubic.Out' });
          blocks++;
          setInfo();
          this.floatText(`Block ${blocks} von 3`, '#2f6aa6', slotX, SITE.topY - 70);
          if (blocks < 3) {
            this.bubble(c.facts[blocks - 1], 'info');
            await this.wait(500);
            this.placeSled(0);
            this.sled.setVisible(true).setAlpha(0);
            await this.tween({ targets: this.sled, alpha: 1, duration: 300 });
            busy = false;
            return;
          }
          pullBtn.destroy();
          this.input.off('pointermove', onMove);
          this.npcNod();
          this.award(1);
          this.bubble(c.done, 'good');
          const next = new Button(this, 1100, 640, 'Weiter', {
            width: 220,
            height: 56,
            fontSize: 22,
            onClick: async () => {
              next.destroy();
              this.hideBubble();
              resolve();
            },
          });
          next.setDepth(960);
        };
        // Ziehen: Knopf antippen oder auf der Baustelle nach rechts oben wischen
        const pullBtn = new Button(this, 1100, 640, 'Ziehen!', { width: 220, height: 64, fontSize: 26, onClick: () => advance(46) });
        pullBtn.setDepth(960);
        let last = null;
        const onMove = (p) => {
          if (!p.isDown || busy) {
            last = null;
            return;
          }
          if (last) {
            const d = (p.x - last.x) * 0.8 - (p.y - last.y) * 0.6;
            if (d > 0) advance(d);
          }
          last = { x: p.x, y: p.y };
        };
        this.input.on('pointermove', onMove);
      })();
    });
  }

  // ------------------------------------------------------------------ Teil 3: Ins Innere der Pyramide
  drawSection() {
    const box = this.add.container(0, 0).setDepth(30);
    box.add(this.add.rectangle(0, 0, 1280, 720, 0x1b120b, 1).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    // Felsboden
    g.fillStyle(0xa8834e, 1).fillRect(PY.cx - PY.half - 40, PY.base, PY.half * 2 + 80, 80);
    g.lineStyle(3, 0x3d2412, 1).strokeRect(PY.cx - PY.half - 40, PY.base, PY.half * 2 + 80, 80);
    // Pyramide
    g.fillStyle(0xe8cf9a, 1).lineStyle(4, 0x3d2412, 1);
    g.beginPath();
    g.moveTo(PY.cx - PY.half, PY.base);
    g.lineTo(PY.cx, PY.apex);
    g.lineTo(PY.cx + PY.half, PY.base);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.lineStyle(1.5, 0xc0a06a, 1);
    for (let y = PY.base - 22; y > PY.apex + 10; y -= 22) {
      const t = (PY.base - y) / (PY.base - PY.apex);
      const hw = PY.half * (1 - t);
      g.lineBetween(PY.cx - hw, y, PY.cx + hw, y);
    }
    // Gänge
    g.lineStyle(7, 0x3d2412, 1);
    g.lineBetween(ENTRY.x, ENTRY.y, DEEP.x - 30, DEEP.y);
    g.lineBetween(BRANCH.x, BRANCH.y, ASC_END.x, ASC_END.y);
    g.lineBetween(ASC_END.x, ASC_END.y, QUEEN.x - 20, QUEEN.y);
    g.lineStyle(16, 0x3d2412, 1).lineBetween(ASC_END.x, ASC_END.y, GAL_END.x, GAL_END.y);
    g.lineStyle(7, 0x3d2412, 1).lineBetween(GAL_END.x, GAL_END.y, KING.x - 30, KING.y);
    // Kammern
    g.fillStyle(0x3d2412, 1);
    g.fillRect(DEEP.x - 34, DEEP.y - 12, 68, 24);
    g.fillRect(QUEEN.x - 24, QUEEN.y - 14, 48, 28);
    g.fillRect(KING.x - 34, KING.y - 16, 68, 32);
    box.add(g);
    box.add(
      this.add
        .text(PY.cx - 40, PY.apex - 34, this.cfg.inside.caption, { fontFamily: FONTS.body, fontSize: '16px', fontStyle: 'italic', color: '#fbf1d8' })
        .setOrigin(0.5),
    );
    return box;
  }

  inside() {
    const c = this.cfg.inside;
    const box = this.drawSection();
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, duration: 500 });
    const marks = {};
    Object.entries(MARKERS).forEach(([id, p]) => {
      const m = this.add.container(p.x, p.y).setDepth(35);
      const ring = this.add.circle(0, 0, 16, 0xf6d77a, 1).setStrokeStyle(3, 0x3d2412);
      const q = this.add.text(0, 1, '?', { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#3d2412' }).setOrigin(0.5);
      m.add([ring, q]);
      m.setSize(48, 48).setInteractive({ useHandCursor: true });
      m.ring = ring;
      m.q = q;
      this.tweens.add({ targets: ring, scale: 1.15, duration: 700, yoyo: true, repeat: -1 });
      box.add(m);
      marks[id] = m;
    });
    this.marks = marks;
    return new Promise((resolve) => {
      let i = 0;
      let attempts = 0;
      const ask = () => {
        const t = c.targets[i];
        attempts = 0;
        this.hideBubble();
        this.showPanel(c.title, `Kammer ${i + 1} von ${c.targets.length}`, `${c.text}\n\n„${t.name}“`);
      };
      Object.entries(marks).forEach(([id, m]) =>
        m.on('pointerup', async () => {
          if (i >= c.targets.length || m.found) return;
          const t = c.targets[i];
          attempts++;
          if (id !== t.id) {
            this.sfx('falsch');
            this.npcShake();
            this.tweens.add({ targets: m, x: { from: m.x - 6, to: m.x }, duration: 260, ease: 'Bounce.Out' });
            this.bubble(`Das ist nicht ${t.article}. Tipp: ${t.hint}`, 'bad');
            return;
          }
          m.found = true;
          this.tweens.killTweensOf(m.ring);
          m.ring.setScale(1).setFillStyle(0x7fc04a);
          m.q.setText('✓').setFontFamily('Arial');
          const right = t.side ? t.side === 'right' : m.x > PY.cx - 10;
          const lbl = this.add
            .text(m.x + (right ? 26 : -26), m.y, t.short, { fontFamily: FONTS.heading, fontSize: '16px', fontStyle: '700', color: '#fbf1d8', stroke: '#3d2412', strokeThickness: 5 })
            .setOrigin(right ? 0 : 1, 0.5)
            .setDepth(36);
          box.add(lbl);
          this.sfx('richtig');
          this.npcNod();
          this.award(attempts);
          this.bubble(t.explain, 'good');
          i++;
          await this.continueButton(236, i < c.targets.length ? 'Weiter' : 'Fertig');
          if (i < c.targets.length) ask();
          else {
            this.hideBubble();
            this.tweens.add({ targets: box, alpha: 0, duration: 400, onComplete: () => box.destroy() });
            resolve();
          }
        }),
      );
      ask();
    });
  }
}
