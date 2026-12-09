import * as THREE from 'three';
import { GALLERY_CONFIG } from '../config/gameConfig.js';

import { createLegacyWorkshopLayout } from '../environment/workshopLayout.js';

export class FinishingSystem {
  constructor(scene, layout = null) {
    this.scene = scene;
    // Titik kain selesai diletakkan di Meja Persiapan (koordinat dunia) mengikuti tata letak rumah produksi
    this.layout = layout || createLegacyWorkshopLayout();
    this.galleryAnchor = null;
    this.clothOnDisplay = false;
    this.finishedClothMesh = null;
    this.galleryClothMesh = null;
    this.lastCraftResult = null;
    this.isFinished = false;
    // V1.13: koleksi galeri — banyak kain dapat dipajang (satu per display).
    // { slotIndex, craftResult, mesh, number }
    this.galleryItems = [];
  }

  /** Data galeri yang aman disimpan (tanpa objek Three.js). */
  getGallerySaveData() {
    return this.galleryItems.map((g) => ({ slotIndex: g.slotIndex, number: g.number, craftResult: g.craftResult }));
  }

  getGalleryItem(slotIndex) {
    return this.galleryItems.find((g) => g.slotIndex === slotIndex) || null;
  }

  /**
   * Siapkan sistem untuk kain berikutnya TANPA menyentuh kain yang sudah dipajang.
   * Dipanggil setelah kain dipajang di galeri.
   */
  resetForNextCloth() {
    this.isFinished = false;
    this.clothOnDisplay = false;
    if (this.finishedClothMesh) {
      this.finishedClothMesh.parent?.remove(this.finishedClothMesh);
      this.finishedClothMesh = null;
    }
    this.lastCraftResult = null;
  }

  /** Pulihkan seluruh kain galeri tersimpan ke display masing-masing. */
  restoreGallery(items = [], resolveAnchor = () => null) {
    items.forEach((item) => {
      const anchor = resolveAnchor(item.slotIndex);
      if (!anchor || !item?.craftResult) return;
      this.lastCraftResult = item.craftResult;
      this.displayClothInGallery(anchor, item.slotIndex, item.number, item.craftResult);
    });
    this.lastCraftResult = null;
    this.isFinished = false;
  }

  completeFinishing(craftResult = {}) {
    const zones = craftResult.color?.zones || {
      base: '#f3ead8',
      primary_motif: craftResult.color?.hex || '#9e2a22',
      accent_motif: '#d49a35',
      border: '#1e1815'
    };

    this.lastCraftResult = {
      motif: craftResult.motif || { id: 'pa-tedong', name: "Pa'tedong" },
      color: {
        id: craftResult.color?.id || 'toraja_red',
        name: craftResult.color?.name || 'Pewarna Alami Tradisional Toraja',
        hex: zones.primary_motif || '#9e2a22',
        zones
      },
      repeatCount: craftResult.repeatCount || 4,
      patternScale: craftResult.patternScale || 1.0,
      paintDataUrl: craftResult.paintDataUrl || null,
      productionMethod: craftResult.productionMethod || 'Penerapan warna dan motif langsung pada kain blacu',
      completedAt: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    this.isFinished = true;
    return this.lastCraftResult;
  }

  createSaritaClothTexture(craftResult, width = 256, height = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const zones = craftResult?.color?.zones || {
      base: '#f3ead8',
      primary_motif: craftResult?.color?.hex || '#9e2a22',
      accent_motif: '#d49a35',
      border: '#1e1815'
    };
    const motifId = (craftResult?.motif?.id || 'pa-tedong').replace(/-/g, '_');
    const repeatCount = Math.max(2, Math.min(7, Number(craftResult?.repeatCount) || 4));
    const scale = Number(craftResult?.patternScale) || 1.0;

    // Latar kain tenun
    ctx.fillStyle = zones.base;
    ctx.fillRect(0, 0, width, height);

    // Tekstur serat tenun halus
    ctx.fillStyle = 'rgba(60, 40, 20, 0.04)';
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1);
    }
    for (let x = 0; x < width; x += 4) {
      ctx.fillRect(x, 0, 1, height);
    }

    // Bingkai tepi & rumbai khas kain Sarita
    const borderW = Math.round(width * 0.055);
    const innerStripeW = Math.round(width * 0.032);
    ctx.fillStyle = zones.border;
    ctx.fillRect(borderW, 0, borderW, height);
    ctx.fillRect(width - borderW * 2, 0, borderW, height);

    ctx.fillStyle = zones.primary_motif;
    ctx.fillRect(borderW * 2 + 5, 0, innerStripeW, height);
    ctx.fillRect(width - borderW * 2 - innerStripeW - 5, 0, innerStripeW, height);

    // Garis pemisah horizontal atas & bawah
    ctx.fillStyle = zones.accent_motif;
    ctx.fillRect(borderW * 2 + 12, 16, width - (borderW * 2 + 12) * 2, 4);
    ctx.fillRect(borderW * 2 + 12, height - 20, width - (borderW * 2 + 12) * 2, 4);

    // Gambar motif berulang sepanjang kain
    const usableH = height - 76;
    const stepY = usableH / repeatCount;
    const cx = width / 2;

    for (let i = 0; i < repeatCount; i++) {
      const cy = 38 + stepY * (i + 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      ctx.strokeStyle = zones.primary_motif;
      ctx.fillStyle = zones.primary_motif;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (motifId === 'pa_barre_allo') {
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
        for (let a = 0; a < 12; a++) {
          const ang = (a * Math.PI) / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 21, Math.sin(ang) * 21);
          ctx.lineTo(Math.cos(ang) * 33, Math.sin(ang) * 33);
          ctx.stroke();
        }
        ctx.fillStyle = zones.accent_motif;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (motifId === 'tau_tau') {
        // Kepala & mahkota
        ctx.beginPath();
        ctx.arc(0, -18, 7, 0, Math.PI * 2);
        ctx.stroke();
        // Badan & bahu simetris
        ctx.beginPath();
        ctx.moveTo(-18, -7);
        ctx.lineTo(18, -7);
        ctx.moveTo(0, -11);
        ctx.lineTo(0, 12);
        ctx.moveTo(-18, -7);
        ctx.lineTo(-22, 6);
        ctx.moveTo(18, -7);
        ctx.lineTo(22, 6);
        // Kaki
        ctx.moveTo(0, 12);
        ctx.lineTo(-12, 26);
        ctx.moveTo(0, 12);
        ctx.lineTo(12, 26);
        ctx.stroke();
        ctx.fillStyle = zones.accent_motif;
        ctx.beginPath();
        ctx.arc(0, -1, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (motifId === 'pa_tangke_lumu') {
        // Batang tengah & sulur lumut simetris
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.lineTo(0, 26);
        ctx.stroke();
        [-14, 0, 14].forEach((by) => {
          ctx.beginPath();
          ctx.moveTo(0, by);
          ctx.quadraticCurveTo(-18, by - 10, -28, by + 2);
          ctx.moveTo(0, by);
          ctx.quadraticCurveTo(18, by - 10, 28, by + 2);
          ctx.stroke();
          ctx.fillStyle = zones.accent_motif;
          ctx.beginPath();
          ctx.arc(-28, by + 2, 3.2, 0, Math.PI * 2);
          ctx.arc(28, by + 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (motifId === 'pa_bulu_londong') {
        // Helai bulu ekor ayam jantan berlapis
        for (let f = -2; f <= 2; f++) {
          ctx.beginPath();
          ctx.moveTo(0, 22);
          ctx.quadraticCurveTo(f * 14, -4, f * 20, -24);
          ctx.stroke();
        }
        ctx.fillStyle = zones.accent_motif;
        ctx.beginPath();
        ctx.arc(0, 18, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Pa'tedong — kepala dan tanduk kerbau simetris + belah ketupat
        ctx.beginPath();
        ctx.moveTo(-34, -18);
        ctx.quadraticCurveTo(-22, 10, 0, 6);
        ctx.quadraticCurveTo(22, 10, 34, -18);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-22, 6);
        ctx.lineTo(0, -10);
        ctx.lineTo(22, 6);
        ctx.lineTo(0, 24);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = zones.accent_motif;
        ctx.beginPath();
        ctx.arc(0, 7, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    // Jika pemain membuat sapuan lukis sendiri, gunakan hasil kanvas gameplay
    // sebagai tekstur akhir pada mesh kain yang sama.
    if (craftResult?.paintDataUrl) {
      const paintedImage = new Image();
      paintedImage.onload = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(paintedImage, 0, 0, width, height);
        tex.needsUpdate = true;
      };
      paintedImage.src = craftResult.paintDataUrl;
    }

    return { texture: tex, dataUrl: canvas.toDataURL('image/png') };
  }

  /** Titik gantung kain pada stand galeri (Object3D). */
  setGalleryAnchor(anchorObject) {
    this.galleryAnchor = anchorObject || null;
  }

  hasUnclaimedFinishedCloth() {
    return Boolean(this.finishedClothMesh) && !this.clothOnDisplay;
  }

  spawnFinishedClothOnTable(craftResult) {
    this.completeFinishing(craftResult);

    if (this.finishedClothMesh) {
      this.finishedClothMesh.parent?.remove(this.finishedClothMesh);
      this.finishedClothMesh = null;
    }
    this.clothOnDisplay = false;

    const { texture, dataUrl } = this.createSaritaClothTexture(this.lastCraftResult);
    this.lastCraftResult.dataUrl = dataUrl;

    const zones = this.lastCraftResult.color.zones;
    const clothGroup = new THREE.Group();
    clothGroup.name = 'Finished_Sarita_Cloth_Prop';

    // Kain Sarita terlipat rapi: sisi polos warna dasar, permukaan atas menampilkan motif.
    const sideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(zones.base || '#f3ead8').multiplyScalar(0.92),
      roughness: 0.86
    });
    const topMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.78 });
    const clothMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.62), [
      sideMat,
      sideMat,
      topMat,
      sideMat,
      sideMat,
      sideMat
    ]);
    clothMesh.name = 'Finished_Sarita_Cloth_Body';
    clothMesh.position.y = 0.035;
    clothMesh.castShadow = true;
    clothMesh.receiveShadow = true;
    clothGroup.add(clothMesh);

    // Dua pita pengikat emas
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45, metalness: 0.25 });
    [-0.16, 0.16].forEach((bz) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.078, 0.035), bandMat);
      band.position.set(0, 0.035, bz);
      band.castShadow = true;
      clothGroup.add(band);
    });

    // Rumbai ujung kain
    const fringeMat = new THREE.MeshStandardMaterial({ color: zones.border || '#1e1815', roughness: 0.9 });
    [-0.33, 0.33].forEach((fz) => {
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.05), fringeMat);
      fringe.position.set(0, 0.012, fz);
      clothGroup.add(fringe);
    });

    // Kotak bidik tak terlihat: membuat kain mudah dibidik (raycaster tetap mengenai material tak terlihat)
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.12, 0.7),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.name = 'Finished_Sarita_Cloth_HitBox';
    hitBox.position.y = 0.06;
    clothGroup.add(hitBox);

    clothGroup.position.copy(this.layout.clothPoint());
    // V1.15.4: kain jadi berbaring di slot khususnya pada Meja Proses Awal
    clothGroup.rotation.y = Number.isFinite(this.layout.clothYaw) ? this.layout.clothYaw : 0.12 + this.layout.prep.yaw;
    this.scene.add(clothGroup);
    this.finishedClothMesh = clothGroup;

    const motifName = this.lastCraftResult.motif?.name || "Pa'tedong";
    return {
      id: 'obj-finished-sarita-cloth',
      name: `Kain Sarita (${motifName})`,
      interactionType: 'pickup_inspect',
      description: `Kain tradisional Sarita bermotif ${motifName} yang telah selesai melalui tahap persiapan bahan, penyusunan motif, pewarnaan alami Toraja, dan finishing.`,
      canPickUp: true,
      canInspect: true,
      interactionDistance: 5,
      mesh: clothGroup,
      // Pose saat dipegang: permukaan bermotif menghadap kamera
      holdPosition: { x: -0.02, y: 0.03, z: -0.06 },
      holdRotation: { x: 1.05, y: -0.2, z: 0 },
      holdScale: 0.8,
      promptText: (heldObj) =>
        heldObj ? '' : 'Tekan E untuk mengambil Kain Sarita • Tekan F untuk memeriksa detail karya'
    };
  }

  /**
   * Pajang kain. anchorOverride (opsional) = titik pajang yang dipilih pemain, mis. salah satu dari
   * 7 display di Tongkonan. anchor.userData.fitSize {w,h} = ukuran slot kain (m); anchor.userData.onFilled
   * dipanggil setelah kain terpasang (mis. menyembunyikan kain placeholder bawaan model).
   */
  displayClothInGallery(anchorOverride = null, slotIndex = null, number = null, craftResultOverride = null) {
    const craftResult = craftResultOverride || this.lastCraftResult;
    if (!craftResult) return null;
    const anchor = anchorOverride || this.galleryAnchor;
    const slot = slotIndex ?? (anchor?.name || 'default');

    // Bila display ini sudah berisi kain, kain lama diganti (hanya display ini).
    const existing = this.getGalleryItem(slot);
    if (existing) {
      existing.mesh?.parent?.remove(existing.mesh);
      this.galleryItems = this.galleryItems.filter((g) => g !== existing);
    }

    const { texture } = this.createSaritaClothTexture(craftResult, 512, 1024);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0xe9dcc4, roughness: 0.85 });
    const frontMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75 });
    // Urutan sisi BoxGeometry: +x, -x, +y, -y, +z (depan, bermotif), -z
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.38, 0.03), [
      sideMat, sideMat, sideMat, sideMat, frontMat, sideMat
    ]);
    banner.name = `Gallery_Sarita_Cloth_${slot}`;
    banner.castShadow = true;
    const fit = anchor?.userData?.fitSize;
    if (fit) {
      // Sesuaikan ukuran kain (0.76 x 1.38) dengan slot display tanpa mengubah proporsi
      banner.scale.setScalar(Math.min(fit.w / 0.76, fit.h / 1.38));
    }

    if (anchor) {
      banner.position.set(0, 0, 0);
      anchor.add(banner);
    } else {
      banner.position.set(GALLERY_CONFIG.position.x, 1.55, GALLERY_CONFIG.position.z);
      banner.rotation.y = GALLERY_CONFIG.rotationY;
      this.scene.add(banner);
    }
    anchor?.userData?.onFilled?.();
    const item = {
      slotIndex: slot,
      craftResult,
      mesh: banner,
      number: number ?? (Math.max(0, ...this.galleryItems.map((g) => g.number || 0)) + 1)
    };
    this.galleryItems.push(item);
    this.galleryItems.sort((x, y) => (x.number || 0) - (y.number || 0));
    this.galleryClothMesh = banner;
    this.clothOnDisplay = true;
    this.finishedClothMesh = null;
    return banner;
  }

  reset() {
    this.isFinished = false;
    this.clothOnDisplay = false;
    this.galleryItems.forEach((g) => g.mesh?.parent?.remove(g.mesh));
    this.galleryItems = [];
    if (this.finishedClothMesh) {
      this.finishedClothMesh.parent?.remove(this.finishedClothMesh);
      this.finishedClothMesh = null;
    }
    if (this.galleryClothMesh) {
      this.galleryClothMesh.parent?.remove(this.galleryClothMesh);
      this.galleryClothMesh = null;
    }
  }
}

export default FinishingSystem;