import { StationScene, PANEL } from './StationScene.js';
import { selectGrid, dropSort, trueFalse, Tile } from './Parts.js';
import { paintSchool } from './Backdrops.js';
import { prepareIcons } from './Icons.js';
import { glyphKey } from '../world/Hieroglyphs.js';
import { Button } from '../ui/Button.js';
import { FONTS } from '../config/constants.js';

const BOARD = { x: 560, y: 196, w: 520, h: 150 };

/** Level 14 – Die Schreiber und die Entschlüsselung der Hieroglyphen (Schreiberschule) */
export class SchreiberScene extends StationScene {
  constructor() {
    super('SchreiberScene', { stationId: 14, minigameId: 'schreiber', subtitle: 'Minispiel: Die Schreiberschule' });
  }

  buildBackdrop() {
    prepareIcons(this, ['binse', 'palette', 'papyrusrolle', 'tonscherbe', 'pinsel', 'fueller', 'bleistift', 'radierer']);
    this.add.image(0, 0, paintSchool(this)).setOrigin(0).setDepth(0).setInteractive();
    // Schüler auf den Matten
    [['npc-spielkind-gross', 330, 610, 0.5, false], ['npc-spielkind-gross', 420, 630, 0.52, true], ['npc-spielkind-gross', 960, 620, 0.5, true]].forEach(([k, x, y, s, f]) =>
      this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s).setDepth(y / 10).setFlipX(f),
    );
    this.board = this.add.container(0, 0).setDepth(60).setVisible(false);
  }

  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await selectGrid(this, { ...this.cfg.tools, cols: 4, tileW: 92, tileH: 132 });
    await this.say(this.cfg.dictationIntro);
    for (let r = 0; r < this.cfg.dictation.rounds.length; r++) await this.dictation(r);
    this.board.setVisible(false);
    await this.say(this.cfg.rosettaIntro);
    await dropSort(this, { ...this.cfg.rosetta, zones: this.rosettaZones(), cardLayout: { top: 168, cols: 3, w: 116, h: 46, gap: 8 } });
    await trueFalse(this, this.cfg.truefalse);
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  // ------------------------------------------------------------------ Diktat
  drawBoard(glyphs, shown, written) {
    this.board.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(0xf4ecd6, 1).lineStyle(5, 0x8a5a2c, 1);
    g.fillRoundedRect(BOARD.x - BOARD.w / 2, BOARD.y - BOARD.h / 2, BOARD.w, BOARD.h, 10).strokeRoundedRect(BOARD.x - BOARD.w / 2, BOARD.y - BOARD.h / 2, BOARD.w, BOARD.h, 10);
    this.board.add(g);
    const n = glyphs.length;
    const step = Math.min(96, (BOARD.w - 40) / n);
    glyphs.forEach((name, i) => {
      const x = BOARD.x - ((n - 1) * step) / 2 + i * step;
      if (shown || i < written) {
        const img = this.add.image(x, BOARD.y, glyphKey(name));
        img.setScale(Math.min((step - 14) / img.width, 100 / img.height));
        if (!shown) img.setTint(0x3d2412);
        this.board.add(img);
      } else {
        const ln = this.add.graphics().lineStyle(3, 0xb8862f, 0.8).lineBetween(x - step / 2 + 10, BOARD.y + 44, x + step / 2 - 10, BOARD.y + 44);
        this.board.add(ln);
      }
    });
    this.board.setVisible(true);
  }

  dictation(r) {
    const c = this.cfg.dictation;
    const round = c.rounds[r];
    const seq = round.glyphs;
    return new Promise((resolve) => {
      const show = () => {
        this.drawBoard(seq, true, 0);
        this.showPanel(c.title, `Teil 2 von 4 · Diktat ${r + 1} von ${c.rounds.length}`, c.look.replace('{n}', seq.length));
        const b = new Button(this, 0, PANEL.h / 2 - 40, c.ready, { width: 300, height: 56, fontSize: 20, onClick: () => write() });
        this.pBody.add(b);
      };
      let written = 0;
      let mistakes = 0;
      const write = () => {
        this.hideBubble();
        this.drawBoard(seq, false, written);
        this.showPanel(c.title, `Teil 2 von 4 · Diktat ${r + 1} von ${c.rounds.length}`, c.write);
        const top = this.textBottom() + 14;
        const tw = 88;
        const th = 92;
        round.choices.forEach((name, i) => {
          const t = new Tile(this, -((4 - 1) * (tw + 8)) / 2 + (i % 4) * (tw + 8), top + th / 2 + Math.floor(i / 4) * (th + 8), { w: tw, h: th, key: glyphKey(name), label: '', iconH: th - 18 });
          t.img.y = 0;
          t.on('pointerup', async () => {
            if (written >= seq.length) return;
            if (name === seq[written]) {
              this.sfx('richtig', 0.6);
              written++;
              this.drawBoard(seq, false, written);
              t.setState('good');
              this.time.delayedCall(300, () => t.setState('idle'));
              if (written === seq.length) {
                this.drawBoard(seq, true, written);
                this.npcNod();
                this.award(mistakes === 0 ? 1 : mistakes <= 2 ? 2 : 3);
                this.bubble(round.done, 'good');
                again.destroy();
                await this.continueButton(PANEL.h / 2 - 36);
                this.hideBubble();
                resolve();
              }
            } else {
              mistakes++;
              this.sfx('falsch');
              this.npcShake();
              t.setState('bad');
              t.shake();
              this.time.delayedCall(600, () => t.setState('idle'));
              this.bubble(c.wrong, 'bad');
            }
          });
          this.pBody.add(t);
        });
        const again = new Button(this, 0, PANEL.h / 2 - 40, c.again, { width: 260, height: 50, fontSize: 19, style: 'secondary', onClick: () => peek() });
        this.pBody.add(again);
      };
      const peek = () => {
        // Noch einmal ansehen – ohne Zeitdruck, bis man wieder „Weiter schreiben“ tippt
        this.drawBoard(seq, true, 0);
        this.hideBubble();
        this.showPanel(c.title, `Teil 2 von 4 · Diktat ${r + 1} von ${c.rounds.length}`, c.look.replace('{n}', seq.length));
        const b = new Button(this, 0, PANEL.h / 2 - 40, c.resume, { width: 260, height: 56, fontSize: 20, onClick: () => write() });
        this.pBody.add(b);
      };
      show();
    });
  }

  // ------------------------------------------------------------------ Stein von Rosetta
  rosettaZones() {
    const top = -54;
    const bands = [
      { y: top, color: 0x8a7a6a, pattern: 'glyph' },
      { y: top + 86, color: 0x7f6f60, pattern: 'demotic' },
      { y: top + 172, color: 0x766657, pattern: 'greek' },
    ];
    return bands.map((b, i) => ({
      x: 0,
      y: b.y,
      w: 300,
      h: 86,
      label: '',
      perRow: 1,
      chipTop: b.y,
      chipScale: 0.85,
      draw: (g, state) => {
        const col = state === 'good' ? 0x7fc04a : state === 'bad' ? 0xc0503a : b.color;
        g.fillStyle(col, 1).lineStyle(3, 0x3d2412, 1);
        // Steinform: oben schräg abgebrochen
        if (i === 0) {
          g.beginPath();
          g.moveTo(-150, b.y + 43);
          g.lineTo(-150, b.y - 20);
          g.lineTo(-90, b.y - 43);
          g.lineTo(60, b.y - 43);
          g.lineTo(150, b.y - 10);
          g.lineTo(150, b.y + 43);
          g.closePath();
          g.fillPath();
          g.strokePath();
        } else g.fillRect(-150, b.y - 43, 300, 86).strokeRect(-150, b.y - 43, 300, 86);
        g.lineStyle(2, 0xe8dcc8, 0.75);
        for (let row = 0; row < 4; row++) {
          const yy = b.y - 30 + row * 19;
          for (let x = -136; x < 136; x += b.pattern === 'glyph' ? 16 : b.pattern === 'demotic' ? 22 : 9) {
            if (i === 0 && yy < b.y - 20 && (x < -80 || x > 60)) continue;
            if (b.pattern === 'glyph') g.strokeRect(x, yy - 5, 8, 9);
            else if (b.pattern === 'demotic') {
              g.beginPath();
              g.moveTo(x, yy);
              g.lineTo(x + 6, yy - 6);
              g.lineTo(x + 12, yy + 2);
              g.strokePath();
            } else g.lineBetween(x, yy - 4, x + 4, yy + 4);
          }
        }
      },
    }));
  }
}
