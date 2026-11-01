import * as Phaser from 'phaser';
import { panelTexture, nameTagTexture } from './UiTextures.js';
import { Button } from './Button.js';
import { FONTS, GAME_WIDTH, GAME_HEIGHT } from '../config/constants.js';
import { Settings } from '../systems/Settings.js';

const BOX_H = 182;

/**
 * Dialogfenster im Stil der Referenzbilder: Pergament mit Holzrahmen,
 * blaues Namensschild, Schreibmaschinen-Effekt und optionale Antwortknöpfe.
 */
export class DialogBox {
  constructor(scene, { onAdvance, onChoice, x = GAME_WIDTH / 2, width = 860, depth = 800 }) {
    this.scene = scene;
    this.boxW = width;
    this.boxX = x;
    this.onAdvance = onAdvance;
    this.onChoice = onChoice;
    this.visible = false;
    this.typing = false;
    this.fullText = '';
    this.choiceButtons = [];
    this.focusIndex = 0;

    const y = GAME_HEIGHT - BOX_H / 2 - 18;
    this.root = scene.add.container(x, y).setDepth(depth).setScrollFactor(0);

    this.panel = scene.add.image(0, 0, panelTexture(scene, this.boxW, BOX_H, 12));
    this.panel.setInteractive({ useHandCursor: true });
    this.panel.on('pointerup', () => this.handleAdvanceInput());

    this.nameTag = scene.add.image(-this.boxW / 2 + 40, -BOX_H / 2 - 4, nameTagTexture(scene, 230, 44)).setOrigin(0, 0.5);
    this.nameText = scene.add
      .text(-this.boxW / 2 + 40 + 119, -BOX_H / 2 - 3, '', {
        fontFamily: FONTS.heading,
        fontSize: '24px',
        fontStyle: '700',
        color: '#fbf1d8',
      })
      .setOrigin(0.5);

    this.text = scene.add.text(-this.boxW / 2 + 46, -BOX_H / 2 + 34, '', {
      fontFamily: FONTS.body,
      fontSize: '27px',
      color: '#3b2614',
      lineSpacing: 5,
      wordWrap: { width: this.boxW - 120, useAdvancedWrap: true },
    });
    this.text.noTranslate = true; // Dialogtexte sind schon übersetzt (Schreibmaschinen-Effekt)

    this.nextHint = scene.add
      .text(this.boxW / 2 - 40, BOX_H / 2 - 30, 'Weiter ▸', {
        fontFamily: FONTS.heading,
        fontSize: '19px',
        fontStyle: '700',
        color: '#7d4019',
      })
      .setOrigin(1, 0.5);
    scene.tweens.add({ targets: this.nextHint, x: '+=6', duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.choiceRoot = scene.add.container(0, 0);
    this.root.add([this.panel, this.nameTag, this.nameText, this.text, this.nextHint, this.choiceRoot]);
    this.root.setVisible(false);

    // Tastatur
    const kb = scene.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keySpace = kb.addKey(K.SPACE);
    this.keyEnter = kb.addKey(K.ENTER);
    this.keyUp = kb.addKey(K.UP);
    this.keyDown = kb.addKey(K.DOWN);
    this.keySpace.on('down', () => this.handleKeyConfirm());
    this.keyEnter.on('down', () => this.handleKeyConfirm());
    this.keyUp.on('down', () => this.moveFocus(-1));
    this.keyDown.on('down', () => this.moveFocus(1));
    this.numberKeys = [K.ONE, K.TWO, K.THREE, K.FOUR].map((code, i) => {
      const k = kb.addKey(code, false);
      k.on('down', () => {
        if (this.visible && !this.typing && this.choiceButtons[i]) this.choiceButtons[i].trigger();
      });
      return k;
    });
  }

  show(node) {
    if (!this.visible) {
      this.visible = true;
      this.root.setVisible(true).setAlpha(0);
      this.root.y = GAME_HEIGHT - BOX_H / 2 + 10;
      this.scene.tweens.add({ targets: this.root, alpha: 1, y: GAME_HEIGHT - BOX_H / 2 - 18, duration: 240, ease: 'Cubic.Out' });
    }
    this.clearChoices();
    this.node = node;
    this.nameText.setText(node.speaker);
    const tagW = Math.max(180, Math.ceil(this.nameText.width + 50));
    this.nameTag.setTexture(nameTagTexture(this.scene, tagW, 44));
    this.nameText.x = -this.boxW / 2 + 40 + (tagW + 8) / 2;
    this.startTyping(node.text);
  }

  startTyping(str) {
    this.fullText = str;
    this.text.setText('');
    this.typing = true;
    this.nextHint.setVisible(false);
    let i = 0;
    if (this.typeEvent) this.typeEvent.remove();
    const delay = 1000 / Settings.charsPerSecond();
    this.typeEvent = this.scene.time.addEvent({
      delay,
      repeat: str.length - 1,
      callback: () => {
        i++;
        this.text.setText(str.slice(0, i));
        if (i >= str.length) this.finishTyping();
      },
    });
  }

  finishTyping() {
    if (this.typeEvent) this.typeEvent.remove();
    this.typeEvent = null;
    this.typing = false;
    this.text.setText(this.fullText);
    if (this.node.choices && this.node.choices.length) {
      this.showChoices(this.node.choices);
    } else {
      this.nextHint.setText(this.node.next ? 'Weiter ▸' : 'Schließen ▸').setVisible(true);
    }
  }

  showChoices(choices) {
    this.nextHint.setVisible(false);
    const bw = 470;
    const bh = 58;
    const gap = 12;
    const total = choices.length * bh + (choices.length - 1) * gap;
    const top = -BOX_H / 2 - 30 - total;
    choices.forEach((c, i) => {
      const b = new Button(this.scene, this.boxW / 2 - bw / 2 - 10, top + i * (bh + gap) + bh / 2, `${i + 1}  ${c.text}`, {
        width: bw,
        height: bh,
        style: 'secondary',
        fontSize: 23,
        font: FONTS.body,
        onClick: () => {
          this.clearChoices();
          this.onChoice && this.onChoice(i);
        },
      });
      b.setAlpha(0);
      this.scene.tweens.add({ targets: b, alpha: 1, x: { from: b.x + 20, to: b.x }, duration: 200, delay: i * 70 });
      this.choiceRoot.add(b);
      this.choiceButtons.push(b);
    });
    this.focusIndex = -1;
  }

  moveFocus(dir) {
    if (!this.visible || !this.choiceButtons.length) return;
    this.focusIndex = Phaser.Math.Wrap(this.focusIndex + dir, 0, this.choiceButtons.length);
    this.choiceButtons.forEach((b, i) => b.setFocused(i === this.focusIndex));
  }

  clearChoices() {
    this.choiceButtons.forEach((b) => b.destroy());
    this.choiceButtons = [];
  }

  handleKeyConfirm() {
    if (!this.visible) return;
    if (!this.typing && this.choiceButtons.length) {
      if (this.focusIndex >= 0) this.choiceButtons[this.focusIndex].trigger();
      return;
    }
    this.handleAdvanceInput();
  }

  handleAdvanceInput() {
    if (!this.visible) return;
    if (this.typing) {
      this.finishTyping();
      return;
    }
    if (this.choiceButtons.length) return; // Antwort muss gewählt werden
    this.onAdvance && this.onAdvance();
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.clearChoices();
    if (this.typeEvent) this.typeEvent.remove();
    this.scene.tweens.add({
      targets: this.root,
      alpha: 0,
      y: GAME_HEIGHT - BOX_H / 2 + 10,
      duration: 180,
      onComplete: () => this.root.setVisible(false),
    });
  }
}
