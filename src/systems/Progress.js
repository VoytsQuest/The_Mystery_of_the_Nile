import { SaveManager } from './SaveManager.js';
import { Highscores } from './Highscores.js';
import { EventBus, EVENTS } from './EventBus.js';

/**
 * Belohnungen und Fortschritt: Goldmünzen, Punkte, Gegenstände, Fundstücke,
 * abgeschlossene Stationen und Freischaltung der nächsten Station.
 * Alle Änderungen werden sofort gespeichert und als Ereignis gemeldet.
 */
export const POINTS = {
  coinPickup: 10,
  itemPickup: 50,
  answerFirstTry: 100,
  answerSecondTry: 50,
  answerLater: 20,
  stationComplete: 500,
  animalObserved: 25,
  finale: 1000,
};

export const COINS = {
  pickup: 1,
  answerFirstTry: 5,
  stationComplete: 25,
  finale: 50,
};

export const Progress = {
  get() {
    return SaveManager.load();
  },

  addCoins(n) {
    const s = this.get();
    if (!s || !n || s.mode === 'explore') return;
    s.coins += n;
    SaveManager.write();
    EventBus.emit(EVENTS.COINS_CHANGED, { coins: s.coins, delta: n });
  },

  addScore(n) {
    const s = this.get();
    if (!s || !n || s.mode === 'explore') return;
    s.score += n;
    SaveManager.write();
    Highscores.submit(s);
    EventBus.emit(EVENTS.SCORE_CHANGED, { score: s.score, delta: n });
  },

  addItem(id, count = 1) {
    const s = this.get();
    if (!s) return;
    s.inventory[id] = (s.inventory[id] || 0) + count;
    SaveManager.write();
    EventBus.emit(EVENTS.INVENTORY_CHANGED, { id, count: s.inventory[id] });
  },

  count(id) {
    const s = this.get();
    return (s && s.inventory[id]) || 0;
  },

  isCollected(pickupId) {
    const s = this.get();
    return !!(s && s.collected.includes(pickupId));
  },

  /** Tierart zum ersten Mal beobachtet? Dann Punkte und eine Münze. */
  observeAnimal(speciesId) {
    const s = this.get();
    if (!s) return false;
    if (!s.animals) s.animals = [];
    if (s.animals.includes(speciesId)) return false;
    s.animals.push(speciesId);
    SaveManager.write();
    this.addScore(POINTS.animalObserved);
    this.addCoins(1);
    return true;
  },

  /** Fundstück in der Welt aufheben */
  collect(pickup) {
    const s = this.get();
    if (!s || s.collected.includes(pickup.id)) return false;
    s.collected.push(pickup.id);
    SaveManager.write();
    if (pickup.kind === 'coin') {
      this.addCoins(pickup.value || COINS.pickup);
      this.addScore(POINTS.coinPickup);
    } else {
      this.addItem(pickup.item, 1);
      this.addScore(POINTS.itemPickup);
    }
    return true;
  },

  /**
   * Station abschließen: Wissensfragment, Münzen, Punkte, nächste Station freischalten.
   * Beim Wiederholen einer erledigten Station gibt es keine zweite Belohnung.
   */
  completeStation(stationId, result = {}) {
    const s = this.get();
    if (!s) return null;
    const first = !s.completedStations.includes(stationId);
    const reward = { stationId, first, coins: 0, points: 0, fragment: `fragment-${stationId}`, unlocked: null };
    if (first) {
      s.completedStations.push(stationId);
      s.stationResults[stationId] = { ...result, date: new Date().toISOString() };
      const next = stationId + 1;
      if (next <= 16 && !s.unlockedStations.includes(next)) {
        s.unlockedStations.push(next);
        reward.unlocked = next;
      }
      SaveManager.write();
      this.addItem(reward.fragment, 1);
      reward.explore = s.mode === 'explore';
      reward.coins = reward.explore ? 0 : COINS.stationComplete;
      reward.points = reward.explore ? 0 : POINTS.stationComplete;
      this.addCoins(reward.coins);
      this.addScore(reward.points);
      EventBus.emit(EVENTS.STATION_COMPLETED, reward);
    }
    return reward;
  },
};
