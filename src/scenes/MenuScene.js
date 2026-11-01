import * as Phaser from 'phaser';
import { SCENES, FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { Button } from '../ui/Button.js';
import { openConfirm } from '../ui/Modal.js';
import { openHelpModal, openSettingsModal } from '../ui/CommonModals.js';
import { SaveManager } from '../systems/SaveManager.js';
import { softGlowTexture } from '../ui/UiTextures.js';
import { openHighscores } from '../ui/HighscoreModal.js';
import { fadeOutThen } from '../ui/Fade.js';
import { openSaveSlots } from '../ui/SaveSlotsModal.js';
import { openModeSelect } from '../ui/ModeSelectModal.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENES.MENU);
  }

  create() {
    this.input.enabled = true;
    this.modalOpen = false;
    this.createBackground();
    this.createTitle();
    this.createButtons();
    this.createFooter();
    this.setupKeyboard();
    this.cameras.main.fadeIn(500, 27, 18, 11);
    this.events.once('shutdown', () => {
      this.input.keyboard.removeAllListeners();
      this.input.keyboard.removeAllKeys(true);
    });
  }

  createBackground() {
    // Die illustrierte Ägyptenkarte als langsam schwenkender Hintergrund
    const bg = this.add.image(GAME_WIDTH / 2, 0, 'menu-map').setOrigin(0.5, 0);
    const scale = (GAME_WIDTH / bg.width) * 1.08;
    bg.setScale(scale);
    const maxShift = bg.displayHeight - GAME_HEIGHT;
    bg.y = -maxShift * 0.55;
    this.tweens.add({
      targets: bg,
      y: -maxShift * 0.05,
      duration: 38000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    // Abdunkelung und Vignette für gute Lesbarkeit
    const vignette = this.textures.exists('menu-vignette')
      ? 'menu-vignette'
      : (() => {
          const t = this.textures.createCanvas('menu-vignette', GAME_WIDTH, GAME_HEIGHT);
          const ctx = t.getContext();
          const g = ctx.createRadialGradient(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, 120, GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH * 0.72);
          g.addColorStop(0, 'rgba(25,14,4,0.35)');
          g.addColorStop(1, 'rgba(18,10,3,0.88)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
          t.refresh();
          return 'menu-vignette';
        })();
    this.add.image(0, 0, vignette).setOrigin(0);

    // Schwebende Sandkörner im Licht
    if (!this.textures.exists('dust')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xffe2a0, 1).fillCircle(3, 3, 3);
      g.generateTexture('dust', 6, 6);
      g.destroy();
    }
    this.add.particles(0, 0, 'dust', {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: 0, max: GAME_HEIGHT },
      lifespan: 7000,
      speedX: { min: 6, max: 22 },
      speedY: { min: -8, max: 4 },
      scale: { min: 0.3, max: 0.9 },
      alpha: { onEmit: () => 0, onUpdate: (particle, key, t) => Math.sin(t * Math.PI) * 0.8 },
      quantity: 1,
      frequency: 260,
    }).setAlpha(0.7);
  }

  createTitle() {
    const cx = GAME_WIDTH / 2;
    const glow = this.add.image(cx, 140, softGlowTexture(this)).setDisplaySize(980, 260).setAlpha(0.35);
    this.tweens.add({ targets: glow, alpha: 0.55, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const small = this.add
      .text(cx, 78, 'DAS GEHEIMNIS', {
        fontFamily: FONTS.title,
        fontSize: '40px',
        color: '#f6d77a',
        stroke: '#2e1a0b',
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    const big = this.add
      .text(cx, 152, 'des Nils', {
        fontFamily: FONTS.title,
        fontSize: '96px',
        color: '#f6d77a',
        stroke: '#2e1a0b',
        strokeThickness: 10,
      })
      .setOrigin(0.5);
    [small, big].forEach((t) => {
      const grad = t.context.createLinearGradient(0, 0, 0, t.height);
      grad.addColorStop(0.15, '#fff1b8');
      grad.addColorStop(0.55, '#e8b444');
      grad.addColorStop(0.9, '#a8701c');
      t.setFill(grad);
      t.setShadow(0, 6, 'rgba(0,0,0,0.55)', 10, true, false);
    });

    // Zierlinie mit Lotus-Raute
    const deco = this.add.graphics();
    const y = 222;
    deco.lineStyle(2, 0xe0b043, 0.9);
    deco.lineBetween(cx - 260, y, cx - 22, y);
    deco.lineBetween(cx + 22, y, cx + 260, y);
    deco.fillStyle(0xe0b043, 1);
    deco.fillTriangle(cx - 14, y, cx, y - 12, cx + 14, y);
    deco.fillTriangle(cx - 14, y, cx, y + 12, cx + 14, y);
    deco.fillCircle(cx - 270, y, 4);
    deco.fillCircle(cx + 270, y, 4);

    this.add
      .text(cx, 252, 'Ein Lernabenteuer im Alten Ägypten', {
        fontFamily: FONTS.body,
        fontSize: '28px',
        fontStyle: 'italic',
        color: '#fbf1d8',
        stroke: '#1b120b',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.tweens.add({ targets: [small, big], y: '-=4', duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  createButtons() {
    const cx = GAME_WIDTH / 2;
    const hasSave = SaveManager.exists();
    const anySave = SaveManager.anyExists();
    const items = [
      { label: 'Neues Abenteuer', onClick: () => this.onNewGame() },
      { label: 'Spiel fortsetzen', onClick: () => this.onContinue(), enabled: anySave },
      { label: 'Bestenliste', onClick: () => this.openModal((done) => openHighscores(this, { currentRunId: hasSave ? SaveManager.load().runId : null, characters: this.cache.json.get('characters').characters, onClose: done })) },
      { label: 'Anleitung', onClick: () => this.openModal((done) => openHelpModal(this, done)) },
      { label: 'Einstellungen', onClick: () => this.openModal((done) => openSettingsModal(this, { onClose: done, onDeleted: () => this.refreshContinue() })) },
    ];
    this.buttons = items.map((it, i) => {
      const b = new Button(this, cx, 318 + i * 72, it.label, { width: 380, height: 60, fontSize: 27, onClick: it.onClick });
      if (it.enabled === false) b.setEnabled(false);
      b.setAlpha(0);
      this.tweens.add({ targets: b, alpha: it.enabled === false ? 0.5 : 1, y: { from: b.y + 24, to: b.y }, duration: 420, delay: 250 + i * 90, ease: 'Cubic.Out' });
      return b;
    });
    this.continueBtn = this.buttons[1];
    if (hasSave) {
      const s = SaveManager.load();
      this.saveInfo = this.add
        .text(cx + 206, 318 + 72, `${s.playerName} (Platz ${SaveManager.slot})`, {
          fontFamily: FONTS.body,
          fontSize: '20px',
          fontStyle: 'italic',
          color: '#f6d77a',
          stroke: '#1b120b',
          strokeThickness: 4,
        })
        .setOrigin(0, 0.5);
    }
    this.focusIndex = -1;
  }

  createFooter() {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 24, 'Geschichte · Klasse 5   ·   Version 1.1', {
        fontFamily: FONTS.body,
        fontSize: '18px',
        color: '#d9c39a',
      })
      .setOrigin(0.5)
      .setAlpha(0.8);
  }

  setupKeyboard() {
    const kb = this.input.keyboard;
    kb.on('keydown-DOWN', () => this.moveFocus(1));
    kb.on('keydown-UP', () => this.moveFocus(-1));
    kb.on('keydown-ENTER', () => {
      if (this.modalOpen) return;
      const b = this.buttons[this.focusIndex];
      if (b && b.enabled) b.trigger();
    });
  }

  moveFocus(dir) {
    if (this.modalOpen) return;
    const enabled = this.buttons.map((b, i) => (b.enabled ? i : -1)).filter((i) => i >= 0);
    let pos = enabled.indexOf(this.focusIndex);
    pos = pos < 0 ? (dir > 0 ? 0 : enabled.length - 1) : Phaser.Math.Wrap(pos + dir, 0, enabled.length);
    this.focusIndex = enabled[pos];
    this.buttons.forEach((b, i) => b.setFocused(i === this.focusIndex));
  }

  openModal(factory) {
    if (this.modalOpen) return;
    this.modalOpen = true;
    factory(() => this.time.delayedCall(60, () => (this.modalOpen = false)));
  }

  /** Neues Abenteuer: zuerst einen der drei Speicherplätze wählen */
  onNewGame() {
    if (this.modalOpen) return;
    this.openModal((done) =>
      openSaveSlots(this, {
        mode: 'new',
        characters: this.cache.json.get('characters').characters,
        onClose: () => {
          done();
          this.refreshContinue();
        },
        onPick: (slot) => {
          // danach die Spielart wählen (Abenteuer oder Erkundungsmodus)
          openModeSelect(this, {
            onClose: () => {
              done();
              this.refreshContinue();
            },
            onPick: (mode) => {
              done();
              SaveManager.setSlot(slot);
              this.goTo(SCENES.SELECT, { overwrite: true, mode });
            },
          });
        },
      }),
    );
  }

  /** Spiel fortsetzen: Speicherplatz auswählen (auch Laden aus einer Datei) */
  onContinue() {
    if (this.modalOpen || !SaveManager.anyExists()) return;
    this.openModal((done) =>
      openSaveSlots(this, {
        mode: 'load',
        characters: this.cache.json.get('characters').characters,
        onClose: () => {
          done();
          this.refreshContinue();
        },
        onPick: (slot) => {
          done();
          SaveManager.setSlot(slot);
          this.goTo(SCENES.WORLD, { continue: true });
        },
      }),
    );
  }

  refreshContinue() {
    const any = SaveManager.anyExists();
    this.continueBtn.setEnabled(any);
    this.continueBtn.setAlpha(any ? 1 : 0.5);
    if (this.saveInfo) this.saveInfo.setVisible(SaveManager.exists());
  }

  goTo(scene, data) {
    this.input.enabled = false;
    fadeOutThen(this, 350, () => this.scene.start(scene, data));
  }
}
