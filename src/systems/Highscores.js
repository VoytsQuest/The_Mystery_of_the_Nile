import { Storage } from './Storage.js';

// Bestenliste – lokal in diesem Browser (kein Konto, keine Internetverbindung nötig).
const KEY = 'geheimnis-des-nils.bestenliste';
const MAX = 10;

function read() {
  try {
    const list = JSON.parse(Storage.get(KEY));
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

export const Highscores = {
  list() {
    return read()
      .sort((a, b) => b.score - a.score || b.stations - a.stations)
      .slice(0, MAX);
  },

  /** Eintrag für einen Spielstand anlegen oder verbessern (ein Eintrag pro Abenteuer). */
  submit(save) {
    if (!save || !save.runId || !save.playerName || save.mode === 'explore') return;
    const all = read();
    const entry = {
      runId: save.runId,
      name: save.playerName,
      characterId: save.characterId,
      score: save.score,
      coins: save.coins,
      stations: save.completedStations.length,
      date: new Date().toISOString(),
    };
    const i = all.findIndex((e) => e.runId === save.runId);
    if (i >= 0) {
      if (all[i].score > entry.score) return;
      all[i] = entry;
    } else all.push(entry);
    all.sort((a, b) => b.score - a.score);
    Storage.set(KEY, JSON.stringify(all.slice(0, 50)));
  },

  rankOf(runId) {
    const idx = this.list().findIndex((e) => e.runId === runId);
    return idx >= 0 ? idx + 1 : null;
  },

  clear() {
    Storage.remove(KEY);
  },
};
