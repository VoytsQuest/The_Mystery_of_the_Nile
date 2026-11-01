import * as Phaser from 'phaser';
import { SCENES } from '../config/constants.js';
import { AudioManager } from '../systems/AudioManager.js';

/**
 * Unsichtbare Szene, die während des ganzen Spiels läuft. Sie lädt die Musik
 * im Hintergrund nach, damit der Spielstart nicht auf die großen Dateien warten muss.
 */
export class AudioScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.AUDIO, active: false });
  }

  create() {
    AudioManager.init(this);
    // Geräusche sind klein und werden zuerst geladen, danach die Musikstücke einzeln
    const sfx = ['muenze', 'richtig', 'falsch', 'erfolg', 'klick', 'seite', 'fund'];
    sfx.forEach((k) => this.load.audio(k, `assets/audio/${k}.wav`));
    ['musik-nil-1', 'musik-nil-3', 'musik-nil-2', 'musik-nil-4'].forEach((k) => this.load.audio(k, [`assets/audio/${k}.m4a`, `assets/audio/${k}.ogg`]));
    this.load.on('filecomplete', (key) => {
      if (key.startsWith('musik-')) AudioManager.trackLoaded(key);
    });
    this.load.on('loaderror', (file) => console.warn('Audio konnte nicht geladen werden:', file.key));
    this.load.start();
  }
}
