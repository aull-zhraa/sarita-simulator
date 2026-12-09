export class PreparationPanelUI {
  constructor(rootElement) {
    this.root = rootElement || document.body;

    this.panel = document.createElement('aside');
    this.panel.id = 'sarita-preparation-panel';
    this.panel.className = 'wood-card hidden';

    Object.assign(this.panel.style, {
      position: 'fixed',
      top: '18px',
      right: '18px',
      width: '340px',
      maxHeight: 'calc(100vh - 36px)',
      overflowY: 'auto',
      padding: '16px 18px',
      zIndex: '20',
      pointerEvents: 'auto'
    });

    this.root.appendChild(this.panel);
  }

  render(summary) {
    if (!summary || typeof summary !== 'object') {
      this.panel.innerHTML = '';
      return;
    }

    const steps = Array.isArray(summary.steps)
      ? summary.steps
      : Array.isArray(summary.tasks)
        ? summary.tasks
        : [];
    const percentage = typeof summary.percentage === 'number' ? summary.percentage : 0;

    let activeAssigned = false;
    const stepsHTML = steps
      .map((step) => {
        const isDone = Boolean(step.done || step.completed);
        let statusLabel = 'Status: Belum dikerjakan';
        let statusColor = '#a89682';
        let icon = '○';
        let titleColor = '#dfd2be';

        if (isDone) {
          statusLabel = 'Status: Selesai';
          statusColor = '#81c784';
          icon = '✓';
          titleColor = '#c8e6c9';
        } else if (!activeAssigned) {
          activeAssigned = true;
          statusLabel = 'Status: Sedang dikerjakan';
          statusColor = '#ffd166';
          icon = '◐';
          titleColor = '#ffe6b8';
        }

        return `
          <div style="margin-bottom: 11px; padding-bottom: 9px; border-bottom: 1px solid rgba(212,163,89,0.16);">
            <div style="font-size: 0.84rem; font-weight: 700; color: ${titleColor}; margin-bottom: 3px;">
              ${icon} ${step.title || step.label || ''}
            </div>
            <div style="font-size: 0.76rem; color: #cbbba6; line-height: 1.4; margin-bottom: 3px;">
              ${step.detail || step.description || ''}
            </div>
            <div style="font-size: 0.72rem; color: ${statusColor};">
              ${statusLabel}
            </div>
          </div>
        `;
      })
      .join('');

    const completionFooter = summary.isCompleted
      ? `
        <div style="margin-top: 8px; padding: 10px; border-radius: 8px; background: rgba(76, 175, 80, 0.16); border: 1px solid rgba(129, 199, 132, 0.45);">
          <div style="font-size: 0.82rem; font-weight: 700; color: #a5d6a7; margin-bottom: 4px;">
            ✓ Tahap Persiapan Bahan Selesai!
          </div>
          <div style="font-size: 0.75rem; color: #e8f5e9; line-height: 1.4;">
            Seluruh bahan telah siap. Dekati meja persiapan dan tekan <strong>E</strong> untuk membuka Meja Motif & Pewarnaan.
          </div>
        </div>
      `
      : '';

    this.panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span style="font-size:0.75rem; font-weight:700; letter-spacing:0.6px; color:#d4a359; text-transform:uppercase;">
          PERSIAPAN BAHAN
        </span>
        <span style="font-size:0.84rem; font-weight:700; color:#ffd166;">
          ${percentage}%
        </span>
      </div>
      <div style="width:100%; height:6px; background:rgba(255,255,255,0.1); border-radius:999px; overflow:hidden; margin-bottom:14px;">
        <div style="width:${percentage}%; height:100%; background:linear-gradient(90deg, #b83b2b, #e6b86a); transition:width 0.25s ease;"></div>
      </div>
      <div>${stepsHTML}</div>
      ${completionFooter}
    `;
  }

  show() {
    this.panel.classList.remove('hidden');
  }

  hide() {
    this.panel.classList.add('hidden');
  }

  dispose() {
    this.panel.remove();
  }
}

export default PreparationPanelUI;