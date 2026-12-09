import { MATERIAL_ITEMS } from '../crafting/materials.js';

/**
 * Sistem Inventaris Sederhana untuk Bahan & Peralatan Persiapan (Bagian 5).
 * Mencatat status setiap item tanpa mengganggu mekanik objek di tangan pemain.
 */
export class InventorySystem {
  constructor() {
    this.items = new Map();
    this.listeners = new Set();
    this.reset();
  }

  reset() {
    this.items.clear();
    Object.values(MATERIAL_ITEMS).forEach((meta) => {
      this.items.set(meta.id, {
        id: meta.id,
        name: meta.name,
        category: meta.category,
        requiredForPrep: meta.requiredForPrep,
        inspected: false,
        collected: false,
        placed: false,
        prepared: false,
        statusLabel: 'Belum diambil'
      });
    });
    this.notify();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    const snapshot = this.getAllItems();
    this.listeners.forEach((cb) => cb(snapshot, this));
  }

  markInspected(itemId) {
    const entry = this.items.get(itemId);
    if (!entry || entry.inspected) return false;
    entry.inspected = true;
    if (!entry.collected && !entry.placed) {
      entry.statusLabel = 'Sudah diperiksa';
    }
    this.notify();
    return true;
  }

  markCollected(itemId) {
    const entry = this.items.get(itemId);
    if (!entry) return false;
    entry.collected = true;
    if (!entry.placed && !entry.prepared) {
      entry.statusLabel = 'Terkumpul';
    }
    this.notify();
    return true;
  }

  markPlaced(itemId, isPlaced = true) {
    const entry = this.items.get(itemId);
    if (!entry) return false;
    entry.placed = Boolean(isPlaced);
    if (entry.prepared) {
      entry.statusLabel = 'Siap digunakan';
    } else if (entry.placed) {
      entry.statusLabel = 'Di meja persiapan';
    } else if (entry.collected) {
      entry.statusLabel = 'Terkumpul';
    } else {
      entry.statusLabel = 'Belum diambil';
    }
    this.notify();
    return true;
  }

  markAllPlacedAsPrepared() {
    this.items.forEach((entry) => {
      if (entry.placed && entry.requiredForPrep) {
        entry.prepared = true;
        entry.statusLabel = 'Siap digunakan';
      }
    });
    this.notify();
  }

  isAlreadyPrepared(itemId) {
    const entry = this.items.get(itemId);
    return Boolean(entry?.prepared);
  }

  getInspectedCount() {
    let count = 0;
    this.items.forEach((entry) => {
      if (entry.inspected) count++;
    });
    return count;
  }

  getRequiredItems() {
    return Array.from(this.items.values()).filter((item) => item.requiredForPrep);
  }

  getAllItems() {
    return Array.from(this.items.values());
  }
}