import { StationScene, PANEL } from './StationScene.js';
import { Tile, choiceSeries, trueFalse } from './Parts.js';
import { paintMarket } from './Backdrops.js';
import { prepareIcons } from './Icons.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

const PIVOT = { x: 540, y: 236 };
const ARM = 190;
const HANG = 150;

/** Level 9 – Der Tauschhandel und die Steuerlast (Marktplatz, Minispiel „Der große Markt“) */
export class MarktScene extends StationScene {
  constructor() {
    super('MarktScene', { stationId: 9, minigameId: 'markt', subtitle: 'Minispiel: Der große Markt' });
  }

  buildBackdrop() {
    prepareIcons(this, ['tuch', 'bett', 'sandalen', 'oelkrug', 'getreidesack', 'fischkorb', 'haus', 'armreif']);
    this.add.image(0, 0, paintMarket(this)).setOrigin(0).setDepth(0).setInteractive();
    [[150, 470, 0.9], [960, 470, 0.85]].forEach(([x, y, s]) => this.add.image(x, y, 'kruege').setOrigin(0.5, 1).setScale(s).setDepth(5));
    this.add.image(700, 470, 'animal-esel').setOrigin(0.5, 1).setScale(0.8).setDepth(5).setFlipX(true);
    this.add.image(880, 520, 'char-big-bauer').setOrigin(0.5, 1).setScale(0.38).setDepth(6).setFlipX(true);
    this.buildScale();
  }

  // ------------------------------------------------------------------ Waage
  buildScale() {
    this.scaleBox = this.add.container(0, 0).setDepth(40);
    const post = this.add.graphics();
    post.fillStyle(0x8a5a2c, 1).lineStyle(3, 0x3d2412, 1);
    post.fillRect(PIVOT.x - 9, PIVOT.y, 18, 330).strokeRect(PIVOT.x - 9, PIVOT.y, 18, 330);
    post.fillStyle(0xc9964e, 1).fillRoundedRect(PIVOT.x - 70, PIVOT.y + 322, 140, 22, 8).strokeRoundedRect(PIVOT.x - 70, PIVOT.y + 322, 140, 22, 8);
    this.scaleG = this.add.graphics();
    this.leftItems = this.add.container(0, 0);
    this.rightItems = this.add.container(0, 0);
    this.leftLabel = this.add
      .text(0, 0, '', { fontFamily: FONTS.heading, fontSize: '19px', fontStyle: '700', color: '#fbf1d8', stroke: '#3d2412', strokeThickness: 5, align: 'center' })
      .setOrigin(0.5, 0);
    this.rightLabel = this.add
      .text(0, 0, '', { fontFamily: FONTS.heading, fontSize: '19px', fontStyle: '700', color: '#fbf1d8', stroke: '#3d2412', strokeThickness: 5, align: 'center' })
      .setOrigin(0.5, 0);
    this.scaleBox.add([post, this.scaleG, this.leftItems, this.rightItems, this.leftLabel, this.rightLabel]);
    this.beam = { a: 0 };
    this.scaleBox.setVisible(false);
  }

  drawScale() {
    const a = this.beam.a;
    const lx = PIVOT.x - ARM * Math.cos(a);
    const ly = PIVOT.y - ARM * Math.sin(a);
    const rx = PIVOT.x + ARM * Math.cos(a);
    const ry = PIVOT.y + ARM * Math.sin(a);
    const g = this.scaleG.clear();
    g.lineStyle(10, 0x3d2412, 1).lineBetween(lx, ly, rx, ry);
    g.lineStyle(6, 0xe0b043, 1).lineBetween(lx, ly, rx, ry);
    g.fillStyle(0xe0b043, 1).lineStyle(3, 0x3d2412, 1).fillCircle(PIVOT.x, PIVOT.y, 12).strokeCircle(PIVOT.x, PIVOT.y, 12);
    [[lx, ly], [rx, ry]].forEach(([x, y]) => {
      const py = y + HANG;
      g.lineStyle(2, 0x3d2412, 1).lineBetween(x, y, x - 70, py).lineBetween(x, y, x + 70, py);
      g.fillStyle(0xc9964e, 1).lineStyle(3, 0x3d2412, 1);
      g.beginPath();
      g.moveTo(x - 82, py);
      g.lineTo(x + 82, py);
      g.lineTo(x + 60, py + 20);
      g.lineTo(x - 60, py + 20);
      g.closePath();
      g.fillPath();
      g.strokePath();
    });
    this.leftItems.setPosition(lx, ly + HANG);
    this.rightItems.setPosition(rx, ry + HANG);
    this.leftLabel.setPosition(lx, ly + HANG + 26);
    this.rightLabel.setPosition(rx, ry + HANG + 26);
  }

  tiltTo(diff) {
    const target = Math.max(-0.28, Math.min(0.28, diff * 0.06));
    this.tweens.killTweensOf(this.beam);
    this.tweens.add({ targets: this.beam, a: target, duration: 520, ease: 'Back.Out', onUpdate: () => this.drawScale() });
  }

  layoutRight() {
    const chips = this.rightItems.list;
    chips.forEach((c, i) => {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const inRow = Math.min(4, chips.length - row * 4);
      c.setPosition((col - (inRow - 1) / 2) * 38, -22 - row * 34);
    });
  }

  // ------------------------------------------------------------------ Ablauf
  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    this.scaleBox.setVisible(true);
    this.drawScale();
    for (const round of this.cfg.trade.rounds) await this.tradeRound(round);
    await choiceSeries(this, this.cfg.units);
    this.scaleBox.setVisible(false);
    await this.say(this.cfg.taxIntro);
    this.scribe = this.add.image(560, 560, 'char-big-schreiber').setOrigin(0.5, 1).setScale(0.62).setDepth(30);
    await choiceSeries(this, this.cfg.taxes);
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  /** Eine Tauschrunde: Waren auf die Waagschale legen, bis der Wert stimmt */
  tradeRound(round) {
    const c = this.cfg.trade;
    this.showPanel(c.title, round.step, round.text);
    this.rightItems.removeAll(true);
    this.leftItems.removeAll(true);
    const tgt = this.add.image(0, -44, `ic-${round.target.icon}`).setDisplaySize(84, 84);
    this.leftItems.add(tgt);
    this.leftLabel.setText(`${round.target.label}\n${round.target.value} Deben`);
    let sum = 0;
    const updateRight = () => {
      this.rightLabel.setText(sum ? `${sum} Deben` : 'leer');
      this.layoutRight();
      this.tiltTo(sum - round.target.value);
    };
    this.beam.a = -0.28;
    this.drawScale();
    updateRight();

    const goods = round.goods.map((g) => ({ ...g, left: g.count }));
    const cols = Math.min(3, goods.length);
    const tw = 116;
    const th = 118;
    const top = this.textBottom() + 14;
    const x0 = -((cols - 1) * (tw + 8)) / 2;
    let attempts = 0;
    let solved = false;
    return new Promise((resolve) => {
      const tiles = goods.map((g, i) => {
        const t = new Tile(this, x0 + (i % cols) * (tw + 8), top + th / 2 + Math.floor(i / cols) * (th + 8), {
          w: tw,
          h: th,
          key: `ic-${g.icon}`,
          label: `${g.label}\n${g.value} Deben`,
          iconH: th - 52,
        });
        t.label.setY(th / 2 - 22);
        const badge = this.add.text(tw / 2 - 8, -th / 2 + 6, '', { fontFamily: FONTS.heading, fontSize: '16px', fontStyle: '700', color: '#fbf1d8', backgroundColor: '#7a4a24', padding: { x: 5, y: 1 } }).setOrigin(1, 0);
        t.add(badge);
        const refresh = () => {
          badge.setText(`×${g.left}`);
          t.setAlpha(g.left ? 1 : 0.45);
        };
        refresh();
        t.on('pointerup', () => {
          if (solved || !g.left) return;
          g.left--;
          sum += g.value;
          this.sfx('klick', 0.35);
          const chip = this.add.container(0, 0);
          chip.add(this.add.image(0, 0, `ic-${g.icon}`).setDisplaySize(40, 40));
          chip.setSize(40, 40).setInteractive({ useHandCursor: true });
          chip.on('pointerup', () => {
            if (solved) return;
            g.left++;
            sum -= g.value;
            chip.destroy();
            refresh();
            updateRight();
          });
          this.rightItems.add(chip);
          refresh();
          updateRight();
        });
        this.pBody.add(t);
        return t;
      });
      void tiles;
      const rows = Math.ceil(goods.length / cols);
      this.pBody.add(
        this.add
          .text(0, top + rows * (th + 8) + 6, c.help, { fontFamily: FONTS.body, fontSize: '16px', fontStyle: 'italic', color: '#7a5a3a', align: 'center', wordWrap: { width: 340 } })
          .setOrigin(0.5, 0),
      );
      const btnY = PANEL.h / 2 - 40;
      const btn = new Button(this, 0, btnY, 'Tauschen', {
        width: 220,
        height: 54,
        fontSize: 22,
        onClick: async () => {
          if (solved) return;
          if (!sum) {
            this.bubble(c.empty, 'info');
            return;
          }
          attempts++;
          const diff = sum - round.target.value;
          if (diff === 0) {
            solved = true;
            this.sfx('richtig');
            this.npcNod();
            this.award(attempts);
            this.bubble(round.done, 'good');
            btn.destroy();
            await this.continueButton(btnY);
            this.hideBubble();
            resolve();
            return;
          }
          this.sfx('falsch');
          this.npcShake();
          const msg = diff < 0 ? c.tooLittle : c.tooMuch;
          this.bubble(msg.replace('{sum}', sum).replace('{target}', round.target.value).replace('{diff}', Math.abs(diff)), 'bad');
        },
      });
      this.pBody.add(btn);
    });
  }
}
