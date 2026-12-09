import * as THREE from 'three';
import { buildRichInspectDescription } from './materials.js';
import { createLegacyWorkshopLayout } from '../environment/workshopLayout.js';

class ObservableStore {
  constructor(initialValue) {
    this.value = initialValue;
    this.listeners = new Set();
  }

  subscribe(fn) {
    if (typeof fn === 'function') {
      this.listeners.add(fn);
    }
    return () => this.listeners.delete(fn);
  }

  notify(nextValue) {
    this.value = nextValue;
    this.listeners.forEach((fn) => fn(this.value));
  }
}

export class PreparationSystem {
  /**
   * layout: tata letak meja dalam koordinat dunia (lihat environment/workshopLayout.js).
   * Tanpa layout dipakai posisi lama (ruang tenun prosedural).
   */
  constructor(scene, callbacks = {}, layout = null) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.layout = layout || createLegacyWorkshopLayout();
    const L = this.layout;

    // Slot penempatan di atas Meja Kerja Persiapan asli dari workshopRoom.js (-12.2, 0.88, 0.15)
    this.items = [
      {
        id: 'obj-fabric-piece',
        name: 'Potongan Kain Dasar',
        shortName: 'Potongan Kain Dasar',
        requiredOnTable: true,
        status: 'Belum diambil',
        inspected: false,
        placed: false,
        description: buildRichInspectDescription('obj-fabric-piece'),
        slotPos: L.prepPoint(0, -0.51)
      },
      {
        id: 'obj-material-bowl',
        name: 'Wadah Bahan Pewarna',
        shortName: 'Wadah Bahan Pewarna',
        requiredOnTable: true,
        status: 'Belum diambil',
        inspected: false,
        placed: false,
        description: buildRichInspectDescription('obj-material-bowl'),
        slotPos: L.prepPoint(0.2, -0.03)
      },
      {
        id: 'obj-natural-pigment',
        name: 'Bahan Pewarna Alami',
        shortName: 'Bahan Pewarna Alami',
        requiredOnTable: true,
        status: 'Belum diambil',
        inspected: false,
        placed: false,
        description: buildRichInspectDescription('obj-natural-pigment'),
        slotPos: L.prepPoint(-0.22, -0.03)
      },
      {
        id: 'obj-simulation-tool',
        name: 'Alat Pengaplikasi Warna & Gores',
        shortName: 'Alat Pengaplikasi Warna',
        requiredOnTable: true,
        status: 'Belum diambil',
        inspected: false,
        placed: false,
        description: buildRichInspectDescription('obj-simulation-tool'),
        slotPos: L.prepPoint(0.2, 0.39)
      },
      {
        id: 'obj-thread-spool',
        name: 'Gulungan Benang & Pengikat',
        shortName: 'Gulungan Benang & Pengikat',
        requiredOnTable: false,
        status: 'Belum diambil',
        inspected: false,
        placed: false,
        description: buildRichInspectDescription('obj-thread-spool'),
        slotPos: L.prepPoint(-0.22, 0.39)
      }
    ];

    this.surfacePrepared = false;
    this.interactables = [];
    this.slotIndicators = [];
    this.prepMatMesh = null;

    this.inventoryStore = new ObservableStore(this.items);
    this.progressStore = new ObservableStore(this.buildProgressSummary());

    this.inventory = {
      subscribe: (fn) => this.inventoryStore.subscribe(fn),
      getAllItems: () => this.items
    };

    this.progress = {
      subscribe: (fn) => this.progressStore.subscribe(fn),
      getSummary: () => this.buildProgressSummary()
    };

    this.spawnPropsAndStations();
  }

  spawnPropsAndStations() {
    if (!this.scene) return;

    // Posisi 5 bahan berjajar rapi tepat di atas Meja Penyimpanan Bahan asli workshopRoom.js:
    // Pusat meja penyimpanan: X = -15.1, Y = 0.88, Z = 0.15 (ukuran meja: 1.25 x 1.85)
    const spawnPositions = {
      'obj-fabric-piece': this.layout.storagePoint(0, -0.67),
      'obj-material-bowl': this.layout.storagePoint(0, -0.29),
      'obj-natural-pigment': this.layout.storagePoint(0, 0.07),
      'obj-simulation-tool': this.layout.storagePoint(0, 0.39),
      'obj-thread-spool': this.layout.storagePoint(0, 0.69)
    };

    this.items.forEach((item) => {
      const mesh = this.createRealisticPropMesh(item.id);
      const pos = spawnPositions[item.id];
      mesh.position.copy(pos);
      this.scene.add(mesh);
      item.mesh = mesh;

      this.interactables.push({
        id: item.id,
        name: item.name,
        interactionType: 'pickup_inspect',
        description: item.description,
        canPickUp: true,
        canInspect: true,
        interactionDistance: 4.8,
        mesh,
        promptText: (heldObj) =>
          heldObj
            ? ''
            : 'Tekan E untuk mengambil • Tekan F untuk memeriksa'
      });

      // Cincin indikator halus di atas Meja Kerja Persiapan (-12.2, 0.882, ...)
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.08, 0.115, 24),
        new THREE.MeshBasicMaterial({
          color: 0xe6b86a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(item.slotPos.x, item.slotPos.y + 0.003, item.slotPos.z);
      this.scene.add(ring);
      this.slotIndicators.push({ itemId: item.id, mesh: ring });
    });

    // Alas tikar kerja tipis di atas Meja Kerja Persiapan (-12.2, 0.881, 0.15)
    this.prepMatMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.008, 1.58),
      new THREE.MeshStandardMaterial({ color: 0xb89258, roughness: 0.9 })
    );
    this.prepMatMesh.position.copy(this.layout.prepPoint(0, 0)).add(new THREE.Vector3(0, 0.002, 0));
    this.prepMatMesh.rotation.y = this.layout.prep.yaw;
    this.prepMatMesh.receiveShadow = true;
    this.scene.add(this.prepMatMesh);

    // Zona interaksi Meja Kerja Persiapan asli workshopRoom.js (-12.2, 0.88, 0.15)
    // PERBAIKAN: zona ini sebelumnya setinggi 0.95 m sehingga membungkus seluruh benda di atas meja
    // (permukaan meja Y = 0.88). Raycaster selalu mengenai zona meja lebih dulu, sehingga kain
    // dan bahan tidak pernah bisa diambil. Sekarang tinggi zona berhenti di Y = 0.87 (tepat di
    // bawah permukaan meja), jadi benda di atas meja selalu terbidik lebih dulu.
    const prepTableZone = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.87, 1.98),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    prepTableZone.name = 'Prep_Table_InteractionZone';
    prepTableZone.position.copy(this.layout.prepPoint(0, 0)).add(new THREE.Vector3(0, -0.445, 0));
    prepTableZone.rotation.y = this.layout.prep.yaw;
    this.scene.add(prepTableZone);

    this.interactables.push({
      id: 'station-preparation-table',
      name: 'Meja Persiapan & Pembuatan Kain Sarita',
      interactionType: 'station',
      canPickUp: false,
      canInspect: false,
      interactionDistance: 4.8,
      mesh: prepTableZone,
      promptText: (heldObj) => {
        if (heldObj && heldObj.id?.startsWith('obj-')) {
          return `Tekan E untuk meletakkan ${heldObj.name} di Meja Persiapan`;
        }
        const summary = this.buildProgressSummary();
        if (summary.isCompleted) {
          return 'Tekan E untuk membuka Meja Motif, Pewarnaan & Finishing';
        }
        const allRequiredPlaced = this.items
          .filter((i) => i.requiredOnTable)
          .every((i) => i.placed);
        if (allRequiredPlaced && !this.surfacePrepared) {
          return 'Tekan E untuk meratakan & menyiapkan permukaan kain dasar';
        }
        return 'Meja Persiapan (Ambil 4 bahan utama dari Meja Penyimpanan di belakangmu)';
      },
      onInteract: (heldObj) => {
        if (heldObj && heldObj.id?.startsWith('obj-')) {
          this.placeHeldItem(heldObj);
          return;
        }
        const allRequiredPlaced = this.items
          .filter((i) => i.requiredOnTable)
          .every((i) => i.placed);

        if (allRequiredPlaced && !this.surfacePrepared) {
          this.surfacePrepared = true;
          this.prepMatMesh.material.color.setHex(0xc9a368);
          this.notifyAll();
          this.callbacks.onNotification?.(
            'Permukaan kain dasar telah diratakan! Tekan E sekali lagi untuk membuka Meja Motif & Pewarnaan.'
          );
          return;
        }

        const summary = this.buildProgressSummary();
        if (summary.isCompleted) {
          this.callbacks.onOpenCraftingPanel?.();
        } else {
          this.callbacks.onNotification?.(
            'Periksa minimal 3 bahan (F) dan tempatkan 4 bahan utama di Meja Persiapan terlebih dahulu.'
          );
        }
      }
    });
  }

  createRealisticPropMesh(itemId) {
    const group = new THREE.Group();

    if (itemId === 'obj-fabric-piece') {
      // Tumpukan lipatan kain tenun kapas putih alami dengan tekstur serat tenun
      const clothMat = new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.86 });
      const foldMat = new THREE.MeshStandardMaterial({ color: 0xe3d6be, roughness: 0.88 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0x9e2a22, roughness: 0.82 });

      const layer1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.34), clothMat);
      layer1.position.y = 0.011;
      layer1.castShadow = true;

      const layer2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.32), foldMat);
      layer2.position.set(0.004, 0.032, 0);
      layer2.castShadow = true;

      const layer3 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.30), clothMat);
      layer3.position.set(-0.003, 0.051, 0.003);
      layer3.castShadow = true;

      const edgeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.422, 0.004, 0.028), stripeMat);
      edgeTrim.position.set(-0.003, 0.061, 0.11);

      group.add(layer1, layer2, layer3, edgeTrim);
    } else if (itemId === 'obj-material-bowl') {
      // Mangkuk tembikar tanah liat cekung dengan larutan pigmen merah bata
      const clayMat = new THREE.MeshStandardMaterial({ color: 0x7a3d24, roughness: 0.72 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x5c2b17, roughness: 0.76 });
      const liquidMat = new THREE.MeshStandardMaterial({ color: 0xa62c22, roughness: 0.35 });

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.072, 0.072, 22), clayMat);
      bowl.position.y = 0.036;
      bowl.castShadow = true;

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.011, 10, 24), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.071;

      const innerDye = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.012, 20), liquidMat);
      innerDye.position.y = 0.065;

      group.add(bowl, rim, innerDye);
    } else if (itemId === 'obj-natural-pigment') {
      // Wadah guci kecil bertutup kayu berisi serbuk pewarna alami
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9b2c22, roughness: 0.65 });
      const lidMat = new THREE.MeshStandardMaterial({ color: 0x4b2a16, roughness: 0.78 });
      const bandMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.135, 20), bodyMat);
      body.position.y = 0.068;
      body.castShadow = true;

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.073, 0.014, 20), bandMat);
      band.position.y = 0.095;

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.022, 20), lidMat);
      lid.position.y = 0.145;
      lid.castShadow = true;

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), lidMat);
      knob.position.y = 0.162;

      group.add(body, band, lid, knob);
    } else if (itemId === 'obj-simulation-tool') {
      // Pena/kuas bambu tradisional Toraja berujung serat halus
      const bambooMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.58 });
      const ferruleMat = new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.75 });
      const tipMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.8 });

      const brushGroup = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.27, 12), bambooMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.x = -0.025;
      handle.castShadow = true;

      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 12), ferruleMat);
      ferrule.rotation.z = Math.PI / 2;
      ferrule.position.x = 0.118;

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.052, 12), tipMat);
      tip.rotation.z = -Math.PI / 2;
      tip.position.x = 0.156;

      brushGroup.add(handle, ferrule, tip);
      brushGroup.position.y = 0.013;
      brushGroup.rotation.y = 0.35;
      group.add(brushGroup);
    } else {
      // Gulungan benang katun pemintal dengan lilitan merah & flensa kayu
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.78 });
      const threadMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.82 });

      const bottomFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.015, 18), woodMat);
      bottomFlange.position.y = 0.008;

      const threadCore = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.12, 18), threadMat);
      threadCore.position.y = 0.074;
      threadCore.castShadow = true;

      const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.015, 18), woodMat);
      topFlange.position.y = 0.141;

      group.add(bottomFlange, threadCore, topFlange);
    }

    return group;
  }

  getInteractables() {
    return this.interactables;
  }

  onObjectInspected(entry) {
    const item = this.items.find((i) => i.id === entry?.id);
    if (item && !item.inspected) {
      item.inspected = true;
      this.notifyAll();
    }
  }

  onObjectPickedUp(entry) {
    const item = this.items.find((i) => i.id === entry?.id);
    if (item) {
      item.status = 'Diambil';
      this.notifyAll();
    }
  }

  onObjectReturnedToOrigin(entry) {
    const item = this.items.find((i) => i.id === entry?.id);
    if (item && !item.placed) {
      item.status = 'Belum diambil';
      this.notifyAll();
    }
  }

  /** Bahan dianggap terpakai setelah kain selesai dibuat: sembunyikan dari meja agar kain hasil terlihat jelas. */
  consumeMaterials() {
    this.items.forEach((item) => {
      if (item.placed && item.mesh) {
        item.mesh.visible = false;
        item.status = 'Terpakai';
      }
    });
    this.slotIndicators.forEach((s) => {
      s.mesh.visible = false;
    });
    if (this.prepMatMesh) this.prepMatMesh.visible = true;
    this.notifyAll();
  }

  placeHeldItem(heldEntry) {
    const item = this.items.find((i) => i.id === heldEntry?.id);
    if (!item || !item.mesh) {
      if (heldEntry?.id === 'obj-finished-sarita-cloth') {
        this.callbacks.onNotification?.(
          'Kain Sarita yang sudah jadi tidak diletakkan di meja ini. Bawa ke display kain di Galeri Rumah Tongkonan.'
        );
      }
      return false;
    }

    if (item.mesh.parent) {
      item.mesh.parent.remove(item.mesh);
    }
    this.scene.add(item.mesh);
    item.mesh.position.copy(item.slotPos);
    item.mesh.rotation.set(0, this.layout.prep.yaw, 0);

    item.placed = true;
    item.status = 'Siap digunakan';

    const indicator = this.slotIndicators.find((s) => s.itemId === item.id);
    if (indicator) {
      indicator.mesh.material.color.setHex(0x81c784);
      indicator.mesh.material.opacity = 0.7;
    }

    this.notifyAll();
    this.callbacks.onNotification?.(`${item.name} berhasil ditempatkan di Meja Persiapan.`);
    return true;
  }

  tryPlaceAtTable(heldEntry, playerPos) {
    if (!heldEntry || !heldEntry.id?.startsWith('obj-') || !playerPos) return false;
    if (heldEntry.id === 'obj-finished-sarita-cloth') return false;
    const c = this.layout.prep.center;
    const dist = playerPos.distanceTo(new THREE.Vector3(c.x, playerPos.y, c.z));
    if (dist <= 3.8) {
      return this.placeHeldItem(heldEntry);
    }
    return false;
  }

  buildProgressSummary() {
    const inspectedCount = this.items.filter((i) => i.inspected).length;
    const requiredPlacedCount = this.items.filter((i) => i.requiredOnTable && i.placed).length;

    const kainDone = this.items.find((i) => i.id === 'obj-fabric-piece')?.placed || false;
    const wadahDone =
      (this.items.find((i) => i.id === 'obj-material-bowl')?.placed &&
        this.items.find((i) => i.id === 'obj-natural-pigment')?.placed) ||
      false;
    const alatDone = this.items.find((i) => i.id === 'obj-simulation-tool')?.placed || false;
    const inspectDone = inspectedCount >= 3;
    const allPlacedDone = requiredPlacedCount >= 4;

    const steps = [
      {
        title: 'Periksa bahan dan peralatan (Tombol F)',
        detail: `Periksa minimal 3 bahan/alat untuk mengenal kegunaannya (${Math.min(inspectedCount, 3)}/3)`,
        done: inspectDone
      },
      {
        title: 'Ambil & letakkan potongan kain dasar (Tombol E)',
        detail: 'Ambil kain dasar lalu letakkan di Meja Persiapan',
        done: kainDone
      },
      {
        title: 'Siapkan wadah & bahan pewarna alami',
        detail: 'Letakkan wadah pewarna dan serbuk bahan pewarna di Meja Persiapan',
        done: wadahDone
      },
      {
        title: 'Siapkan alat pengaplikasi warna',
        detail: 'Letakkan alat gores/aplikasi warna di Meja Persiapan',
        done: alatDone
      },
      {
        title: 'Tempatkan seluruh bahan di meja persiapan',
        detail: `Letakkan kain, wadah, pewarna, dan alat pada slot meja persiapan (${requiredPlacedCount}/4)`,
        done: allPlacedDone
      },
      {
        title: 'Lakukan aktivitas penyiapan permukaan kain',
        detail: 'Dekati Meja Persiapan dan tekan E untuk meratakan serat kain',
        done: this.surfacePrepared
      }
    ];

    const completedSteps = steps.filter((s) => s.done).length;
    const totalSteps = steps.length;
    const percentage = Math.round((completedSteps / totalSteps) * 100);

    return {
      steps,
      completedSteps,
      totalSteps,
      percentage,
      isCompleted: completedSteps === totalSteps
    };
  }

  notifyAll() {
    this.inventoryStore.notify([...this.items]);
    this.progressStore.notify(this.buildProgressSummary());
  }
}

export default PreparationSystem;
