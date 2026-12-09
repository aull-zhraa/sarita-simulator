const PREFS_KEY = 'sarita_audio_prefs_v1';
// V1.15: lagu pribadi pemilik proyek — "Marendeng" (versi karaoke, lagu daerah Toraja).
// Ganti file ini saja (nama sama) bila ingin memakai lagu lain.
const MUSIC_URL = 'audio/music/marendeng.mp3';

/**
 * AudioSystem (V1.14)
 *  - Efek suara sintetis (klik, ambil, letakkan, langkah) seperti sebelumnya.
 *  - Musik latar: lagu pribadi "Marendeng" (public/audio/music/marendeng.mp3), di-stream
 *    lewat SATU elemen <audio> (loop) yang disambungkan ke Web Audio GainNode —
 *    tidak pernah dibuat ulang sehingga tidak bertumpuk; fade in/out, volume terpisah,
 *    dan "ducking" otomatis sesuai kondisi permainan (kuis, membaca, jeda, simulasi).
 *  - Bila autoplay diblokir browser, musik dimulai pada interaksi pertama pemain.
 *  - Preferensi (ON/OFF & volume) disimpan di localStorage.
 */
export class AudioSystem {
  constructor() {
    this.ctx = null;
    const prefs = this.loadPrefs();
    this.enabled = prefs.enabled;
    this.volume = prefs.sfxVolume;
    this.musicVolume = prefs.musicVolume;
    this.stepTimer = 0;
    this.duck = 1;
    this.music = { el: null, node: null, gain: null, playing: false, wanted: false, failed: false, pauseTimer: 0 };
    this.installUnlock();
  }

  /* ---------------- preferensi ---------------- */

  loadPrefs() {
    const def = { enabled: true, musicVolume: 0.55, sfxVolume: 0.55 };
    try {
      const raw = window.localStorage.getItem(PREFS_KEY);
      return raw ? { ...def, ...JSON.parse(raw) } : def;
    } catch (_) {
      return def;
    }
  }

  savePrefs() {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({
        enabled: this.enabled, musicVolume: this.musicVolume, sfxVolume: this.volume
      }));
    } catch (_) { /* penyimpanan tidak tersedia */ }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.savePrefs();
    if (this.enabled) {
      this.ensureContext();
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    this.savePrefs();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, Number(val)));
    this.savePrefs();
    this.applyMusicGain(0.15);
  }

  /** Pengali volume musik sesuai kondisi permainan (1 = normal). */
  setDuck(level) {
    const v = Math.max(0, Math.min(1, Number(level)));
    if (Math.abs(v - this.duck) < 0.01) return;
    this.duck = v;
    this.applyMusicGain(0.6);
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

  /** Autoplay diblokir? Mulai musik pada klik/tombol pertama pemain. */
  installUnlock() {
    const unlock = () => {
      if (!this.enabled) return;
      this.ensureContext();
      this.startMusic();
      if (this.ctx?.state === 'running') {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }

  /* ---------------- musik latar ---------------- */

  /** Membuat elemen audio musik sekali saja (streaming, hemat memori untuk lagu 4 menit). */
  ensureMusicElement() {
    if (this.music.el) return this.music.el;
    const base = (import.meta.env && import.meta.env.BASE_URL) || './';
    const el = new Audio();
    el.src = `${base}${MUSIC_URL}`;
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    el.addEventListener('error', () => {
      this.music.failed = true;
      console.warn(`[Audio] Lagu latar tidak dapat dimuat: ${MUSIC_URL}. Pastikan file ada di public/${MUSIC_URL}.`);
    });
    this.music.el = el;
    if (this.ctx) {
      try {
        this.music.node = this.ctx.createMediaElementSource(el);
        this.music.gain = this.ctx.createGain();
        this.music.gain.gain.value = 0.0001;
        this.music.node.connect(this.music.gain).connect(this.ctx.destination);
      } catch (error) {
        // cadangan: volume diatur langsung di elemen audio
        console.warn('[Audio] MediaElementSource tidak tersedia, memakai volume elemen:', error);
        this.music.gain = null;
      }
    }
    return el;
  }

  async startMusic() {
    if (!this.enabled || this.music.failed) return;
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') return; // autoplay diblokir: tunggu interaksi pertama
    const el = this.ensureMusicElement();
    this.music.wanted = true;
    window.clearTimeout(this.music.pauseTimer);
    if (!el.paused && this.music.playing) {
      this.applyMusicGain(1.2);
      return;
    }
    if (this._starting) return;
    this._starting = true;
    try {
      if (!this.music.gain) el.volume = 0;
      await el.play();
      this.music.playing = true;
      this.applyMusicGain(2.5); // fade in lembut, melanjutkan dari posisi terakhir
    } catch (error) {
      // NotAllowedError = autoplay diblokir; dicoba lagi saat interaksi pertama
      if (error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
        console.warn('[Audio] Musik gagal diputar:', error);
      }
    } finally {
      this._starting = false;
    }
  }

  /** Fade out lalu jeda (posisi lagu disimpan sehingga ON berikutnya melanjutkan). */
  stopMusic(fade = 0.8) {
    const el = this.music.el;
    if (!el) return;
    this.music.wanted = false;
    this.music.playing = false;
    const target = 0.0001;
    if (this.music.gain && this.ctx) {
      const g = this.music.gain.gain;
      const now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(target, now + fade);
    } else {
      el.volume = 0;
    }
    window.clearTimeout(this.music.pauseTimer);
    this.music.pauseTimer = window.setTimeout(() => {
      if (!this.music.wanted) el.pause();
    }, (fade + 0.1) * 1000);
  }

  applyMusicGain(seconds = 0.5) {
    if (!this.music.playing) return;
    const target = Math.max(0.0001, 0.6 * this.musicVolume * this.duck);
    if (this.music.gain && this.ctx) {
      const g = this.music.gain.gain;
      const now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(target, now + Math.max(0.02, seconds));
    } else if (this.music.el) {
      this.music.el.volume = Math.min(1, target);
    }
  }

  get isMusicPlaying() {
    return Boolean(this.music.playing && this.music.el && !this.music.el.paused);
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
