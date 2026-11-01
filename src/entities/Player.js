import { PLAYER } from '../config/constants.js';

/**
 * Spielfigur. Ein unsichtbarer Physik-Körper an den Füßen sorgt für saubere Kollisionen,
 * das Bild der Figur folgt ihm. Die Laufanimation entsteht prozedural (Wippen, Neigen,
 * Spiegeln), weil bisher nur eine Ansicht pro Figur vorliegt.
 * Für echte 4-Richtungs-Laufzyklen werden Spritesheets benötigt (siehe README).
 */
export class Player {
  constructor(scene, x, y, character) {
    this.scene = scene;
    this.character = character;
    this.direction = 'down';
    this.walkTime = 0;
    this.locked = false;

    this.feet = scene.physics.add.image(x, y, '__WHITE').setVisible(false);
    this.feet.body.setSize(PLAYER.bodyWidth, PLAYER.bodyHeight);
    this.feet.setCollideWorldBounds(true);

    this.shadow = scene.add.image(x, y, 'soft-shadow').setDisplaySize(70, 20).setAlpha(0.9);
    this.sprite = scene.add.image(x, y, `char-world-${character.id}`).setOrigin(0.5, 1);
    this.nativeFacing = character.facing || 'right';
    this.sync();
  }

  /** Fährfahrt: Kollision aus, Figur steht im Boot */
  beginRide() {
    this.riding = true;
    this.setLocked(true);
    this.feet.body.enable = false;
  }

  rideAt(x, y) {
    this.feet.setPosition(x, y);
    this.moving = false;
    this.sync();
    this.sprite.setDepth(y + 60);
  }

  endRide(x, y) {
    this.feet.body.enable = true;
    this.feet.body.reset(x, y);
    this.riding = false;
    this.setLocked(false);
    this.sync();
  }

  /** Sofort an einen anderen Ort versetzen (Schnellreise) */
  teleport(x, y) {
    this.feet.body.reset(x, y);
    this.sync();
  }

  get x() {
    return this.feet.x;
  }

  get y() {
    return this.feet.y;
  }

  setLocked(locked) {
    this.locked = locked;
    if (locked) this.feet.setVelocity(0, 0);
  }

  /** Richtung setzen – Vorbereitung für spätere Spritesheets (up/down/left/right) */
  setDirection(dir) {
    this.direction = dir;
    if (dir === 'left') this.sprite.setFlipX(this.nativeFacing === 'right');
    if (dir === 'right') this.sprite.setFlipX(this.nativeFacing === 'left');
  }

  faceTowards(x) {
    this.setDirection(x < this.x ? 'left' : 'right');
  }

  update(dt, vec) {
    const v = this.locked ? { x: 0, y: 0 } : vec;
    this.feet.setVelocity(v.x * PLAYER.speed, v.y * PLAYER.speed);
    const moving = Math.abs(v.x) + Math.abs(v.y) > 0.05;

    if (moving) {
      if (Math.abs(v.x) > Math.abs(v.y)) this.setDirection(v.x < 0 ? 'left' : 'right');
      else {
        this.direction = v.y < 0 ? 'up' : 'down';
        if (Math.abs(v.x) > 0.2) this.setDirection(v.x < 0 ? 'left' : 'right');
      }
      this.walkTime += dt * 0.012 * Math.min(1, Math.hypot(v.x, v.y) + 0.25);
    } else {
      this.walkTime = 0;
    }
    this.moving = moving;
    this.sync();
  }

  sync() {
    const t = this.scene.time.now / 1000;
    const x = this.feet.x;
    const y = this.feet.y + PLAYER.bodyHeight / 2;
    let bob = 0;
    let tilt = 0;
    let sy = 1;
    if (this.moving) {
      bob = -Math.abs(Math.sin(this.walkTime)) * 6;
      tilt = Math.sin(this.walkTime) * 2.6;
      sy = 1 + Math.abs(Math.cos(this.walkTime)) * 0.025;
    } else {
      sy = 1 + Math.sin(t * 2.2) * 0.012; // ruhiges Atmen
    }
    this.sprite.setPosition(x, y + bob);
    this.sprite.setAngle(tilt);
    this.sprite.setScale(1, sy);
    this.shadow.setPosition(x, y - 2);
    this.shadow.setDisplaySize(70 - (bob ? 6 : 0), 20);
    this.sprite.setDepth(y);
    this.shadow.setDepth(y - 1);
  }
}
