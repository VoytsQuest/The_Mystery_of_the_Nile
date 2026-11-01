import { Storage } from './Storage.js';

// Versionierter Spielstand. Bei späteren Strukturänderungen wird SAVE_VERSION erhöht
// und in migrate() ein Umwandlungsschritt ergänzt.
// Drei Speicherplätze (z. B. für mehrere Kinder an einem Tablet). Platz 1 nutzt den bisherigen Schlüssel,
// damit ältere Spielstände erhalten bleiben.
const SAVE_BASE = 'geheimnis-des-nils.spielstand';
const SLOT_KEY = 'geheimnis-des-nils.speicherplatz';
export const SLOTS = 3;
export const SAVE_VERSION = 2;

function keyFor(slot) {
  return slot === 1 ? SAVE_BASE : `${SAVE_BASE}.${slot}`;
}

function parse(raw) {
  if (!raw) return null;
  try {
    const parsed = migrate(JSON.parse(raw));
    return parsed ? { ...createEmptySave(), ...parsed } : null;
  } catch (e) {
    console.warn('Spielstand konnte nicht gelesen werden:', e);
    return null;
  }
}

let activeSlot = Math.min(SLOTS, Math.max(1, Number(Storage.get(SLOT_KEY)) || 1));

function createEmptySave() {
  const now = new Date().toISOString();
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    characterId: null,
    playerName: '',
    // Ab Phase 2/3 genutzt – Struktur bereits angelegt:
    runId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    world: { map: 'aegypten', x: null, y: null },
    unlockedStations: [1],
    discoveredStations: [],
    completedStations: [],
    inventory: {}, // Gegenstands-ID -> Anzahl
    collected: [], // eingesammelte Fundstücke in der Welt (IDs)
    coins: 0,
    score: 0,
    stationResults: {}, // Stations-ID -> { score, firstTry, total }
    animals: [], // beobachtete Tierarten
    flags: {},
    mode: 'adventure', // 'adventure' (Punkte, Urkunde) oder 'explore' (alles offen, ohne Punkte)
  };
}

function migrate(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.version === 1) {
    // Version 1 (Phase 1/2): Inventar war eine Liste, Münzen und Punkte gab es noch nicht
    const inv = {};
    (Array.isArray(data.inventory) ? data.inventory : []).forEach((id) => (inv[id] = (inv[id] || 0) + 1));
    data.inventory = inv;
    delete data.fragments;
    data.coins = 0;
    data.score = 0;
    data.collected = [];
    data.stationResults = {};
    data.runId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    data.version = 2;
  }
  if (data.version === SAVE_VERSION) return data;
  return null; // unbekannte Version -> nicht laden
}

let cache = null;

export const SaveManager = {
  // ------------------------------------------------------------------ Speicherplätze
  get slot() {
    return activeSlot;
  },

  /** Wechselt den aktiven Speicherplatz (1–3) */
  setSlot(slot) {
    activeSlot = Math.min(SLOTS, Math.max(1, slot));
    Storage.set(SLOT_KEY, String(activeSlot));
    cache = null;
  },

  /** Kurzinfo aller Speicherplätze für die Auswahl im Menü */
  listSlots() {
    return [...Array(SLOTS).keys()].map((i) => {
      const slot = i + 1;
      const s = slot === activeSlot && cache ? cache : parse(Storage.get(keyFor(slot)));
      return s && s.characterId ? { slot, save: s } : { slot, save: null };
    });
  },

  anyExists() {
    return this.listSlots().some((x) => x.save);
  },

  deleteSlot(slot) {
    Storage.remove(keyFor(slot));
    if (slot === activeSlot) cache = null;
  },

  /** Spielstand als Text (JSON) zum Herunterladen */
  exportSlot(slot = activeSlot) {
    const s = slot === activeSlot ? this.load() : parse(Storage.get(keyFor(slot)));
    if (!s) return null;
    return JSON.stringify({ spiel: 'Das Geheimnis des Nils', ...s }, null, 1);
  },

  /** Spielstand aus einer Datei übernehmen. Liefert den Spielstand oder null, wenn die Datei nicht passt. */
  /** Prüft eine Spielstand-Datei, ohne etwas zu speichern */
  readExport(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return null;
    }
    if (!data || data.spiel !== 'Das Geheimnis des Nils') return null;
    delete data.spiel;
    const s = parse(JSON.stringify(data));
    return s && s.characterId ? s : null;
  },

  importSlot(slot, text) {
    const s = this.readExport(text);
    if (!s) return null;
    Storage.set(keyFor(slot), JSON.stringify(s));
    if (slot === activeSlot) cache = null;
    return s;
  },

  // ------------------------------------------------------------------ aktiver Spielstand
  exists() {
    const s = this.load();
    return !!(s && s.characterId);
  },

  load() {
    if (cache) return cache;
    cache = parse(Storage.get(keyFor(activeSlot)));
    return cache;
  },

  /** Startet einen neuen Spielstand (überschreibt einen vorhandenen). */
  startNew(characterId, playerName, mode = 'adventure') {
    cache = createEmptySave();
    cache.characterId = characterId;
    cache.playerName = playerName;
    if (mode === 'explore') {
      // Erkundungsmodus: alle 16 Stationen sind sofort offen und auf der Karte bekannt
      cache.mode = 'explore';
      cache.unlockedStations = Array.from({ length: 16 }, (_, i) => i + 1);
      cache.discoveredStations = Array.from({ length: 16 }, (_, i) => i + 1);
    }
    this.write();
    return cache;
  },

  update(patch) {
    const s = this.load() || createEmptySave();
    Object.assign(s, patch);
    cache = s;
    this.write();
    return s;
  },

  setPosition(map, x, y) {
    const s = this.load();
    if (!s) return;
    s.world = { map, x: Math.round(x), y: Math.round(y) };
    this.write();
  },

  setFlag(name, value = true) {
    const s = this.load();
    if (!s) return;
    s.flags[name] = value;
    this.write();
  },

  /** Station als entdeckt merken. Gibt true zurück, wenn sie neu ist. */
  discover(stationId) {
    const s = this.load();
    if (!s) return false;
    if (s.discoveredStations.includes(stationId)) return false;
    s.discoveredStations.push(stationId);
    this.write();
    return true;
  },

  stationState(stationId) {
    const s = this.load();
    if (!s) return 'locked';
    if (s.completedStations.includes(stationId)) return 'done';
    if (s.unlockedStations.includes(stationId)) return 'open';
    return 'locked';
  },

  /** Erkundungsmodus: alles offen, aber keine Punkte, Münzen oder Urkunde */
  isExplore() {
    const s = this.load();
    return !!(s && s.mode === 'explore');
  },

  getFlag(name) {
    const s = this.load();
    return !!(s && s.flags && s.flags[name]);
  },

  /** Schreibt den Spielstand. Liefert false, wenn der Browser nicht dauerhaft speichern kann. */
  write() {
    if (!cache) return false;
    cache.updatedAt = new Date().toISOString();
    return Storage.set(keyFor(activeSlot), JSON.stringify(cache));
  },

  clear() {
    cache = null;
    Storage.remove(keyFor(activeSlot));
  },
};
