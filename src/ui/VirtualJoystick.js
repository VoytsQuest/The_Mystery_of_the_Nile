import * as Phaser from 'phaser';

/**
 * Virtueller Joystick für Tablets. Erscheint dort, wo der Finger in der linken
 * Bildschirmhälfte aufsetzt (Ruheposition links unten), und liefert einen Vektor (-1..1).
 */
export class VirtualJoystick {
  constructor(scene, { x = 150, y = 580, radius = 74, onChange } = {}) {
    this.scene = scene;
    this.home = new Phaser.Math.Vector2(x, y);
    this.radius = radius;
    this.onChange = onChange;
    this.pointerId = null;
    this.enabled = true;

    this.base = scene.add.graphics().setScrollFactor(0).setDepth(700);
    this.base.fillStyle(0x2e1a0b, 0.35);
    this.base.fillCircle(0, 0, radius);
    this.base.lineStyle(4, 0xe0b043, 0.85);
    this.base.strokeCircle(0, 0, radius);
    this.base.lineStyle(2, 0xfbf1d8, 0.35);
    this.base.strokeCircle(0, 0, radius - 10);

    this.knob = scene.add.graphics().setScrollFactor(0).setDepth(701);
    this.knob.fillStyle(0x7d4019, 0.95);
    this.knob.fillCircle(0, 0, radius * 0.42);
    this.knob.lineStyle(3, 0xf6d77a, 1);
    this.knob.strokeCircle(0, 0, radius * 0.42);
    this.knob.fillStyle(0xffe6b4, 0.3);
    this.knob.fillCircle(-6, -8, radius * 0.18);

    this.moveTo(this.home.x, this.home.y);
    this.setActiveLook(false);

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
  }

  moveTo(x, y) {
    this.base.setPosition(x, y);
    this.knob.setPosition(x, y);
  }

  setActiveLook(active) {
    this.base.setAlpha(active ? 0.95 : 0.6);
    this.knob.setAlpha(active ? 1 : 0.75);
  }

  setVisible(v) {
    this.base.setVisible(v);
    this.knob.setVisible(v);
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.release();
  }

  onDown(pointer, currentlyOver) {
    if (!this.enabled || this.pointerId !== null || !this.base.visible) return;
    // Nur linke Bildschirmhälfte, nicht auf Schaltflächen
    if (pointer.x > this.scene.scale.gameSize.width * 0.45 || pointer.y < 150) return;
    if (currentlyOver && currentlyOver.length) return;
    this.pointerId = pointer.id;
    this.moveTo(pointer.x, pointer.y);
    this.setActiveLook(true);
  }

  onMove(pointer) {
    if (pointer.id !== this.pointerId) return;
    const dx = pointer.x - this.base.x;
    const dy = pointer.y - this.base.y;
    const len = Math.hypot(dx, dy);
    const clamped = Math.min(len, this.radius);
    const nx = len ? dx / len : 0;
    const ny = len ? dy / len : 0;
    this.knob.setPosition(this.base.x + nx * clamped, this.base.y + ny * clamped);
    const strength = clamped / this.radius;
    const dead = 0.18;
    if (strength < dead) this.emit(0, 0);
    else this.emit(nx * strength, ny * strength);
  }

  onUp(pointer) {
    if (pointer.id !== this.pointerId) return;
    this.release();
  }

  release() {
    this.pointerId = null;
    this.moveTo(this.home.x, this.home.y);
    this.setActiveLook(false);
    this.emit(0, 0);
  }

  emit(x, y) {
    this.onChange && this.onChange(x, y);
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown, this);
    this.scene.input.off('pointermove', this.onMove, this);
    this.scene.input.off('pointerup', this.onUp, this);
    this.scene.input.off('pointerupoutside', this.onUp, this);
    this.base.destroy();
    this.knob.destroy();
  }
}
