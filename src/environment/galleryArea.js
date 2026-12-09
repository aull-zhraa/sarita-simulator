import * as THREE from 'three';
import { InteractableObject } from '../interaction/interactableObject.js';

/**
 * Bangunan 3 — Ruang Galeri & Penyimpanan Kain Sarita di dalam area Rumah Tongkonan.
 * Berada pada bagian ruang pamer Tongkonan (X = 0, Z = -7.8) sehingga pemain masuk ke area Tongkonan
 * untuk menyimpan dan memajang kain hasil karyanya secara permanen.
 */
export class GalleryArea {
  constructor(scene, collisionSystem = null) {
    this.scene = scene;
    this.collisionSystem = collisionSystem;

    this.group = new THREE.Group();
    this.group.name = 'Tongkonan_Interior_Sarita_Gallery';
    this.group.position.set(0, 0, -7.8);

    this.displayClothMesh = null;
    this.storedRollMeshes = [];
    this.isDisplayed = false;
    this.metadata = null;

    this.buildGalleryPavilion();
    this.scene.add(this.group);

    if (this.collisionSystem) {
      this.collisionSystem.addStaticObjectCollider(this.displayFrameBase, 'tongkonan_gallery_frame');
      this.collisionSystem.addStaticObjectCollider(this.storageRackMesh, 'tongkonan_storage_rack');
    }
  }

  buildGalleryPavilion() {
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x382012, roughness: 0.72 });
    const redCarvingMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.76 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.4, metalness: 0.35 });

    // Lantai Galeri Rumah Tongkonan
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.14, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x472b19, roughness: 0.85 })
    );
    floor.position.y = 0.07;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Dinding Latar Pameran Berukir Toraja
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.3, 0.24), darkWoodMat);
    backWall.position.set(0, 1.72, -2.55);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.group.add(backWall);

    // Papan Penanda Galeri Tongkonan
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sctx = signCanvas.getContext('2d');
    sctx.fillStyle = '#24140b';
    sctx.fillRect(0, 0, 512, 128);
    sctx.strokeStyle = '#d4a359';
    sctx.lineWidth = 6;
    sctx.strokeRect(8, 8, 496, 112);
    sctx.fillStyle = '#ffe6b8';
    sctx.font = 'bold 24px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText('GALERI & PENYIMPANAN KAIN SARITA', 256, 56);
    sctx.fillStyle = '#dfd2be';
    sctx.font = '18px sans-serif';
    sctx.fillText('Ruang Pamer Karya Rumah Adat Tongkonan', 256, 92);

    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.65, 0.1),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
    );
    signBoard.position.set(0, 3.05, -2.38);
    this.group.add(signBoard);

    // Bingkai Utama Pajangan Kain Karya Pemain (Tengah Dinding Galeri)
    this.displayFrameBase = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 0.55), darkWoodMat);
    this.displayFrameBase.position.set(0, 0.18, -2.1);

    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.05, 0.12), redCarvingMat);
    frameOuter.position.set(0, 1.55, -2.32);

    const frameGold = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.92, 0.14), goldMat);
    frameGold.position.set(0, 1.55, -2.32);

    const backingBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 1.78, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x22140c, roughness: 0.9 })
    );
    backingBoard.position.set(0, 1.55, -2.32);

    const clothMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      side: THREE.DoubleSide
    });
    this.displayClothMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.68), clothMat);
    this.displayClothMesh.position.set(0, 1.55, -2.22);
    this.displayClothMesh.visible = false;

    this.group.add(this.displayFrameBase, frameOuter, frameGold, backingBoard, this.displayClothMesh);

    // Rak Penyimpanan Gulungan Kain di Sisi Kanan Galeri Tongkonan
    this.storageRackMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.45, 0.55), darkWoodMat);
    this.storageRackMesh.position.set(2.25, 0.85, -2.05);
    this.group.add(this.storageRackMesh);

    [0.55, 1.05, 1.45].forEach((ry, idx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 0.5), goldMat);
      shelf.position.set(2.25, ry, -2.05);
      this.group.add(shelf);

      const roll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 1.05, 14),
        new THREE.MeshStandardMaterial({
          color: idx === 0 ? 0x8f2424 : idx === 1 ? 0xd8cbb8 : 0x2b221e,
          roughness: 0.84
        })
      );
      roll.rotation.z = Math.PI / 2;
      roll.position.set(2.25, ry + 0.11, -2.02);
      this.group.add(roll);
      this.storedRollMeshes.push(roll);
    });

    // Pencahayaan Sorot Hangat Galeri Tongkonan
    const gallerySpotlight = new THREE.PointLight(0xffe1b0, 2.2, 8.5);
    gallerySpotlight.position.set(0, 2.75, -1.15);
    this.group.add(gallerySpotlight);
  }

  mountArtwork(texture, metadata) {
    if (!this.displayClothMesh) return;
    this.displayClothMesh.material.map = texture;
    this.displayClothMesh.material.needsUpdate = true;
    this.displayClothMesh.visible = true;
    this.isDisplayed = true;
    this.metadata = metadata;
  }

  createInteractable({ onPlaceArtwork, onInspectArtwork }) {
    return new InteractableObject({
      id: 'tongkonan-gallery-slot',
      name: 'Bingkai Galeri & Penyimpanan Kain Sarita (Rumah Tongkonan)',
      interactionType: 'station',
      description: () => {
        if (!this.isDisplayed || !this.metadata) {
          return 'Area penyimpanan dan pemajangan resmi di dalam Ruang Galeri Rumah Tongkonan.';
        }
        return (
          `Karya Terpajang: "${this.metadata.title}"\n` +
          `• Motif Utama: ${this.metadata.motifName}\n` +
          `• Lokasi: Ruang Galeri Rumah Adat Tongkonan\n` +
          `• Status: Tersimpan & Terpajang (${this.metadata.completedAt || 'Tersimpan'})`
        );
      },
      canPickUp: false,
      canInspect: true,
      interactionDistance: 4.5,
      mesh: this.group,
      promptText: (heldObj) => {
        if (heldObj && heldObj.id === 'obj-finished-sarita-cloth') {
          return 'Tekan E untuk menyimpan dan memajang Kain Sarita karyamu di Tongkonan';
        }
        if (this.isDisplayed) {
          return 'Tekan F untuk memeriksa detail karya • Tekan E untuk melihat ringkasan akhir';
        }
        return 'Selesaikan pembuatan Kain Sarita di Ruang Menenun lalu bawa ke sini untuk dipajang';
      },
      onInteract: (heldObj) => {
        if (heldObj && heldObj.id === 'obj-finished-sarita-cloth') {
          onPlaceArtwork?.();
        } else if (this.isDisplayed) {
          onInspectArtwork?.();
        }
      }
    });
  }
}