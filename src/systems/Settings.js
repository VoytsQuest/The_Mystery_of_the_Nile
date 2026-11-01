import { Storage } from './Storage.js';
import { EventBus, EVENTS } from './EventBus.js';

const KEY = 'geheimnis-des-nils.einstellungen';
const DEFAULTS = {
  music: true,
  sound: true,
  textSpeed: 'normal', // langsam | normal | schnell
  musicVolume: 'mittel', // leise | mittel | laut
  language: 'de', // de | en
};

export const MUSIC_VOLUMES = { leise: 0.22, mittel: 0.42, laut: 0.7 };

export const TEXT_SPEEDS = {
  langsam: 28,
  normal: 50,
  schnell: 110,
}; // Zeichen pro Sekunde

let current = null;

export const Settings = {
  get() {
    if (current) return current;
    try {
      current = { ...DEFAULTS, ...(JSON.parse(Storage.get(KEY)) || {}) };
    } catch (e) {
      current = { ...DEFAULTS };
    }
    return current;
  },
  set(patch) {
    current = { ...this.get(), ...patch };
    Storage.set(KEY, JSON.stringify(current));
    EventBus.emit(EVENTS.SETTINGS_CHANGED, current);
    return current;
  },
  charsPerSecond() {
    return TEXT_SPEEDS[this.get().textSpeed] || TEXT_SPEEDS.normal;
  },
};
