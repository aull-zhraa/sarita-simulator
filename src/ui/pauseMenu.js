export class PauseMenuUI {
  constructor(parentElement = document.body, callbacks = {}) {
    this.callbacks = callbacks;

    this.overlay = document.createElement('section');
    this.overlay.id = 'pause-menu-overlay';
    this.overlay.className = 'overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.overlay.innerHTML = `
      <div class="wood-card ready-card">
        <span class="step-badge">Jeda • Pause</span>
        <h2>Permainan Dijeda</h2>
        <p>Kontrol pemain dihentikan sementara. Klik Lanjutkan untuk kembali mengunci kursor mouse dan menjelajah.</p>
        <div class="menu-actions" style="justify-content: center; margin-top: 18px;">
          <button id="btn-pause-resume" class="btn-wood primary">▶ Lanjutkan (Resume)</button>
          <button id="btn-pause-howto" class="btn-wood secondary">📖 Cara Bermain</button>
          <label class="menu-volume pause-volume">
            <span>🎵 Volume Musik</span>
            <input class="sarita-music-volume" type="range" min="0" max="100" step="1" value="55" aria-label="Volume musik" />
            <output class="sarita-music-volume-value">55%</output>
          </label>
          <button id="btn-pause-mainmenu" class="btn-wood ghost">⌂ Menu Utama</button>
        </div>
      </div>
    `;

    parentElement.appendChild(this.overlay);

    this.overlay.querySelector('#btn-pause-resume').addEventListener('click', () => {
      this.callbacks.onResume?.();
    });

    this.overlay.querySelector('#btn-pause-howto').addEventListener('click', () => {
      this.callbacks.onHowToPlay?.();
    });

    const vol = this.overlay.querySelector('.sarita-music-volume');
    const out = this.overlay.querySelector('.sarita-music-volume-value');
    vol.addEventListener('input', () => {
      out.textContent = `${vol.value}%`;
      this.callbacks.onMusicVolume?.(Number(vol.value) / 100, vol);
    });
    this.volumeInput = vol;
    this.volumeOutput = out;

    this.overlay.querySelector('#btn-pause-mainmenu').addEventListener('click', () => {
      this.callbacks.onMainMenu?.();
    });
  }

  show() {
    const v = this.callbacks.getMusicVolume?.();
    if (v != null && this.volumeInput) {
      this.volumeInput.value = String(Math.round(v * 100));
      this.volumeOutput.textContent = `${this.volumeInput.value}%`;
    }
    this.overlay.classList.remove('hidden');
  }

  hide() {
    this.overlay.classList.add('hidden');
  }

  get isVisible() {
    return !this.overlay.classList.contains('hidden');
  }

  dispose() {
    this.overlay.remove();
  }
}