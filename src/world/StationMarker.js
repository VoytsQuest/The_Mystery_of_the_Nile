import { stationBadgeTexture } from '../ui/StationIcons.js';
import { softGlowTexture } from '../ui/UiTextures.js';

/** Steinsockel für ein Stationssymbol */
function plinthTexture(scene) {
  const key = 'station-plinth';
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, 110, 70);
  const ctx = t.getContext();
  const stone = (x, y, w, h, top, side) => {
    ctx.fillStyle = side;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = top;
    ctx.fillRect(x, y, w, 7);
    ctx.strokeStyle = '#3d2412';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
  };
  stone(8, 46, 94, 22, '#f0d7a4', '#cda46a');
  stone(22, 28, 66, 20, '#f4dfb2', '#d5b077');
  stone(44, 4, 22, 26, '#f4dfb2', '#d9b77c');
  t.refresh();
  return key;
}

/**
 * Sichtbares Stationssymbol in der Welt: Sockel, schwebendes Abzeichen,
 * Namensschild bei Annäherung, Leuchten für das aktuelle Ziel.
 */
export class StationMarker {
  constructor(scene, station, pos) {
    this.scene = scene;
    this.station = station;
    this.id = station.id;
    this.x = pos.x;
    this.y = pos.y;
    const y = pos.y;

    this.plinth = scene.add.image(this.x, y, plinthTexture(scene)).setOrigin(0.5, 1).setDepth(y);
    this.glow = scene.add.image(this.x, y - 120, softGlowTexture(scene)).setDisplaySize(260, 260).setDepth(y + 1).setAlpha(0);
    this.ring = scene.add.circle(this.x, y - 118, 46).setStrokeStyle(4, 0xf6d77a, 1).setDepth(y + 1).setAlpha(0);
    this.badge = scene.add.image(this.x, y - 118, stationBadgeTexture(scene, station, 84, 'locked')).setDepth(y + 2);
    this.badge.setInteractive({ useHandCursor: true });

    this.label = scene.add
      .text(this.x, y - 190, `${station.id} · ${station.short}`, {
        fontFamily: '"Cinzel", Georgia, serif',
        fontSize: '20px',
        fontStyle: '700',
        color: '#fbf1d8',
        backgroundColor: 'rgba(29,47,79,0.88)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(9000)
      .setAlpha(0);

    scene.tweens.add({ targets: [this.badge, this.glow, this.ring], y: '-=8', duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.labelShown = false;
  }

  setState(state, isGoal) {
    this.state = state;
    this.badge.setTexture(stationBadgeTexture(this.scene, this.station, 84, state));
    if (this.pulse) {
      this.pulse.stop();
      this.pulse = null;
    }
    if (this.ringTween) {
      this.ringTween.stop();
      this.ringTween = null;
    }
    if (isGoal) {
      this.glow.setAlpha(0.7);
      this.pulse = this.scene.tweens.add({ targets: this.glow, alpha: 1, duration: 900, yoyo: true, repeat: -1 });
      this.ring.setAlpha(1).setScale(1);
      this.ringTween = this.scene.tweens.add({ targets: this.ring, scale: 1.9, alpha: 0, duration: 1400, repeat: -1 });
    } else {
      this.glow.setAlpha(0);
      this.ring.setAlpha(0);
    }
  }

  showLabel(on) {
    if (on === this.labelShown) return;
    this.labelShown = on;
    this.scene.tweens.add({ targets: this.label, alpha: on ? 1 : 0, duration: 200 });
  }
}
