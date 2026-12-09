import * as THREE from 'three';

/**
 * Sistem Inspect Object 3D Langsung di Dunia FPP (Tombol F):
 * - Saat F ditekan: objek terlepas dari tangan (atau diangkat sementara dari meja)
 *   dan ditampilkan melayang tepat di depan kamera FPP.
 * - Pemain dapat memutar objek 360° dengan menyeret mouse dan zoom dengan scroll wheel.
 * - Saat F ditekan lagi (atau ESC): objek kembali ke tangan kanan (jika sebelumnya dipegang)
 *   atau kembali ke titik asalnya di dunia, dan kontrol FPP aktif kembali.
 */
export class InspectSystem {
  constructor(camera, inspectPanelUI, playerHands, callbacks = {}) {
    this.camera = camera;
    this.inspectPanelUI = inspectPanelUI;
    this.playerHands = playerHands;
    this.callbacks = callbacks;

    this.activeObject = null;
    this.wasHeldBeforeInspect = false;
    this.isOpen = false;

    this.preInspectParent = null;
    this.preInspectPosition = new THREE.Vector3();
    this.preInspectQuaternion = new THREE.Quaternion();
    this.preInspectScale = new THREE.Vector3(1, 1, 1);

    this.isDragging = false;
    this.prevPointer = { x: 0, y: 0 };
    this.zoomDistance = 0.62;

    // Anchor di depan kamera FPP untuk menampilkan objek yang sedang diperiksa
    this.inspectStage = new THREE.Group();
    this.inspectStage.position.set(0, -0.02, -this.zoomDistance);
    this.inspectStage.visible = false;

    const focusLight = new THREE.PointLight(0xfff1dc, 1.4, 2.2);
    focusLight.position.set(0.35, 0.45, 0.45);
    this.inspectStage.add(focusLight);
    this.camera.add(this.inspectStage);

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onWheel = this.onWheel.bind(this);

    this.bindViewportEvents();
  }

  bindViewportEvents() {
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  onPointerDown(e) {
    if (!this.isOpen) return;
    // Abaikan klik pada tombol UI
    if (e.target.closest('button')) return;
    this.isDragging = true;
    this.prevPointer = { x: e.clientX, y: e.clientY };
  }

  onPointerMove(e) {
    if (!this.isOpen || !this.isDragging || !this.activeObject?.mesh) return;
    const dx = e.clientX - this.prevPointer.x;
    const dy = e.clientY - this.prevPointer.y;

    this.activeObject.mesh.rotation.y += dx * 0.012;
    this.activeObject.mesh.rotation.x = THREE.MathUtils.clamp(
      this.activeObject.mesh.rotation.x + dy * 0.012,
      -Math.PI / 2,
      Math.PI / 2
    );

    this.prevPointer = { x: e.clientX, y: e.clientY };
  }

  onPointerUp() {
    this.isDragging = false;
  }

  onWheel(e) {
    if (!this.isOpen) return;
    this.zoomDistance = THREE.MathUtils.clamp(
      this.zoomDistance + e.deltaY * 0.0005,
      0.38,
      1.05
    );
    this.inspectStage.position.z = -this.zoomDistance;
  }

  openInspect(interactableObj) {
    if (!interactableObj || !interactableObj.canInspect || this.isOpen) {
      return false;
    }

    this.activeObject = interactableObj;
    this.wasHeldBeforeInspect = Boolean(interactableObj.isHeld);
    this.isOpen = true;
    this.zoomDistance = 0.62;
    this.inspectStage.position.set(0, -0.02, -this.zoomDistance);

    if (interactableObj.mesh) {
      // Simpan transformasi sesaat sebelum masuk mode Inspect
      this.preInspectParent = interactableObj.mesh.parent;
      this.preInspectPosition.copy(interactableObj.mesh.position);
      this.preInspectQuaternion.copy(interactableObj.mesh.quaternion);
      this.preInspectScale.copy(interactableObj.mesh.scale);

      if (this.wasHeldBeforeInspect) {
        this.playerHands.detachHeldForInspect();
      }

      // Pindahkan objek keluar dari tangan ke titik fokus kamera FPP
      this.inspectStage.add(interactableObj.mesh);
      interactableObj.mesh.position.set(0, 0, 0);
      interactableObj.mesh.rotation.set(0.22, 0.45, 0);

      // Normalisasi ukuran tampilan agar nyaman diputar di depan kamera
      const box = new THREE.Box3().setFromObject(interactableObj.mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.05);
      const targetSize = 0.26;
      const fitScale = targetSize / maxDim;
      interactableObj.mesh.scale.copy(interactableObj.originalScale).multiplyScalar(fitScale);

      const center = new THREE.Vector3();
      new THREE.Box3().setFromObject(interactableObj.mesh).getCenter(center);
      const worldOffset = this.inspectStage.getWorldPosition(new THREE.Vector3()).sub(center);
      interactableObj.mesh.position.add(worldOffset);
    }

    this.inspectStage.visible = true;

    // Beri tahu UI & Player sebelum inspectPanel melepas Pointer Lock
    this.callbacks.onInspectStateChange?.(true, interactableObj);

    this.inspectPanelUI.open(interactableObj, () => {
      this.closeInspect();
    });

    return true;
  }

  closeInspect() {
    if (!this.isOpen) return;

    const obj = this.activeObject;
    const returnToHand = this.wasHeldBeforeInspect;

    this.isDragging = false;
    this.isOpen = false;
    this.inspectStage.visible = false;
    this.activeObject = null;
    this.wasHeldBeforeInspect = false;

    if (obj && obj.mesh) {
      if (returnToHand) {
        // Kembalikan objek tepat ke tangan kanan pemain
        this.playerHands.reattachHeldFromInspect(obj);
      } else {
        // Kembalikan objek non-pickup ke posisi & parent semula
        if (this.preInspectParent) {
          this.preInspectParent.add(obj.mesh);
        }
        obj.mesh.position.copy(this.preInspectPosition);
        obj.mesh.quaternion.copy(this.preInspectQuaternion);
        obj.mesh.scale.copy(this.preInspectScale);
      }
    }

    this.inspectPanelUI.close();
    this.callbacks.onInspectStateChange?.(false, obj);
  }

  dispose() {
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
  }
}