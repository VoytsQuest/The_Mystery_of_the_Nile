import * as Phaser from 'phaser';
import { SCENES, FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { EventBus, EVENTS } from '../systems/EventBus.js';
import { Progress, POINTS, COINS } from '../systems/Progress.js';
import { AudioManager } from '../systems/AudioManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { DialogBox } from '../ui/DialogBox.js';
import { Button } from '../ui/Button.js';
import { openConfirm } from '../ui/Modal.js';
import { panelTexture, softGlowTexture } from '../ui/UiTextures.js';
import { stationBadgeTexture } from '../ui/StationIcons.js';
import { coinTexture, starTexture } from '../ui/ItemIcons.js';
import { makeWaterTextures } from '../world/TerrainPainter.js';
import { W, H, FIELD_BOX, GATE, BASIN, colX, paintBackground, paintFieldStates, paintDikes, paintGate } from './NilfloodPainter.js';
import { fadeOutThen } from '../ui/Fade.js';

const PANEL = { x: 1054, y: 400, w: 416, h: 540 };
const TRACK = { x0: -192, cell: 32, y: 34 };

/**
 * Minispiel „Die Nilflut“ (Station 1).
 * Teil 1: Bilder ordnen (vor, während, nach der Flut).
 * Teil 2–4: Mit dem Monatsregler den richtigen Zeitpunkt für Hochwasser, Aussaat und Ernte wählen.
 * Die Landschaft verändert sich sichtbar: trocken → überflutet → Schlamm → grün → reif → abgeerntet.
 */
export class NilfloodScene extends Phaser.Scene {
  constructor() {
    super(SCENES.NILFLUT);
  }

  init(data) {
    this.replay = !!(data && data.replay);
    this.playerName = (data && data.playerName) || '';
    this.characterId = data && data.characterId;
  }

  create() {
    this.input.enabled = true;
    this.cfg = this.cache.json.get('minigame-nilflut');
    this.station = this.cache.json.get('stations').stations.find((s) => s.id === 1);
    this.result = { total: 1 + this.cfg.tasks.length, firstTry: 0, points: 0, coins: 0 };
    this.level = 0.03;
    this.levelDrawn = -1;
    this.month = 11;
    this.finished = false;
    this.locked = false;
    this.confirmOpen = false;

    this.buildLandscape();
    this.buildHud();
    this.buildPanel();
    this.dialog = new DialogBox(this, {
      x: 610,
      width: 640,
      depth: 900,
      onAdvance: () => this.advanceDialog(),
      onChoice: () => {},
    });
    this.cameras.main.fadeIn(500, 27, 18, 11);
    this.events.once('shutdown', () => {
      this.input.keyboard.removeAllListeners();
      this.input.keyboard.removeAllKeys(true);
    });
    this.run();
  }

  // ------------------------------------------------------------------ Ablauf
  async run() {
    await this.wait(400);
    await this.say(this.cfg.intro);
    await this.orderPart();
    for (let i = 0; i < this.cfg.tasks.length; i++) {
      if (i === 2) await this.ripen();
      await this.taskPart(this.cfg.tasks[i], i);
    }
    await this.summaryPart();
    await this.say(this.cfg.outro);
    this.finish(false);
  }

  finish(aborted) {
    if (this.finished) return;
    this.finished = true;
    this.input.enabled = false;
    fadeOutThen(this, 400, () => {
      EventBus.emit(EVENTS.MINIGAME_DONE, { id: 'nilflut', aborted, result: this.result });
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
    this.tweens.add({ targets: this.farmer, scaleY: { from: this.farmerScale * 1.03, to: this.farmerScale }, duration: 220 });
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

  // ------------------------------------------------------------------ Landschaft
  buildLandscape() {
    makeWaterTextures(this);
    paintBackground(this);
    this.fieldKeys = paintFieldStates(this);
    paintDikes(this);
    paintGate(this);

    // Hintergrund fängt alle Klicks ab, damit nichts darunterliegendes reagiert
    this.add.image(0, 0, 'nf-bg').setOrigin(0).setDepth(0).setInteractive();

    // Gegenüberliegendes Ufer: kleine Palmen, Häuser, Tempel
    [[60, 236, 0.32], [180, 232, 0.28], [420, 238, 0.3], [700, 234, 0.27], [930, 238, 0.33], [1160, 236, 0.3], [1250, 240, 0.26]].forEach(([x, y, s]) =>
      this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s).setDepth(1),
    );
    [[300, 240, 0.22, 'haus-a'], [560, 240, 0.2, 'haus-b'], [1040, 238, 0.24, 'tempel'], [1090, 236, 0.16, 'obelisk']].forEach(([x, y, s, k]) =>
      this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s).setDepth(1),
    );

    // Nil
    this.water = this.add.graphics().setDepth(2);
    this.waterMaskG = this.make.graphics({ add: false });
    this.ripples = this.add.tileSprite(0, 240, W, 160, 'water-ripples').setOrigin(0).setDepth(3).setAlpha(0.7);
    this.ripples.setMask(this.waterMaskG.createGeometryMask());
    this.boat = this.add.image(200, 300, 'boot').setOrigin(0.5, 0.85).setScale(0.33).setDepth(4);
    this.boatX = 200;

    // Ufer: Papyrus, Reiher, Schaduf
    [[40, 382, 0.6], [110, 384, 0.5], [960, 382, 0.55], [1080, 384, 0.6], [1210, 382, 0.5]].forEach(([x, y, s]) =>
      this.add.image(x, y, 'papyrus').setOrigin(0.5, 1).setScale(s).setDepth(5),
    );
    this.add.image(905, 382, 'animal-reiher').setOrigin(0.5, 1).setScale(0.75).setDepth(5);
    this.add.image(170, 398, 'schaduf').setOrigin(0.5, 1).setScale(0.55).setDepth(6);

    // Feldzustände übereinander
    const fx = FIELD_BOX.x;
    const fy = FIELD_BOX.y;
    const layer = (k, d, a) => this.add.image(fx, fy, this.fieldKeys[k]).setOrigin(0).setDepth(d).setAlpha(a);
    this.layers = {
      trocken: layer('trocken', 10, 1),
      schlamm: layer('schlamm', 11, 0),
      gruen: layer('gruen', 12, 0),
      reif: layer('reif', 13, 0),
      stoppeln: layer('stoppeln', 14, 0),
      flut: layer('flut', 15, 1),
    };
    // Flut wird kreisförmig von der Schleuse aus aufgedeckt
    this.floodMaskG = this.make.graphics({ add: false });
    this.floodRadius = 0;
    this.layers.flut.setMask(this.floodMaskG.createGeometryMask());
    this.drawFloodMask();
    // Ernte wird von links nach rechts aufgedeckt
    this.harvestMaskG = this.make.graphics({ add: false });
    this.harvestW = 0;
    this.layers.stoppeln.setMask(this.harvestMaskG.createGeometryMask());
    this.add.image(fx, fy, 'nf-dikes').setOrigin(0).setDepth(16);

    // Schleuse
    this.add.image(GATE.x, GATE.y - 22, 'nf-gate-posts').setDepth(17);
    this.plank = this.add.image(GATE.x, GATE.y - 18, 'nf-gate-plank').setDepth(18);

    // Rechte Seite: Palmen, Haus, Rind
    [[980, 470, 0.75], [1235, 520, 0.85], [1120, 430, 0.6]].forEach(([x, y, s]) => this.add.image(x, y, 'palme').setOrigin(0.5, 1).setScale(s).setDepth(y / 10 + 20));
    this.add.image(1130, 650, 'haus-b').setOrigin(0.5, 1).setScale(0.75).setDepth(85);
    this.ox = this.add.image(1000, 600, 'rind').setOrigin(0.5, 1).setScale(0.9).setDepth(80);

    // Figuren
    this.player = this.add.image(78, 714, `char-big-${this.characterId}`).setOrigin(0.5, 1).setScale(0.8).setDepth(100);
    this.farmerScale = 0.86;
    this.farmer = this.add.image(212, 716, 'bauer-gross').setOrigin(0.5, 1).setScale(this.farmerScale).setDepth(101);
    this.tweens.add({ targets: this.player, scaleY: { from: 0.8, to: 0.81 }, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // Vögel
    if (!this.textures.exists('bird')) {
      const g = this.make.graphics({ add: false });
      g.lineStyle(3, 0x2e1a0b, 0.85).beginPath().moveTo(0, 6).lineTo(9, 1).lineTo(18, 6).lineTo(27, 1).lineTo(36, 6).strokePath();
      g.generateTexture('bird', 38, 10);
      g.destroy();
    }
    this.birds = [0, 1, 2].map((i) => this.add.image(-50 - i * 300, 70 + i * 30, 'bird').setDepth(5).setScale(0.8));
  }

  drawWater() {
    const near = 330 + this.level * 40;
    const g = this.water;
    g.clear();
    const pts = [];
    for (let x = 0; x <= W; x += 40) pts.push({ x, y: 252 + Math.sin(x / 120) * 3 });
    for (let x = W; x >= 0; x -= 40) pts.push({ x, y: near + Math.sin(x / 80 + 1) * 3 });
    g.fillStyle(0x7a6036, 1).fillPoints(pts.map((p, i) => (i > pts.length / 2 - 1 ? { x: p.x, y: p.y + 6 } : p)), true);
    g.fillStyle(0x3f95cf, 1).fillPoints(pts, true);
    g.fillStyle(0x2468a8, 0.6).fillRect(0, 262, W, Math.max(0, near - 290));
    g.lineStyle(3, 0xeaf6ff, 0.5);
    g.beginPath();
    for (let x = 0; x <= W; x += 40) {
      const y = near + Math.sin(x / 80 + 1) * 3 - 3;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
    this.waterMaskG.clear();
    this.waterMaskG.fillStyle(0xffffff).fillPoints(pts, true);
    this.levelDrawn = this.level;
  }

  drawFloodMask() {
    this.floodMaskG.clear();
    this.floodMaskG.fillStyle(0xffffff).fillCircle(GATE.x, GATE.y, Math.max(0.1, this.floodRadius));
  }

  drawHarvestMask() {
    this.harvestMaskG.clear();
    this.harvestMaskG.fillStyle(0xffffff).fillRect(FIELD_BOX.x, FIELD_BOX.y, Math.max(0.1, this.harvestW), FIELD_BOX.h);
  }

  setLevel(target, duration = 500) {
    this.tweens.killTweensOf(this, 'level');
    this.tweens.add({ targets: this, level: target, duration, ease: 'Sine.InOut' });
  }

  update(time, delta) {
    if (Math.abs(this.level - this.levelDrawn) > 0.001) this.drawWater();
    this.ripples.tilePositionX -= delta * 0.02;
    this.boatX += delta * 0.018;
    if (this.boatX > W + 120) this.boatX = -120;
    this.boat.setPosition(this.boatX, 300 + this.level * 10 + Math.sin(time / 600) * 2);
    this.birds.forEach((b, i) => {
      b.x += delta * (0.05 + i * 0.01);
      b.scaleY = 0.5 + Math.abs(Math.sin(time / 160 + i)) * 0.5;
      if (b.x > W + 60) b.x = -60;
    });
  }

  // ------------------------------------------------------------------ Oberfläche
  buildHud() {
    this.add.image(66, 58, panelTexture(this, 470, 84, 9)).setOrigin(0, 0.5).setDepth(950);
    this.add.image(62, 58, stationBadgeTexture(this, this.station, 84, SaveManager.stationState(1))).setDepth(951);
    this.add.text(130, 44, this.station.title, { fontFamily: FONTS.heading, fontSize: '24px', fontStyle: '700', color: '#3b2614' }).setOrigin(0, 0.5).setDepth(951);
    this.add.text(131, 74, 'Station 1 · Minispiel: Die Nilflut', { fontFamily: FONTS.body, fontSize: '18px', fontStyle: 'italic', color: '#7a5a3a' }).setOrigin(0, 0.5).setDepth(951);

    // Münzen & Punkte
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
      title: 'Minispiel verlassen?',
      text: 'Dein Fortschritt in diesem Minispiel geht verloren.\nDu kannst die Station jederzeit neu beginnen.',
      confirmLabel: 'Verlassen',
      cancelLabel: 'Weiterspielen',
      onConfirm: () => this.finish(true),
      onCancel: () => (this.confirmOpen = false),
    });
  }

  buildPanel() {
    this.panel = this.add.container(PANEL.x, PANEL.y).setDepth(800).setVisible(false);
    this.panel.add(this.add.image(0, 0, panelTexture(this, PANEL.w, PANEL.h, 12)));
    this.pTitle = this.add.text(0, -PANEL.h / 2 + 34, '', { fontFamily: FONTS.heading, fontSize: '21px', fontStyle: '700', color: '#3b2614' }).setOrigin(0.5, 0);
    this.pStep = this.add.text(0, -PANEL.h / 2 + 64, '', { fontFamily: FONTS.heading, fontSize: '14px', fontStyle: '700', color: '#9a6a1c' }).setOrigin(0.5, 0);
    this.pText = this.add
      .text(-PANEL.w / 2 + 34, -PANEL.h / 2 + 88, '', { fontFamily: FONTS.body, fontSize: '18px', color: '#3b2614', lineSpacing: 3, wordWrap: { width: PANEL.w - 68, useAdvancedWrap: true } })
      .setOrigin(0, 0);
    this.pBody = this.add.container(0, 0);
    this.pFeedback = this.add
      .text(0, 0, '', { fontFamily: FONTS.body, fontSize: '18px', color: '#3b2614', align: 'center', lineSpacing: 2, wordWrap: { width: PANEL.w - 60, useAdvancedWrap: true } })
      .setOrigin(0.5, 0);
    this.panel.add([this.pTitle, this.pStep, this.pText, this.pBody, this.pFeedback]);
  }

  showPanel(title, step, text) {
    this.pBody.removeAll(true);
    this.pTitle.setText(title);
    this.pStep.setText(step);
    this.pText.setText(text);
    this.pFeedback.setText('');
    if (!this.panel.visible) {
      this.panel.setVisible(true).setAlpha(0);
      this.panel.x = PANEL.x + 40;
      this.tweens.add({ targets: this.panel, alpha: 1, x: PANEL.x, duration: 260, ease: 'Cubic.Out' });
    }
  }

  feedback(text, kind) {
    const colors = { good: '#2e6a1e', bad: '#8a3a1a', info: '#3b2614' };
    this.pFeedback.setColor(colors[kind] || colors.info).setText(text);
    this.tweens.add({ targets: this.pFeedback, alpha: { from: 0.2, to: 1 }, duration: 250 });
  }

  award(attempts) {
    const pts = attempts === 1 ? POINTS.answerFirstTry : attempts === 2 ? POINTS.answerSecondTry : POINTS.answerLater;
    const coins = attempts === 1 ? COINS.answerFirstTry : 0;
    if (attempts === 1) this.result.firstTry++;
    if (this.replay) return;
    this.result.points += pts;
    this.result.coins += coins;
    Progress.addScore(pts);
    if (coins) Progress.addCoins(coins);
    const s = SaveManager.load();
    this.updateScore(s.coins, s.score);
    const t = this.add
      .text(PANEL.x, PANEL.y - 120, `+${pts} Punkte`, { fontFamily: FONTS.heading, fontSize: '28px', fontStyle: '700', color: '#2f6aa6', stroke: '#fbf1d8', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(990);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 1300, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }

  continueButton(y, label = 'Weiter') {
    return new Promise((resolve) => {
      const b = new Button(this, 0, y, label, {
        width: 220,
        height: 56,
        fontSize: 22,
        onClick: () => {
          this.input.keyboard.off('keydown-ENTER', onKey);
          resolve();
        },
      });
      const onKey = () => b.trigger();
      this.time.delayedCall(250, () => this.input.keyboard.on('keydown-ENTER', onKey));
      this.pBody.add(b);
    });
  }

  // ------------------------------------------------------------------ Teil 1: Reihenfolge
  orderPart() {
    const o = this.cfg.order;
    this.showPanel('Minispiel: Die Nilflut', 'Teil 1 von 4', o.text);
    this.pText.setText(`${o.title}\n${o.text}`);
    const slotsY = -24;
    const tilesY = 138;
    this.pFeedback.setY(198);
    const xs = [-128, 0, 128];
    const slotG = this.add.graphics();
    xs.forEach((x, i) => {
      slotG.lineStyle(2, 0xb8862f, 0.9).fillStyle(0x7a5a3a, 0.12);
      slotG.fillRoundedRect(x - 60, slotsY - 54, 120, 108, 10).strokeRoundedRect(x - 60, slotsY - 54, 120, 108, 10);
      this.pBody.add(this.add.text(x, slotsY, String(i + 1), { fontFamily: FONTS.heading, fontSize: '40px', fontStyle: '700', color: '#c9b48a' }).setOrigin(0.5));
    });
    this.pBody.addAt(slotG, 0);
    const shuffled = [2, 0, 1];
    let next = 0;
    let attempts = 0;
    return new Promise((resolve) => {
      shuffled.forEach((idx, pos) => {
        const item = o.items[idx];
        const tile = this.add.image(xs[pos], tilesY, item.key).setScale(0.5).setInteractive({ useHandCursor: true });
        tile.on('pointerup', () => {
          if (tile.placed) return;
          if (idx !== next) {
            attempts++;
            AudioManager.sfx('falsch');
            this.tweens.add({ targets: tile, x: { from: tile.x - 8, to: tile.x }, duration: 300, ease: 'Bounce.Out' });
            this.feedback(`Noch nicht. Tipp: ${o.items[next].hint}`, 'bad');
            return;
          }
          tile.placed = true;
          AudioManager.sfx('richtig');
          const slot = next;
          next++;
          this.tweens.add({ targets: tile, x: xs[slot], y: slotsY, duration: 350, ease: 'Cubic.Out' });
          this.pBody.add(
            this.add
              .text(xs[slot], slotsY + 62, `${item.label}\n${item.sub}`, { fontFamily: FONTS.body, fontSize: '14px', fontStyle: '700', color: '#3b2614', align: 'center' })
              .setOrigin(0.5, 0),
          );
          this.feedback('', 'info');
          if (next === 3) {
            this.award(attempts + 1);
            this.time.delayedCall(450, async () => {
              this.pFeedback.setY(124);
              this.feedback(o.done, 'good');
              await this.continueButton(236);
              resolve();
            });
          }
        });
        this.pBody.add(tile);
      });
    });
  }

  // ------------------------------------------------------------------ Teil 2–4: Zeitpunkt wählen
  taskPart(task, index) {
    this.showPanel('Minispiel: Die Nilflut', `Teil ${index + 2} von 4`, '');
    this.pText.setText(`${task.title}\n${task.text}`);
    this.pFeedback.setY(154);
    const monthLabel = this.add.text(0, -36, '', { fontFamily: FONTS.heading, fontSize: '19px', fontStyle: '700', color: '#7d4019' }).setOrigin(0.5);
    this.pBody.add(monthLabel);
    const bands = this.add.graphics();
    const track = this.add.graphics();
    this.pBody.add([bands, track]);
    this.drawSeasonBands(bands, index);
    const sliderParts = [monthLabel, track];
    const tx = (m) => TRACK.x0 + m * TRACK.cell + TRACK.cell / 2;
    // Monatsfelder
    track.fillStyle(0x7a5a3a, 0.15).fillRoundedRect(TRACK.x0 - 4, TRACK.y - 18, 12 * TRACK.cell + 8, 36, 18);
    track.lineStyle(2, 0xb8862f, 0.8).strokeRoundedRect(TRACK.x0 - 4, TRACK.y - 18, 12 * TRACK.cell + 8, 36, 18);
    this.cfg.months.forEach((m, i) => {
      track.fillStyle(0xb8862f, 0.6).fillCircle(tx(i), TRACK.y, 3);
      const lbl = this.add.text(tx(i), TRACK.y + 26, m, { fontFamily: FONTS.body, fontSize: '13px', fontStyle: '700', color: '#5c4128' }).setOrigin(0.5, 0);
      this.pBody.add(lbl);
      sliderParts.push(lbl);
    });
    const hit = this.add.zone(0, TRACK.y, 12 * TRACK.cell + 20, 60).setInteractive({ useHandCursor: true });
    const knobGlow = this.add.image(0, TRACK.y, softGlowTexture(this)).setDisplaySize(70, 70).setAlpha(0.7);
    const knob = this.add.circle(0, TRACK.y, 16, 0xe0b043).setStrokeStyle(3, 0x3d2412).setInteractive({ useHandCursor: true, draggable: true });
    this.pBody.add([hit, knobGlow, knob]);
    sliderParts.push(hit, knobGlow, knob);
    const setMonth = (m, quiet) => {
      m = Phaser.Math.Clamp(m, 0, 11);
      if (m === this.month && !quiet) return;
      this.month = m;
      knob.x = tx(m);
      knobGlow.x = tx(m);
      monthLabel.setText(`Monat: ${this.cfg.monthsLong[m]}`);
      if (!quiet) AudioManager.sfx('klick', 0.25);
      if (!this.locked) this.setLevel(this.cfg.riverLevel[m]);
    };
    const toMonth = (px) => Math.round((px - TRACK.x0 - TRACK.cell / 2) / TRACK.cell);
    setMonth(this.month, true);
    hit.on('pointerdown', (p) => setMonth(toMonth(p.x - PANEL.x)));
    knob.on('drag', (p, dragX) => setMonth(toMonth(dragX)));
    const kl = () => setMonth(this.month - 1);
    const kr = () => setMonth(this.month + 1);
    this.input.keyboard.on('keydown-LEFT', kl);
    this.input.keyboard.on('keydown-RIGHT', kr);

    let attempts = 0;
    return new Promise((resolve) => {
      const btn = new Button(this, 0, 114, task.action, {
        width: 240,
        height: 56,
        fontSize: 23,
        onClick: async () => {
          if (btn.busy) return;
          const m = this.month;
          attempts++;
          if (!task.correct.includes(m)) {
            const w = task.wrong.find((x) => x.months.includes(m));
            AudioManager.sfx('falsch');
            this.tweens.add({ targets: this.farmer, angle: { from: -3, to: 3 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => this.farmer.setAngle(0) });
            this.feedback(`${this.cfg.monthsLong[m]}? ${w ? w.text : ''}${attempts >= 2 ? `\nTipp: ${task.hint}` : ''}`, 'bad');
            return;
          }
          btn.busy = true;
          btn.setEnabled(false);
          knob.disableInteractive();
          hit.disableInteractive();
          this.input.keyboard.off('keydown-LEFT', kl);
          this.input.keyboard.off('keydown-RIGHT', kr);
          AudioManager.sfx('richtig');
          this.award(attempts);
          this.feedback(`${this.cfg.monthsLong[m]} – richtig!`, 'good');
          await this.playEffect(task.id);
          btn.destroy();
          sliderParts.forEach((o) => o.destroy());
          this.drawSeasonBands(bands, index + 1);
          this.pFeedback.setY(36);
          this.feedback(task.success, 'good');
          this.tweens.add({ targets: this.farmer, y: { from: 716, to: 700 }, duration: 160, yoyo: true, repeat: 1 });
          await this.continueButton(236);
          resolve();
        },
      });
      const onEnter = () => {
        if (!btn.busy && btn.active) btn.trigger();
      };
      this.input.keyboard.on('keydown-ENTER', onEnter);
      btn.once('destroy', () => this.input.keyboard.off('keydown-ENTER', onEnter));
      this.pBody.add(btn);
    });
  }

  drawSeasonBands(g, upto) {
    g.clear();
    (g.labelObjs || []).forEach((o) => o.destroy());
    g.labelObjs = [];
    const y = TRACK.y - 44;
    this.cfg.tasks.slice(0, upto).forEach((t) => {
      const s = t.season;
      const x = TRACK.x0 + s.from * TRACK.cell + 2;
      const w = (s.to - s.from + 1) * TRACK.cell - 4;
      g.fillStyle(Number(s.color), 0.9).fillRoundedRect(x, y, w, 20, 8);
      const label = s.label === 'Überschwemmung' ? 'Flut' : s.label;
      const txt = this.add.text(x + w / 2, y + 10, label, { fontFamily: FONTS.heading, fontSize: '13px', fontStyle: '700', color: '#fbf1d8' }).setOrigin(0.5);
      this.pBody.add(txt);
      g.labelObjs.push(txt);
    });
  }

  // ------------------------------------------------------------------ Landschaftswechsel
  async playEffect(id) {
    this.locked = true;
    if (id === 'flut') {
      this.setLevel(1, 600);
      this.tweens.add({ targets: this.plank, y: this.plank.y - 26, duration: 500, ease: 'Cubic.Out' });
      const drops = this.add.particles(GATE.x, GATE.y - 4, 'water-glints', {
        speedY: { min: 60, max: 140 },
        speedX: { min: -50, max: 50 },
        lifespan: 700,
        scale: { start: 0.18, end: 0.05 },
        alpha: { start: 0.9, end: 0 },
        frequency: 40,
        tint: 0x9fd3ff,
      }).setDepth(19);
      await this.tween({ targets: this, floodRadius: 720, duration: 2800, ease: 'Sine.In', onUpdate: () => this.drawFloodMask() });
      drops.stop();
      this.time.delayedCall(800, () => drops.destroy());
    } else if (id === 'saat') {
      this.tweens.add({ targets: this.plank, y: GATE.y - 18, duration: 400 });
      this.setLevel(0.2, 1600);
      this.layers.schlamm.setAlpha(1);
      await this.tween({ targets: this.layers.flut, alpha: 0, duration: 1800 });
      // Rinder ziehen den Pflug über das Feld
      this.ox.setFlipX(true).setDepth(90);
      await this.tween({ targets: this.ox, x: 300, y: 690, duration: 1600, ease: 'Sine.InOut' });
      this.ox.setFlipX(false);
      this.tweens.add({ targets: this.ox, x: 1000, y: 600, duration: 1600, ease: 'Sine.InOut', onComplete: () => this.ox.setDepth(80) });
      this.sprouts();
      await this.tween({ targets: this.layers.gruen, alpha: 1, duration: 1400 });
    } else if (id === 'ernte') {
      const sparkle = this.add.image(FIELD_BOX.x, 560, softGlowTexture(this)).setDisplaySize(90, 300).setDepth(20).setAlpha(0.8);
      await this.tween({
        targets: this,
        harvestW: FIELD_BOX.w,
        duration: 2400,
        ease: 'Sine.InOut',
        onUpdate: () => {
          this.drawHarvestMask();
          sparkle.x = FIELD_BOX.x + this.harvestW;
        },
      });
      sparkle.destroy();
      this.layers.stoppeln.setAlpha(1);
    }
    this.locked = false;
  }

  sprouts() {
    for (let i = 0; i < 26; i++) {
      const y = BASIN.top + 20 + Math.random() * (BASIN.bottom - BASIN.top - 40);
      const x = colX(0, y) + 20 + Math.random() * (colX(3, y) - colX(0, y) - 40);
      const s = this.add.circle(x, y, 4, 0x8fd14f).setDepth(17).setAlpha(0);
      this.tweens.add({ targets: s, alpha: 1, scale: 2, duration: 300, delay: i * 45, yoyo: true, onComplete: () => s.destroy() });
    }
  }

  async ripen() {
    this.panel.setVisible(false);
    const t = this.add
      .text(480, 300, 'Die Monate vergehen …\ndas Getreide wächst und wird reif.', {
        fontFamily: FONTS.heading,
        fontSize: '30px',
        fontStyle: '700',
        color: '#fbf1d8',
        align: 'center',
        stroke: '#3d2412',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(950)
      .setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 400 });
    this.layers.reif.setAlpha(0);
    await this.tween({ targets: this.layers.reif, alpha: 1, duration: 2200, delay: 300 });
    await this.tween({ targets: t, alpha: 0, duration: 400 });
    t.destroy();
  }

  // ------------------------------------------------------------------ Zusammenfassung
  async summaryPart() {
    const s = this.cfg.summary;
    this.showPanel(s.title, 'Geschafft!', '');
    this.pText.setText('');
    const bands = this.add.graphics();
    this.pBody.add(bands);
    const y0 = -150;
    this.cfg.tasks.forEach((t, i) => {
      const se = t.season;
      const x = TRACK.x0 + se.from * TRACK.cell;
      const w = (se.to - se.from + 1) * TRACK.cell - 4;
      bands.fillStyle(Number(se.color), 0.95).fillRoundedRect(x, y0, w, 30, 10);
      this.pBody.add(this.add.text(x + w / 2, y0 + 15, se.label === 'Überschwemmung' ? 'Flut' : se.label, { fontFamily: FONTS.heading, fontSize: '14px', fontStyle: '700', color: '#fbf1d8' }).setOrigin(0.5));
    });
    this.cfg.months.forEach((m, i) =>
      this.pBody.add(this.add.text(TRACK.x0 + i * TRACK.cell + TRACK.cell / 2 - 2, y0 + 38, m, { fontFamily: FONTS.body, fontSize: '13px', fontStyle: '700', color: '#5c4128' }).setOrigin(0.5, 0)),
    );
    this.pBody.add(
      this.add
        .text(-PANEL.w / 2 + 34, y0 + 70, s.text, { fontFamily: FONTS.body, fontSize: '19px', color: '#3b2614', lineSpacing: 3, wordWrap: { width: PANEL.w - 68, useAdvancedWrap: true } })
        .setOrigin(0, 0),
    );
    this.pBody.add(
      this.add
        .text(-PANEL.w / 2 + 34, y0 + 220, s.extra, { fontFamily: FONTS.body, fontSize: '17px', fontStyle: 'italic', color: '#7a5a3a', wordWrap: { width: PANEL.w - 68, useAdvancedWrap: true } })
        .setOrigin(0, 0),
    );
    AudioManager.sfx('erfolg', 0.6);
    await this.continueButton(236);
  }
}
