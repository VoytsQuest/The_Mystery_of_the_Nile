import { Settings, MUSIC_VOLUMES } from './Settings.js';
import { EventBus, EVENTS } from './EventBus.js';

/**
 * Musik und Geräusche für das ganze Spiel.
 * Die vier Musikstücke laufen nacheinander im Hintergrund. Browser erlauben Ton erst
 * nach der ersten Berührung oder dem ersten Klick – danach startet die Musik von selbst.
 */
const TRACKS = ['musik-nil-1', 'musik-nil-3', 'musik-nil-2', 'musik-nil-4'];

export const AudioManager = {
  scene: null,
  current: null,
  trackIndex: 0,
  loaded: new Set(),

  init(scene) {
    this.scene = scene;
    EventBus.on(EVENTS.SETTINGS_CHANGED, () => this.applySettings());
  },

  trackLoaded(key) {
    this.loaded.add(key);
    if (!this.current) this.startMusic();
  },

  startMusic() {
    const sound = this.scene && this.scene.sound;
    if (!sound || !Settings.get().music || this.current) return;
    const available = TRACKS.filter((k) => this.loaded.has(k));
    if (!available.length) return;
    const key = available[this.trackIndex % available.length];
    const begin = () => {
      if (this.current || !Settings.get().music) return;
      const vol = MUSIC_VOLUMES[Settings.get().musicVolume] ?? 0.42;
      const music = sound.add(key, { volume: 0 });
      this.current = music;
      music.once('complete', () => {
        music.destroy();
        if (this.current === music) this.current = null;
        this.trackIndex++;
        this.startMusic();
      });
      music.play();
      this.scene.tweens.add({ targets: music, volume: vol, duration: 2500 });
    };
    if (sound.locked) sound.once('unlocked', begin);
    else begin();
  },

  stopMusic() {
    if (!this.current) return;
    const music = this.current;
    this.current = null;
    this.scene.tweens.add({
      targets: music,
      volume: 0,
      duration: 600,
      onComplete: () => {
        music.stop();
        music.destroy();
      },
    });
  },

  applySettings() {
    const s = Settings.get();
    if (!s.music) {
      this.stopMusic();
      return;
    }
    if (!this.current) {
      this.startMusic();
      return;
    }
    const vol = MUSIC_VOLUMES[s.musicVolume] ?? 0.42;
    this.scene.tweens.add({ targets: this.current, volume: vol, duration: 400 });
  },

  /** Kurzes Geräusch (Münze, richtig, falsch, Erfolg …) */
  sfx(key, volume = 0.6) {
    const sound = this.scene && this.scene.sound;
    if (!sound || !Settings.get().sound || sound.locked) return;
    if (!this.scene.cache.audio.exists(key)) return;
    sound.play(key, { volume });
  },
};
