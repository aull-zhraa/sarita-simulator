export class InventoryPanelUI {
  constructor(rootElement) {
    this.root = rootElement || document.body;

    this.panel = document.createElement('aside');
    this.panel.id = 'sarita-inventory-panel';
    this.panel.className = 'wood-card hidden';

    Object.assign(this.panel.style, {
      position: 'fixed',
      left: '20px',
      bottom: '64px',
      width: '310px',
      padding: '14px 16px',
      zIndex: '20',
      pointerEvents: 'none'
    });

    this.root.appendChild(this.panel);
  }

  render(items) {
    const list = Array.isArray(items) ? items : [];
    const requiredItems = list.filter((it) => it && it.requiredOnTable);
    const readyCount = requiredItems.filter((it) => it.status === 'Siap digunakan').length;

    const rowsHTML = list
      .map((item) => {
        const status = item?.status || 'Belum diambil';
        let badgeBg = 'rgba(255, 255, 255, 0.08)';
        let badgeColor = '#bda993';

        if (status === 'Diambil') {
          badgeBg = 'rgba(255, 193, 7, 0.2)';
          badgeColor = '#ffd166';
        } else if (status === 'Siap digunakan' || status === 'Terkumpul') {
          badgeBg = 'rgba(76, 175, 80, 0.22)';
          badgeColor = '#a5d6a7';
        }

        return `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid rgba(212,163,89,0.14);">
            <span style="font-size:0.8rem; color:#f2e8d9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${item?.shortName || item?.name || ''}
            </span>
            <span style="font-size:0.7rem; font-weight:600; padding:2px 8px; border-radius:999px; background:${badgeBg}; color:${badgeColor}; flex-shrink:0;">
              ${status}
            </span>
          </div>
        `;
      })
      .join('');

    this.panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span style="font-size:0.76rem; font-weight:700; letter-spacing:0.6px; color:#d4a359; text-transform:uppercase;">
          INVENTARIS BAHAN
        </span>
        <span style="font-size:0.75rem; color:#dfd2be;">
          ${readyCount}/${requiredItems.length || 4} Terpasang
        </span>
      </div>
      <div>${rowsHTML}</div>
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

export default InventoryPanelUI;