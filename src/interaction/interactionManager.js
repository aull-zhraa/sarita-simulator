import * as THREE from 'three';

class InteractableEntry {
  constructor(config) {
    this.id = config.id;
    this.name = config.name || 'Objek';
    this.interactionType = config.interactionType || 'pickup_inspect';
    this.description = config.description || '';
    this.motifData = config.motifData || null;
    this.motifIndex = config.motifIndex || null;
    this.canPickUp = Boolean(config.canPickUp);
    this.canInspect = Boolean(config.canInspect);
    this.interactionDistance = config.interactionDistance || 4.5;
    this.mesh = config.mesh || null;
    this.promptText = config.promptText || '';
    this.onInteract = config.onInteract || null;
    this.onHoverChange = config.onHoverChange || null;
    this.holdPosition = config.holdPosition || null;
    this.holdRotation = config.holdRotation || null;
    this.holdScale = config.holdScale || 1;
    this.originPosition = null;
    this.originRotation = null;
    this.originParent = null;

    if (this.mesh) {
      this.originPosition = this.mesh.position.clone();
      this.originRotation = this.mesh.rotation.clone();
      this.originScale = this.mesh.scale.clone();
      this.originParent = this.mesh.parent || null;
    }
  }

  getResolvedPrompt(heldObject) {
    if (typeof this.promptText === 'function') {
      return this.promptText(heldObject);
    }
    if (this.promptText) return this.promptText;

    const actions = [];
    if (this.canPickUp && !heldObject) actions.push('Tekan E untuk mengambil');
    if (this.canInspect) actions.push('Tekan F untuk memeriksa');
    return actions.join(' • ');
  }
}

export class InteractionManager {
  constructor(scene, camera, playerHands, inspectPanel, options = {}) {
    this.scene = scene;
    this.camera = camera;
    this.playerHands = playerHands;
    this.inspectPanel = inspectPanel;
    this.options = options;
    this.preparationSystem = options.preparationSystem || null;

    this.enabled = true;
    this.raycaster = new THREE.Raycaster();
    this.centerNDC = new THREE.Vector2(0, 0);

    this.interactables = new Map();
    this.occluderMeshes = [];
    this.currentTarget = null;
    this.heldObject = null;
    this.isInspectOpen = false;

    this.inspectTarget = null;
    this.inspectWasHeld = false;
    this.preInspectParent = null;
    this.preInspectPos = new THREE.Vector3();
    this.preInspectRot = new THREE.Euler();
    this.preInspectScale = new THREE.Vector3(1, 1, 1);
    this.isDraggingInspect = false;
    this.prevPointer = { x: 0, y: 0 };
    this.inspectZoom = 0.58;

    this.inspectStage = new THREE.Group();
    this.inspectStage.position.set(0.14, -0.02, -this.inspectZoom);
    this.inspectStage.visible = false;
    const inspectLight = new THREE.PointLight(0xfff1dc, 1.5, 2.5);
    inspectLight.position.set(0.3, 0.4, 0.4);
    this.inspectStage.add(inspectLight);
    if (this.camera) {
      this.camera.add(this.inspectStage);
    }

    // Drag inspection memakai Pointer Events agar tetap bekerja saat pointer
    // bergerak keluar dari canvas/panel. Rotasi X dan Y tidak dibatasi 90 derajat,
    // sehingga objek benar-benar dapat diputar penuh 360 derajat.
    this.inspectPointerId = null;
    const isInteractiveControl = (target) => Boolean(
      target?.closest?.('button, input, textarea, select, a, [data-no-inspect-drag]')
    );

    window.addEventListener('pointerdown', (e) => {
      if (!this.isInspectOpen || !this.inspectTarget?.mesh || e.button !== 0) return;
      if (isInteractiveControl(e.target)) return;
      this.isDraggingInspect = true;
      this.inspectPointerId = e.pointerId;
      this.prevPointer = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    }, { passive: false });

   
window.addEventListener('pointermove', (e) => {
  if (
    !this.isInspectOpen ||
    !this.isDraggingInspect ||
    !this.inspectTarget?.mesh
  ) return;

  if (
    this.inspectPointerId !== null &&
    e.pointerId !== this.inspectPointerId
  ) return;

  // Deteksi Pointer Lock.
  const pointerLocked = document.pointerLockElement !== null;

  // Jika Pointer Lock aktif, gunakan movementX dan movementY.
  // Jika tidak, gunakan perubahan posisi kursor.
  const dx = pointerLocked
    ? (e.movementX || 0)
    : (e.clientX - this.prevPointer.x);

  const dy = pointerLocked
    ? (e.movementY || 0)
    : (e.clientY - this.prevPointer.y);

  const mesh = this.inspectTarget.mesh;

  // Rotasi horizontal 360 derajat tanpa batas.
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y += dx * 0.012;

  // Rotasi vertikal juga dapat melewati 90 derajat.
  mesh.rotation.x += dy * 0.012;

  this.prevPointer = {
    x: e.clientX,
    y: e.clientY
  };

  e.preventDefault();

}, { passive: false });


    const stopInspectDrag = (e) => {
      if (e && this.inspectPointerId !== null && e.pointerId !== this.inspectPointerId) return;
      this.isDraggingInspect = false;
      this.inspectPointerId = null;
    };
    window.addEventListener('pointerup', stopInspectDrag);
    window.addEventListener('pointercancel', stopInspectDrag);
    window.addEventListener('blur', () => stopInspectDrag());

    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.isInspectOpen) return;
        this.inspectZoom = THREE.MathUtils.clamp(
          this.inspectZoom + e.deltaY * 0.0005,
          0.36,
          0.95
        );
        this.inspectStage.position.z = -this.inspectZoom;
      },
      { passive: true }
    );

    this.pickupSystem = {
      getHeldObject: () => this.heldObject,
      clearHeldObject: () => this.clearHeldObject(),
      releaseHeldReference: () => this.releaseHeldReference(),
      returnToOrigin: () => this.returnHeldObjectToOrigin()
    };

    this.inspectSystem = {
      closeInspect: () => this.closeInspect()
    };

    this.registerSceneObjects();
  }

  setOccluderMeshes(meshes = []) {
    this.occluderMeshes = Array.isArray(meshes) ? meshes : [];
  }

  registerInteractable(config) {
    if (!config || !config.id) return null;
    const entry = new InteractableEntry(config);
    this.interactables.set(entry.id, entry);
    return entry;
  }

  unregisterInteractable(id) {
    if (!id) return false;
    return this.interactables.delete(id);
  }

  registerSceneObjects() {
    if (!this.scene) return;
    this.scene.traverse((obj) => {
      const ud = obj.userData || {};
      if (ud.interactableId || ud.isInteractable) {
        const id = ud.interactableId || obj.name || obj.uuid;
        if (!this.interactables.has(id)) {
          this.registerInteractable({
            id,
            name: ud.displayName || ud.name || obj.name || 'Objek',
            interactionType: ud.interactionType || (ud.canPickUp ? 'pickup_inspect' : 'station'),
            description: ud.description || '',
            canPickUp: ud.canPickUp !== undefined ? Boolean(ud.canPickUp) : false,
            canInspect: ud.canInspect !== undefined ? Boolean(ud.canInspect) : false,
            interactionDistance: ud.interactionDistance || 4.5,
            mesh: obj,
            promptText: ud.promptText || '',
            onInteract: ud.onInteract || null
          });
        }
      }
    });

    if (this.preparationSystem) {
      const prepItems =
        this.preparationSystem.interactables ||
        this.preparationSystem.items ||
        this.preparationSystem.getInteractables?.() ||
        [];

      if (Array.isArray(prepItems)) {
        prepItems.forEach((item) => {
          if (item?.id && !this.interactables.has(item.id)) {
            this.registerInteractable(item);
          }
        });
      }
    }
  }

  update() {
    if (!this.enabled || !this.camera) {
      if (this.currentTarget?.onHoverChange) {
        this.currentTarget.onHoverChange(false);
      }
      this.currentTarget = null;
      return { target: null, heldObject: this.heldObject };
    }

    if (this.interactables.size === 0) {
      this.registerSceneObjects();
    }

    this.raycaster.setFromCamera(this.centerNDC, this.camera);

    const meshToEntry = new Map();
    const candidateMeshes = [];

    for (const entry of this.interactables.values()) {
      if (!entry.mesh || !entry.mesh.visible) continue;
      if (this.heldObject && this.heldObject.id === entry.id) continue;

      entry.mesh.traverse((child) => {
        if (child.isMesh) {
          meshToEntry.set(child, entry);
          candidateMeshes.push(child);
        }
      });
    }

    const hits = this.raycaster.intersectObjects(candidateMeshes, false);
    let foundTarget = null;

    for (const hit of hits) {
      const entry = meshToEntry.get(hit.object);
      if (!entry) continue;
      if (hit.distance <= entry.interactionDistance) {
        if (this.isOccluded(hit.distance)) break;
        foundTarget = entry;
        break;
      }
    }

    if (this.currentTarget !== foundTarget) {
      if (this.currentTarget?.onHoverChange) {
        this.currentTarget.onHoverChange(false);
      }
      if (foundTarget?.onHoverChange) {
        foundTarget.onHoverChange(true);
      }
    }

    this.currentTarget = foundTarget;
    return {
      target: this.currentTarget,
      heldObject: this.heldObject
    };
  }

  isOccluded(targetDistance) {
    if (!this.occluderMeshes || this.occluderMeshes.length === 0) return false;
    const blockers = this.raycaster.intersectObjects(this.occluderMeshes, true);
    return blockers.length > 0 && blockers[0].distance < targetDistance - 0.05;
  }

  applyHoldPose(entry) {
    const mesh = entry?.mesh;
    if (!mesh) return;
    const pos = entry.holdPosition;
    const rot = entry.holdRotation;
    mesh.position.set(pos?.x || 0, pos?.y || 0, pos?.z || 0);
    mesh.rotation.set(rot?.x || 0, rot?.y || 0, rot?.z || 0);
    mesh.scale.setScalar(entry.holdScale || 1);
  }

  triggerPrimaryInteraction() {
    if (!this.enabled || this.isInspectOpen) return;

    const target = this.currentTarget;

    if (this.heldObject) {
      const heldBefore = this.heldObject;

      if (target && !target.canPickUp) {
        if (typeof target.onInteract === 'function') {
          target.onInteract(heldBefore);
          const anchor = this.playerHands?.getHoldAnchor?.();
          if (this.heldObject && heldBefore.mesh && heldBefore.mesh.parent !== anchor) {
            this.releaseHeldReference();
            this.options.onPlayPlace?.(heldBefore);
          }
          return;
        }
      }

      if (this.preparationSystem && typeof this.preparationSystem.tryPlaceAtTable === 'function') {
        const placed = this.preparationSystem.tryPlaceAtTable(heldBefore, this.camera.position);
        if (placed) {
          this.releaseHeldReference();
          this.options.onPlayPlace?.(heldBefore);
          return;
        }
      }

      if (heldBefore.id === 'obj-finished-sarita-cloth') {
        this.options.onNotification?.(
          'Bawa Kain Sarita ke Galeri di dalam Rumah Tongkonan, bidik salah satu display kain lalu tekan E. Tekan R untuk mengembalikan kain ke meja.'
        );
        return;
      }

      if (target && target.canPickUp) {
        this.options.onNotification?.(
          `Tangan sedang memegang ${this.heldObject.name}. Letakkan di meja proses awal dekat Ne’ Rante (E) atau tekan R untuk mengembalikan.`
        );
      }
      return;
    }

    if (!target) return;

    if (target.canPickUp) {
      this.pickUpObject(target);
      return;
    }

    if (typeof target.onInteract === 'function') {
      target.onInteract(null);
      return;
    }

    if (
      target.id?.includes('prep-table') ||
      target.id?.includes('worktable') ||
      target.name?.toLowerCase().includes('meja persiapan')
    ) {
      this.options.onOpenCraftingPanel?.();
    }
  }

  interact() {
    this.triggerPrimaryInteraction();
  }

  pickUpObject(entry) {
    if (!entry || !entry.mesh) return;

    this.heldObject = entry;
    const anchor = this.playerHands?.getHoldAnchor?.();
    if (anchor) {
      anchor.add(entry.mesh);
      this.applyHoldPose(entry);
    }

    this.preparationSystem?.onObjectPickedUp?.(entry);
    this.options.onPlayPickup?.(entry);
    this.options.onHeldStatusChange?.(entry);
    this.options.onNotification?.(
      entry.id === 'obj-finished-sarita-cloth'
        ? 'Membawa Kain Sarita yang selesai diproduksi. Bawa ke display kain di Galeri Rumah Tongkonan lalu tekan E!'
        : `Mengambil ${entry.name}. Bawa ke meja proses awal dekat Ne’ Rante lalu tekan E, atau tekan F untuk memeriksa.`
    );
  }

  returnHeldObjectToOrigin() {
    if (!this.heldObject || !this.heldObject.mesh) return;
    const entry = this.heldObject;

    if (entry.originParent) {
      entry.originParent.add(entry.mesh);
    } else if (this.scene) {
      this.scene.add(entry.mesh);
    }

    if (entry.originPosition) entry.mesh.position.copy(entry.originPosition);
    if (entry.originRotation) entry.mesh.rotation.copy(entry.originRotation);
    if (entry.originScale) entry.mesh.scale.copy(entry.originScale);

    this.heldObject = null;
    this.options.onPlayPlace?.(entry);
    this.options.onHeldStatusChange?.(null);
  }

  releaseHeldReference() {
    if (!this.heldObject) return;
    this.heldObject = null;
    this.options.onHeldStatusChange?.(null);
  }

  clearHeldObject() {
    if (!this.heldObject) return;
    const entry = this.heldObject;
    if (entry.mesh && entry.mesh.parent) {
      entry.mesh.parent.remove(entry.mesh);
    }
    this.heldObject = null;
    this.options.onHeldStatusChange?.(null);
  }

  triggerInspectInteraction() {
    if (!this.enabled) return;

    if (this.isInspectOpen) {
      this.closeInspect();
      return;
    }

    const target = this.heldObject || this.currentTarget;
    if (!target || !target.canInspect) return;

    // Jika membidik Kotak Kaca Motif di Galeri/Ruang Materi, buka Panel Informasi Motif 2 Kolom
    if (target.interactionType === 'motif_info' && target.motifData) {
      this.options.onOpenMotifInfo?.(target.motifData, target.motifIndex);
      return;
    }

    this.isInspectOpen = true;
    this.inspectTarget = target;
    this.inspectWasHeld = Boolean(this.heldObject && this.heldObject.id === target.id);
    this.inspectZoom = 0.58;
    this.inspectStage.position.set(0.14, -0.02, -this.inspectZoom);

    if (target.mesh) {
      this.preInspectParent = target.mesh.parent;
      this.preInspectPos.copy(target.mesh.position);
      this.preInspectRot.copy(target.mesh.rotation);
      this.preInspectScale.copy(target.mesh.scale);

      this.inspectStage.add(target.mesh);
      target.mesh.position.set(0, 0, 0);
      target.mesh.rotation.set(0.28, 0.5, 0);
      target.mesh.scale.setScalar(1.25);
    }

    this.inspectStage.visible = true;
    this.playerHands?.setInspectMode?.(true);
    this.preparationSystem?.onObjectInspected?.(target);

    if (this.inspectPanel) {
      const displayEntry = {
        ...target,
        isHeld: this.inspectWasHeld
      };
      if (typeof this.inspectPanel.open === 'function') {
        this.inspectPanel.open(displayEntry, () => this.closeInspect());
      } else if (typeof this.inspectPanel.show === 'function') {
        this.inspectPanel.show(displayEntry);
      }
    }

    this.options.onInspectStateChange?.(true);
  }

  closeInspect() {
    if (!this.isInspectOpen) return;
    this.isInspectOpen = false;
    this.isDraggingInspect = false;
    this.inspectPointerId = null;
    this.inspectStage.visible = false;

    const target = this.inspectTarget;
    if (target && target.mesh) {
      if (this.inspectWasHeld) {
        const anchor = this.playerHands?.getHoldAnchor?.();
        if (anchor) {
          anchor.add(target.mesh);
        }
        this.applyHoldPose(target);
      } else {
        if (this.preInspectParent) {
          this.preInspectParent.add(target.mesh);
        }
        target.mesh.position.copy(this.preInspectPos);
        target.mesh.rotation.copy(this.preInspectRot);
        target.mesh.scale.copy(this.preInspectScale);
      }
    }

    this.inspectTarget = null;
    this.inspectWasHeld = false;
    this.playerHands?.setInspectMode?.(false);

    if (this.inspectPanel) {
      if (typeof this.inspectPanel.close === 'function') {
        this.inspectPanel.close();
      } else if (typeof this.inspectPanel.hide === 'function') {
        this.inspectPanel.hide();
      }
    }

    this.options.onInspectStateChange?.(false);
  }
}

export default InteractionManager;