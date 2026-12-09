export class InteractionPromptUI {
  constructor(rootElement) {
    this.root = rootElement || document.body;
    this.noticeTimer = null;

    // 1. Prompt Interaksi di Tengah Layar (tepat di bawah crosshair)
    this.promptBox = document.createElement('div');
    this.promptBox.id = 'sarita-center-prompt';
    this.promptBox.className = 'hidden';
    Object.assign(this.promptBox.style, {
      position: 'fixed',
      top: 'calc(50% + 22px)',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(26, 15, 9, 0.92)',
      border: '1px solid rgba(230, 184, 106, 0.65)',
      borderRadius: '8px',
      padding: '7px 14px',
      color: '#fff6e8',
      textAlign: 'center',
      maxWidth: '440px',
      boxShadow: '0 6px 18px rgba(0, 0, 0, 0.55)',
      pointerEvents: 'none',
      zIndex: '24'
    });

    this.titleEl = document.createElement('div');
    Object.assign(this.titleEl.style, {
      fontWeight: '700',
      fontSize: '0.86rem',
      color: '#ffd166',
      marginBottom: '2px'
    });

    this.actionEl = document.createElement('div');
    Object.assign(this.actionEl.style, {
      fontSize: '0.8rem',
      color: '#f5efe6'
    });

    this.promptBox.append(this.titleEl, this.actionEl);
    this.root.appendChild(this.promptBox);

    // V1.15: chip petunjuk tombol di samping crosshair (dipakai saat simulasi produksi)
    this.keyChip = document.createElement('div');
    this.keyChip.id = 'sarita-key-chip';
    this.keyChip.className = 'hidden';
    this.keyChip.innerHTML = '<kbd></kbd><span></span>';
    this.root.appendChild(this.keyChip);
    this._chipKey = this.keyChip.querySelector('kbd');
    this._chipText = this.keyChip.querySelector('span');

    // 2. Status Objek di Tangan (Kiri Bawah)
    this.heldBox = document.createElement('div');
    this.heldBox.id = 'sarita-held-indicator';
    this.heldBox.className = 'hidden';
    Object.assign(this.heldBox.style, {
      position: 'fixed',
      left: '20px',
      bottom: '20px',
      background: 'rgba(34, 21, 13, 0.92)',
      border: '1px solid rgba(212, 163, 89, 0.5)',
      borderRadius: '8px',
      padding: '8px 14px',
      fontSize: '0.82rem',
      color: '#f5efe6',
      pointerEvents: 'none',
      zIndex: '20'
    });
    this.heldBox.innerHTML = `<span style="color:#bda993;">Tangan Kosong</span> <span style="color:#9e8c78; font-size:0.75rem;">(Arahkan titik tengah ke objek)</span>`;
    this.root.appendChild(this.heldBox);

    // 3. Notifikasi Aktivitas (Atas Tengah)
    this.noticeBox = document.createElement('div');
    this.noticeBox.id = 'sarita-env-notice';
    this.noticeBox.className = 'hidden';
    Object.assign(this.noticeBox.style, {
      position: 'fixed',
      top: '18px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(38, 22, 12, 0.95)',
      border: '1px solid #e6b86a',
      borderRadius: '9px',
      padding: '9px 18px',
      fontSize: '0.85rem',
      color: '#fff4de',
      boxShadow: '0 8px 22px rgba(0,0,0,0.5)',
      pointerEvents: 'none',
      zIndex: '26',
      maxWidth: 'min(620px, 90vw)',
      textAlign: 'center'
    });
    this.root.appendChild(this.noticeBox);
  }

  setPrompt(title, actionText) {
    if (!title && !actionText) {
      this.promptBox.classList.add('hidden');
      return;
    }
    this.titleEl.textContent = title || '';
    this.actionEl.textContent = actionText || '';
    this.promptBox.classList.remove('hidden');
  }

  setHeldObject(heldObj, hint = '(F: Periksa • R: Kembalikan)') {
    if (heldObj && heldObj.name) {
      this.heldBox.innerHTML = `<span style="color:#d4a359;">Dipegang:</span> <strong>${heldObj.name}</strong> <span style="color:#cbbba6; font-size:0.75rem;">${hint}</span>`;
    } else {
      this.heldBox.innerHTML = `<span style="color:#bda993;">Tangan Kosong</span> <span style="color:#9e8c78; font-size:0.75rem;">(Arahkan titik tengah ke objek)</span>`;
    }
  }

  setPointerLocked(isLocked) {
    if (!isLocked) {
      this.setPrompt('Kursor Belum Terkunci', 'Klik layar permainan untuk mengarahkan pandangan');
    }
  }

  /** state: 'action' (dapat dilakukan) · 'hint' (arahan) · 'wrong' (objek salah) · 'wait' */
  setKeyPrompt(key, text, state = 'action') {
    if (!text) {
      this.hideKeyPrompt();
      return;
    }
    const sig = `${key}|${text}|${state}`;
    if (sig === this._chipSig) return;
    this._chipSig = sig;
    this._chipKey.textContent = key || '';
    this._chipKey.style.display = key ? '' : 'none';
    this._chipText.textContent = text;
    this.keyChip.className = `chip-${state}`;
  }

  hideKeyPrompt() {
    if (this._chipSig === null) return;
    this._chipSig = null;
    this.keyChip.className = 'hidden';
  }

  showEnvironmentMessage(message, durationMs = 4500) {
    if (!message) return;
    this.noticeBox.textContent = message;
    this.noticeBox.classList.remove('hidden');
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => {
      this.noticeBox.classList.add('hidden');
    }, durationMs);
  }

  showHUD() {
    this.heldBox.classList.remove('hidden');
  }

  hideHUD() {
    this.promptBox.classList.add('hidden');
    this.heldBox.classList.add('hidden');
    this.noticeBox.classList.add('hidden');
  }

  dispose() {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.promptBox.remove();
    this.heldBox.remove();
    this.noticeBox.remove();
  }
}

export default InteractionPromptUI;
