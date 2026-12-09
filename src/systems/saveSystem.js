const STORAGE_KEY = 'sarita_simulator_save_v1';

export class SaveSystem {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  hasSave() {
    try {
      return window.localStorage.getItem(this.storageKey) !== null;
    } catch (_) {
      return false;
    }
  }

  save(data = {}) {
    try {
      const existing = this.load() || {};
      const payload = {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString()
      };
      window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  load() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  clear() {
    try {
      window.localStorage.removeItem(this.storageKey);
      return true;
    } catch (_) {
      return false;
    }
  }
}

export default SaveSystem;