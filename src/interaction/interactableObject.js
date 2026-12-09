export class InteractableObject {
  constructor(config = {}) {
    this.id = config.id || `interactable-${Math.random().toString(36).slice(2, 8)}`;
    this.name = config.name || 'Objek';
    this.interactionType = config.interactionType || 'inspect_only';
    this._description = config.description || '';
    this.canPickUp = Boolean(config.canPickUp);
    this.canInspect = Boolean(config.canInspect);
    this.interactionDistance = config.interactionDistance || 4.5;
    this.mesh = config.mesh || null;
    this.promptText = config.promptText || null;
    this.onInteract = config.onInteract || null;

    this.originalParent = this.mesh?.parent || null;
    this.originalPosition = this.mesh ? this.mesh.position.clone() : null;
    this.originalRotation = this.mesh ? this.mesh.rotation.clone() : null;
    this.originalScale = this.mesh ? this.mesh.scale.clone() : null;
  }

  get description() {
    if (typeof this._description === 'function') {
      return this._description();
    }
    return this._description;
  }

  set description(val) {
    this._description = val;
  }

  getResolvedPrompt(heldObj = null) {
    if (typeof this.promptText === 'function') {
      return this.promptText(heldObj);
    }
    if (typeof this.promptText === 'string' && this.promptText.length > 0) {
      return this.promptText;
    }

    if (this.canPickUp && this.canInspect) {
      return `Tekan E untuk mengambil • Tekan F untuk memeriksa`;
    }
    if (this.canPickUp) {
      return `Tekan E untuk mengambil ${this.name}`;
    }
    if (this.canInspect) {
      return `Tekan F untuk memeriksa ${this.name}`;
    }
    return `Tekan E untuk berinteraksi`;
  }
}