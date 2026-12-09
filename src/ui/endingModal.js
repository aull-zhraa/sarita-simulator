export class EndingModalUI {
  constructor(rootElement, callbacks = {}) {
    this.root = rootElement || document.body;
    this.callbacks = callbacks;

    this.overlay = document.createElement('section');
    this.overlay.id = 'sarita-ending-modal';
    this.overlay.className = 'overlay hidden';

    Object.assign(this.overlay.style, {
      position: 'fixed',
      inset: '0',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(16, 10, 6, 0.88)',
      zIndex: '50',
      padding: '20px'
    });

    this.overlay.innerHTML = `
      <div class="wood-card" style="max-width:640px; width:100%; padding:26px 30px; text-align:center;">
        <span class="step-badge">Ringkasan Pembelajaran Simulasi</span>
        <h2 style="margin:8px 0 6px; color:#ffe6b8;">Pencapaian Edukasi Kain Sarita Toraja</h2>
        <p style="font-size:0.9rem; color:#dfd2be; margin-bottom:14px;">
          Berikut adalah status pencapaian pembelajaran budaya Toraja, evaluasi pemahaman, penyiapan bahan, penyusunan ragam hias, pewarnaan, hingga pameran karya di Rumah Tongkonan.
        </p>
        <div id="ending-artwork-preview" style="margin:0 auto 14px; width:140px; height:210px; border:3px solid #d4a359; border-radius:8px; overflow:hidden; background:#23140b; display:none;"></div>
        <div id="ending-summary-details" style="text-align:left; background:rgba(255,255,255,0.05); padding:14px 18px; border-radius:8px; font-size:0.88rem; line-height:1.65; margin-bottom:16px;"></div>
        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
          <button id="btn-ending-continue-explore" class="btn-wood secondary">Lanjutkan Eksplorasi</button>
          <button id="btn-ending-new-game" class="btn-wood primary">Mulai Simulasi Baru</button>
        </div>
      </div>
    `;

    this.root.appendChild(this.overlay);
    this.previewEl = this.overlay.querySelector('#ending-artwork-preview');
    this.detailsEl = this.overlay.querySelector('#ending-summary-details');

    this.overlay.querySelector('#btn-ending-continue-explore').addEventListener('click', () => {
      this.hide();
      this.callbacks.onContinueExplore?.();
    });

    this.overlay.querySelector('#btn-ending-new-game').addEventListener('click', () => {
      this.hide();
      this.callbacks.onStartNewGame?.();
    });
  }

  show(data = {}) {
    const motifName = data.motifName || data.selectedMotifId || "Pa'tedong";
    const quizStatus = data.quizCompleted
      ? `Selesai (${data.quizScore ?? '-'} / ${data.quizTotal ?? 10} soal benar)`
      : 'Belum dikerjakan (Kunjungi Ruang Materi & Kuis di sebelah kanan)';
    const prepStatus = data.preparationDone
      ? 'Selesai (100% bahan siap)'
      : 'Dalam proses (Kunjungi Ruang Produksi Kain Sarita di sebelah kiri)';
    const galleryStatus =
      data.clothDisplayed || data.clothDisplayedInGallery
        ? 'Terpajang resmi di Galeri Rumah Tongkonan ✓'
        : 'Belum dipajang di Galeri Rumah Tongkonan';

    if (data.artworkCanvasDataUrl) {
      this.previewEl.style.display = 'block';
      this.previewEl.innerHTML = `<img src="${data.artworkCanvasDataUrl}" alt="Kain Sarita Karyamu" style="width:100%; height:100%; object-fit:cover;" />`;
    } else {
      this.previewEl.style.display = 'none';
      this.previewEl.innerHTML = '';
    }

    this.detailsEl.innerHTML = `
      <div><strong>Motif Pilihan:</strong> ${motifName}</div>
      <div><strong>Kuis Pemahaman Budaya:</strong> ${quizStatus}</div>
      <div><strong>Persiapan & Penenunan:</strong> ${prepStatus}</div>
      <div><strong>Status Pameran Tongkonan:</strong> ${galleryStatus}</div>
    `;

    this.overlay.classList.remove('hidden');
    this.overlay.style.display = 'flex';
    this.callbacks.onStateChange?.(true);
  }

  hide() {
    this.overlay.classList.add('hidden');
    this.overlay.style.display = 'none';
    this.callbacks.onStateChange?.(false);
  }
}

export default EndingModalUI;
