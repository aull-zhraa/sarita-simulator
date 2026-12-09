import { SARITA_PALETTE, COLOR_ZONES } from '../crafting/coloringSystem.js';

export class MotifColorPanelUI {
  constructor(rootElement, motifSystem, coloringSystem, finishingSystem, callbacks = {}) {
    this.root = rootElement || document.body;
    this.motifSystem = motifSystem;
    this.coloringSystem = coloringSystem;
    this.finishingSystem = finishingSystem;
    this.callbacks = callbacks;
    this.isOpen = false;

    this.overlay = document.createElement('div');
    this.overlay.id = 'sarita-motif-color-overlay';
    this.overlay.className = 'overlay hidden';
    Object.assign(this.overlay.style, {
      display: 'none',
      zIndex: '45'
    });

    this.card = document.createElement('div');
    this.card.className = 'wood-card';
    Object.assign(this.card.style, {
      width: 'min(960px, 95vw)',
      maxHeight: '92vh',
      overflowY: 'auto',
      padding: '22px 26px'
    });

    this.overlay.appendChild(this.card);
    this.root.appendChild(this.overlay);
    this.hide();
  }

  open() {
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
    this.overlay.style.display = 'flex';
    this.callbacks.onStateChange?.(true);
    this.render();
  }

  close() {
    const wasOpen = this.isOpen;
    this.isOpen = false;
    this.overlay.classList.add('hidden');
    this.overlay.style.display = 'none';
    if (wasOpen) {
      this.callbacks.onStateChange?.(false);
    }
  }

  hide() {
    this.close();
  }

  render() {
    const motifs = this.motifSystem?.getAllMotifs?.() || [];
    const selectedMotif = this.motifSystem?.getSelectedMotif?.() || motifs[0];
    const repeatCount = this.motifSystem?.repeatCount || 4;
    const patternScale = this.motifSystem?.patternScale || 1.0;
    const zoneColors = this.coloringSystem?.getZoneColors?.() || {
      base: '#f3ead8',
      primary_motif: '#9e2a22',
      accent_motif: '#d49a35',
      border: '#1e1815'
    };

    const motifButtons = motifs
      .map((m) => {
        const active = selectedMotif && m.id === selectedMotif.id;
        return `
          <button
            class="btn-wood motif-select-btn"
            data-motif-id="${m.id}"
            style="text-align:left; padding:10px 12px; border-color:${active ? '#ffd166' : 'rgba(212,163,89,0.28)'}; background:${active ? 'rgba(143,36,36,0.52)' : 'rgba(255,255,255,0.04)'}; flex-direction:column; align-items:flex-start; gap:2px;"
          >
            <div style="font-size:0.88rem; font-weight:700; color:${active ? '#ffd166' : '#ffe6b8'};">${m.name}</div>
            <div style="font-size:0.74rem; color:#cbbba6;">${m.category || ''}</div>
          </button>
        `;
      })
      .join('');

    const zoneControls = COLOR_ZONES.map((zone) => {
      const currentHex = zoneColors[zone.id] || zone.defaultHex;
      const swatches = SARITA_PALETTE.map((c) => {
        const isSelected = currentHex.toLowerCase() === c.hex.toLowerCase();
        return `
          <button
            class="color-swatch-btn"
            data-zone="${zone.id}"
            data-hex="${c.hex}"
            title="${c.name}"
            style="width:28px; height:28px; border-radius:50%; background:${c.hex}; border:${isSelected ? '3px solid #ffd166' : '2px solid rgba(255,255,255,0.35)'}; cursor:pointer;"
          ></button>
        `;
      }).join('');

      return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; background:rgba(255,255,255,0.04); border-radius:8px; margin-bottom:8px;">
          <span style="font-size:0.82rem; color:#efe6d8;">${zone.name}</span>
          <div style="display:flex; gap:8px;">${swatches}</div>
        </div>
      `;
    }).join('');

    this.card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <span style="display:inline-block; padding:4px 12px; border-radius:999px; background:rgba(143,36,36,0.35); border:1px solid rgba(212,163,89,0.45); font-size:0.75rem; font-weight:700; color:#ffd166;">
          MEJA KERJA KAIN SARITA • MOTIF, PEWARNAAN & FINISHING
        </span>
        <button id="btn-close-craft-panel" class="btn-wood ghost" style="padding:6px 14px; font-size:0.82rem;">
          ✕ Tutup
        </button>
      </div>

      <div style="display:grid; grid-template-columns:1.2fr 0.8fr; gap:18px; align-items:start;">
        <div>
          <h3 style="font-size:0.96rem; color:#ffe6b8; margin-bottom:8px;">1. Pilih Motif Tradisional Toraja</h3>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:8px; margin-bottom:12px;">
            ${motifButtons}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; background:rgba(255,255,255,0.04); padding:10px 12px; border-radius:8px;">
            <label style="font-size:0.8rem; color:#efe6d8; display:flex; flex-direction:column; gap:4px;">
              <span>Pengulangan Motif: <strong>${repeatCount}x</strong></span>
              <input id="input-motif-repeat" type="range" min="2" max="6" step="1" value="${repeatCount}" />
            </label>
            <label style="font-size:0.8rem; color:#efe6d8; display:flex; flex-direction:column; gap:4px;">
              <span>Skala Ornamen: <strong>${Math.round(patternScale * 100)}%</strong></span>
              <input id="input-motif-scale" type="range" min="0.8" max="1.25" step="0.05" value="${patternScale}" />
            </label>
          </div>

          <h3 style="font-size:0.96rem; color:#ffe6b8; margin-bottom:8px;">2. Pewarnaan Alami Setiap Bagian Kain</h3>
          <div>${zoneControls}</div>
        </div>

        <div style="background:rgba(20,12,7,0.6); border:1px solid rgba(212,163,89,0.28); border-radius:12px; padding:14px; text-align:center;">
          <div style="font-size:0.8rem; font-weight:700; color:#d4a359; margin-bottom:8px;">PRATINJAU KAIN SARITA</div>
          <canvas id="sarita-preview-canvas" width="210" height="340" style="border-radius:8px; border:1px solid rgba(212,163,89,0.35); background:#f3ead8;"></canvas>
          <div style="font-size:0.85rem; color:#ffe6b8; font-weight:700; margin-top:8px;">
            ${selectedMotif?.name || "Pa'tedong"}
          </div>
          <div style="font-size:0.75rem; color:#cbbba6; margin-top:4px; line-height:1.4;">
            ${selectedMotif?.culturalMeaning || ''}
          </div>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:16px; padding-top:12px; border-top:1px solid rgba(212,163,89,0.22);">
        <button id="btn-reset-craft-colors" class="btn-wood ghost small">Reset Warna Tradisional</button>
        <div style="display:flex; gap:10px;">
          <button id="btn-cancel-craft" class="btn-wood ghost">Batal</button>
          <button id="btn-finish-sarita-cloth" class="btn-wood primary">Selesaikan & Finishing Kain Sarita ✓</button>
        </div>
      </div>
    `;

    this.drawPreviewCanvas(selectedMotif, zoneColors, repeatCount, patternScale);

    this.card.querySelector('#btn-close-craft-panel')?.addEventListener('click', () => this.close());
    this.card.querySelector('#btn-cancel-craft')?.addEventListener('click', () => this.close());

    this.card.querySelector('#btn-reset-craft-colors')?.addEventListener('click', () => {
      this.coloringSystem?.reset();
      this.callbacks.onBrushStroke?.();
      this.render();
    });

    this.card.querySelector('#input-motif-repeat')?.addEventListener('input', (e) => {
      this.motifSystem?.setRepeatCount(e.target.value);
      this.render();
    });

    this.card.querySelector('#input-motif-scale')?.addEventListener('input', (e) => {
      this.motifSystem?.setPatternScale(e.target.value);
      this.render();
    });

    this.card.querySelectorAll('.motif-select-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-motif-id');
        this.motifSystem?.selectMotif(id);
        this.callbacks.onBrushStroke?.();
        this.render();
      });
    });

    this.card.querySelectorAll('.color-swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zone = btn.getAttribute('data-zone');
        const hex = btn.getAttribute('data-hex');
        this.coloringSystem?.setZoneColor(zone, hex);
        this.callbacks.onBrushStroke?.();
        this.render();
      });
    });

    this.card.querySelector('#btn-finish-sarita-cloth')?.addEventListener('click', () => {
      this.motifSystem?.applyPattern();
      this.coloringSystem?.applyDye();
      const result = {
        motif: this.motifSystem?.getSelectedMotif(),
        repeatCount: this.motifSystem?.repeatCount || 4,
        patternScale: this.motifSystem?.patternScale || 1.0,
        color: {
          hex: zoneColors.primary_motif || '#9e2a22',
          zones: zoneColors
        }
      };
      this.close();
      this.callbacks.onCraftCompleted?.(result);
    });
  }

  drawPreviewCanvas(motif, zoneColors, repeatCount = 4, patternScale = 1.0) {
    const canvas = this.card.querySelector('#sarita-preview-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    const previewData = this.finishingSystem?.createSaritaClothTexture(
      {
        motif,
        repeatCount,
        patternScale,
        color: { hex: zoneColors.primary_motif, zones: zoneColors }
      },
      w,
      h
    );

    if (previewData?.texture?.image) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(previewData.texture.image, 0, 0, w, h);
      previewData.texture.dispose();
    }
  }
}

export default MotifColorPanelUI;
