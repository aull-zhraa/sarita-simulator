export class NPCDialogPanelUI {
  constructor(rootElement, callbacks = {}) {
    this.root = rootElement || document.body;
    this.callbacks = callbacks;

    this.pages = [];
    this.pageIndex = 0;
    this.choices = [];
    this.isOpen = false;

    this.overlay = document.createElement('section');
    this.overlay.id = 'sarita-npc-dialog';
    this.overlay.className = 'hidden';

    Object.assign(this.overlay.style, {
      position: 'fixed',
      left: '50%',
      bottom: '28px',
      transform: 'translateX(-50%)',
      width: 'min(720px, 92vw)',
      background: 'rgba(30, 18, 11, 0.95)',
      border: '2px solid rgba(212, 163, 89, 0.68)',
      borderRadius: '12px',
      padding: '18px 22px',
      color: '#f5efe6',
      boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
      zIndex: '42'
    });

    this.overlay.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <div>
          <span id="npc-stage-tag" style="font-size:0.74rem; color:#d4a359; text-transform:uppercase; letter-spacing:0.6px; display:block;"></span>
          <strong id="npc-speaker-name" style="font-size:1.05rem; color:#ffe4b5;"></strong>
        </div>
        <button id="btn-npc-close" class="btn-wood ghost small">Tutup ✕</button>
      </div>
      <p id="npc-dialog-text" style="font-size:0.96rem; line-height:1.55; color:#f2e8d5; margin-bottom:14px; min-height:54px;"></p>
      <div id="npc-choices-area" style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;"></div>
      <div id="npc-nav-bar" style="display:flex; justify-content:space-between; align-items:center;">
        <button id="btn-npc-prev" class="btn-wood secondary small">← Kembali</button>
        <span id="npc-page-indicator" style="font-size:0.78rem; color:#bda993;"></span>
        <button id="btn-npc-next" class="btn-wood primary small">Lanjutkan →</button>
      </div>
    `;

    this.root.appendChild(this.overlay);
    this.stageEl = this.overlay.querySelector('#npc-stage-tag');
    this.speakerEl = this.overlay.querySelector('#npc-speaker-name');
    this.textEl = this.overlay.querySelector('#npc-dialog-text');
    this.choicesEl = this.overlay.querySelector('#npc-choices-area');
    this.navBarEl = this.overlay.querySelector('#npc-nav-bar');
    this.indicatorEl = this.overlay.querySelector('#npc-page-indicator');
    this.prevBtn = this.overlay.querySelector('#btn-npc-prev');
    this.nextBtn = this.overlay.querySelector('#btn-npc-next');
    this.closeBtn = this.overlay.querySelector('#btn-npc-close');

    this.prevBtn.addEventListener('click', () => {
      if (this.pageIndex > 0) {
        this.pageIndex--;
        this.renderPage();
      }
    });

    this.nextBtn.addEventListener('click', () => {
      const current = this.pages[this.pageIndex];
      if (this.pageIndex + 1 < this.pages.length) {
        this.pageIndex++;
        this.renderPage();
      } else {
        const action = current?.actionType || 'close';
        this.close();
        this.callbacks.onDialogAction?.(action);
      }
    });

    this.closeBtn.addEventListener('click', () => {
      this.close();
      this.callbacks.onDialogAction?.('CLOSE');
    });
  }

  open(data) {
    if (!data) return;

    if (Array.isArray(data)) {
      if (data.length === 0) return;
      this.pages = data;
      this.choices = [];
    } else if (typeof data === 'object') {
      this.pages = [
        {
          speaker: data.speaker || 'Ne’ Tominaa — Tetua Adat Toraja',
          stageLabel: data.stageLabel || 'Bimbingan Budaya Toraja',
          text: data.text || '',
          actionType: 'CLOSE'
        }
      ];
      this.choices = Array.isArray(data.choices) ? data.choices : [];
    } else {
      return;
    }

    this.pageIndex = 0;
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
    this.callbacks.onStateChange?.(true);
    this.renderPage();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.overlay.classList.add('hidden');
    this.callbacks.onStateChange?.(false);
  }

  hide() {
    this.close();
  }

  renderPage() {
    const page = this.pages[this.pageIndex];
    this.stageEl.textContent = page.stageLabel || '';
    this.speakerEl.textContent = page.speaker || 'Sesepuh Toraja';
    this.textEl.textContent = page.text || '';

    if (this.choices.length > 0) {
      this.navBarEl.style.display = 'none';
      this.choicesEl.style.display = 'flex';
      this.choicesEl.innerHTML = this.choices
        .map(
          (ch, idx) => `
          <button class="btn-wood ${idx === 0 ? 'primary' : 'secondary'} small npc-choice-btn" data-action="${ch.action || 'CLOSE'}" style="justify-content:flex-start; text-align:left;">
            ▸ ${ch.label}
          </button>
        `
        )
        .join('');

      this.choicesEl.querySelectorAll('.npc-choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const action = btn.getAttribute('data-action');
          this.close();
          if (action && action !== 'CLOSE') {
            this.callbacks.onDialogAction?.(action);
          }
        });
      });
      return;
    }

    this.choicesEl.style.display = 'none';
    this.navBarEl.style.display = 'flex';
    this.indicatorEl.textContent = `${this.pageIndex + 1} / ${this.pages.length}`;
    this.prevBtn.style.visibility = this.pageIndex > 0 ? 'visible' : 'hidden';

    const isLast = this.pageIndex === this.pages.length - 1;
    if (!isLast) {
      this.nextBtn.textContent = 'Lanjutkan →';
    } else if (page.actionType === 'start_practice') {
      this.nextBtn.textContent = 'Mulai Praktik ✔';
    } else if (page.actionType === 'open_crafting') {
      this.nextBtn.textContent = 'Buka Panel Produksi ✔';
    } else {
      this.nextBtn.textContent = 'Selesai ✔';
    }
  }
}

export default NPCDialogPanelUI;
