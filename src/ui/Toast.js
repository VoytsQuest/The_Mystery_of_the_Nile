import { FONTS, GAME_WIDTH } from '../config/constants.js';
import { nameTagTexture } from './UiTextures.js';

/** Kurze Hinweisnachricht oben in der Bildschirmmitte */
export function showToast(scene, text, duration = 2600) {
  if (scene._toast) scene._toast.destroy();
  const label = scene.add.text(0, 0, text, {
    fontFamily: FONTS.body,
    fontSize: '24px',
    fontStyle: '700',
    color: '#fbf1d8',
    align: 'center',
    wordWrap: { width: 700 },
  }).setOrigin(0.5);
  const w = Math.ceil(label.width + 60);
  const h = Math.ceil(label.height + 26);
  const bg = scene.add.image(0, 0, nameTagTexture(scene, w, h));
  const c = scene.add.container(GAME_WIDTH / 2, 118, [bg, label]).setDepth(1100).setScrollFactor(0).setAlpha(0);
  scene._toast = c;
  scene.tweens.add({ targets: c, alpha: 1, y: 128, duration: 220 });
  scene.time.delayedCall(duration, () => {
    if (!c.scene) return;
    scene.tweens.add({ targets: c, alpha: 0, duration: 300, onComplete: () => c.destroy() });
  });
  return c;
}
