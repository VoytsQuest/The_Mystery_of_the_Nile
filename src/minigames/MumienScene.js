import { StationScene } from './StationScene.js';
import { choiceSeries } from './Parts.js';
import { paintTomb } from './Backdrops.js';
import { itemTexture } from '../ui/ItemIcons.js';
import { panelTexture } from '../ui/UiTextures.js';
import { Progress } from '../systems/Progress.js';
import { FONTS } from '../config/constants.js';

const ROUNDS = 8;

/**
 * Finale, Teil 2: Das Wissensduell mit Imi, dem freundlichen Mumienwächter.
 * Es gibt keine Niederlage: Auch wenn Imi mehr Punkte hat, bekommt das Kind die Schriftrolle.
 */
export class MumienScene extends StationScene {
  constructor() {
    super('MumienScene', { stationId: null, minigameId: 'finale-mumie', subtitle: 'Finale: Das Wissensduell' });
  }

  buildBackdrop() {
    this.add.image(0, 0, paintTomb(this)).setOrigin(0).setDepth(0).setInteractive();
    this.scroll = this.add.image(640, 300, itemTexture(this, 'papyrus', 96)).setDepth(20);
    this.tweens.add({ targets: this.scroll, y: 290, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.board = this.add.container(0, 0).setDepth(700).setVisible(false);
  }

  buildScoreboard() {
    const x = 300;
    const y = 130;
    this.board.add(this.add.image(x + 230, y + 50, panelTexture(this, 470, 108, 9)));
    const rows = [
      { label: this.playerName || 'Du', y: y + 26 },
      { label: this.cfg.npcShort, y: y + 74 },
    ];
    this.lamps = rows.map((r) => {
      this.board.add(this.add.text(x + 10, r.y, r.label, { fontFamily: FONTS.heading, fontSize: '18px', fontStyle: '700', color: '#3b2614' }).setOrigin(0, 0.5));
      return [...Array(ROUNDS).keys()].map((i) => {
        const c = this.add.circle(x + 150 + i * 36, r.y, 13, 0x6e5a42, 1).setStrokeStyle(3, 0x3d2412);
        this.board.add(c);
        return c;
      });
    });
    this.scoreTexts = rows.map((r) => {
      const t = this.add.text(x + 440, r.y, '0', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#2f6aa6' }).setOrigin(0.5);
      this.board.add(t);
      return t;
    });
    this.board.setVisible(true);
  }

  /** Acht Fragen: je eine aus den Stationen 1–2, 3–4, … 15–16 */
  pickQuestions() {
    const content = this.cache.json.get('station-content');
    const qs = [];
    for (let k = 0; k < ROUNDS; k++) {
      const pool = [];
      [k * 2 + 1, k * 2 + 2].forEach((id) => {
        const quiz = (content[id] || { steps: [] }).steps.find((s) => s.type === 'quiz');
        if (quiz) quiz.questions.forEach((q) => pool.push(q));
      });
      const q = pool[Math.floor(Math.random() * pool.length)];
      qs.push({ ...q, step: `Runde ${k + 1} von ${ROUNDS}` });
    }
    return qs;
  }

  mummySays(text) {
    if (this.mummyBubble) this.mummyBubble.destroy();
    const t = this.add.text(0, 0, text, { fontFamily: FONTS.body, fontSize: '18px', fontStyle: '700', color: '#3b2614', align: 'center', wordWrap: { width: 250 } }).setOrigin(0.5);
    const w = Math.ceil(t.width) + 30;
    const h = Math.ceil(t.height) + 24;
    const g = this.add.graphics();
    g.fillStyle(0xfbf1d8, 1).lineStyle(3, 0x9a6a1c, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.fillTriangle(-10, h / 2 - 1, 10, h / 2 - 1, -18, h / 2 + 16);
    this.mummyBubble = this.add.container(260, 360, [g, t]).setDepth(840);
    this.mummyBubble.setAlpha(0);
    this.tweens.add({ targets: this.mummyBubble, alpha: 1, y: 352, duration: 220 });
  }

  async run() {
    this.mummyBubble = null;
    await this.wait(400);
    await this.say(this.cfg.intro);
    this.buildScoreboard();
    const score = [0, 0];
    const pattern = this.cfg.mummyPattern;
    await choiceSeries(this, {
      title: this.cfg.duelTitle,
      questions: this.pickQuestions(),
      onQuestion: () => this.mummyBubble && this.mummyBubble.destroy(),
      onAnswered: async (i, attempts) => {
        if (attempts === 1) {
          score[0]++;
          this.lamps[0][i].setFillStyle(0xf6d77a);
          this.tweens.add({ targets: this.lamps[0][i], scale: { from: 1.5, to: 1 }, duration: 300 });
        } else this.lamps[0][i].setFillStyle(0xc9b48a);
        await this.wait(500);
        const right = !!pattern[i % pattern.length];
        if (right) {
          score[1]++;
          this.lamps[1][i].setFillStyle(0xf6d77a);
        } else this.lamps[1][i].setFillStyle(0xc9b48a);
        const lines = right ? this.cfg.mummyRight : this.cfg.mummyWrong;
        this.mummySays(lines[i % lines.length]);
        right ? this.npcNod() : this.npcShake();
        this.scoreTexts[0].setText(String(score[0]));
        this.scoreTexts[1].setText(String(score[1]));
      },
    });
    if (this.mummyBubble) this.mummyBubble.destroy();
    this.panel.setVisible(false);
    const won = score[0] >= score[1];
    this.result.duel = { player: score[0], mummy: score[1], won };
    await this.say(won ? this.cfg.won : this.cfg.lost);
    // Die Schriftrolle schwebt zur Spielfigur
    this.tweens.killTweensOf(this.scroll);
    this.sfx('erfolg');
    await this.tween({ targets: this.scroll, x: 120, y: 520, scale: 1.4, duration: 1200, ease: 'Cubic.InOut' });
    if (!this.replay) Progress.addItem('schriftrolle', 1);
    await this.say(this.cfg.outro);
    this.finish(false);
  }
}
