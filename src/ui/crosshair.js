export class CrosshairUI {
  constructor(rootElement) {
    this.root = rootElement || document.body;
    this.el = document.createElement('div');
    this.el.id = 'sarita-crosshair';
    this.el.className = 'hidden';

    Object.assign(this.el.style, {
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: '16px',
      height: '16px',
      borderRadius: '50%',
      border: '2px solid rgba(255, 248, 232, 0.95)',
      background: 'rgba(255, 248, 232, 0.22)',
      boxShadow: '0 0 8px rgba(0, 0, 0, 0.9)',
      pointerEvents: 'none',
      zIndex: '25',
      transition: 'transform 0.14s ease, border-color 0.14s ease, background 0.14s ease, box-shadow 0.14s ease'
    });

    this.dot = document.createElement('div');
    Object.assign(this.dot.style, {
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: '4px',
      height: '4px',
      borderRadius: '50%',
      background: '#ffffff'
    });

    this.el.appendChild(this.dot);
    this.root.appendChild(this.el);
  }

  setTargeted(isTargeted) {
    if (isTargeted) {
      this.el.style.transform = 'translate(-50%, -50%) scale(1.45)';
      this.el.style.borderColor = '#ffd166';
      this.el.style.background = 'rgba(255, 209, 102, 0.35)';
      this.el.style.boxShadow = '0 0 12px rgba(255, 196, 61, 0.95)';
      this.dot.style.background = '#ffd166';
    } else {
      this.el.style.transform = 'translate(-50%, -50%) scale(1)';
      this.el.style.borderColor = 'rgba(255, 248, 232, 0.95)';
      this.el.style.background = 'rgba(255, 248, 232, 0.22)';
      this.el.style.boxShadow = '0 0 8px rgba(0, 0, 0, 0.9)';
      this.dot.style.background = '#ffffff';
    }
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  dispose() {
    this.el.remove();
  }
}

export default CrosshairUI;