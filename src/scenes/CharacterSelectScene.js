import * as Phaser from 'phaser';
import { SCENES, FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { Button } from '../ui/Button.js';
import { panelTexture, softGlowTexture } from '../ui/UiTextures.js';
import { SaveManager } from '../systems/SaveManager.js';
import { showToast } from '../ui/Toast.js';
import { T } from '../systems/I18n.js';
import { fadeOutThen } from '../ui/Fade.js';

const CARD_W = 150;
const CARD_H = 206;

export class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super(SCENES.SELECT);
  }

  init(data) {
    this.overwrite = !!(data && data.overwrite);
    this.mode = data && data.mode === 'explore' ? 'explore' : 'adventure';
  }

  create() {
    this.input.enabled = true;
    this.leaving = false;
    this.characters = this.cache.json.get('characters').characters;
    this.selected = 0;
    this.cards = [];

    this.createBackground();
    this.add
      .text(GAME_WIDTH / 2, 50, 'Wähle deine Figur', {
        fontFamily: FONTS.title,
        fontSize: '46px',
        color: '#f6d77a',
        stroke: '#2e1a0b',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setShadow(0, 4, 'rgba(0,0,0,0.5)', 8, true, false);

    this.createCards();
    this.createPreview();
    this.createNameInput();

    this.backBtn = new Button(this, 128, GAME_HEIGHT - 50, '‹ Zurück', {
      width: 200,
      height: 58,
      fontSize: 24,
      style: 'secondary',
      onClick: () => this.goTo(SCENES.MENU),
    });

    this.select(0, true);
    this.setupKeyboard();
    this.cameras.main.fadeIn(400, 27, 18, 11);
    this.events.once('shutdown', () => {
      this.input.keyboard.removeAllListeners();
      this.input.keyboard.removeAllKeys(true);
    });
  }

  createBackground() {
    const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu-map');
    bg.setScale((GAME_WIDTH / bg.width) * 1.1).setAlpha(0.9);
    bg.y = GAME_HEIGHT / 2 + 200;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x160d05, 0.72).setOrigin(0);
  }

  createCards() {
    const startX = 70 + CARD_W / 2;
    const rows = [
      { y: 205, label: 'Mädchen' },
      { y: 448, label: 'Jungen' },
    ];
    this.characters.forEach((c, i) => {
      const row = i < 4 ? 0 : 1;
      const col = i % 4;
      const x = startX + col * (CARD_W + 14);
      const y = rows[row].y;
      const card = this.add.container(x, y);
      const glow = this.add.image(0, 0, softGlowTexture(this)).setDisplaySize(CARD_W * 1.6, CARD_H * 1.4).setAlpha(0);
      const bg = this.add.image(0, 0, panelTexture(this, CARD_W, CARD_H, 9));
      const portrait = this.add.image(0, 70, `char-card-${c.id}`).setOrigin(0.5, 1);
      const name = this.add
        .text(0, 86, c.name.replace(/^(Junger?|Young|Юна|Юний) /, '').replace(/^./, (x) => x.toUpperCase()), {
          fontFamily: FONTS.heading,
          fontSize: '17px',
          fontStyle: '700',
          color: '#3b2614',
        })
        .setOrigin(0.5);
      // Porträt auf die Kartenfläche begrenzen
      const maskG = this.make.graphics({ add: false });
      maskG.fillStyle(0xffffff).fillRoundedRect(x - CARD_W / 2 + 9, y - CARD_H / 2 + 9, CARD_W - 18, CARD_H - 42, 6);
      portrait.setMask(maskG.createGeometryMask());
      portrait.y = 72;
      card.add([glow, bg, portrait, name]);
      card.setSize(CARD_W, CARD_H);
      card.setInteractive({ useHandCursor: true });
      card.on('pointerup', () => this.select(i));
      card.on('pointerover', () => i !== this.selected && card.setScale(1.03));
      card.on('pointerout', () => i !== this.selected && card.setScale(1));
      card.glow = glow;
      card.portrait = portrait;
      this.cards.push(card);
    });
    rows.forEach((r) => {
      this.add
        .text(70, r.y - CARD_H / 2 - 12, r.label, {
          fontFamily: FONTS.heading,
          fontSize: '20px',
          fontStyle: '700',
          color: '#e0b043',
        })
        .setOrigin(0, 1);
    });
  }

  createPreview() {
    const px = 1000;
    this.add.image(px, 368, panelTexture(this, 500, 560, 14));
    this.previewGlow = this.add.image(px, 250, softGlowTexture(this)).setDisplaySize(380, 380).setAlpha(0.45);
    this.add.image(px, 402, 'soft-shadow').setDisplaySize(170, 34);
    this.preview = this.add.image(px, 400, 'char-big-baeuerin').setOrigin(0.5, 1);
    this.previewName = this.add
      .text(px, 428, '', { fontFamily: FONTS.heading, fontSize: '30px', fontStyle: '700', color: '#3b2614' })
      .setOrigin(0.5);
    this.previewText = this.add
      .text(px, 466, '', {
        fontFamily: FONTS.body,
        fontSize: '21px',
        color: '#5c4128',
        align: 'center',
        lineSpacing: 2,
        wordWrap: { width: 420, useAdvancedWrap: true },
      })
      .setOrigin(0.5, 0);
    this.tweens.add({ targets: this.previewGlow, alpha: 0.7, duration: 1600, yoyo: true, repeat: -1 });
  }

  createNameInput() {
    const px = 1000;
    this.add
      .text(px - 230, 548, 'Dein Name:', { fontFamily: FONTS.heading, fontSize: '20px', fontStyle: '700', color: '#3b2614' })
      .setOrigin(0, 0.5);
    // Breite schon beim Erzeugen setzen, damit Phaser das Feld richtig zentriert (sonst überdeckt es den „Los!“-Knopf)
    this.nameDom = this.add.dom(px - 66, 590).createElement('input', 'width: 296px');
    const input = this.nameDom.node;
    input.className = 'name-input';
    input.type = 'text';
    input.maxLength = 14;
    input.placeholder = T('Name eingeben …');
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', T('Name der Spielfigur'));
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        input.blur();
        this.start();
      }
    });
    if (this.overwrite === false && SaveManager.exists()) input.value = SaveManager.load().playerName || '';

    this.startBtn = new Button(this, px + 172, 590, 'Los!', { width: 116, height: 58, fontSize: 26, onClick: () => this.start() });
    this.hint = this.add
      .text(px, 634, '', { fontFamily: FONTS.body, fontSize: '19px', fontStyle: 'italic', color: '#b0302a' })
      .setOrigin(0.5);
  }

  select(i, instant = false) {
    this.selected = i;
    const c = this.characters[i];
    this.cards.forEach((card, k) => {
      const on = k === i;
      card.setScale(on ? 1.06 : 1);
      card.glow.setAlpha(on ? 0.7 : 0);
      card.portrait.setTint(on ? 0xffffff : 0xd8c8b0);
    });
    this.preview.setTexture(`char-big-${c.id}`);
    this.previewName.setText(c.name);
    this.previewText.setText(c.text);
    if (!instant) {
      this.tweens.killTweensOf(this.preview);
      this.preview.setAlpha(0).y = 412;
      this.tweens.add({ targets: this.preview, alpha: 1, y: 400, duration: 260, ease: 'Cubic.Out' });
    }
  }

  setupKeyboard() {
    const kb = this.input.keyboard;
    kb.on('keydown-RIGHT', () => this.select((this.selected + 1) % 8));
    kb.on('keydown-LEFT', () => this.select((this.selected + 7) % 8));
    kb.on('keydown-DOWN', () => this.select((this.selected + 4) % 8));
    kb.on('keydown-UP', () => this.select((this.selected + 4) % 8));
    kb.on('keydown-ENTER', () => {
      if (document.activeElement !== this.nameDom.node) this.nameDom.node.focus();
    });
    kb.on('keydown-ESC', () => this.goTo(SCENES.MENU));
  }

  start() {
    const input = this.nameDom.node;
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      this.hint.setText('Bitte gib zuerst einen Namen ein.');
      this.tweens.add({ targets: this.nameDom, x: '+=8', duration: 50, yoyo: true, repeat: 3 });
      input.focus();
      return;
    }
    if (!/^[\p{L}\p{M} '\-]{1,14}$/u.test(name)) {
      this.hint.setText('Bitte nur Buchstaben verwenden.');
      input.focus();
      return;
    }
    const c = this.characters[this.selected];
    SaveManager.startNew(c.id, name, this.mode);
    showToast(this, `Willkommen, ${name}!`, 1200);
    this.goTo(SCENES.WORLD, { continue: false });
  }

  goTo(scene, data) {
    if (this.leaving) return;
    this.leaving = true;
    this.input.enabled = false;
    if (this.nameDom) this.nameDom.node.blur();
    fadeOutThen(this, 350, () => this.scene.start(scene, data));
  }
}
