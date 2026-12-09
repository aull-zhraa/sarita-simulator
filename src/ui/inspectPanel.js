/**
 * Overlay HUD Ringan untuk Mode Inspect Object 3D:
 * Tidak menutupi objek 3D yang sedang melayang di depan kamera FPP,
 * menampilkan nama objek, deskripsi edukasi budaya, serta tombol aksi cepat.
 */
export class InspectPanelUI {
  constructor(parentElement = document.body) {
    this.onCloseCallback = null;

    this.container = document.createElement('div');
    this.container.id = 'inspect-hud-overlay';
    this.container.className = 'inspect-hud-overlay hidden';
    this.container.style.cssText = `
      position: fixed;
      inset: 0;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 24px 28px;
      z-index: 45;
    `;

    this.container.innerHTML = `
      <div style="
        align-self: flex-start;
        max-width: 400px;
        background: rgba(24, 15, 10, 0.86);
        border: 1px solid rgba(212, 163, 89, 0.55);
        border-radius: 12px;
        padding: 16px 18px;
        color: #f5efe6;
        box-shadow: 0 12px 32px rgba(0,0,0,0.45);
        pointer-events: auto;
      ">
        <div style="font-size: 0.72rem; letter-spacing: 0.12em; color: #d4a359; font-weight: 700; margin-bottom: 4px;">
          MODE PEMERIKSAAN OBJEK
        </div>
        <h2 id="inspect-obj-name" style="font-size: 1.25rem; margin: 0 0 8px 0; color: #fff8ee;">
          Nama Objek
        </h2>
        <p id="inspect-obj-desc" style="font-size: 0.92rem; line-height: 1.5; color: #e6dccb; margin: 0;">
          Deskripsi objek akan tampil di sini.
        </p>
      </div>

      <div style="
        align-self: center;
        display: flex;
        align-items: center;
        gap: 14px;
        background: rgba(24, 15, 10, 0.88);
        border: 1px solid rgba(212, 163, 89, 0.5);
        border-radius: 999px;
        padding: 10px 20px;
        color: #f5efe6;
        font-size: 0.88rem;
        pointer-events: auto;
      ">
        <span>🖱️ Seret Mouse: Putar 360° • Scroll: Zoom</span>
        <button id="btn-confirm-inspect" class="btn-primary" style="padding: 6px 14px; font-size: 0.84rem;">
          Kembali ke Tangan (F)
        </button>
      </div>
    `;

    parentElement.appendChild(this.container);

    this.nameEl = this.container.querySelector('#inspect-obj-name');
    this.descEl = this.container.querySelector('#inspect-obj-desc');
    this.closeBtn = this.container.querySelector('#btn-confirm-inspect');

    this.closeBtn.addEventListener('click', () => {
      this.onCloseCallback?.();
    });
  }

  open(interactableObj, onClose) {
    this.onCloseCallback = onClose;
    this.nameEl.textContent = interactableObj.name;
    this.descEl.textContent =
      interactableObj.description || 'Objek peralatan dan bahan tradisional Toraja.';
    this.closeBtn.textContent = interactableObj.isHeld
      ? 'Kembalikan ke Tangan (F)'
      : 'Selesai Periksa (F)';
    this.container.classList.remove('hidden');
  }

  close() {
    this.container.classList.add('hidden');
  }

  dispose() {
    this.close();
    this.container.remove();
  }
}