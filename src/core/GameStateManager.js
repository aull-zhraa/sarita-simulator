import { GAME_PHASES, PHASE_MISSIONS } from '../config/gameConfig.js';

export class GameStateManager {
  constructor() {
    this.mode = 'guided';
    this.currentPhase = 'Main Menu';
    this.soundEnabled = false;
    this.listeners = new Set();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    for (const cb of this.listeners) {
      cb(this);
    }
  }

  setPhase(phase) {
    if (!GAME_PHASES.includes(phase)) return;
    this.currentPhase = phase;
    this.notify();
  }

  startIntroduction() {
    this.setPhase('Introduction');
  }

  completeIntroduction() {
    this.setPhase('Exploration');
  }

  returnToMainMenu() {
    this.setPhase('Main Menu');
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    this.notify();
    return this.soundEnabled;
  }

  getMissionText() {
    return PHASE_MISSIONS[this.currentPhase] || '';
  }
}