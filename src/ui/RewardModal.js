import { Modal } from './Modal.js';
import { FONTS } from '../config/constants.js';
import { itemTexture, coinTexture, starTexture } from './ItemIcons.js';
import { AudioManager } from '../systems/AudioManager.js';

/** Belohnungsfenster nach einer abgeschlossenen Station */
export function openReward(scene, station, reward, result, stationsData, onClose) {
  const m = new Modal(scene, { title: reward.first ? 'Station geschafft!' : 'Gut wiederholt!', width: 880, height: 600, onClose });
  AudioManager.sfx('erfolg', 0.7);

  // Lichtstrahlen hinter dem Fragment
  const rays = scene.add.graphics();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rays.fillStyle(0xf6d77a, 0.35);
    rays.slice(0, 0, 150, a - 0.12, a + 0.12, false);
    rays.fillPath();
  }
  rays.setPosition(-250, -10);
  scene.tweens.add({ targets: rays, angle: 360, duration: 16000, repeat: -1 });
  const frag = scene.add.image(-250, -10, itemTexture(scene, 'fragment', 180, station)).setScale(0.2);
  scene.tweens.add({ targets: frag, scale: 1, duration: 700, ease: 'Back.Out' });
  m.content.add([rays, frag]);

  const x = -60;
  let y = -170;
  const line = (text, opts = {}) => {
    const t = m.addText(x + (opts.icon ? 52 : 0), y, text, { fontSize: '24px', originX: 0, align: 'left', wordWrap: { width: 470 }, ...opts.style });
    if (opts.icon) {
      const ic = scene.add.image(x + 20, y + 15, opts.icon).setScale(opts.scale || 1);
      m.content.add(ic);
    }
    y += t.height + 18;
    return t;
  };

  if (reward.first) {
    line(`Wissensfragment ${station.id}: ${station.short}`, { style: { fontFamily: FONTS.heading, fontSize: '26px', fontStyle: '700' } });
    if (reward.explore) {
      line('Erkundungsmodus: Hier gibt es keine Punkte und Münzen – aber dein Wissen zählt!', { style: { fontSize: '22px', fontStyle: 'italic', color: '#5c4128' } });
    } else {
      line(`+${reward.coins + (result.coins || 0)} Goldmünzen`, { icon: coinTexture(scene, 34) });
      line(`+${reward.points + (result.points || 0)} Punkte`, { icon: starTexture(scene, 34) });
    }
    if (result.total) line(`Beim ersten Versuch richtig: ${result.firstTry} von ${result.total}`, { style: { fontSize: '21px', color: '#5c4128' } });
    if (reward.unlocked) {
      const next = stationsData.find((s) => s.id === reward.unlocked);
      line(`Neu freigeschaltet: Station ${next.id} – ${next.title}`, { style: { fontSize: '22px', fontStyle: '700', color: '#2e6a1e' } });
    }
  } else {
    line('Du hast die Station noch einmal gelöst. Wiederholen hilft beim Merken!', { style: { fontSize: '24px' } });
    if (result.total) line(`Beim ersten Versuch richtig: ${result.firstTry} von ${result.total}`, { style: { fontSize: '21px', color: '#5c4128' } });
  }
  m.addButton(0, 236, 'Weiter', () => m.close(), { width: 260 });
  return m;
}
