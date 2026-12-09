import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import * as THREE from 'three';
import { createLegacyWorkshopLayout } from '../environment/workshopLayout.js';
import { ModelLoader } from '../systems/modelLoader.js';

import { PROP_MODEL_FILES } from '../config/modelConfig.js';
import { createFoldedBlacu, createWajan } from './simKit.js';

/**
 * V1.14 — static batching untuk props GLB: model daun bilante (285 mesh),
 * saringan (165) dsb. digabung menjadi satu mesh per material. Tampilan sama,
 * draw call jauh berkurang. Wrapper interaksi tidak tersentuh.
 */
function batchModelMeshes(model) {
  const meshes = [];
  let unsafe = false;
  model.traverse((o) => {
    if (o.isSkinnedMesh || o.isInstancedMesh || o.morphTargetInfluences) unsafe = true;
    if (o.isMesh) meshes.push(o);
  });
  if (unsafe || meshes.length < 12) return;
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const buckets = new Map();
  for (const m of meshes) {
    if (Array.isArray(m.material)) return; // multi-material: biarkan apa adanya
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    Object.keys(g.attributes).forEach((k) => { if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); });
    g.morphAttributes = {};
    const key = `${m.material.uuid}|${Object.keys(g.attributes).sort().join(',')}`;
    if (!buckets.has(key)) buckets.set(key, { mat: m.material, list: [], cast: m.castShadow, recv: m.receiveShadow });
    buckets.get(key).list.push(g);
  }
  const merged = [];
  for (const b of buckets.values()) {
    const geo = mergeGeometries(b.list, false);
    if (!geo) return; // gagal → pertahankan model asli
    const mesh = new THREE.Mesh(geo, b.mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    merged.push(mesh);
  }
  [...model.children].forEach((c) => model.remove(c));
  merged.forEach((m) => model.add(m));
  model.updateMatrixWorld(true);
}

// Objek panjang yang harus berbaring mendatar di meja (seperti pensil), bukan berdiri.
const LAY_FLAT_IDS = new Set(['obj-bamboo', 'obj-pencil', 'obj-wooden-spoon', 'obj-metal-spoon']);
// Objek yang sengaja TIDAK memakai GLB (diganti model prosedural yang lebih sesuai).
const PROCEDURAL_ONLY_IDS = new Set(['obj-blacu', 'obj-pan']);

const PROP_DEFINITIONS = [
  { id:'obj-blacu', name:'Kain Blacu', category:'Bahan', description:'Kain blacu menjadi bahan dasar yang akan melalui proses pemberian warna dasar dan penerapan motif secara langsung.', kind:'cloth' },
  { id:'obj-sandalwood-bark', name:'Kulit Kayu Cendana', category:'Bahan', description:'Kulit kayu cendana digunakan dalam pengolahan bahan pengantik dan pewarna motif.', kind:'bark' },
  { id:'obj-gambir', name:'Gambir', category:'Bahan', description:'Gambir merupakan salah satu bahan campuran pengantik.', kind:'leaves' },
  { id:'obj-slaked-lime', name:'Kapur Sirih', category:'Bahan', description:'Kapur sirih merupakan bahan campuran pengantik.', kind:'powder' },
  { id:'obj-bangle', name:'Bangle', category:'Bahan', description:'Bangle merupakan salah satu bahan campuran pengantik.', kind:'root' },
  { id:'obj-turmeric', name:'Temulawak', category:'Bahan', description:'Temulawak ditumbuk hingga halus sebelum dicampurkan.', kind:'root' },
  { id:'obj-betel-leaf', name:'Daun Sirih', category:'Bahan', description:'Daun sirih termasuk bahan pengolahan pengantik.', kind:'leaves' },
  { id:'obj-bilante-leaf', name:'Daun Bilante', category:'Bahan', description:'Daun bilante termasuk bahan pengolahan pengantik.', kind:'leaves' },
  { id:'obj-pot', name:'Panci', category:'Peralatan', description:'Panci digunakan sebagai wadah utama perebusan bahan pengantik dan pewarna cendana.', kind:'pot' },
  { id:'obj-wooden-spoon', name:'Sendok Kayu', category:'Peralatan', description:'Sendok kayu digunakan untuk mengaduk campuran.', kind:'spoon' },
  { id:'obj-strainer', name:'Saringan', category:'Peralatan', description:'Saringan digunakan untuk memisahkan ampas rebusan.', kind:'strainer' },
  { id:'obj-bucket', name:'Ember', category:'Peralatan', description:'Ember digunakan untuk menampung larutan.', kind:'bucket' },
  { id:'obj-pestle', name:'Alat Penumbuk', category:'Peralatan', description:'Digunakan untuk menghaluskan temulawak.', kind:'pestle' },
  { id:'obj-scissors', name:'Gunting', category:'Peralatan', description:'Gunting digunakan pada aktivitas pemotongan kain.', kind:'scissors' },
  { id:'obj-pan', name:'Wajan', category:'Peralatan', description:'Wajan digunakan untuk mengolah pewarna cendana.', kind:'pan' },
  { id:'obj-metal-spoon', name:'Sendok Besi', category:'Peralatan', description:'Digunakan sebagai alat bantu pengolahan pewarna.', kind:'metalspoon' },
  { id:'obj-plate', name:'Piring', category:'Peralatan', description:'Piring menjadi wadah pewarna cendana.', kind:'plate' },
  { id:'obj-bamboo', name:'Bambu Kecil', category:'Bahan', description:'Bambu kecil menjadi bahan alat pewarna menyerupai kuas.', kind:'bamboo' },
  { id:'obj-pencil', name:'Pensil', category:'Peralatan', description:'Pensil digunakan untuk membuat pola motif.', kind:'pencil' }
];

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color:0x75472b, roughness:.82 }),
  darkWood: new THREE.MeshStandardMaterial({ color:0x422719, roughness:.88 }),
  cream: new THREE.MeshStandardMaterial({ color:0xe9ddc6, roughness:.92 }),
  cloth: new THREE.MeshStandardMaterial({ color:0xf0e5d0, roughness:1 }),
  red: new THREE.MeshStandardMaterial({ color:0x8e2922, roughness:.8 }),
  clay: new THREE.MeshStandardMaterial({ color:0x9a5435, roughness:.85 }),
  metal: new THREE.MeshStandardMaterial({ color:0xaaa49a, metalness:.72, roughness:.32 }),
  green: new THREE.MeshStandardMaterial({ color:0x526c36, roughness:.9 }),
  leaf: new THREE.MeshStandardMaterial({ color:0x42633b, roughness:.95 }),
  bark: new THREE.MeshStandardMaterial({ color:0x59351f, roughness:1 }),
  powder: new THREE.MeshStandardMaterial({ color:0xd8c8a8, roughness:1 }),
  gold: new THREE.MeshStandardMaterial({ color:0xc49a55, metalness:.28, roughness:.55 })
};

export class PreparationSystem {
  constructor(scene, callbacks = {}, layout = null) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.layout = layout || createLegacyWorkshopLayout();
    this.modelLoader = new ModelLoader(scene);
    this.modelLoadPromises = [];
    this.modelLoadReport = { loaded: [], failed: [], scales: {} };

    this.items = PROP_DEFINITIONS.map((def, index) => ({
      ...def,
      index,
      requiredOnTable: true,
      state: 'AVAILABLE',
      previousState: null,
      status: 'Tersedia di meja persediaan',
      inspected: false,
      placed: false,
      mesh: null,
      slotPos: null,
      slotSurfaceY: null,
      description: `${def.name} (${def.category}). ${def.description}`
    }));

    this.interactables = [];
    this.slotIndicators = [];
    this.prepMatMesh = null;
    this.surfacePrepared = false;

    this.inventory = {
      getAllItems: () => this.items,
      subscribe: () => () => {}
    };

    this.progress = {
      getSummary: () => this.buildProgressSummary(),
      subscribe: () => () => {}
    };

    this.spawnPropsAndStations();
  }

  spawnPropsAndStations() {
    if (!this.scene) return;

    const materials = this.items.filter(i => i.category === 'Bahan');
    const tools = this.items.filter(i => i.category === 'Peralatan');

    const placeOnTable = (list, pointFn) => {
      list.forEach((item, index) => {
        const cols = 4;
        const col = index % cols;
        const row = Math.floor(index / cols);

        const dx = (col - 1.5) * 0.39;
        const dz = (
          row - (Math.ceil(list.length / cols) - 1) / 2
        ) * 0.43;

        const pos = pointFn(dx, dz);
        const mesh = this.createRealisticPropMesh(item.kind);
        // Ukuran fallback menjadi acuan ukuran target individual GLB.
        mesh.rotation.y = ((index % 3) - 1) * 0.12;

        // Hitung bounding box setiap objek.
        mesh.updateMatrixWorld(true);

        const localBounds = new THREE.Box3().setFromObject(mesh);
        const localBottom = localBounds.isEmpty()
          ? 0
          : localBounds.min.y;
        const fallbackSize = localBounds.getSize(new THREE.Vector3());
        const targetMaxDimension = Math.max(
          fallbackSize.x, fallbackSize.y, fallbackSize.z, 0.05
        );

        // Bagian bawah objek tepat menyentuh permukaan meja.
        mesh.position.set(
          pos.x,
          pos.y - localBottom + 0.006,
          pos.z
        );
        item.storageSurfaceY = pos.y + 0.006;

        mesh.userData.interactableId = item.id;
        mesh.userData.displayName = item.name;
        mesh.userData.description = item.description;
        mesh.userData.canPickUp = true;
        mesh.userData.canInspect = true;

        mesh.traverse(o => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });

        this.scene.add(mesh);
        item.mesh = mesh;

        // Pertahankan wrapper Group yang sama. Hanya anak visual prosedural
        // yang diganti setelah GLB selesai dimuat secara asynchronous.
        const glbFile = PROCEDURAL_ONLY_IDS.has(item.id) ? null : PROP_MODEL_FILES[item.id];
        if (glbFile) {
          const loadTask = this.replacePropVisualWithGLB(
            item, mesh, glbFile, targetMaxDimension
          );
          this.modelLoadPromises.push(loadTask);
        }

        // Gunakan indeks global agar bahan dan alat tidak
        // memperoleh slot penyimpanan yang sama.
        const tableIndex = this.items.indexOf(item);

        // V1.15.3: semua objek yang diserahkan TETAP TERSIMPAN di SATU meja:
        // "Meja Proses · Alat & Bahan" (bahan dan alat dikelompokkan per baris).
        // Slot (posisi rapi tanpa tumpang tindih) dihitung oleh layoutProcessTables().
        item.homeRotY = mesh.rotation.y;
        item.processTableKey = 'proses';
        item.homeTableName = 'Meja Proses Awal';

        this.interactables.push({
          id: item.id,
          name: item.name,
          interactionType: 'pickup_inspect',
          description: item.description,
          canPickUp: true,
          canInspect: true,
          interactionDistance: 4.8,
          mesh,
          promptText: held =>
            held ? '' : 'E · Ambil objek | F · Periksa objek'
        });
      });
    };

    // Meja bahan.
    placeOnTable(
      materials,
      (dx, dz) => this.layout.storagePoint(dx, dz)
    );

    // Meja peralatan.
    placeOnTable(
      tools,
      (dx, dz) =>
        (this.layout.toolPoint || this.layout.storagePoint)(dx, dz)
    );

    // Papan informasi bahan.
    this.createInventorySign(
      'MEJA BAHAN',
      'BAHAN PEMBUATAN KAIN SARITA',
      this.layout.storage,
      this.layout.storagePoint
    );

    // Papan informasi peralatan.
    this.createInventorySign(
      'MEJA PERALATAN',
      'ALAT PENDUKUNG PRODUKSI',
      this.layout.tools || this.layout.storage,
      this.layout.toolPoint || this.layout.storagePoint
    );

    // V1.15.3: satu meja proses tempat alat & bahan disimpan setelah diserahkan.
    this.buildProcessTables();
    this.layoutProcessTables();

    // V1.15.4: meja lama di dekat Ne' Rante (yang menghalangi kursi) DIHAPUS.
    // Perannya — tempat menyimpan alat & bahan, membuka panel produksi,
    // dan tempat kain jadi muncul — dipindah ke "Meja Proses Awal" baru
    // (meja alat & bahan) yang dibangun oleh buildProcessTables().
  }

  /**
   * Mengganti isi visual wrapper dengan model GLB.
   * Wrapper luar tidak diganti sehingga referensi InteractionManager,
   * pickup, inspect, dan placement tetap menunjuk objek yang sama.
   */
  async replacePropVisualWithGLB(item, wrapper, fileName, targetMaxDimension) {
    const loaded = await this.modelLoader.loadModel(
      fileName,
      null,
      null,
      1,
      { addToScene: false, name: `GLB_${item.id}` }
    );

    if (!loaded?.scene) {
      this.modelLoadReport.failed.push({ id: item.id, file: fileName });
      console.warn(`[PreparationSystem] GLB ${fileName} gagal; fallback dipertahankan.`);
      return false;
    }

    const model = loaded.scene;
    model.updateMatrixWorld(true);
    batchModelMeshes(model);
    if (LAY_FLAT_IDS.has(item.id)) {
      // Alat panjang (bambu, pensil, sendok) dibaringkan mendatar di atas meja.
      const b0 = new THREE.Box3().setFromObject(model);
      const s0 = b0.getSize(new THREE.Vector3());
      if (s0.y >= Math.max(s0.x, s0.z) * 0.9) {
        model.rotation.z = Math.PI / 2;
        model.rotation.y = 0.35;
        model.updateMatrixWorld(true);
      }
    }
    const sourceBounds = new THREE.Box3().setFromObject(model);
    if (sourceBounds.isEmpty()) {
      this.modelLoadReport.failed.push({ id: item.id, file: fileName, reason: 'Bounding box kosong' });
      console.warn(`[PreparationSystem] Bounding box GLB ${fileName} kosong; fallback dipertahankan.`);
      return false;
    }

    const sourceSize = sourceBounds.getSize(new THREE.Vector3());
    const sourceMaxDimension = Math.max(
      sourceSize.x, sourceSize.y, sourceSize.z, 0.0001
    );
    // Uniform scale menjaga proporsi bentuk model Blender.
    const uniformScale = targetMaxDimension / sourceMaxDimension;
    const sourceCenter = sourceBounds.getCenter(new THREE.Vector3());

    model.scale.setScalar(uniformScale);
    model.position.set(
      -sourceCenter.x * uniformScale,
      -sourceBounds.min.y * uniformScale,
      -sourceCenter.z * uniformScale
    );
    model.updateMatrixWorld(true);

    // Pertahankan tekstur/material GLB. Hanya aktifkan shadow pada mesh.
    model.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      node.frustumCulled = true;
      if (node.geometry) node.geometry.computeBoundingSphere();
    });

    // Hapus geometri fallback dari wrapper. Material fallback dipakai bersama
    // oleh objek lain, jadi tidak ikut di-dispose.
    const oldChildren = [...wrapper.children];
    for (const child of oldChildren) {
      wrapper.remove(child);
      child.traverse?.((node) => {
        if (node.isMesh && node.geometry) node.geometry.dispose();
      });
    }

    wrapper.add(model);
    // Origin GLB sudah dinormalisasi ke dasar model (local Y = 0).
    // Selaraskan dasar itu tepat ke permukaan meja asal.
    if (Number.isFinite(item.storageSurfaceY)) {
      wrapper.position.y = item.storageSurfaceY;
    }
    wrapper.userData.interactableId = item.id;
    wrapper.userData.displayName = item.name;
    wrapper.userData.description = item.description;
    wrapper.userData.canPickUp = true;
    wrapper.userData.canInspect = true;
    wrapper.userData.glbFile = fileName;
    wrapper.userData.glbScale = uniformScale;
    wrapper.updateMatrixWorld(true);

    this.modelLoadReport.loaded.push({ id: item.id, file: fileName });
    this.modelLoadReport.scales[item.id] = Number(uniformScale.toFixed(6));
    console.info(
      `[PreparationSystem] GLB terpasang: ${item.name} (${fileName}), ` +
      `skala ${uniformScale.toFixed(5)}, target ${targetMaxDimension.toFixed(3)} m`
    );
    return true;
  }

  async waitForModels() {
    const result = await Promise.allSettled(this.modelLoadPromises);
    // Ukuran model GLB sudah final → susun ulang slot agar tidak ada yang bertumpuk.
    this.layoutProcessTables();
    return result;
  }

  /* ================================================================
     V1.15.2 — MEJA PROSES · BAHAN & MEJA PROSES · ALAT
     Dua meja di sudut belakang-kiri rumah produksi (dekat Meja Proses Awal).
     Koordinat ditulis relatif terhadap Meja Proses Awal (prepPoint dx/dz)
     sehingga ikut bergeser bila rumah produksi dipindah/diputar.
     ================================================================ */
  getProcessTableDefs() {
    return {
      // Satu meja, sejajar (horizontal) dengan Meja Proses Awal dan meja-meja lain di ruangan:
      // sisi panjangnya searah dinding samping. Panjang 1.9 m, lebar 1.45 m.
      // V1.15.4: dibuat lebih lebar (1.65 m) agar tersedia tempat kain jadi.
      proses: { dx: 0.35, dz: -1.525, width: 1.65, length: 1.9, title: 'MEJA PROSES AWAL', sub: 'Alat & bahan siap · kain jadi' }
    };
  }

  buildProcessTables() {
    if (!this.scene || this.processTables) return;
    const yaw = this.layout.prep.yaw || 0;
    const topY = this.layout.prep.center.y;
    const defs = this.getProcessTableDefs();
    this.processTables = {};

    const woodTop = new THREE.MeshStandardMaterial({ color: 0x8a5535, roughness: 0.78 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x4a2b1b, roughness: 0.86 });
    const runnerMat = new THREE.MeshStandardMaterial({ color: 0xb99863, roughness: 0.95 });
    const legH = Math.max(0.3, topY - (this.layout.floorY ?? (topY - 0.88)) - 0.06);

    Object.entries(defs).forEach(([key, def]) => {
      const group = new THREE.Group();
      group.name = 'Meja_Proses_Alat_Bahan';
      group.position.copy(this.layout.prepPoint(def.dx, def.dz));
      group.position.y = topY;
      // sumbu Z lokal (panjang meja) dibuat sejajar sisi panjang Meja Proses Awal
      group.rotation.y = yaw + Math.PI / 2;

      // lokal: sumbu X = lebar meja (0.85 m), sumbu Z = panjang meja (2.1 m)
      const top = new THREE.Mesh(new THREE.BoxGeometry(def.width, 0.06, def.length), woodTop);
      top.position.y = -0.03;
      const apron = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.08, 0.1, def.length - 0.08), woodDark);
      apron.position.y = -0.11;
      const runner = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.16, 0.006, def.length - 0.2), runnerMat);
      runner.position.y = 0.003;
      group.add(top, apron, runner);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, legH, 0.07), woodDark);
        leg.position.set(sx * (def.width / 2 - 0.07), -legH / 2 - 0.06, sz * (def.length / 2 - 0.08));
        group.add(leg);
      });
      // papan nama menempel di sisi meja yang terlihat dari lorong (tidak memakan tempat di atas meja)
      const label = this.createTableLabel(def.title, def.sub);
      // papan nama di ujung meja yang menghadap lorong
      label.position.set(0, -0.1, def.length / 2 + 0.013);
      group.add(label);

      group.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      this.scene.add(group);
      group.updateMatrixWorld(true);

      // zona interaksi: menekan E di meja ini juga menyimpan objek yang dibawa
      const zone = new THREE.Mesh(
        new THREE.BoxGeometry(def.width, 0.5, def.length),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      zone.position.y = -0.2;
      zone.name = `${group.name}_InteractionZone`;
      group.add(zone);
      this.interactables.push({
        id: 'station-preparation-table',
        name: 'Meja Proses Awal Sarita',
        interactionType: 'station',
        canPickUp: false,
        canInspect: false,
        interactionDistance: 4.8,
        mesh: zone,
        promptText: (held) => (held && held.id?.startsWith('obj-')
          ? `E · Simpan ${held.name} di Meja Proses Awal`
          : 'Meja proses awal — persiapan produksi'),
        onInteract: (held) => {
          if (held && held.id?.startsWith('obj-')) {
            this.placeHeldItem(held);
          } else if (!held) {
            this.callbacks.onOpenCraftingPanel?.();
          }
        }
      });

      // batas dunia (AABB) untuk collider
      const box = new THREE.Box3().setFromObject(top);
      this.processTables[key] = { def, group, box, key };
    });
  }

  /** Papan nama kecil berbingkai emas untuk meja proses. */
  createTableLabel(title, sub) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#2a160e';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#d4a359';
    g.lineWidth = 8;
    g.strokeRect(5, 5, 502, 118);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f4d18d';
    g.font = 'bold 44px Georgia, serif';
    g.fillText(title, 256, 50);
    g.fillStyle = '#f0e2c8';
    g.font = '24px Arial, sans-serif';
    g.fillText(sub, 256, 96);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.155, 0.02),
      [
        MAT.darkWood, MAT.darkWood, MAT.darkWood, MAT.darkWood,
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }),
        MAT.darkWood
      ]
    );
    const g2 = new THREE.Group();
    g2.add(board);
    g2.name = `Label_${title.replace(/[^A-Z]+/gi, '_')}`;
    return g2;
  }

  /** Daftarkan collider kedua meja proses (dipanggil main.js setelah sistem tabrakan siap). */
  registerProcessTableColliders(collisionSystem) {
    if (!collisionSystem?.addBox || !this.processTables) return;
    Object.values(this.processTables).forEach((t) => {
      collisionSystem.addBox(t.box.min.x - 0.04, t.box.min.z - 0.04, t.box.max.x + 0.04, t.box.max.z + 0.04,
        `meja_proses_${t.key}`, 0, t.box.max.y + 0.1);
    });
  }

  /** Ukuran tapak objek (lebar X, panjang Z) pada rotasi 0, dalam satuan dunia. */
  measureFootprint(item) {
    const mesh = item.mesh;
    if (!mesh) return { sx: 0.25, sz: 0.25 };
    const parent = mesh.parent;
    const saved = { pos: mesh.position.clone(), rot: mesh.rotation.clone() };
    if (parent && parent !== this.scene) this.scene.add(mesh); // sementara (mis. sedang dipegang)
    mesh.position.set(0, -500, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    mesh.position.copy(saved.pos);
    mesh.rotation.copy(saved.rot);
    if (parent && parent !== this.scene) parent.add(mesh);
    mesh.updateMatrixWorld(true);
    if (box.isEmpty()) return { sx: 0.25, sz: 0.25 };
    return { sx: box.max.x - box.min.x, sz: box.max.z - box.min.z };
  }

  /**
   * Susun slot rapi per meja: objek disusun berbaris (2 atau 3 baris) di sepanjang
   * meja, dengan sisi panjang objek diputar agar muat dan jarak dibagi rata.
   * Objek yang sudah tersimpan langsung dipindah ke slot barunya.
   */
  layoutProcessTables() {
    if (!this.processTables) return;
    const yaw = (this.layout.prep.yaw || 0) + Math.PI / 2;
    const margin = 0.06;
    const gapMin = 0.04;
    Object.values(this.processTables).forEach((table) => {
      const { def, group } = table;
      const list = this.items.filter((i) => i.processTableKey === table.key && i.mesh);
      const L = def.length - 2 * margin - 0.1;
      const D = def.width - 2 * margin;
      const fps = list.map((item) => ({ item, ...this.measureFootprint(item) }));
      // V1.15.4: slot cadangan untuk kain Sarita jadi (0.47 × 0.72 m) agar tidak menimpa alat/bahan
      const CLOTH_SLOT = { item: { id: '__cloth__' }, sx: 0.47, sz: 0.72, isCloth: true };
      fps.push(CLOTH_SLOT);

      // Shelf packing (First-Fit Decreasing Height):
      // objek diurutkan dari yang paling "dalam"; tiap objek masuk ke baris pertama
      // yang masih muat (boleh diputar 90° bila lebih hemat tempat), jika tidak muat
      // dibuatkan baris baru. Hasilnya baris-baris rapi tanpa tumpang tindih.
      const sorted = fps.map((f) => ({ ...f, a: Math.max(f.sx, f.sz), b: Math.min(f.sx, f.sz) }))
        .sort((p, q) => q.b - p.b || q.a - p.a);
      const rows = [];
      const rotFor = (f, along) => (Math.abs(along - f.sx) < 1e-6 && f.sx !== f.sz ? Math.PI / 2 : 0);
      sorted.forEach((f) => {
        let placed = false;
        for (const row of rows) {
          // coba melintang (sisi panjang ke arah lebar meja) lalu memanjang
          for (const [along, depth] of [[f.b, f.a], [f.a, f.b]]) {
            if (depth <= row.depth + 1e-6 && row.used + along <= L + 1e-6) {
              row.items.push({ ...f, along, depth, r: rotFor(f, along) });
              row.used += along + gapMin;
              placed = true;
              break;
            }
          }
          if (placed) break;
        }
        if (!placed) {
          rows.push({ depth: f.b, used: f.a + gapMin, items: [{ ...f, along: f.a, depth: f.b, r: rotFor(f, f.a) }] });
        }
      });
      const plan = { rows, depthSum: rows.reduce((sum, r) => sum + r.depth, 0) };

      // posisi baris melintang meja: sisa kedalaman dibagi rata sebagai jarak antarbaris
      const depthScale = plan.depthSum > D ? D / plan.depthSum : 1;
      const rowGap = Math.max(0, (D - plan.depthSum * depthScale) / (plan.rows.length + 1));
      let x = -D / 2 + rowGap;
      plan.rows.forEach((row) => {
        const lx = x + (row.depth * depthScale) / 2;
        x += row.depth * depthScale + rowGap;
        const total = row.items.reduce((sum, o) => sum + o.along, 0);
        const scale = total > L ? L / total : 1; // sangat padat → rapatkan
        const gap = Math.max(0, (L - total * scale) / (row.items.length + 1));
        let z = -L / 2 + gap;
        row.items.forEach((o) => {
          const lz = z + (o.along * scale) / 2;
          z += o.along * scale + gap;
          const world = group.localToWorld(new THREE.Vector3(lx, 0, lz));
          if (o.isCloth) {
            // titik & arah kain jadi (dipakai FinishingSystem lewat layout.clothPoint / clothYaw)
            const clothPos = new THREE.Vector3(world.x, group.position.y + 0.006, world.z);
            this.layout.clothPoint = () => clothPos.clone();
            this.layout.clothYaw = yaw + o.r;
            return;
          }
          o.item.slotPos = new THREE.Vector3(world.x, group.position.y, world.z);
          o.item.slotSurfaceY = group.position.y + 0.006;
          o.item.slotRotY = yaw + o.r;
          if (o.item.placed && o.item.mesh && o.item.mesh.parent === this.scene) {
            this.moveItemToSlot(o.item);
          }
        });
      });
    });
  }

  moveItemToSlot(item) {
    if (!item?.mesh || !item.slotPos) return;
    item.mesh.rotation.set(0, item.slotRotY ?? 0, 0);
    item.mesh.position.set(item.slotPos.x, item.slotSurfaceY, item.slotPos.z);
    this.snapMeshBottomToSurface(item.mesh, item.slotSurfaceY);
    // pusatkan tapak objek tepat di slot (model GLB tidak selalu berpusat di origin)
    const box = new THREE.Box3().setFromObject(item.mesh);
    if (!box.isEmpty()) {
      const c = box.getCenter(new THREE.Vector3());
      item.mesh.position.x += item.slotPos.x - c.x;
      item.mesh.position.z += item.slotPos.z - c.z;
      item.mesh.updateMatrixWorld(true);
    }
  }

  createInventorySign(title, subtitle, tableLayout, pointFn) {
    if (!this.scene || !tableLayout || !pointFn) return;

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 360;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2a160e';
    ctx.fillRect(0, 0, 1024, 360);

    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, 1000, 336);

    ctx.strokeStyle = 'rgba(212,163,89,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, 956, 292);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#f4d18d';
    ctx.font = 'bold 76px Georgia, serif';
    ctx.fillText(title, 512, 145);

    ctx.fillStyle = '#f5e8d2';
    ctx.font = '34px Arial, sans-serif';
    ctx.fillText(subtitle, 512, 238);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.52, 0.07),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.78,
        metalness: 0.02
      })
    );

    // Papan dinaikkan agar tidak tertutup meja dari sudut
    // pandang pemain first-person.
    const pos = pointFn(0, -0.92);

    board.position.set(
      pos.x,
      tableLayout.center.y + 1.28,
      pos.z
    );

    board.rotation.y = tableLayout.yaw || 0;
    board.castShadow = true;
    board.receiveShadow = true;
    board.name = `Inventory_Sign_${title.replace(/\s+/g, '_')}`;

    this.scene.add(board);
  }

  createRealisticPropMesh(kind) {
    const g = new THREE.Group();

    const add = (
      geo, mat,
      x = 0, y = 0, z = 0,
      rx = 0, ry = 0, rz = 0
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      g.add(m);
      return m;
    };

    const cylinder = (
      r1, r2, h, mat,
      x = 0, y = 0, z = 0, seg = 20
    ) => add(
      new THREE.CylinderGeometry(r1, r2, h, seg),
      mat, x, y, z
    );

    if (kind === 'cloth') {
      // V1.12: kain blacu terlipat prosedural (lapisan kain lunak dengan lipatan
      // dan kerutan) menggantikan kain_blacu.glb. File GLB tetap disimpan di proyek.
      g.add(createFoldedBlacu({ width: 0.36, depth: 0.26, layers: 6 }));

    } else if (kind === 'bark') {
      for (let i = 0; i < 5; i++) {
        const b = add(
          new THREE.CylinderGeometry(.025,.04,.24,7),
          MAT.bark,
          (i-2)*.045,.045,0,
          0,0,(i%2)*.18
        );

        b.rotation.z = (i-2)*.12;
      }

      add(
        new THREE.BoxGeometry(.22,.018,.12),
        MAT.darkWood,0,.02,0
      );

    } else if (kind === 'leaves') {
      for (let i = 0; i < 5; i++) {
        const leaf = add(
          new THREE.SphereGeometry(.075,10,7),
          MAT.leaf,
          (i-2)*.055,.045,(i%2)*.045
        );

        leaf.scale.set(.65,.12,1.6);
        leaf.rotation.y = i*.45;
      }

      add(
        new THREE.CylinderGeometry(.012,.012,.24,8),
        MAT.green,0,.035,0,0,0,Math.PI/2
      );

    } else if (kind === 'powder') {
      add(
        new THREE.CylinderGeometry(.105,.09,.055,18),
        MAT.clay,0,.03,0
      );

      add(
        new THREE.SphereGeometry(.075,14,8),
        MAT.powder,0,.065,0
      ).scale.y = .3;

    } else if (kind === 'root') {
      for (let i = 0; i < 3; i++) {
        add(
          new THREE.CapsuleGeometry(.035,.17,4,8),
          i===0 ? MAT.gold : MAT.bark,
          (i-1)*.07,.05,0,
          0,0,(i-1)*.4
        );
      }

    } else if (kind === 'pot') {
      cylinder(.15,.105,.18,MAT.clay,0,.10,0,24);

      add(
        new THREE.TorusGeometry(.13,.012,8,24),
        MAT.darkWood,0,.195,0,Math.PI/2
      );

      cylinder(.12,.12,.012,MAT.darkWood,0,.19,0,24);

      add(
        new THREE.TorusGeometry(.045,.009,8,16),
        MAT.darkWood,.16,.13,0,Math.PI/2
      );

    } else if (kind === 'spoon' || kind === 'metalspoon') {
      const mat = kind === 'spoon' ? MAT.wood : MAT.metal;

      const bowl = add(
        new THREE.SphereGeometry(.055,14,8),
        mat,-.09,.035,0
      );

      bowl.scale.set(1,.25,1.35);

      add(
        new THREE.CylinderGeometry(.012,.009,.25,10),
        mat,.045,.045,0,0,0,Math.PI/2
      );

    } else if (kind === 'strainer') {
      cylinder(.12,.105,.025,MAT.metal,0,.055,0,24);

      add(
        new THREE.TorusGeometry(.115,.009,8,24),
        MAT.metal,0,.07,0,Math.PI/2
      );

      add(
        new THREE.CylinderGeometry(.012,.012,.24,10),
        MAT.wood,.20,.055,0,0,0,Math.PI/2
      );

      for (let i = -2; i <= 2; i++) {
        add(
          new THREE.BoxGeometry(.002,.002,.19),
          MAT.metal,i*.035,.07,0
        );
      }

    } else if (kind === 'bucket') {
      cylinder(.12,.085,.20,MAT.clay,0,.11,0,24);

      add(
        new THREE.TorusGeometry(.105,.009,8,24),
        MAT.metal,0,.215,0,Math.PI/2
      );

      add(
        new THREE.TorusGeometry(.13,.007,8,24),
        MAT.metal,0,.20,0,Math.PI/2
      );

      add(
        new THREE.TorusGeometry(.105,.006,8,24),
        MAT.metal,0,.22,0,Math.PI/2
      );

    } else if (kind === 'pestle') {
      cylinder(.055,.045,.12,MAT.darkWood,0,.065,0,16);
      cylinder(.018,.025,.24,MAT.wood,0,.23,0,14);

      add(
        new THREE.SphereGeometry(.04,12,8),
        MAT.wood,0,.36,0
      );

    } else if (kind === 'scissors') {
      for (const z of [-.045,.045]) {
        add(
          new THREE.TorusGeometry(.045,.009,8,18),
          MAT.metal,-.10,.045,z,Math.PI/2
        );

        add(
          new THREE.BoxGeometry(.20,.008,.012),
          MAT.metal,.02,.045,z,0,0,-.25
        );
      }

      add(
        new THREE.SphereGeometry(.018,10,8),
        MAT.gold,0,.045,0
      );

    } else if (kind === 'pan') {
      // V1.14: wajan besi cekung prosedural (wajan.glb tetap disimpan, tidak dipakai
      // karena bentuk mangkuknya terlihat cembung).
      g.add(createWajan({ radius: 0.2, depth: 0.085 }));

    } else if (kind === 'plate') {
      add(
        new THREE.CylinderGeometry(.16,.13,.025,28),
        MAT.cream,0,.025,0
      );

      add(
        new THREE.TorusGeometry(.14,.012,8,28),
        MAT.gold,0,.04,0,Math.PI/2
      );

      add(
        new THREE.CircleGeometry(.105,24),
        new THREE.MeshStandardMaterial({
          color:0x8f2922,
          roughness:.45
        }),
        0,.04,0,-Math.PI/2
      );

    } else if (kind === 'bamboo') {
      add(
        new THREE.CylinderGeometry(.018,.014,.32,12),
        MAT.gold,0,.16,0,0,0,Math.PI/2
      );

      add(
        new THREE.CylinderGeometry(.019,.019,.025,12),
        MAT.darkWood,.12,.16,0,0,0,Math.PI/2
      );

      for (const x of [-.08,.08]) {
        add(
          new THREE.TorusGeometry(.018,.003,6,12),
          MAT.green,x,.16,0,0,Math.PI/2
        );
      }

    } else if (kind === 'pencil') {
      add(
        new THREE.CylinderGeometry(.009,.009,.30,8),
        MAT.red,0,.15,0,0,0,Math.PI/2
      );

      add(
        new THREE.ConeGeometry(.009,.035,8),
        MAT.wood,.168,.15,0,0,0,-Math.PI/2
      );

      add(
        new THREE.CylinderGeometry(.01,.01,.025,8),
        MAT.gold,-.16,.15,0,0,0,Math.PI/2
      );
    }

    return g;
  }

  getInteractables() {
    return this.interactables;
  }

  restoreCollectedMaterials(ids = []) {
    const collected = new Set(ids);

    this.items.forEach(item => {
      if (!collected.has(item.id) || !item.mesh) return;

      this.scene.add(item.mesh);
      item.mesh.visible = true;
      this.moveItemToSlot(item);

      item.placed = true;
      item.state = 'STORED';
      item.status = `Tersimpan di ${item.homeTableName || 'meja proses'}`;
    });
  }

  onObjectInspected(entry) {
    const item = this.items.find(i => i.id === entry?.id);

    if (item && !item.inspected) {
      item.inspected = true;
      this.callbacks.onObjectInspected?.(item);
    }
  }

  onObjectPickedUp(entry) {
    const item = this.items.find(i => i.id === entry?.id);

    if (item) {
      item.previousState = item.state || 'AVAILABLE';
      item.state = 'CARRIED';
      item.placed = false;
      item.status = 'Sedang dibawa';

      this.callbacks.onMaterialCollected?.(item.id, item);

      this.callbacks.onNotification?.(
        `${item.name} diambil. Simpan di ${item.homeTableName || 'meja proses'} dengan tombol E, atau tekan R untuk mengembalikan.`
      );
    }
  }

  onObjectReturnedToOrigin(entry) {
    const item = this.items.find(i => i.id === entry?.id);

    if (item) {
      item.state = item.previousState || 'AVAILABLE';
      item.placed = item.state === 'STORED';

      item.status = item.placed
        ? `Tersimpan di ${item.homeTableName || 'meja proses'}`
        : 'Tersedia di meja persediaan';

      item.previousState = null;
    }
  }

  placeHeldItem(entry) {
    const item = this.items.find(i => i.id === entry?.id);

    if (!item || !item.mesh) return false;

    // Pindahkan mesh dari tangan ke scene.
    this.scene.add(item.mesh);
    item.mesh.visible = true;

    // Simpan di slot rapi pada Meja Proses · Bahan / Meja Proses · Alat.
    this.moveItemToSlot(item);

    item.placed = true;
    item.state = 'STORED';
    item.status = `Tersimpan di ${item.homeTableName || 'meja proses'}`;

    // Perbarui lokasi asal terakhir.
    // Tombol R selanjutnya akan mengembalikan objek ke lokasi
    // terakhir, bukan membuat objek kembali di meja persediaan.
    entry.originParent = this.scene;
    entry.originPosition = item.mesh.position.clone();
    entry.originRotation = item.mesh.rotation.clone();
    entry.originScale = item.mesh.scale.clone();

    this.callbacks.onNotification?.(
      `${item.name} tersimpan ✓ di ${item.homeTableName || 'meja proses'}.`
    );

    return true;
  }

  snapMeshBottomToSurface(mesh, surfaceY) {
    if (!mesh) return;

    mesh.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(mesh);

    if (bounds.isEmpty()) return;

    mesh.position.y += surfaceY - bounds.min.y + 0.006;

    mesh.updateMatrixWorld(true);
  }

  tryPlaceAtTable(entry, playerPos) {
    if (
      !entry ||
      !entry.id?.startsWith('obj-') ||
      !playerPos
    ) {
      return false;
    }

    const c = this.layout.prep.center;

    if (
      playerPos.distanceTo(
        new THREE.Vector3(c.x, playerPos.y, c.z)
      ) <= 3.8
    ) {
      return this.placeHeldItem(entry);
    }

    return false;
  }

  consumeMaterials() {
    this.items.forEach(item => {
      if (item.placed && item.mesh) {
        // V1.15.2: alat & bahan tetap terlihat rapi di meja prosesnya.
        item.state = 'USED';
        item.status = 'Sudah digunakan';
      }
    });

    this.slotIndicators.forEach(s => {
      s.mesh.visible = false;
    });
  }

  /**
   * V1.13 — Setelah kain dipajang, alat & bahan kembali tersedia (V1.15.1: di
   * Meja Bahan & Meja Peralatan) sehingga produksi dapat diulang tanpa mengumpulkan ulang.
   */
  replenishMaterials() {
    this.items.forEach((item) => {
      if (item.state !== 'USED' || !item.mesh) return;
      item.mesh.visible = true;
      item.state = 'STORED';
      item.placed = true;
      item.status = `Tersimpan di ${item.homeTableName || 'meja proses'}`;
    });
  }

  buildProgressSummary() {
    const collected = this.items.filter(
      i => i.state !== 'AVAILABLE'
    ).length;

    const placed = this.items.filter(
      i => i.placed
    ).length;

    return {
      steps: [{
        title: 'Ambil semua bahan dan alat dari meja persediaan',
        detail: `${collected}/${this.items.length} objek telah diambil`,
        done: collected === this.items.length
      }],

      completedSteps: collected === this.items.length ? 1 : 0,
      totalSteps: 1,

      percentage: Math.round(
        collected / this.items.length * 100
      ),

      isCompleted: collected === this.items.length,
      placedCount: placed
    };
  }
}

export default PreparationSystem;