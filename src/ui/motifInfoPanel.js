import './motifInfoPanel.css';

export class MotifInfoPanelUI {
  constructor(parentElement = document.body, callbacks = {}) {
    this.parentElement = parentElement;
    this.callbacks = callbacks;
    this.isOpen = false;
    this.activeMotif = null;
    this.openedAt = 0;

    this.overlay = document.createElement('div');
    this.overlay.id = 'motif-info-overlay';
    this.overlay.className = 'motif-info-overlay hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-labelledby', 'motif-panel-title');

    this.overlay.innerHTML = `
      <div class="motif-info-modal">
        <div class="motif-toraja-border"></div>

        <header class="motif-info-header">
          <span class="motif-info-header-badge">
            <span>◆</span>
            <span id="motif-panel-index">RAGAM HIAS KAIN SARITA TORAJA</span>
          </span>
          <button type="button" id="btn-close-motif-panel" class="motif-info-close-btn">
            <span>✕ Tutup (E)</span>
          </button>
        </header>

        <div class="motif-info-body">
          <!-- BAGIAN KIRI: GAMBAR MOTIF UKURAN BESAR -->
          <div class="motif-visual-column">
            <div class="motif-artwork-frame" id="motif-artwork-frame">
              <img
                id="motif-artwork-img"
                class="motif-artwork-img"
                src=""
                alt="Gambar Motif Kain Sarita"
              />
              <div id="motif-artwork-fallback" class="motif-artwork-fallback hidden"></div>
            </div>
            <div class="motif-visual-caption">
              <div id="motif-caption-title" class="motif-visual-caption-title">Nama Motif</div>
              <div id="motif-caption-sub" class="motif-visual-caption-sub">Koleksi Ragam Hias Sarita</div>
            </div>
          </div>

          <!-- BAGIAN KANAN: INFORMASI LENGKAP MOTIF -->
          <div class="motif-detail-column">
            <span id="motif-category-pill" class="motif-category-pill">Kategori</span>
            <h2 id="motif-panel-title" class="motif-detail-title">Nama Motif</h2>

            <div class="motif-detail-block">
              <h4>Bentuk Visual</h4>
              <p id="motif-visual-desc"></p>
            </div>

            <div class="motif-detail-block">
              <h4>Informasi Budaya</h4>
              <p id="motif-cultural-meaning"></p>
            </div>

            <div id="motif-verification-note" class="motif-verification-note"></div>
          </div>
        </div>

        <footer class="motif-info-footer">
          <span>Tekan <strong>E</strong> untuk menutup & melanjutkan eksplorasi.</span>
          <button type="button" id="btn-finish-motif-read" class="btn-wood primary small">
            Selesai Membaca (E)
          </button>
        </footer>

        <div class="motif-toraja-border bottom"></div>
      </div>
    `;

    this.parentElement.appendChild(this.overlay);

    this.indexEl = this.overlay.querySelector('#motif-panel-index');
    this.imgEl = this.overlay.querySelector('#motif-artwork-img');
    this.fallbackEl = this.overlay.querySelector('#motif-artwork-fallback');
    this.captionTitleEl = this.overlay.querySelector('#motif-caption-title');
    this.captionSubEl = this.overlay.querySelector('#motif-caption-sub');
    this.categoryEl = this.overlay.querySelector('#motif-category-pill');
    this.titleEl = this.overlay.querySelector('#motif-panel-title');
    this.visualDescEl = this.overlay.querySelector('#motif-visual-desc');
    this.culturalMeaningEl = this.overlay.querySelector('#motif-cultural-meaning');
    this.verifyNoteEl = this.overlay.querySelector('#motif-verification-note');

    this.handleCloseClick = () => this.close();
    this.handleBackdropClick = (e) => {
      if (e.target === this.overlay) this.close();
    };
    this.handleImageError = () => {
      this.imgEl.classList.add('hidden');
      this.fallbackEl.textContent = `Gambar motif "${this.activeMotif?.name || ''}" belum tersedia pada path aset.`;
      this.fallbackEl.classList.remove('hidden');
    };

    this.overlay.querySelector('#btn-close-motif-panel')?.addEventListener('click', this.handleCloseClick);
    this.overlay.querySelector('#btn-finish-motif-read')?.addEventListener('click', this.handleCloseClick);
    this.overlay.addEventListener('click', this.handleBackdropClick);
    this.imgEl.addEventListener('error', this.handleImageError);
  }

  resolveAssetUrl(relativePath) {
    const base = (import.meta.env && import.meta.env.BASE_URL) || './';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    const cleanRel = String(relativePath || '').replace(/^\/+/, '');
    return `${cleanBase}${cleanRel}`;
  }

  open(motifData, indexNumber = null, options = {}) {
    if (!motifData) return;
    this.activeMotif = motifData;
    this.encyclopediaMode = Boolean(options.encyclopedia);
    this.navOptions = options;
    if (!this.navEl) {
      this.navEl = document.createElement('div');
      this.navEl.className = 'motif-encyclopedia-nav';
      this.navEl.innerHTML = '<button type="button" class="btn-wood small" data-nav="prev">◀ Sebelumnya</button><span class="motif-enc-pos"></span><button type="button" class="btn-wood small" data-nav="next">Berikutnya ▶</button>';
      this.navEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-nav]');
        if (!b) return;
        if (b.dataset.nav === 'prev') this.navOptions?.onPrev?.();
        else this.navOptions?.onNext?.();
      });
      this.overlay.querySelector('.motif-info-footer')?.prepend(this.navEl);
    }
    this.navEl.classList.toggle('hidden', !this.encyclopediaMode);
    if (this.encyclopediaMode) this.navEl.querySelector('.motif-enc-pos').textContent = `${options.position} / ${options.total}`;
    const wasOpen = this.isOpen;
    this.isOpen = true;
    this.openedAt = performance.now();

    const orderLabel = this.encyclopediaMode
      ? `ENSIKLOPEDIA MOTIF ${options.position} / ${options.total} • KAIN SARITA`
      : indexNumber
        ? `DISPLAY MOTIF ${indexNumber} / 5 • KAIN SARITA`
        : 'RAGAM HIAS KAIN SARITA TORAJA';
    this.indexEl.textContent = orderLabel;
    this.titleEl.textContent = motifData.name;
    this.captionTitleEl.textContent = motifData.name;
    this.captionSubEl.textContent = motifData.category;
    this.categoryEl.textContent = motifData.category;
    this.visualDescEl.textContent = motifData.visualDescription;
    this.culturalMeaningEl.textContent = motifData.culturalMeaning;

    this.verifyNoteEl.className = 'motif-verification-note verified';
    const references = Array.isArray(motifData.references) ? motifData.references : [];
    this.verifyNoteEl.textContent = references.length
      ? `Referensi: ${references.join('; ')}`
      : 'Catatan sumber: uraian mengikuti dokumen motif.docx; penulis dan tahun rujukan tidak dicantumkan pada bagian Pa’barre Allo.';

    this.fallbackEl.classList.add('hidden');
    this.imgEl.classList.remove('hidden');
    this.imgEl.alt = `Motif ${motifData.name}`;
    this.imgEl.src = this.resolveAssetUrl(motifData.texturePath);

    this.overlay.classList.remove('hidden');
    this.overlay.querySelector('.motif-detail-column')?.scrollTo?.(0, 0);
    if (!wasOpen) this.callbacks.onStateChange?.(true, motifData);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.activeMotif = null;
    this.overlay.classList.add('hidden');
    this.callbacks.onStateChange?.(false, null);
  }

  hide() {
    this.close();
  }

  dispose() {
    this.overlay.querySelector('#btn-close-motif-panel')?.removeEventListener('click', this.handleCloseClick);
    this.overlay.querySelector('#btn-finish-motif-read')?.removeEventListener('click', this.handleCloseClick);
    this.overlay.removeEventListener('click', this.handleBackdropClick);
    this.imgEl.removeEventListener('error', this.handleImageError);
    this.overlay.remove();
  }
}

export default MotifInfoPanelUI;