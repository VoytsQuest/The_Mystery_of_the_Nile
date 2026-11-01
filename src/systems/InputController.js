import * as Phaser from 'phaser';

// Fasst Tastatur (WASD/Pfeiltasten) und virtuellen Joystick zu einem Bewegungsvektor zusammen.
export class InputController {
  constructor(scene) {
    this.scene = scene;
    const kb = scene.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    // Buchstaben ohne "Capture", damit sie in Eingabefeldern weiter funktionieren.
    this.keys = {
      up: kb.addKey(K.W, false),
      down: kb.addKey(K.S, false),
      left: kb.addKey(K.A, false),
      right: kb.addKey(K.D, false),
      arrowUp: kb.addKey(K.UP),
      arrowDown: kb.addKey(K.DOWN),
      arrowLeft: kb.addKey(K.LEFT),
      arrowRight: kb.addKey(K.RIGHT),
    };
    this.joystick = { x: 0, y: 0 };
    this.vector = new Phaser.Math.Vector2();
  }

  setJoystick(x, y) {
    this.joystick.x = x;
    this.joystick.y = y;
  }

  getVector() {
    const k = this.keys;
    let x = 0;
    let y = 0;
    if (k.left.isDown || k.arrowLeft.isDown) x -= 1;
    if (k.right.isDown || k.arrowRight.isDown) x += 1;
    if (k.up.isDown || k.arrowUp.isDown) y -= 1;
    if (k.down.isDown || k.arrowDown.isDown) y += 1;

    if (x === 0 && y === 0) {
      x = this.joystick.x;
      y = this.joystick.y;
    }
    this.vector.set(x, y);
    if (this.vector.lengthSq() > 1) this.vector.normalize();
    return this.vector;
  }

  reset() {
    Object.values(this.keys).forEach((key) => key.reset());
    this.joystick.x = 0;
    this.joystick.y = 0;
  }
}
