import * as Phaser from 'phaser';
import { panelTexture } from './UiTextures.js';
import { Button } from './Button.js';
import { FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';

/**
 * Pergamentfenster mit abgedunkeltem Hintergrund.
 * Inhalte werden in `modal.content` eingefügt (Koordinaten relativ zur Fenstermitte).
 */
export class Modal {
  constructor(scene, { title = '', width = 720, height = 480, closable = true, onClose = null, depth = 1000 } = {}) {
    this.scene = scene;
    this.onClose = onClose;
    this.width = width;
    this.height = height;
    this.closed = false;

    this.root = scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setDepth(depth).setScrollFactor(0);
    this.backdrop = scene.add
      .rectangle(0, 0, GAME_WIDTH * 2, GAME_HEIGHT * 2, 0x120a04, 0.6)
      .setInteractive(); // blockiert Klicks auf darunterliegende Elemente
    this.panel = scene.add.image(0, 0, panelTexture(scene, width, height));
    this.root.add([this.backdrop, this.panel]);

    if (title) {
      this.title = scene.add
        .text(0, -height / 2 + 52, title, {
          fontFamily: FONTS.heading,
          fontSize: '36px',
          fontStyle: '700',
          color: '#3b2614',
        })
        .setOrigin(0.5);
      const lineW = Math.min(width - 140, this.title.width + 120);
      const deco = scene.add.graphics();
      deco.lineStyle(2, 0xb8862f, 1);
      deco.lineBetween(-lineW / 2, -height / 2 + 82, lineW / 2, -height / 2 + 82);
      deco.fillStyle(0xd9a53a, 1);
      deco.fillPoints(
        [
          new Phaser.Geom.Point(0, -height / 2 + 76),
          new Phaser.Geom.Point(7, -height / 2 + 82),
          new Phaser.Geom.Point(0, -height / 2 + 88),
          new Phaser.Geom.Point(-7, -height / 2 + 82),
        ],
        true,
      );
      this.root.add([this.title, deco]);
    }

    this.content = scene.add.container(0, 0);
    this.root.add(this.content);

    if (closable) {
      this.closeBtn = new Button(scene, width / 2 - 34, -height / 2 + 34, '✕', {
        width: 52,
        height: 52,
        style: 'primary',
        fontSize: 24,
        font: 'Arial, sans-serif',
        onClick: () => this.close(),
      });
      this.root.add(this.closeBtn);
      this.escKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
      this.escHandler = () => this.close();
      this.escKey.once('down', this.escHandler);
    }

    this.root.setAlpha(0);
    this.panel.setScale(0.92);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 180 });
    scene.tweens.add({ targets: this.panel, scale: 1, duration: 220, ease: 'Back.Out' });
  }

  addText(x, y, text, style = {}) {
    // wordWrap: null -> kein Zeilenumbruch
    if (style.wordWrap === null) style = { ...style, wordWrap: { width: 0 } };
    const t = this.scene.add
      .text(x, y, text, {
        fontFamily: FONTS.body,
        fontSize: '24px',
        color: '#3b2614',
        lineSpacing: 6,
        wordWrap: { width: this.width - 120, useAdvancedWrap: true },
        ...style,
      })
      .setOrigin(style.originX ?? 0.5, style.originY ?? 0);
    this.content.add(t);
    return t;
  }

  addButton(x, y, label, onClick, options = {}) {
    const b = new Button(this.scene, x, y, label, { width: 260, height: 60, fontSize: 24, ...options, onClick });
    this.content.add(b);
    return b;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    if (this.escKey) this.escKey.off('down', this.escHandler);
    this.scene.tweens.add({
      targets: this.root,
      alpha: 0,
      duration: 150,
      onComplete: () => this.root.destroy(),
    });
    if (this.onClose) this.onClose();
  }
}

export function openConfirm(scene, { title, text, confirmLabel = 'Ja', cancelLabel = 'Abbrechen', onConfirm, onCancel }) {
  const m = new Modal(scene, { title, width: 680, height: 360, onClose: () => onCancel && onCancel() });
  m.addText(0, -70, text, { align: 'center' });
  m.addButton(-140, 110, cancelLabel, () => m.close(), { style: 'secondary' });
  m.addButton(140, 110, confirmLabel, () => {
    m.onClose = null;
    m.close();
    onConfirm && onConfirm();
  });
  return m;
}
