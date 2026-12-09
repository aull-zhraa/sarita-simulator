export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.volume = 0.55;
    this.stepTimer = 0;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) this.ensureContext();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.12, gainPeak = 0.1 }) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    const peak = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playPickup() {
    this.playTone({ freq: 330, endFreq: 520, type: 'triangle', duration: 0.14, gainPeak: 0.14 });
  }

  playPlace() {
    this.playTone({ freq: 260, endFreq: 180, type: 'sine', duration: 0.16, gainPeak: 0.16 });
  }

  playInspect() {
    this.playTone({ freq: 480, endFreq: 620, type: 'sine', duration: 0.12, gainPeak: 0.11 });
  }

  playBrushStroke() {
    this.playTone({ freq: 420, endFreq: 310, type: 'sine', duration: 0.09, gainPeak: 0.08 });
  }

  playStepComplete() {
    this.playSuccessFanfare();
  }

  playSuccessFanfare() {
    if (!this.enabled) return;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      window.setTimeout(() => {
        this.playTone({ freq: n, type: 'triangle', duration: 0.28, gainPeak: 0.15 });
      }, i * 105);
    });
  }

  updateFootsteps(delta, isMoving, isSprinting = false) {
    if (!this.enabled || !isMoving) {
      this.stepTimer = 0.28;
      return;
    }
    this.stepTimer += delta;
    const interval = isSprinting ? 0.34 : 0.48;
    if (this.stepTimer >= interval) {
      this.stepTimer = 0;
      this.playTone({ freq: 118, endFreq: 70, type: 'sine', duration: 0.08, gainPeak: 0.075 });
    }
  }
}

export default AudioSystem;
