import { PLAYER_CONFIG } from '../config/gameConfig.js';

export class FirstPersonControls {
  constructor(player, domElement, callbacks = {}) {
    this.player = player;
    this.domElement = domElement || document.body;
    this.callbacks = callbacks;

    this.enabled = false;
    this.isLocked = false;
    this.sensitivity = PLAYER_CONFIG.mouseSensitivity || 0.0022;

    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false
    };

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onMouseMove = this.handleMouseMove.bind(this);
    this.onPointerLockChange = this.handlePointerLockChange.bind(this);
    this.onCanvasClick = this.handleCanvasClick.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.domElement.addEventListener('click', this.onCanvasClick);
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (!this.enabled) {
      this.resetKeys();
    }
  }

  resetKeys() {
    this.keys.forward = false;
    this.keys.backward = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.sprint = false;
    if (this.player && typeof this.player.setMoveInput === 'function') {
      this.player.setMoveInput(0, 0, false);
    }
  }

  lock() {
    if (!this.enabled) return;
    if (document.pointerLockElement !== this.domElement && this.domElement.requestPointerLock) {
      try {
        const res = this.domElement.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch (_) {}
    }
  }

  unlock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch (_) {}
    }
  }

  handleCanvasClick() {
    if (this.enabled && !this.isLocked) {
      this.lock();
    }
  }

  handlePointerLockChange() {
    this.isLocked = document.pointerLockElement === this.domElement;
    if (!this.isLocked) {
      this.resetKeys();
    }
    this.callbacks.onLockChange?.(this.isLocked);
  }

  handleMouseMove(event) {
    if (!this.enabled || !this.isLocked) return;
    const dx = event.movementX || 0;
    const dy = event.movementY || 0;
    if (typeof this.player.rotate === 'function') {
      this.player.rotate(-dx * this.sensitivity, -dy * this.sensitivity);
    }
  }

  handleKeyDown(event) {
    if (!this.enabled) return;

    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = true;
        break;
      case 'KeyE':
        if (!event.repeat) {
          this.callbacks.onInteractPrimary?.();
        }
        break;
      case 'KeyF':
        if (!event.repeat) {
          this.callbacks.onInteractInspect?.();
        }
        break;
      case 'KeyR':
        if (!event.repeat) {
          this.callbacks.onReturnItem?.();
        }
        break;
      default:
        break;
    }
  }

  handleKeyUp(event) {
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = false;
        break;
      default:
        break;
    }
  }

  update() {
    if (!this.player) return;
    const forwardAxis = (this.keys.forward ? 1 : 0) - (this.keys.backward ? 1 : 0);
    const rightAxis = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);

    if (typeof this.player.setMoveInput === 'function') {
      this.player.setMoveInput(forwardAxis, rightAxis, this.keys.sprint);
    } else {
      this.player.moveForward = forwardAxis;
      this.player.moveRight = rightAxis;
      this.player.isSprinting = this.keys.sprint;
    }
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.domElement.removeEventListener('click', this.onCanvasClick);
  }
}

export const PlayerControls = FirstPersonControls;
export default FirstPersonControls;