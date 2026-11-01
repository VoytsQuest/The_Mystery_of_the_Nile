import * as Phaser from 'phaser';
import { FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { EventBus, EVENTS } from '../systems/EventBus.js';
import { Progress, POINTS, COINS } from '../systems/Progress.js';
import { AudioManager } from '../systems/AudioManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { DialogBox } from '../ui/DialogBox.js';
import { Button } from '../ui/Button.js';
import { openConfirm } from '../ui/Modal.js';
import { panelTexture, nameTagTexture } from '../ui/UiTextures.js';
import { stationBadgeTexture } from '../ui/StationIcons.js';
import { coinTexture, starTexture } from '../ui/ItemIcons.js';
import { fadeOutThen } from '../ui/Fade.js';

export const PANEL = { x: 1054, y: 400, w: 416, h: 540 };

/**
 * Gemeinsame Grundlage aller Stationsszenen (ab Level 2):
 * Kopfzeile mit Stationssymbol, Münzen/Punkte, Verlassen-Knopf, Pergamentfenster rechts,
 * Dialogfenster, Sprechblase für Rückmeldungen und Punktevergabe.
 * Unterklassen bauen in buildBackdrop() die Kulisse und erzählen in run() den Ablauf.
 */
export class StationScene extends Phaser.Scene {
  constructor(key, { stationId, minigameId, subtitle }) {
    super(key);
    this.stationId = stationId;
    this.minigameId = minigameId;
    this.subtitle = subtitle;
  }

  init(data) {
    this.replay = !!(data && data.replay);
    this.playerName = (data && data.playerName) || '';
    this.characterId = data && data.characterId;
  }

  create() {
    this.input.enabled = true;
    this.finished = false;
    this.confirmOpen = false;
    this.cfg = this.cache.json.get(`minigame-${this.minigameId}`);
    // Das Finale hat keine Stationsnummer: Titel und Symbol kommen dann aus den Minispieldaten
    this.station = this.cfg.station || this.cache.json.get('stations').stations.find((s) => s.id === this.stationId);
    this.result = { total: 0, firstTry: 0, points: 0, coins: 0 };

    // Undurchsichtiger Grund, damit die Spielwelt nie durch Lücken einer Kulisse scheint
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1b120b).setOrigin(0).setDepth(-10);
    this.buildBackdrop();
    this.placeCharacters();
    this.buildHud();
    this.buildPanel();
    this.dialog = new DialogBox(this, { x: 610, width: 640, depth: 900, onAdvance: () => this.advanceDialog(), onChoice: () => {} });
    this.cameras.main.fadeIn(500, 27, 18, 11);
    this.events.once('shutdown', () => {
      this.input.keyboard.removeAllListeners();
      this.input.keyboard.removeAllKeys(true);
    });
    this.run();
  }

  // Wird von Unterklassen überschrieben
  buildBackdrop() {}
  async run() {}

  /** Spielfigur links, Gesprächspartner daneben (wie in den Referenzszenen) */
  placeCharacters() {
    this.player = this.add.image(78, 714, `char-big-${this.characterId}`).setOrigin(0.5, 1).setScale(0.8).setDepth(100);
    this.tweens.add({ targets: this.player, scaleY: { from: 0.8, to: 0.81 }, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const npcKey = this.cfg.npcTexture;
    this.npcScale = this.cfg.npcScale || 0.86;
    this.npc = this.add.image(212, 716, npcKey).setOrigin(0.5, 1).setScale(this.npcScale).setDepth(101);
  }

  finish(aborted) {
    if (this.finished) return;
    this.finished = true;
    this.input.enabled = false;
    fadeOutThen(this, 400, () => {
      EventBus.emit(EVENTS.MINIGAME_DONE, { id: this.minigameId, aborted, result: this.result });
      this.scene.stop();
    });
  }

  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  tween(cfg) {
    return new Promise((r) => this.tweens.add({ ...cfg, onComplete: () => r() }));
  }

  // ------------------------------------------------------------------ Dialog
  say(lines) {
    this.panel.setVisible(false);
    this.hideBubble();
    return new Promise((resolve) => {
      this.dialogLines = lines;
      this.dialogIndex = 0;
      this.dialogResolve = resolve;
      this.showLine();
    });
  }

  showLine() {
    const l = this.dialogLines[this.dialogIndex];
    this.dialog.show({
      speaker: l.speaker,
      text: l.text.replace(/\{name\}/g, this.playerName),
      choices: [],
      next: this.dialogIndex < this.dialogLines.length - 1 ? 'x' : null,
    });
    const target = l.who === 'pharao' && this.pharao ? this.pharao : this.npc;
    const s = target.scaleY;
    this.tweens.add({ targets: target, scaleY: { from: s * 1.03, to: s }, duration: 220 });
  }

  advanceDialog() {
    this.dialogIndex++;
    if (this.dialogIndex < this.dialogLines.length) {
      this.showLine();
      return;
    }
    this.dialog.hide();
    const r = this.dialogResolve;
    this.dialogResolve = null;
    if (r) this.time.delayedCall(200, r);
  }

  // ------------------------------------------------------------------ Sprechblase für Rückmeldungen
  bubble(text, kind = 'info') {
    this.hideBubble();
    const colors = { good: '#2e6a1e', bad: '#8a3a1a', info: '#3b2614' };
    const label = this.add.text(0, 0, text, {
      fontFamily: FONTS.body,
      fontSize: '21px',
      color: colors[kind] || colors.info,
      lineSpacing: 3,
      wordWrap: { width: 470, useAdvancedWrap: true },
    });
    const w = Math.max(220, Math.ceil(label.width) + 52);
    const h = Math.ceil(label.height) + 54;
    const bg = this.add.image(0, 0, panelTexture(this, w, h, 8)).setOrigin(0, 0);
    bg.x = -18;
    bg.y = -18;
    label.setPosition(26, 30);
    const name = this.add
      .text(0, -18 + 4, this.cfg.npcName, { fontFamily: FONTS.heading, fontSize: '17px', fontStyle: '700', color: '#fbf1d8' })
      .setOrigin(0.5);
    const tagW = Math.ceil(name.width + 36);
    const tag = this.add.image(-18 + 26, -18 + 4, nameTagTexture(this, tagW, 34)).setOrigin(0, 0.5);
    name.x = -18 + 26 + (tagW + 8) / 2;
    const box = this.add.container(300, 700 - h, [bg, label, tag, name]).setDepth(850);
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, y: box.y - 6, duration: 200 });
    this.bubbleBox = box;
  }

  hideBubble() {
    if (this.bubbleBox) {
      this.bubbleBox.destroy();
      this.bubbleBox = null;
    }
  }

  npcNod() {
    this.tweens.add({ targets: this.npc, y: { from: 716, to: 702 }, duration: 160, yoyo: true, repeat: 1 });
  }

  npcShake() {
    this.tweens.add({ targets: this.npc, angle: { from: -3, to: 3 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => this.npc.setAngle(0) });
  }

  // ------------------------------------------------------------------ Kopfzeile
  buildHud() {
    const hudBg = this.add.image(66, 58, panelTexture(this, 480, 84, 9)).setOrigin(0, 0.5).setDepth(950);
    this.add.image(62, 58, stationBadgeTexture(this, this.station, 84, this.cfg.station ? 'open' : SaveManager.stationState(this.stationId))).setDepth(951);
    const title = this.add.text(130, 44, this.station.title, { fontFamily: FONTS.heading, fontSize: '23px', fontStyle: '700', color: '#3b2614' }).setOrigin(0, 0.5).setDepth(951);
    // Lange Stationstitel: Kopfzeile verbreitern statt die Schrift zu verkleinern
    if (title.width > 400) hudBg.setTexture(panelTexture(this, Math.min(860, Math.ceil(title.width) + 90), 84, 9));
    if (title.width > 790) title.setScale(790 / title.width);
    this.add
      .text(131, 74, this.cfg.station ? this.subtitle : `Station ${this.stationId} · ${this.subtitle}`, { fontFamily: FONTS.body, fontSize: '18px', fontStyle: 'italic', color: '#7a5a3a' })
      .setOrigin(0, 0.5)
      .setDepth(951);
    const s = SaveManager.load();
    this.scoreBg = this.add.graphics().setDepth(950);
    this.coinIcon = this.add.image(0, 52, coinTexture(this, 30)).setDepth(951);
    this.coinText = this.add.text(0, 52, '', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#fbf1d8' }).setOrigin(0, 0.5).setDepth(951);
    this.starIcon = this.add.image(0, 52, starTexture(this, 28)).setDepth(951);
    this.scoreText = this.add.text(0, 52, '', { fontFamily: FONTS.heading, fontSize: '22px', fontStyle: '700', color: '#fbf1d8' }).setOrigin(0, 0.5).setDepth(951);
    this.updateScore(s.coins, s.score);
    // Erkundungsmodus: keine Punkte – Zähler ausblenden
    if (s.mode === 'explore') [this.scoreBg, this.coinIcon, this.coinText, this.starIcon, this.scoreText].forEach((o) => o.setVisible(false));
    const close = new Button(this, GAME_WIDTH - 46, 52, '✕', { width: 56, height: 56, fontSize: 24, font: 'Arial, sans-serif', onClick: () => this.askAbort() });
    close.setDepth(951);
    this.input.keyboard.on('keydown-ESC', () => this.askAbort());
  }

  updateScore(coins, score) {
    this.coinText.setText(String(coins));
    this.scoreText.setText(String(score));
    const total = 16 + 30 + 8 + this.coinText.width + 22 + 28 + 8 + this.scoreText.width + 16;
    const x0 = GAME_WIDTH - 90 - total;
    this.scoreBg.clear().fillStyle(0x1b120b, 0.72).fillRoundedRect(x0, 30, total, 44, 22).lineStyle(2, 0xe0b043, 0.7).strokeRoundedRect(x0, 30, total, 44, 22);
    let x = x0 + 16;
    this.coinIcon.setX(x + 15);
    x += 38;
    this.coinText.setX(x);
    x += this.coinText.width + 22;
    this.starIcon.setX(x + 14);
    this.scoreText.setX(x + 36);
  }

  askAbort() {
    if (this.finished || this.confirmOpen) return;
    this.confirmOpen = true;
    openConfirm(this, {
      title: 'Station verlassen?',
      text: 'Dein Fortschritt an dieser Station geht verloren.\nDu kannst sie jederzeit neu beginnen.',
      confirmLabel: 'Verlassen',
      cancelLabel: 'Weiterspielen',
      onConfirm: () => this.finish(true),
      onCancel: () => (this.confirmOpen = false),
    });
  }

  // ------------------------------------------------------------------ Pergamentfenster
  buildPanel() {
    this.panel = this.add.container(PANEL.x, PANEL.y).setDepth(800).setVisible(false);
    this.panel.add(this.add.image(0, 0, panelTexture(this, PANEL.w, PANEL.h, 12)));
    this.pTitle = this.add.text(0, -PANEL.h / 2 + 34, '', { fontFamily: FONTS.heading, fontSize: '21px', fontStyle: '700', color: '#3b2614' }).setOrigin(0.5, 0);
    this.pStep = this.add.text(0, -PANEL.h / 2 + 64, '', { fontFamily: FONTS.heading, fontSize: '14px', fontStyle: '700', color: '#9a6a1c' }).setOrigin(0.5, 0);
    this.pText = this.add
      .text(-PANEL.w / 2 + 34, -PANEL.h / 2 + 88, '', { fontFamily: FONTS.body, fontSize: '18px', color: '#3b2614', lineSpacing: 3, wordWrap: { width: PANEL.w - 68, useAdvancedWrap: true } })
      .setOrigin(0, 0);
    this.pBody = this.add.container(0, 0);
    this.panel.add([this.pTitle, this.pStep, this.pText, this.pBody]);
  }

  showPanel(title, step, text) {
    this.pBody.removeAll(true);
    this.pTitle.setText(title);
    this.pStep.setText(step);
    this.pText.setText(text);
    if (!this.panel.visible) {
      this.panel.setVisible(true).setAlpha(0);
      this.panel.x = PANEL.x + 40;
      this.tweens.add({ targets: this.panel, alpha: 1, x: PANEL.x, duration: 260, ease: 'Cubic.Out' });
    }
  }

  /** Text-Unterkante des Aufgabentextes (für das Anordnen der Inhalte) */
  textBottom() {
    return this.pText.y + this.pText.height;
  }

  continueButton(y = 236, label = 'Weiter') {
    return new Promise((resolve) => {
      const onKey = () => b.trigger();
      const b = new Button(this, 0, y, label, {
        width: 220,
        height: 56,
        fontSize: 22,
        onClick: () => {
          this.input.keyboard.off('keydown-ENTER', onKey);
          b.destroy();
          resolve();
        },
      });
      this.time.delayedCall(250, () => this.input.keyboard.on('keydown-ENTER', onKey));
      this.pBody.add(b);
    });
  }

  /** Punkte und Münzen je nach Anzahl der Versuche */
  award(attempts) {
    this.result.total++;
    const pts = attempts === 1 ? POINTS.answerFirstTry : attempts === 2 ? POINTS.answerSecondTry : POINTS.answerLater;
    const coins = attempts === 1 ? COINS.answerFirstTry : 0;
    if (attempts === 1) this.result.firstTry++;
    if (this.replay) return;
    this.result.points += pts;
    this.result.coins += coins;
    Progress.addScore(pts);
    if (coins) Progress.addCoins(coins);
    this.refreshScore();
    this.floatText(`+${pts} Punkte`, '#2f6aa6');
  }

  /** Zusatzpunkte (z. B. Treffer beim Bogenschießen) */
  bonus(points, coins = 0) {
    if (this.replay) return;
    this.result.points += points;
    this.result.coins += coins;
    if (points) Progress.addScore(points);
    if (coins) Progress.addCoins(coins);
    this.refreshScore();
  }

  refreshScore() {
    const s = SaveManager.load();
    this.updateScore(s.coins, s.score);
  }

  floatText(text, color, x = PANEL.x, y = PANEL.y - 140) {
    const t = this.add
      .text(x, y, text, { fontFamily: FONTS.heading, fontSize: '28px', fontStyle: '700', color, stroke: '#fbf1d8', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(990);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 1300, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }

  sfx(key, vol) {
    AudioManager.sfx(key, vol);
  }

  /** Infotafel über der Szene („Die Monate vergehen …“) */
  async banner(text, ms = 1600) {
    const t = this.add
      .text(480, 300, text, { fontFamily: FONTS.heading, fontSize: '30px', fontStyle: '700', color: '#fbf1d8', align: 'center', stroke: '#3d2412', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(950)
      .setAlpha(0);
    await this.tween({ targets: t, alpha: 1, duration: 300 });
    await this.wait(ms);
    await this.tween({ targets: t, alpha: 0, duration: 300 });
    t.destroy();
  }
}
