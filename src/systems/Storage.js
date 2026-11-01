// Sicherer Zugriff auf localStorage. In manchen Umgebungen (privates Surfen,
// eingebettete Vorschauen) ist localStorage gesperrt – dann wird im Speicher weitergearbeitet.
const memory = new Map();

export const Storage = {
  get(key) {
    try {
      const v = window.localStorage.getItem(key);
      return v === null ? (memory.has(key) ? memory.get(key) : null) : v;
    } catch (e) {
      return memory.has(key) ? memory.get(key) : null;
    }
  },
  set(key, value) {
    memory.set(key, value);
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (e) {
      return false;
    }
  },
  remove(key) {
    memory.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      /* ignorieren */
    }
  },
};
