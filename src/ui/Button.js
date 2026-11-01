import * as Phaser from 'phaser';
import { buttonTexture, softGlowTexture } from './UiTextures.js';
import { FONTS } from '../config/constants.js';
import { AudioManager } from '../systems/AudioManager.js';

/**
 * Ägyptisch gestaltete Schaltfläche mit Hover-, Druck-, Fokus- und Deaktiviert-Zustand.
 * Große Touch-Fläche (mindestens 56 px hoch) für Tablets.
 */
export class Button extends Phaser.GameObjects.Container {
  constructor(scene, x, y, label, options = {}) {
    super(scene, x, y);
    const {
      width = 320,
      height = 64,
      style = 'primary',
      fontSize = 28,
      onClick = null,
      font = FONTS.heading,
    } = options;
    this.onClick = onClick;
    this.enabled = true;
    this.btnW = width;
    this.btnH = height;

    this.glow = scene.add.image(0, 0, softGlowTexture(scene)).setDisplaySize(width * 1.35, height * 2.2).setAlpha(0);
    this.bg = scene.add.image(0, 0, buttonTexture(scene, width, height, style));
    const light = style !== 'secondary';
    this.label = scene.add
      .text(0, 1, label, {
        fontFamily: font,
        fontSize: `${fontSize}px`,
        fontStyle: '700',
        color: light ? '#fbf1d8' : '#3b2614',
        stroke: light ? '#3d2412' : '#fbf1d8',
        strokeThickness: light ? 3 : 0,
        align: 'center',
      })
      .setOrigin(0.5);
    if (light) this.label.setShadow(0, 2, 'rgba(0,0,0,0.45)', 2, true, true);
    this.add([this.glow, this.bg, this.label]);

    this.setSize(width, height);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => this.setHover(true));
    this.on('pointerout', () => {
      this.setHover(false);
      this.pressed = false;
      this.setScale(1);
    });
    this.on('pointerdown', () => {
      if (!this.enabled) return;
      this.pressed = true;
      this.setScale(0.96);
    });
    this.on('pointerup', () => {
      if (!this.enabled) return;
      this.setScale(1);
      if (this.pressed) {
        this.pressed = false;
        this.trigger();
      }
    });
    scene.add.existing(this);
  }

  trigger() {
    if (!this.enabled) return;
    AudioManager.sfx('klick', 0.35);
    this.scene.tweens.add({ targets: this, scale: { from: 0.95, to: 1 }, duration: 120 });
    if (this.onClick) this.onClick(this);
  }

  setHover(on) {
    if (!this.enabled) return;
    this.scene.tweens.killTweensOf(this.glow);
    this.scene.tweens.add({ targets: this.glow, alpha: on ? 0.55 : 0, duration: 160 });
    this.bg.setTint(on ? 0xfff4dc : 0xffffff);
  }

  setFocused(on) {
    this.setHover(on);
    return this;
  }

  setLabel(text) {
    this.label.setText(text);
    return this;
  }

  setEnabled(on) {
    this.enabled = on;
    this.setAlpha(on ? 1 : 0.5);
    if (this.input) this.input.cursor = on ? 'pointer' : 'default';
    if (!on) {
      this.glow.setAlpha(0);
      this.bg.clearTint();
    }
    return this;
  }
}
