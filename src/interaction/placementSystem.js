import * as THREE from 'three';
import { InteractableObject } from './interactableObject.js';

/**
 * Mengelola titik penempatan objek pada meja kerja atau area valid.
 * Menampilkan indikator visual hanya ketika pemain sedang memegang objek,
 * serta memastikan objek duduk tepat di permukaan tanpa menembus meja.
 */
export class PlacementSystem {
  constructor(scene, playerHands) {
    this.scene = scene;
    this.playerHands = playerHands;
    this.spots = new Map();
    this.isPlacing = false;
  }

  /**
   * Mendaftarkan titik penempatan valid dan mengembalikan InteractableObject
   * agar terdeteksi otomatis oleh Raycaster.
   */
  registerPlacementSpot({
    id,
    name,
    position,
    surfaceY,
    acceptedIds = null, // null berarti menerima semua objek yang bisa diambil
    initialObject = null
  }) {
    const ringGeo = new THREE.RingGeometry(0.11, 0.165, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe09f3e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const indicatorMesh = new THREE.Mesh(ringGeo, ringMat);
    indicatorMesh.rotation.x = -Math.PI / 2;
    indicatorMesh.position.set(position.x, surfaceY + 0.008, position.z);
    indicatorMesh.visible = false;
    this.scene.add(indicatorMesh);

    // Hitbox tak terlihat agar Raycaster mudah membidik titik penempatan di meja
    const hitZone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitZone.position.set(position.x, surfaceY + 0.09, position.z);
    this.scene.add(hitZone);

    const spotData = {
      id,
      name,
      position: new THREE.Vector3(position.x, surfaceY, position.z),
      surfaceY,
      acceptedIds,
      occupiedBy: initialObject || null,
      indicatorMesh,
      hitZone
    };

    if (initialObject) {
      initialObject.currentSpotId = id;
    }

    const interactableSpot = new InteractableObject({
      id: `place-spot-${id}`,
      name,
      interactionType: 'place_spot',
      description: `Area penempatan pada ${name}.`,
      canPickUp: false,
      canInspect: false,
      interactionDistance: 4.0,
      mesh: hitZone,
      promptText: (heldObj) => {
        if (!heldObj) return '';
        if (spotData.occupiedBy) return `${name} sudah terisi`;
        if (spotData.acceptedIds && !spotData.acceptedIds.includes(heldObj.id)) {
          return `${heldObj.name} tidak dapat diletakkan di sini`;
        }
        return `Tekan E untuk meletakkan ${heldObj.name}`;
      }
    });

    spotData.interactable = interactableSpot;
    this.spots.set(id, spotData);
    return interactableSpot;
  }

  canPlaceAt(spotId, heldObject) {
    const spot = this.spots.get(spotId);
    if (!spot || !heldObject || spot.occupiedBy) return false;
    if (spot.acceptedIds && !spot.acceptedIds.includes(heldObject.id)) return false;
    return true;
  }

  placeHeldObject(spotId, pickupSystem, onComplete = null) {
    const heldObj = pickupSystem.getHeldObject();
    if (!heldObj || this.isPlacing || !this.canPlaceAt(spotId, heldObj)) {
      return false;
    }

    const spot = this.spots.get(spotId);
    this.isPlacing = true;

    // Hitung offset dasar mesh agar duduk tepat di atas permukaan meja tanpa menembus
    const box = new THREE.Box3().setFromObject(heldObj.mesh);
    const sizeY = Math.max(0.04, box.max.y - box.min.y);
    const targetWorldPos = new THREE.Vector3(
      spot.position.x,
      spot.surfaceY + sizeY * 0.5,
      spot.position.z
    );

    this.playerHands.placeObject(targetWorldPos, this.scene, () => {
      heldObj.mesh.quaternion.copy(heldObj.homeQuaternion);
      heldObj.mesh.scale.copy(heldObj.homeScale);
      heldObj.currentSpotId = spot.id;
      spot.occupiedBy = heldObj;

      pickupSystem.clearHeldState();
      this.isPlacing = false;
      heldObj.onPlace?.(spot);
      onComplete?.(heldObj, spot);
    });

    return true;
  }

  vacateSpot(spotId) {
    const spot = this.spots.get(spotId);
    if (spot) {
      spot.occupiedBy = null;
    }
  }

  updateIndicators(heldObject, elapsedTime = 0) {
    this.spots.forEach((spot) => {
      const valid = Boolean(heldObject) && this.canPlaceAt(spot.id, heldObject);
      spot.indicatorMesh.visible = valid;
      if (valid) {
        const pulse = 1 + Math.sin(elapsedTime * 5) * 0.08;
        spot.indicatorMesh.scale.set(pulse, pulse, 1);
      }
    });
  }

  dispose() {
    this.spots.forEach((spot) => {
      this.scene.remove(spot.indicatorMesh);
      this.scene.remove(spot.hitZone);
      spot.indicatorMesh.geometry.dispose();
      spot.indicatorMesh.material.dispose();
      spot.hitZone.geometry.dispose();
      spot.hitZone.material.dispose();
    });
    this.spots.clear();
  }
}