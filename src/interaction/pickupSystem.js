/**
 * Mengelola pengambilan objek ke tangan kanan pemain serta pengembalian objek
 * ke posisi, rotasi, skala, dan parent awalnya (Return Object - Tombol R).
 */
export class PickupSystem {
  constructor(scene, playerHands, onHeldChange = null) {
    this.scene = scene;
    this.playerHands = playerHands;
    this.onHeldChange = onHeldChange;
    this.heldObject = null;
    this.isTransitioning = false;
  }

  hasHeldObject() {
    return Boolean(this.heldObject);
  }

  getHeldObject() {
    return this.heldObject;
  }

  pickUp(interactableObj, placementSystem = null, onComplete = null) {
    if (!interactableObj || !interactableObj.canPickUp) return false;
    if (this.heldObject || this.isTransitioning) return false;

    // Pastikan parent awal tersimpan jika objek baru ditambahkan ke scene setelah konstruksi
    if (!interactableObj.originalParent && interactableObj.mesh?.parent) {
      interactableObj.originalParent = interactableObj.mesh.parent;
    }

    this.isTransitioning = true;

    if (interactableObj.currentSpotId && placementSystem) {
      placementSystem.vacateSpot(interactableObj.currentSpotId);
      interactableObj.currentSpotId = null;
    }

    this.playerHands.grabObject(interactableObj, () => {
      interactableObj.isHeld = true;
      this.heldObject = interactableObj;
      this.isTransitioning = false;
      this.onHeldChange?.(this.heldObject);
      onComplete?.(interactableObj);
    });

    return true;
  }

  returnHeldObject(placementSystem = null, onComplete = null) {
    if (!this.heldObject || this.isTransitioning) return false;

    const returningObj = this.heldObject;
    this.isTransitioning = true;

    this.playerHands.returnObjectToOrigin(this.scene, () => {
      returningObj.isHeld = false;

      // Jika objek memiliki slot penempatan awal pada meja, daftarkan kembali keterisiannya
      if (returningObj.originalSpotId && placementSystem) {
        const homeSpot = placementSystem.spots.get(returningObj.originalSpotId);
        if (homeSpot && !homeSpot.occupiedBy) {
          homeSpot.occupiedBy = returningObj;
          returningObj.currentSpotId = returningObj.originalSpotId;
        }
      }

      this.heldObject = null;
      this.isTransitioning = false;
      this.onHeldChange?.(null);
      onComplete?.(returningObj);
    });

    return true;
  }

  clearHeldState() {
    if (this.heldObject) {
      this.heldObject.isHeld = false;
      this.heldObject = null;
      this.onHeldChange?.(null);
    }
  }

  reset() {
    this.heldObject = null;
    this.isTransitioning = false;
    this.onHeldChange?.(null);
  }
}