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
        <span class="step-badge">Permainan Dijeda</span>
        <h2>Pause Menu</h2>
        <p>Kontrol pemain dihentikan sementara. Klik Lanjutkan untuk kembali mengunci kursor mouse dan menjelajah.</p>
        <div class="menu-actions" style="justify-content: center; margin-top: 18px;">
          <button id="btn-pause-resume" class="btn-wood primary">Lanjutkan (Resume)</button>
          <button id="btn-pause-howto" class="btn-wood secondary">How to Play</button>
          <button id="btn-pause-mainmenu" class="btn-wood ghost">Main Menu</button>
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

    this.overlay.querySelector('#btn-pause-mainmenu').addEventListener('click', () => {
      this.callbacks.onMainMenu?.();
    });
  }

  show() {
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