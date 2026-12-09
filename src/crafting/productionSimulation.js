import * as THREE from 'three';
import {
  Sequencer, moveTo, wait, ease, easeOut, clamp01, lerp,
  ClothSheet, buildTungku, makeToolPivot, createFoldedBlacu
} from './simKit.js';
import { SARITA_MOTIFS } from '../config/motifData.js';

/**
 * ProductionSimulation (V1.12)
 * ------------------------------------------------------------------
 * Simulasi 3D gaya "cooking simulator" untuk Stasiun 2–4 pembuatan kain Sarita.
 *
 * ID stasiun simulasi (dipertahankan dari versi lama agar kompatibel):
 *   2 = Stasiun 2 · Aktivitas 1–3 (pencampuran, pemasakan, penyaringan pengantik)
 *   4 = Stasiun 2 · Aktivitas 4   (pewarna kulit kayu cendana + alat pengoles bambu)
 *   3 = Stasiun 3 · Aktivitas 1   (pencelupan & pengeringan kain, 3 siklus)
 *   5 = Stasiun 3 · Aktivitas 2   (pemotongan kain & pembuatan pola pensil)
 *   6 = Stasiun 4                 (penerapan tepi & motif, pengeringan, pemeriksaan)
 *
 * Prinsip:
 *  - Satu jalur aksi (tombol E dari FirstPersonControls -> interactCenter()).
 *  - Setiap aksi: validasi objek + tahap -> animasi (Sequencer, delta time) ->
 *    perubahan visual -> perubahan state -> onProgress(status).
 *  - State logika berubah di akhir animasi. Jika pemain keluar di tengah animasi,
 *    Sequencer.flush() menuntaskan animasi seketika sehingga progres tidak pernah
 *    "tergantung" dan tidak ada callback yang terpanggil dua kali.
 *  - Satuan koordinat lokal grup simulasi (grup diskalakan 0.5 di dunia).
 */

const SIM_VERSION = 12;
const TABLE_Y = 0.82;
const REQUIRED_DIPS = 3;
const STIRS = 3;
const POUNDS = 5;
const BORDER_TARGET = 0.8;
const MOTIF_TARGET = 0.7;
const DONE_STEP = { 2: 'done', 3: 'complete', 4: 'done', 5: 'ready', 6: 'complete' };
const INGREDIENTS = [
  'obj-sandalwood-bark', 'obj-gambir', 'obj-slaked-lime',
  'obj-bangle', 'obj-betel-leaf', 'obj-bilante-leaf'
];
const DYE_LEVELS = [0.5, 0.78, 0.95];
const MORDANT_COLOR = new THREE.Color(0xa0782f);
const WATER_COLOR = new THREE.Color(0x7d8e86);
const SANDAL_DYE = new THREE.Color(0x7c1d1c);

/** Informasi aktivitas per tahap — sumber tunggal judul & keterangan untuk UI. */
export const ACTIVITY_INFO = {
  2: [
    { steps: ['ingredients', 'stir'], no: 1, title: 'Pencampuran Bahan Pengantik',
      desc: 'Masukkan enam bahan pengantik ke panci satu per satu, lalu aduk campuran dengan sendok kayu.' },
    { steps: ['cook', 'cooking'], no: 2, title: 'Pemasakan Bahan Pengantik',
      desc: 'Nyalakan tungku dan rebus campuran hingga berubah menjadi larutan kecokelatan.' },
    { steps: ['strain', 'strain-pot', 'pouring', 'pound-place', 'pound', 'plate-mixture', 'combine', 'done'], no: 3,
      title: 'Penyaringan & Bahan Tambahan',
      desc: 'Saring rebusan ke ember, tumbuk temulawak hingga halus, lalu campurkan ke larutan di ember.' }
  ],
  4: [
    { steps: ['dye-setup', 'dye-ingredients', 'dye-stir', 'dye-cook', 'dye-cooking', 'dye-pour', 'dye-tool', 'done'], no: 4,
      title: 'Pewarna Cendana & Alat Pengoles',
      desc: 'Rebus kulit kayu cendana di wajan hingga merah tua, tuang ke piring, lalu siapkan bambu kecil sebagai alat pengoles.' }
  ],
  3: [
    { steps: ['cloth', 'dip', 'dry', 'drying', 'complete'], no: 1, title: 'Pencelupan & Pengeringan Kain',
      desc: 'Celupkan kain blacu ke larutan pengantik, jemur di rak, ulangi hingga tiga kali.' }
  ],
  5: [
    { steps: ['lay-cloth', 'cut-cloth', 'draw-pattern', 'ready'], no: 2, title: 'Pemotongan Kain & Pembuatan Pola',
      desc: 'Bentangkan kain, rapikan tepinya dengan gunting, lalu gambar pola motif dengan pensil.' }
  ],
  6: [
    { steps: ['smooth-cloth'], no: 1, title: 'Persiapan Kain', desc: 'Ratakan kain berpola dan beri pemberat di sudutnya.' },
    { steps: ['prep-dye'], no: 2, title: 'Persiapan Warna', desc: 'Dekatkan piring pewarna cendana ke kain.' },
    { steps: ['take-bamboo'], no: 3, title: 'Menyiapkan Bambu Pengoles', desc: 'Ambil bambu kecil, lalu celupkan ujungnya ke pewarna.' },
    { steps: ['paint-border'], no: 4, title: 'Penerapan Garis Tepi', desc: 'Oleskan pewarna pada pinggiran kain sampai rapi.' },
    { steps: ['paint-motif'], no: 5, title: 'Penerapan Motif', desc: 'Oleskan pewarna mengikuti garis pola motif.' },
    { steps: ['hang-cloth', 'finishing-drying'], no: 6, title: 'Penyelesaian & Pengeringan', desc: 'Angkat pemberat dan jemur kain bermotif hingga kering.' },
    { steps: ['inspect', 'complete'], no: 7, title: 'Pemeriksaan Hasil Akhir', desc: 'Periksa kain Sarita yang telah selesai.' }
  ]
};

export const STATION_TITLE = {
  2: 'Stasiun 2 — Pengolahan Bahan Pengantik',
  4: 'Stasiun 2 — Pewarna Cendana & Alat Pengoles',
  3: 'Stasiun 3 — Pencelupan Kain',
  5: 'Stasiun 3 — Pemotongan & Pola',
  6: 'Stasiun 4 — Penerapan Motif & Finishing'
};

/** V1.15 — label tahapan (untuk daftar tahapan di panel detail). */
export const STEP_LABEL = {
  ingredients: 'Masukkan 6 bahan pengantik ke panci', stir: 'Aduk campuran dengan sendok kayu',
  cook: 'Nyalakan tungku', cooking: 'Tunggu rebusan berubah warna',
  strain: 'Pasang saringan di atas ember', 'strain-pot': 'Tuang rebusan melalui saringan', pouring: 'Tunggu penyaringan selesai',
  'pound-place': 'Masukkan temulawak ke lesung', pound: 'Tumbuk temulawak', 'plate-mixture': 'Pindahkan temulawak ke piring',
  combine: 'Campurkan ke larutan di ember',
  'dye-setup': 'Letakkan wajan di tungku & isi air', 'dye-ingredients': 'Masukkan kulit kayu cendana',
  'dye-stir': 'Aduk dengan sendok besi', 'dye-cook': 'Nyalakan tungku', 'dye-cooking': 'Rebus hingga merah tua',
  'dye-pour': 'Tuang pewarna ke piring', 'dye-tool': 'Siapkan bambu pengoles',
  cloth: 'Bentangkan kain blacu', dip: 'Celupkan kain ke larutan', dry: 'Jemur kain di rak', drying: 'Tunggu kain kering',
  'lay-cloth': 'Bentangkan kain di meja', 'cut-cloth': 'Rapikan tepi dengan gunting', 'draw-pattern': 'Gambar pola dengan pensil',
  'smooth-cloth': 'Ratakan kain & pasang pemberat', 'prep-dye': 'Dekatkan piring pewarna', 'take-bamboo': 'Ambil bambu pengoles',
  'paint-border': 'Oleskan garis tepi', 'paint-motif': 'Oleskan motif', 'hang-cloth': 'Jemur kain bermotif',
  'finishing-drying': 'Tunggu pewarna kering', inspect: 'Periksa hasil akhir'
};

/** V1.15 — perintah utama singkat per tahap (untuk HUD ringkas). */
const STEP_COMMAND = {
  ingredients: 'Masukkan Bahan', stir: 'Aduk Bahan', cook: 'Nyalakan Tungku', cooking: 'Tunggu Rebusan',
  strain: 'Pasang Saringan', 'strain-pot': 'Saring Rebusan', pouring: 'Tunggu Penyaringan',
  'pound-place': 'Siapkan Lesung', pound: 'Tumbuk Bahan', 'plate-mixture': 'Pindahkan ke Piring', combine: 'Campurkan Larutan',
  'dye-setup': 'Siapkan Wajan', 'dye-ingredients': 'Masukkan Cendana', 'dye-stir': 'Aduk Bahan', 'dye-cook': 'Nyalakan Tungku',
  'dye-cooking': 'Tunggu Rebusan', 'dye-pour': 'Tuang Pewarna', 'dye-tool': 'Siapkan Alat Pengoles',
  cloth: 'Ambil Kain Blacu', dip: 'Celupkan Kain', dry: 'Jemur Kain', drying: 'Tunggu Kain Kering',
  'lay-cloth': 'Bentangkan Kain', 'cut-cloth': 'Rapikan Tepi Kain', 'draw-pattern': 'Gambar Pola',
  'smooth-cloth': 'Ratakan Kain', 'prep-dye': 'Siapkan Pewarna', 'take-bamboo': 'Ambil Bambu',
  'paint-border': 'Oles Garis Tepi', 'paint-motif': 'Oles Motif', 'hang-cloth': 'Jemur Kain', 'finishing-drying': 'Tunggu Kering',
  inspect: 'Periksa Hasil'
};

/** V1.15 — alat/bahan yang dipakai tiap tahap (untuk daftar bahan di panel detail). */
const STEP_ITEMS = {
  ingredients: [...INGREDIENTS, 'obj-pot'], stir: ['obj-wooden-spoon'], cook: ['obj-pot'],
  strain: ['obj-strainer', 'obj-bucket'], 'strain-pot': ['obj-pot'], 'pound-place': ['obj-turmeric', 'obj-pestle'],
  pound: ['obj-pestle'], 'plate-mixture': ['obj-plate'], combine: ['obj-bucket'],
  'dye-setup': ['obj-pan'], 'dye-ingredients': ['obj-sandalwood-dye'], 'dye-stir': ['obj-metal-spoon'],
  'dye-pour': ['obj-plate'], 'dye-tool': ['obj-bamboo'],
  cloth: ['obj-blacu'], dip: ['obj-bucket'], 'lay-cloth': ['kain-sim'], 'cut-cloth': ['obj-scissors'], 'draw-pattern': ['obj-pencil'],
  'prep-dye': ['obj-plate'], 'take-bamboo': ['obj-bamboo']
};

export function getActivityFor(station, step) {
  const list = ACTIVITY_INFO[station] || [];
  return list.find((a) => a.steps.includes(step)) || list[0] || null;
}

export class ProductionSimulation {
  constructor({
    scene, camera, renderer, engine, preparationSystem,
    player = null, collisionSystem = null, workshopBounds = null,
    onProgress = () => {}, onModeChange = () => {}, onNotify = () => {}, onHeldChange = () => {},
    isPaused = () => false
  }) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.engine = engine;
    this.preparationSystem = preparationSystem;
    this.player = player;
    this.collisionSystem = collisionSystem;
    this.workshopBounds = workshopBounds;
    this.onProgress = onProgress;
    this.onModeChange = onModeChange;
    this.onNotify = onNotify;
    this.onHeldChange = onHeldChange;
    this.isPaused = isPaused;

    this.active = false;
    this.station = 2;
    this.step = 'ingredients';
    this.stationInitialized = false;
    this.held = null;
    this.lastActionAt = 0;
    this.completionTimer = 0;
    this.completionReported = false;
    this.exitReason = null;

    // penghitung
    this.added = new Set();
    this.stirCount = 0;
    this.dyeStirCount = 0;
    this.dipCount = 0;
    this.driedCount = 0;
    this.poundCount = 0;
    this.elapsed = 0;
    this.dryingElapsed = 0;
    this.ink = 0;
    this.painting = false;
    this.borderCoverage = 0;
    this.motifCoverage = 0;
    this.motifId = SARITA_MOTIFS[0]?.id || 'tau-tau';
    this.clothState = { dyeLevel: 0, cut: false, pattern: false, smoothed: false, location: 'folded' };

    this.seq = new Sequencer();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(0, 0);
    this.objs = new Map();
    this.targets = [];
    this.targetById = new Map();
    this.hoveredTarget = null;

    this.group = new THREE.Group();
    this.group.name = 'SaritaProductionSimulation';
    this.scene.add(this.group);
    this.props = new THREE.Group();
    this.props.name = 'Sim_Props';
    this.group.add(this.props);

    this.benchColliderId = 'sarita-sim-bench';
    this.applyPlacement();
    this.buildWorkArea();
    this.props.visible = false;
    this.addBenchCollider();

    this.canvas = this.renderer?.domElement;
    this.unsubscribeUpdate = this.engine?.onUpdate?.((dt) => this.update(dt));
  }

  /* ================================================================ */
  /* PEMBANGUNAN AREA KERJA                                            */
  /* ================================================================ */

  mat(color, roughness = 0.8, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  }

  findPreparationItem(id) {
    return this.preparationSystem?.items?.find((item) => item.id === id) || null;
  }

  /** Clone model aset dari PreparationSystem, dinormalisasi: dasar di y=0, ukuran maks = maxDim. */
  cloneAsset(assetId, maxDim) {
    const item = this.findPreparationItem(assetId);
    const visual = new THREE.Group();
    const children = item?.mesh?.children || [];
    children.forEach((c) => visual.add(c.clone(true)));
    if (!visual.children.length) {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.2), this.mat(0x8a6a4a));
      fb.position.y = 0.05;
      visual.add(fb);
      console.warn(`[SARITA SIM] Aset ${assetId} tidak tersedia; memakai bentuk cadangan.`);
    }
    visual.traverse((n) => {
      if (!n.isMesh) return;
      n.castShadow = true;
      n.receiveShadow = true;
      n.material = Array.isArray(n.material) ? n.material.map((m) => m.clone()) : n.material.clone();
    });
    visual.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(visual);
    const size = box.getSize(new THREE.Vector3());
    const s = maxDim / Math.max(size.x, size.y, size.z, 1e-4);
    visual.scale.setScalar(s);
    const c = box.getCenter(new THREE.Vector3());
    visual.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    const wrap = new THREE.Group();
    wrap.add(visual);
    return wrap;
  }

  /** Daftarkan objek interaktif: root + proxy bidik transparan yang mengikuti root. */
  register(id, root, name, { proxyScale = 1.25, minSize = 0.24, home = null } = {}) {
    root.name = name;
    root.userData.simId = id;
    this.props.add(root);
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    root.traverse((n) => {
      if (!n.isMesh || !n.geometry) return;
      n.geometry.computeBoundingBox();
      tmp.copy(n.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld));
      box.union(tmp);
    });
    if (box.isEmpty()) box.set(new THREE.Vector3(-0.1, 0, -0.1), new THREE.Vector3(0.1, 0.2, 0.1));
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(
        Math.max(size.x * proxyScale, minSize),
        Math.max(size.y * proxyScale, minSize),
        Math.max(size.z * proxyScale, minSize)
      ),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.copy(center);
    proxy.name = `Hitbox_${id}`;
    proxy.userData.simId = id;
    proxy.userData.isInteractionHitbox = true;
    root.add(proxy);
    const entry = {
      id, root, name, proxy,
      home: home || { pos: root.position.clone(), rot: root.rotation.clone(), scale: root.scale.clone() }
    };
    this.objs.set(id, entry);
    this.targets.push(proxy);
    this.targetById.set(id, [proxy]);
    return entry;
  }

  obj(id) {
    return this.objs.get(id);
  }

  buildWorkArea() {
    const wood = this.mat(0x8a5535, 0.78);
    const darkWood = this.mat(0x4a2b1b, 0.85);

    // MEJA KERJA (selalu terlihat sebagai perabot rumah produksi)
    const furniture = new THREE.Group();
    furniture.name = 'Meja_Kerja_Produksi';
    this.group.add(furniture);
    const box = (size, pos, material, parent = furniture) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      m.position.set(...pos);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    this.tableTop = box([5.9, 0.22, 2.5], [0, 0.70, 0.15], wood);
    this.tableTop.name = 'Meja simulator';
    box([6.0, 0.10, 2.6], [0, 0.55, 0.15], darkWood);
    [[-2.75, -0.95], [2.75, -0.95], [-2.75, 1.25], [2.75, 1.25]].forEach(([x, z]) => {
      box([0.2, 1.6, 0.2], [x, -0.15, z], darkWood);
    });
    // papan alas kerja (tikar pandan) di tengah meja
    const mat = this.mat(0xb99863, 0.95);
    const matTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.012, 1.25), mat);
    matTop.position.set(0, TABLE_Y + 0.004, 0.55);
    matTop.receiveShadow = true;
    furniture.add(matTop);
    this.workMat = matTop;

    // TUNGKU (selalu ada di tengah meja; api hanya menyala saat memasak)
    const tungku = buildTungku({ radius: 0.48, stoneH: 0.3 });
    tungku.group.position.set(0, TABLE_Y, 0.15);
    furniture.add(tungku.group);
    this.tungku = tungku;
    this.fire = tungku.fire;
    this.potSeat = new THREE.Vector3(0, TABLE_Y + tungku.potSeatY, 0.15);

    // lampu kerja hangat agar meja terang
    const work = new THREE.PointLight(0xffe2b0, 6, 9, 1.5);
    work.position.set(0, 3.6, 0.9);
    this.group.add(work);
    this.workLight = work;

    this.buildStation2Props();
    this.buildStation4Props();
    this.buildClothProps();
    this.buildRack();
    this.buildEffects();
  }

  /* ---------- Stasiun 2 ---------- */

  buildStation2Props() {
    // PANCI di atas tungku (objek utama, diperbesar)
    const potInner = this.cloneAsset('obj-pot', 1.0);
    potInner.rotation.y = Math.PI / 2; // pegangan menghadap depan/belakang, bibir tuang di samping
    const pot = new THREE.Group();
    pot.add(potInner);
    pot.position.copy(this.potSeat);
    const pb = new THREE.Box3().setFromObject(potInner.children[0]);
    const ps = pb.getSize(new THREE.Vector3());
    this.potDims = {
      innerR: Math.min(ps.x, ps.z) * 0.5 * 0.84,
      bottom: ps.y * 0.1,
      rim: ps.y * 0.92,
      height: ps.y
    };
    this.potLiquid = this.makeLiquid(this.potDims.innerR, WATER_COLOR);
    pot.add(this.potLiquid.mesh);
    this.potLevel = 0.72;
    this.setLiquidLevel(this.potLiquid, this.potDims, this.potLevel);
    // potongan bahan yang mengapung di dalam panci
    this.floaters = new THREE.Group();
    this.potLiquid.mesh.add(this.floaters);
    // gelembung rebusan (di dalam volume panci)
    this.bubbles = [];
    const bubMat = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, transparent: true, opacity: 0.6, roughness: 0.2 });
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.022 + (i % 3) * 0.008, 8, 6), bubMat);
      b.visible = false;
      b.userData.seed = i * 1.37;
      pot.add(b);
      this.bubbles.push(b);
    }
    this.register('obj-pot', pot, 'Panci', { proxyScale: 1.05 });

    // BAHAN di sisi kanan, tersusun rapi 2 baris
    const slots = [[1.0, 0.78], [1.65, 0.78], [2.3, 0.78], [1.0, 0.08], [1.65, 0.08], [2.3, 0.08]];
    this.ingredientIds = INGREDIENTS;
    INGREDIENTS.forEach((id, i) => {
      const item = this.findPreparationItem(id);
      const root = this.cloneAsset(id, 0.4);
      root.position.set(slots[i][0], TABLE_Y, slots[i][1]);
      root.rotation.y = (i % 2 ? 0.25 : -0.2);
      this.register(id, root, item?.name || id);
    });
    const tur = this.cloneAsset('obj-turmeric', 0.36);
    tur.position.set(1.65, TABLE_Y, -0.6);
    this.register('obj-turmeric', tur, 'Temulawak');

    // ALAT di sisi kiri: sendok kayu, saringan, ember, lesung, piring
    this.woodenSpoon = this.makeTool('obj-wooden-spoon', 'Sendok kayu', 0.66, /bowl/i);
    this.strainer = this.cloneAsset('obj-strainer', 0.62);
    this.strainer.position.set(-1.0, TABLE_Y, 0.1);
    this.register('obj-strainer', this.strainer, 'Saringan');
    this.strainerPulp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.03, 16),
      this.mat(0x5b3b1f, 0.95)
    );
    this.strainerPulp.position.y = 0.06;
    this.strainerPulp.visible = false;
    this.strainer.add(this.strainerPulp);

    const bucket = this.cloneAsset('obj-bucket', 0.78);
    bucket.position.set(-2.05, TABLE_Y, -0.35);
    const bb = new THREE.Box3().setFromObject(bucket.children[0]);
    const bs = bb.getSize(new THREE.Vector3());
    this.bucketDims = { innerR: Math.min(bs.x, bs.z) * 0.5 * 0.82, bottom: bs.y * 0.08, rim: bs.y * 0.9, height: bs.y };
    this.bucketLiquid = this.makeLiquid(this.bucketDims.innerR, MORDANT_COLOR.clone());
    bucket.add(this.bucketLiquid.mesh);
    this.bucketLevel = 0;
    this.setLiquidLevel(this.bucketLiquid, this.bucketDims, 0);
    this.register('obj-bucket', bucket, 'Ember');
    this.bucket = bucket;

    // lesung + alu (alu dipisah agar dapat dianimasikan)
    const mortar = this.cloneAsset('obj-pestle', 0.55);
    mortar.position.set(-2.2, TABLE_Y, 0.72);
    const pestle = new THREE.Group();
    pestle.name = 'Alu';
    const pestleNodes = [];
    mortar.traverse((n) => { if (/pestle/i.test(n.name || '')) pestleNodes.push(n); });
    mortar.updateMatrixWorld(true);
    mortar.add(pestle);
    pestleNodes.forEach((n) => pestle.attach(n));
    this.pestle = pestle;
    this.pestleHome = pestle.position.clone();
    const mb = new THREE.Box3().setFromObject(mortar);
    this.mortarTopLocal = (mb.max.y - mortar.position.y) * 0.62;
    this.register('obj-pestle', mortar, 'Alat penumbuk');
    this.mortar = mortar;

    const plate = this.cloneAsset('obj-plate', 0.5);
    plate.position.set(-1.45, TABLE_Y, 0.85);
    const plb = new THREE.Box3().setFromObject(plate.children[0]);
    const pls = plb.getSize(new THREE.Vector3());
    this.plateContent = new THREE.Mesh(
      new THREE.CircleGeometry(pls.x * 0.31, 24),
      this.mat(0xd8a62a, 0.7)
    );
    this.plateContent.rotation.x = -Math.PI / 2;
    this.plateContent.position.y = pls.y * 0.62;
    this.plateContent.visible = false;
    plate.add(this.plateContent);
    this.register('obj-plate', plate, 'Piring');
    this.plate = plate;
  }

  makeTool(assetId, name, maxDim, tipPattern, restPos = null) {
    const wrap = this.cloneAsset(assetId, maxDim);
    const visual = wrap.children[0];
    const { pivot, length, thickness } = makeToolPivot(visual, tipPattern);
    const holder = new THREE.Group();
    holder.add(pivot);
    const tool = { holder, pivot, length, thickness };
    // pose istirahat: berbaring di meja, ujung menjauhi pemain
    tool.rest = restPos || null;
    return tool;
  }

  placeToolFlat(tool, x, z, yaw = 0, along = 'z') {
    tool.holder.position.set(x, TABLE_Y + tool.thickness * 0.5 + 0.005, z);
    tool.holder.rotation.set(0, yaw, 0);
    if (along === 'z') tool.pivot.rotation.set(Math.PI / 2, 0, 0); // gagang menghadap pemain
    else tool.pivot.rotation.set(0, 0, -Math.PI / 2); // berbaring melintang (gagang ke kanan)
    // dudukkan tepat di permukaan meja berdasarkan bounding box aktual
    tool.holder.updateMatrixWorld(true);
    const b = new THREE.Box3();
    const inv = new THREE.Matrix4().copy(tool.holder.parent ? tool.holder.parent.matrixWorld : new THREE.Matrix4()).invert();
    tool.pivot.traverse((n) => {
      if (!n.isMesh || !n.geometry) return;
      n.geometry.computeBoundingBox();
      b.union(n.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld)));
    });
    if (!b.isEmpty()) tool.holder.position.y += TABLE_Y + 0.004 - b.min.y;
    tool.homeHolder = { pos: tool.holder.position.clone(), rot: tool.holder.rotation.clone() };
    tool.homePivot = tool.pivot.rotation.clone();
  }

  /* ---------- Stasiun 2 Akt 4 (pewarna cendana) ---------- */

  buildStation4Props() {
    // sendok kayu (diletakkan sekarang setelah makeTool)
    this.placeToolFlat(this.woodenSpoon, -1.75, 0.35, 0.15, 'z');
    this.register('obj-wooden-spoon', this.woodenSpoon.holder, 'Sendok kayu');

    const wajan = this.cloneAsset('obj-pan', 0.95);
    wajan.position.set(-2.05, TABLE_Y, -0.45);
    const wb = new THREE.Box3().setFromObject(wajan.children[0]);
    const ws = wb.getSize(new THREE.Vector3());
    // V1.14: dimensi cekungan diambil dari data mangkuk wajan prosedural
    let bowlData = null;
    wajan.traverse((n) => { if (!bowlData && n.userData?.bowl) bowlData = n.userData.bowl; });
    const vs = wajan.children[0].scale.x;
    if (bowlData) {
      this.wajanDims = {
        innerR: bowlData.R * vs * 0.97,
        bottom: bowlData.t * vs,
        rim: bowlData.rimY * vs * 0.92,
        height: ws.y,
        cap: { Rs: bowlData.Rs * vs, t: bowlData.t * vs }
      };
    } else {
      this.wajanDims = { innerR: Math.min(ws.x, ws.z) * 0.5 * 0.72, bottom: ws.y * 0.18, rim: ws.y * 0.8, height: ws.y, shallow: true };
    }
    this.wajanLiquid = this.makeLiquid(this.wajanDims.innerR, WATER_COLOR.clone());
    wajan.add(this.wajanLiquid.mesh);
    this.wajanLevel = 0;
    this.setLiquidLevel(this.wajanLiquid, this.wajanDims, 0);
    this.wajanBits = new THREE.Group();
    this.wajanLiquid.mesh.add(this.wajanBits);
    this.register('obj-pan', wajan, 'Wajan');
    this.wajan = wajan;

    const sandal = this.cloneAsset('obj-sandalwood-bark', 0.42);
    sandal.position.set(1.35, TABLE_Y, 0.45);
    this.register('obj-sandalwood-dye', sandal, 'Kulit kayu cendana');

    this.metalSpoon = this.makeTool('obj-metal-spoon', 'Sendok besi', 0.62, /bowl/i);
    this.placeToolFlat(this.metalSpoon, -1.75, 0.35, 0.15, 'z');
    this.register('obj-metal-spoon', this.metalSpoon.holder, 'Sendok besi');

    // BAMBU KECIL — berbaring mendatar seperti pensil, ujung serat untuk mengoles
    this.bamboo = this.makeTool('obj-bamboo', 'Bambu kecil', 0.6, /wick|split/i);
    this.placeToolFlat(this.bamboo, 1.0, 1.08, 0.08, 'x');
    this.register('obj-bamboo', this.bamboo.holder, 'Bambu kecil');
    this.bambooTipMats = [];
    this.bamboo.pivot.traverse((n) => {
      if (n.isMesh && /wick|split/i.test(n.name || '')) this.bambooTipMats.push(n.material);
    });
  }

  /* ---------- Kain, gunting, pensil ---------- */

  buildClothProps() {
    // kain blacu terlipat (penghubung dari Stasiun 1)
    const folded = new THREE.Group();
    const fb = createFoldedBlacu({ width: 0.36, depth: 0.27 });
    fb.scale.setScalar(2.0);
    folded.add(fb);
    folded.position.set(1.4, TABLE_Y, 0.7);
    folded.rotation.y = -0.18;
    this.register('obj-blacu', folded, 'Kain blacu');
    this.foldedCloth = folded;

    // kain simulasi (dapat berubah bentuk & warna)
    this.cloth = new ClothSheet({ width: 1.9, height: 0.9 });
    this.cloth.baseWidth = 1.62;
    this.cloth.buildZones();
    this.cloth.dyeColor.set('#a9773b');
    this.clothRoot = new THREE.Group();
    this.clothRoot.add(this.cloth.mesh);
    this.clothRoot.position.set(0, TABLE_Y, 0.55);
    this.props.add(this.clothRoot);
    this.clothRoot.name = 'Kain';
    this.clothRoot.userData.simId = 'kain-sim';
    this.cloth.mesh.userData.simId = 'kain-sim';
    this.targets.push(this.cloth.mesh);
    this.targetById.set('kain-sim', [this.cloth.mesh]);
    this.objs.set('kain-sim', { id: 'kain-sim', root: this.clothRoot, name: 'Kain', proxy: this.cloth.mesh });

    // potongan tepi kain (muncul saat dipotong)
    this.cutStrips = [-1, 1].map((side) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.14, 0.9, 1, 6),
        new THREE.MeshStandardMaterial({ color: 0xd6b27c, roughness: 0.95, side: THREE.DoubleSide, transparent: true })
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      m.userData.side = side;
      this.props.add(m);
      return m;
    });

    // pemberat batu di sudut kain (Stasiun 4)
    this.weights = [];
    const stone = this.mat(0x6d665e, 0.9);
    for (let i = 0; i < 4; i++) {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), stone);
      w.scale.set(1.2, 0.6, 1);
      w.visible = false;
      w.castShadow = true;
      this.props.add(w);
      this.weights.push(w);
    }

    const sc = this.cloneAsset('obj-scissors', 0.46);
    sc.position.set(-1.7, TABLE_Y, 0.8);
    sc.rotation.y = 0.4;
    this.register('obj-scissors', sc, 'Gunting');
    this.scissors = sc;

    this.pencil = this.makeTool('obj-pencil', 'Pensil', 0.42, /graphite|tip/i);
    this.placeToolFlat(this.pencil, -1.75, 0.3, 0.1, 'x');
    this.register('obj-pencil', this.pencil.holder, 'Pensil');
  }

  buildRack() {
    const wood = this.mat(0x7a4a2a, 0.8);
    const rack = new THREE.Group();
    rack.name = 'Rak penjemuran';
    const barY = 1.22;
    [-1.2, 1.2].forEach((x) => {
      [-0.18, 0.18].forEach((dz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, barY + 0.08, 8), wood);
        leg.position.set(x, (barY + 0.08) / 2, dz * 0.5);
        leg.rotation.x = dz > 0 ? -0.14 : 0.14;
        leg.castShadow = true;
        rack.add(leg);
      });
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.42), wood);
      foot.position.set(x, 0.02, 0);
      rack.add(foot);
    });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 12), wood);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = barY;
    bar.castShadow = true;
    rack.add(bar);
    rack.position.set(0, TABLE_Y, -0.72);
    this.rackBarLocal = new THREE.Vector3(0, TABLE_Y + barY + 0.035, -0.72);
    this.register('Rak penjemuran', rack, 'Rak penjemuran', { proxyScale: 1.0 });
    this.rack = rack;
  }

  /* ---------- efek: cairan, uap, aliran tuang, tetesan, partikel ---------- */

  makeLiquid(radius, color) {
    const geo = new THREE.RingGeometry(0.0001, radius, 40, 6);
    geo.rotateX(-Math.PI / 2);
    const base = geo.attributes.position.array.slice();
    const material = new THREE.MeshStandardMaterial({
      color, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.93
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.renderOrder = 2;
    return { mesh, geo, base, radius, amp: 0.004, swirl: 0, t: Math.random() * 10, color: material.color, scaleFn: null };
  }

  setLiquidLevel(liq, dims, level) {
    liq.level = level;
    liq.mesh.visible = level > 0.01;
    liq.mesh.position.y = dims.bottom + (dims.rim - dims.bottom) * clamp01(level);
    if (dims.cap) {
      // permukaan cairan mengikuti lengkung cekung: r(h) = sqrt(Rs² - (Rs - h)²)
      const h = Math.max(0.0001, liq.mesh.position.y - dims.cap.t);
      const r = Math.sqrt(Math.max(0, dims.cap.Rs * dims.cap.Rs - (dims.cap.Rs - h) * (dims.cap.Rs - h)));
      const s = Math.max(0.05, Math.min(1, r / liq.radius));
      liq.mesh.scale.set(s, 1, s);
    } else if (dims.shallow) {
      // wajan berbentuk mangkuk dangkal: permukaan menyempit saat cairan sedikit
      const s = 0.45 + 0.55 * clamp01(level);
      liq.mesh.scale.set(s, 1, s);
    }
  }

  animateLiquid(liq, dt) {
    if (!liq.mesh.visible) return;
    liq.t += dt;
    const p = liq.geo.attributes.position;
    const b = liq.base;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3];
      const z = b[i * 3 + 2];
      const r = Math.hypot(x, z) / liq.radius;
      const a = Math.atan2(z, x);
      const y =
        Math.sin(r * 9 - liq.t * 3.2 + a * 2) * liq.amp * r +
        Math.sin(a * 3 + liq.t * 2 + liq.swirl * 4) * liq.amp * 0.6 * r -
        liq.swirl * 0.02 * (1 - r * r);
      p.setY(i, y);
    }
    p.needsUpdate = true;
    liq.geo.computeVertexNormals();
    if (liq.swirl > 0) liq.mesh.rotation.y += dt * liq.swirl * 3;
  }

  buildEffects() {
    // uap
    this.steam = [];
    for (let i = 0; i < 10; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
      );
      puff.userData.seed = i / 10;
      puff.visible = false;
      this.props.add(puff);
      this.steam.push(puff);
    }
    this.steamLevel = 0;

    // aliran tuang
    this.stream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.045, 1, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xa0782f, roughness: 0.3, transparent: true, opacity: 0.85 })
    );
    this.stream.visible = false;
    this.props.add(this.stream);

    // tetesan dari kain basah
    this.drops = [];
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 6, 5),
        new THREE.MeshStandardMaterial({ color: 0xa0782f, roughness: 0.2, transparent: true, opacity: 0.85 })
      );
      d.visible = false;
      d.userData.t = i / 8;
      this.props.add(d);
      this.drops.push(d);
    }
    this.dripping = 0;

    // serpihan saat menumbuk
    this.crumbs = [];
    for (let i = 0; i < 10; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), this.mat(0xe0a92c, 0.8));
      c.visible = false;
      this.props.add(c);
      this.crumbs.push(c);
    }
  }

  /* ================================================================ */
  /* PENEMPATAN DI RUMAH PRODUKSI                                      */
  /* ================================================================ */

  computePlacement() {
    const bounds = this.workshopBounds || { minX: -20.1, maxX: -12.5, minZ: 0.356, maxZ: 7.144, floorY: 2.05 };
    const scale = 0.5;
    const floorY = Number.isFinite(bounds.floorY) ? bounds.floorY : 2.05;
    const yaw = Math.PI / 2;
    const x = bounds.minX + 0.75;
    const z = (bounds.minZ + bounds.maxZ) / 2 - 0.35;
    // Meja kerja masak sedikit lebih rendah (0.76 m) agar isi panci/wajan terlihat dari sudut pandang First Person.
    const y = floorY + 0.76 - TABLE_Y * scale;
    const eye = this.player?.eyeHeight || 1.56;
    const stand = new THREE.Vector3(x + 1.12, floorY + eye, z);
    return { scale, yaw, position: new THREE.Vector3(x, y, z), stand, standYaw: Math.PI / 2, standPitch: -0.72, floorY };
  }

  applyPlacement() {
    const p = this.computePlacement();
    this.placement = p;
    this.group.position.copy(p.position);
    this.group.rotation.set(0, p.yaw, 0);
    this.group.scale.setScalar(p.scale);
    this.group.updateMatrixWorld(true);
    return p;
  }

  addBenchCollider() {
    const cs = this.collisionSystem;
    if (!cs || !this.tableTop) return;
    this.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.tableTop);
    const floorY = this.placement?.floorY ?? 0;
    cs.removeCollider?.(this.benchColliderId);
    cs.addBox?.(box.min.x, box.min.z, box.max.x, box.max.z, this.benchColliderId, floorY, floorY + 1.0);
    this.benchBox = box;
  }

  removeBenchCollider() {
    // Meja kini perabot permanen; collider tetap dipasang.
  }

  /** Arahkan pemain berdiri di depan meja, menghadap pusat kerja (hanya bila perlu). */
  ensurePlayerNearBench(force = false) {
    const player = this.player;
    const p = this.placement;
    if (!player || !p) return;
    const dist = Math.hypot(player.position.x - p.stand.x, player.position.z - p.stand.z);
    const footY = player.position.y - player.eyeHeight;
    const onFloor = Math.abs(footY - p.floorY) < 0.6;
    if (force || dist > 1.6 || !onFloor) {
      player.setPosition(p.stand.x, p.stand.y, p.stand.z);
      player.setYaw(p.standYaw);
      player.pitch = p.standPitch;
      player.syncCamera?.();
    } else {
      // tetap di posisi, tetapi arahkan pandangan ke meja
      player.setYaw(p.standYaw);
      player.pitch = p.standPitch;
      player.syncCamera?.();
    }
  }

  /* ================================================================ */
  /* MASUK / KELUAR                                                    */
  /* ================================================================ */

  enter(station) {
    if (this.active) this.exit('switch');
    this.active = true;
    this.held = null;
    this.painting = false;
    this.completionTimer = 0;
    this.exitReason = null;
    this.props.visible = true;
    this.ensurePlayerNearBench();
    this.setStation(station);
    this.onModeChange(true);
    this.emit();
  }

  /**
   * reason: 'user' (Q / tombol keluar), 'complete' (tahap selesai), 'switch'.
   * Animasi berjalan dituntaskan seketika agar state konsisten.
   */
  exit(reason = 'user') {
    if (!this.active) return;
    this.seq.flush();
    this.active = false;
    this.painting = false;
    this.releaseHeld(false);
    this.setHovered(null);
    this.steamLevel = 0;
    this.stream.visible = false;
    this.dripping = 0;
    this.props.visible = false;
    this.tungku.group.visible = true;
    this.exitReason = reason;
    this._maskStep = null;
    this.onModeChange(false, reason);
  }

  /* ================================================================ */
  /* STASIUN & TATA LETAK PER STASIUN                                  */
  /* ================================================================ */

  setStation(station) {
    const sameStation = this.stationInitialized && this.station === station && this.step;
    this.station = station;
    this.stationInitialized = true;
    if (!sameStation) {
      this.step = this.initialStep(station);
      this.completionReported = false;
    }
    this.layoutForStation();
    this.updateStepVisibility();
  }

  initialStep(station) {
    if (station === 2) return this.added.size >= 6 ? 'stir' : 'ingredients';
    if (station === 4) return 'dye-setup';
    if (station === 3) return this.dipCount >= REQUIRED_DIPS ? 'complete' : this.dipCount > 0 ? 'dip' : 'cloth';
    if (station === 5) return 'lay-cloth';
    if (station === 6) return 'smooth-cloth';
    return 'ingredients';
  }

  stepIndex(station, step) {
    const orders = {
      2: ['ingredients', 'stir', 'cook', 'cooking', 'strain', 'strain-pot', 'pouring', 'pound-place', 'pound', 'plate-mixture', 'combine', 'done'],
      4: ['dye-setup', 'dye-ingredients', 'dye-stir', 'dye-cook', 'dye-cooking', 'dye-pour', 'dye-tool', 'done'],
      3: ['cloth', 'dip', 'dry', 'drying', 'complete'],
      5: ['lay-cloth', 'cut-cloth', 'draw-pattern', 'ready'],
      6: ['smooth-cloth', 'prep-dye', 'take-bamboo', 'paint-border', 'paint-motif', 'hang-cloth', 'finishing-drying', 'inspect', 'complete']
    };
    return (orders[station] || []).indexOf(step);
  }

  /**
   * Menempatkan semua objek pada posisi kanonik untuk stasiun & tahap aktif.
   * Dipanggil saat masuk stasiun dan saat memulihkan simpanan, sehingga posisi
   * akhir objek selalu benar walaupun animasi sebelumnya dihentikan.
   */
  layoutForStation() {
    const st = this.station;
    const idx = this.stepIndex(st, this.step);
    const home = (id) => {
      const o = this.obj(id);
      if (!o?.home) return;
      o.root.position.copy(o.home.pos);
      o.root.rotation.copy(o.home.rot);
      o.root.scale.copy(o.home.scale);
    };
    ['obj-pot', 'obj-strainer', 'obj-bucket', 'obj-pestle', 'obj-plate', 'obj-pan', 'obj-sandalwood-dye', 'obj-scissors', 'obj-blacu', 'Rak penjemuran', 'obj-turmeric', ...INGREDIENTS].forEach(home);
    [this.woodenSpoon, this.metalSpoon, this.bamboo, this.pencil].forEach((t) => this.restTool(t));
    this.pestle.position.copy(this.pestleHome);
    this.stream.visible = false;
    this.cutStrips.forEach((s) => { s.visible = false; });
    this.weights.forEach((w) => { w.visible = false; });
    this.fire.setOn(['cooking', 'dye-cooking'].includes(this.step));
    this.fire.snap();
    this.steamLevel = 0;

    if (st === 2) {
      const pourDone = idx >= this.stepIndex(2, 'pound-place');
      const cooked = idx >= this.stepIndex(2, 'strain');
      this.potLevel = pourDone ? 0 : 0.72;
      this.potLiquid.color.copy(cooked ? MORDANT_COLOR : WATER_COLOR.clone().lerp(MORDANT_COLOR, this.added.size / 12));
      this.setLiquidLevel(this.potLiquid, this.potDims, this.potLevel);
      this.syncFloaters();
      this.bucketLevel = pourDone ? 0.6 : 0;
      this.setLiquidLevel(this.bucketLiquid, this.bucketDims, this.bucketLevel);
      if (idx >= this.stepIndex(2, 'strain-pot')) this.placeStrainerOnBucket();
      this.strainerPulp.visible = pourDone;
      const tur = this.obj('obj-turmeric');
      if (idx >= this.stepIndex(2, 'pound')) {
        tur.root.position.copy(this.mortarPoint());
        tur.root.scale.setScalar(0.62 * (1 - Math.min(this.poundCount, POUNDS) * 0.1));
      }
      this.plateContent.visible = idx >= this.stepIndex(2, 'combine') && this.step !== 'done';
      this.plateContent.material.color.set(0xd8a62a);
      if (idx >= this.stepIndex(2, 'combine')) tur.root.visible = false;
      if (this.step === 'done') this.bucketLiquid.color.copy(MORDANT_COLOR).lerp(new THREE.Color(0xc79a2c), 0.35);
    } else if (st === 4) {
      const onStove = idx >= this.stepIndex(4, 'dye-ingredients');
      if (onStove) this.wajan.position.copy(this.potSeat);
      const poured = idx >= this.stepIndex(4, 'dye-tool');
      const cooked = idx >= this.stepIndex(4, 'dye-pour');
      this.wajanLevel = onStove && !poured ? 0.7 : 0;
      this.wajanLiquid.color.copy(cooked ? SANDAL_DYE : WATER_COLOR.clone().lerp(SANDAL_DYE, idx >= this.stepIndex(4, 'dye-stir') ? 0.3 : 0));
      this.setLiquidLevel(this.wajanLiquid, this.wajanDims, this.wajanLevel);
      this.wajanBits.visible = idx >= this.stepIndex(4, 'dye-stir') && !poured;
      if (this.wajanBits.children.length === 0) this.makeWajanBits();
      if (poured) this.plate.position.set(0.85, TABLE_Y, 0.35);
      else this.plate.position.set(-0.95, TABLE_Y, 0.55);
      this.plateContent.visible = poured;
      this.plateContent.scale.setScalar(1);
      this.plateContent.material.color.copy(SANDAL_DYE);
      this.setBambooTip(this.step === 'done' ? 1 : 0);
    } else if (st === 3) {
      this.bucket.position.set(-1.15, TABLE_Y, 0.2);
      this.bucketLevel = 0.62;
      this.bucketLiquid.color.copy(MORDANT_COLOR);
      this.setLiquidLevel(this.bucketLiquid, this.bucketDims, this.bucketLevel);
      this.cloth.dyeLevel = this.clothState.dyeLevel;
      this.cloth.wetness = this.step === 'dry' ? 1 : 0;
      this.cloth.width = 1.9;
      this.cloth.markDirty();
      if (this.step === 'cloth') this.clothState.location = 'folded';
      else if (this.step === 'dry') this.placeClothHang(this.bucketHangPoint(), 0);
      else this.placeClothOnRack(0);
    } else if (st === 5) {
      this.cloth.dyeLevel = this.clothState.dyeLevel;
      this.cloth.wetness = 0;
      this.cloth.width = this.clothState.cut ? 1.62 : 1.9;
      this.cloth.patternAlpha = this.clothState.pattern ? 0.85 : 0;
      this.cloth.patternProgress = this.clothState.pattern ? 1 : 0;
      this.cloth.markDirty();
      if (this.step === 'lay-cloth') this.placeClothOnRack(0);
      else this.placeClothFlat(0);
    } else if (st === 6) {
      this.cloth.dyeLevel = this.clothState.dyeLevel;
      this.cloth.width = 1.62;
      this.cloth.patternAlpha = 0.85;
      this.cloth.wrinkle = this.clothState.smoothed ? 0.15 : 1;
      this.cloth.markDirty();
      const hung = idx >= this.stepIndex(6, 'finishing-drying');
      if (hung) this.placeClothOnRack(0);
      else this.placeClothFlat(0);
      if (this.clothState.smoothed && !hung) this.placeWeights(false);
      this.plateContent.visible = true;
      this.plateContent.material.color.copy(SANDAL_DYE);
      this.plate.position.set(idx >= this.stepIndex(6, 'take-bamboo') ? 1.25 : 1.55, TABLE_Y, idx >= this.stepIndex(6, 'take-bamboo') ? 0.25 : 0.85);
      this.setBambooTip(1);
      if (this.step === 'paint-border' || this.step === 'paint-motif') this.held = 'obj-bamboo';
    }
  }

  /** Objek yang ditampilkan per stasiun/tahap. */
  updateStepVisibility() {
    const st = this.station;
    const idx = this.stepIndex(st, this.step);
    const vis = {};
    const show = (...ids) => ids.forEach((i) => { vis[i] = true; });
    if (st === 2) {
      show('obj-pot', 'obj-bucket', 'obj-strainer', 'obj-wooden-spoon', 'obj-pestle', 'obj-plate');
      INGREDIENTS.forEach((id) => { if (!this.added.has(id) || this.held === id) vis[id] = true; });
      if (idx < this.stepIndex(2, 'combine') || this.step === 'plate-mixture') vis['obj-turmeric'] = idx < this.stepIndex(2, 'combine');
    } else if (st === 4) {
      show('obj-pan', 'obj-metal-spoon', 'obj-plate', 'obj-bamboo');
      if (idx <= this.stepIndex(4, 'dye-ingredients')) vis['obj-sandalwood-dye'] = true;
    } else if (st === 3) {
      show('obj-bucket', 'Rak penjemuran');
      if (this.step === 'cloth') vis['obj-blacu'] = true;
    } else if (st === 5) {
      show('obj-scissors', 'obj-pencil');
      if (this.step === 'lay-cloth') vis['Rak penjemuran'] = true;
    } else if (st === 6) {
      show('obj-plate', 'obj-bamboo');
      if (idx >= this.stepIndex(6, 'hang-cloth')) vis['Rak penjemuran'] = true;
    }
    for (const [id, o] of this.objs) {
      if (id === 'kain-sim') continue;
      o.root.visible = Boolean(vis[id]);
    }
    const clothVisible = (st === 3 && this.step !== 'cloth') || st === 5 || st === 6;
    this.clothRoot.visible = clothVisible;
    // Tungku hanya ditampilkan pada aktivitas memasak (atau saat meja tidak dipakai)
    this.tungku.group.visible = !this.active || st === 2 || st === 4;
  }

  /* ---------- posisi kain ---------- */

  bucketHangPoint() {
    const b = this.bucket.position;
    return new THREE.Vector3(b.x, TABLE_Y + this.bucketDims.rim + 0.95, b.z);
  }

  /** Langkah animasi kain: bentuk berubah saat langkah DIMULAI (bukan saat antrean dibuat). */
  clothMove(pos, shape, dur, location, rot = new THREE.Euler(0, 0, 0)) {
    if (dur <= 0) {
      this.clothRoot.position.copy(pos);
      this.clothRoot.rotation.copy(rot);
      this.cloth.setShape(shape, 0.0001);
      this.clothState.location = location;
      return null;
    }
    const mv = moveTo(this.clothRoot, { pos, rot }, dur);
    return {
      duration: dur,
      start: () => { this.cloth.setShape(shape, dur); mv.start(); },
      update: (t) => mv.update(t),
      end: () => { this.clothState.location = location; }
    };
  }

  placeClothFlat(dur = 0.8) {
    return this.clothMove(new THREE.Vector3(0, TABLE_Y + 0.012, 0.55), 'flat', dur, 'flat');
  }

  placeClothOnRack(dur = 0.9) {
    this.cloth.barRadius = 0.045;
    return this.clothMove(this.rackBarLocal.clone(), 'drape', dur, 'rack');
  }

  placeClothHang(point, dur = 0.7) {
    return this.clothMove(point, 'hang', dur, 'hang', this.clothRoot.rotation.clone());
  }

  placeWeights(animated) {
    const hw = this.cloth.width / 2 - 0.06;
    const hh = this.cloth.height / 2 - 0.06;
    const c = this.clothRoot.position;
    [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].forEach(([x, z], i) => {
      const w = this.weights[i];
      w.visible = true;
      w.position.set(c.x + x, TABLE_Y + 0.05, c.z + z);
      if (animated) w.position.y += 0.4;
    });
  }

  /* ---------- alat ---------- */

  restTool(tool) {
    if (!tool?.homeHolder) return;
    tool.holder.position.copy(tool.homeHolder.pos);
    tool.holder.rotation.copy(tool.homeHolder.rot);
    tool.pivot.rotation.copy(tool.homePivot);
    tool.pivot.position.set(0, 0, 0);
  }

  setBambooTip(amount) {
    this.bambooTipMats.forEach((m) => {
      if (!m.userData.baseColor) m.userData.baseColor = m.color.clone();
      m.color.copy(m.userData.baseColor).lerp(SANDAL_DYE, clamp01(amount));
    });
  }

  mortarPoint() {
    return new THREE.Vector3(this.mortar.position.x, TABLE_Y + this.mortarTopLocal, this.mortar.position.z);
  }

  placeStrainerOnBucket() {
    const b = this.bucket.position;
    this.strainer.position.set(b.x, TABLE_Y + this.bucketDims.rim + 0.02, b.z);
    this.strainer.rotation.set(0, 0.3, 0);
  }

  syncFloaters() {
    const want = this.added.size;
    const colors = [0x5a3620, 0x6b4a2a, 0xe8e0d0, 0xc9a044, 0x3f6a32, 0x4d6b3a];
    while (this.floaters.children.length < want) {
      const i = this.floaters.children.length;
      for (let k = 0; k < 3; k++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.06 + k * 0.01, 0.012, 0.035),
          this.mat(colors[i % colors.length], 0.9)
        );
        const a = i * 1.9 + k * 2.1;
        const r = this.potDims.innerR * (0.25 + 0.5 * ((k + i) % 3) / 2);
        m.position.set(Math.cos(a) * r, 0.006, Math.sin(a) * r);
        m.rotation.y = a;
        this.floaters.add(m);
      }
    }
    // tiap bahan = 3 serpihan
    this.floaters.children.forEach((m, i) => { m.visible = Math.floor(i / 3) < want; });
  }

  makeWajanBits() {
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.025), this.mat(0x5a3620, 0.9));
      const a = k * 0.9;
      const r = this.wajanDims.innerR * 0.5 * ((k % 3) + 1) / 3;
      m.position.set(Math.cos(a) * r, 0.005, Math.sin(a) * r);
      m.rotation.y = a * 1.3;
      this.wajanBits.add(m);
    }
  }

  /* ================================================================ */
  /* STATUS & INSTRUKSI                                                */
  /* ================================================================ */

  isStationComplete() {
    return this.step === DONE_STEP[this.station];
  }

  getStatus() {
    const activity = getActivityFor(this.station, this.step);
    return {
      version: SIM_VERSION,
      station: this.station,
      step: this.step,
      stepIndex: this.stepIndex(this.station, this.step),
      complete: this.isStationComplete(),
      activityNo: activity?.no || 1,
      activityTitle: activity?.title || '',
      activityDesc: activity?.desc || '',
      added: this.added.size,
      total: 6,
      stir: this.station === 4 ? this.dyeStirCount : this.stirCount,
      pound: this.poundCount,
      dips: this.dipCount,
      dried: this.driedCount,
      ink: this.ink,
      borderCoverage: this.borderCoverage,
      motifCoverage: this.motifCoverage,
      motifColorCount: Math.round(((this.borderCoverage + this.motifCoverage) / 2) * 8),
      cooking: this.step === 'cooking' || this.step === 'dye-cooking' ? clamp01(this.elapsed / this.cookDuration()) : 0,
      drying: ['drying', 'finishing-drying'].includes(this.step) ? clamp01(this.dryingElapsed / this.dryDuration()) : 0
    };
  }

  /** Data penghitung untuk HUD. */
  getCounters() {
    const s = this.getStatus();
    const pct = (v) => `${Math.round(v * 100)}%`;
    switch (this.station) {
      case 2: return `Bahan ${s.added}/6 · Aduk ${this.stirCount}/${STIRS} · Tumbuk ${this.poundCount}/${POUNDS}${s.cooking ? ` · Rebus ${pct(s.cooking)}` : ''}`;
      case 4: return `Aduk ${this.dyeStirCount}/${STIRS}${s.cooking ? ` · Rebus ${pct(s.cooking)}` : ''}`;
      case 3: return `Pencelupan ${this.dipCount}/${REQUIRED_DIPS} · Dijemur ${this.driedCount}/${REQUIRED_DIPS}${s.drying ? ` · Kering ${pct(s.drying)}` : ''}`;
      case 5: return `Potong ${this.clothState.cut ? '✓' : '–'} · Pola ${this.clothState.pattern ? '✓' : '–'}`;
      case 6: return `Tepi ${pct(this.borderCoverage)} · Motif ${pct(this.motifCoverage)} · Tinta ${pct(this.ink)}${s.drying ? ` · Kering ${pct(s.drying)}` : ''}`;
      default: return '';
    }
  }

  cookDuration() { return this.step === 'dye-cooking' ? 6 : 8; }
  dryDuration() { return this.step === 'finishing-drying' ? 4.5 : 4; }

  isAllowedTarget(id) {
    return this.allowedIds().includes(id);
  }

  allowedIds() {
    const st = this.station;
    const s = this.step;
    if (this.seq.busy) return [];
    if (st === 2) {
      if (s === 'ingredients') return this.held ? ['obj-pot'] : INGREDIENTS.filter((i) => !this.added.has(i));
      return ({
        stir: ['obj-wooden-spoon'], cook: ['obj-pot'], strain: ['obj-strainer'], 'strain-pot': ['obj-pot'],
        'pound-place': ['obj-turmeric'], pound: ['obj-pestle'], 'plate-mixture': ['obj-plate'], combine: ['obj-bucket']
      })[s] || [];
    }
    if (st === 4) {
      if (s === 'dye-ingredients') return this.held ? ['obj-pan'] : ['obj-sandalwood-dye'];
      return ({ 'dye-setup': ['obj-pan'], 'dye-stir': ['obj-metal-spoon'], 'dye-cook': ['obj-pan'], 'dye-pour': ['obj-plate'], 'dye-tool': ['obj-bamboo'] })[s] || [];
    }
    if (st === 3) return ({ cloth: ['obj-blacu'], dip: ['obj-bucket'], dry: ['Rak penjemuran'] })[s] || [];
    if (st === 5) return ({ 'lay-cloth': ['kain-sim'], 'cut-cloth': ['obj-scissors'], 'draw-pattern': ['obj-pencil'] })[s] || [];
    if (st === 6) {
      if (s === 'paint-border' || s === 'paint-motif') return this.ink > 0.02 ? ['kain-sim', 'obj-plate'] : ['obj-plate'];
      return ({ 'smooth-cloth': ['kain-sim'], 'prep-dye': ['obj-plate'], 'take-bamboo': ['obj-bamboo'], 'hang-cloth': ['Rak penjemuran'], inspect: ['kain-sim'] })[s] || [];
    }
    return [];
  }

  getAllowedIds() {
    return this.allowedIds();
  }

  getDisplayName(id) {
    return this.obj(id)?.name || id;
  }

  getActionPrompt(id) {
    const st = this.station;
    const s = this.step;
    const heldName = this.held ? this.getDisplayName(this.held) : '';
    if ((st === 2 && s === 'ingredients') || (st === 4 && s === 'dye-ingredients')) {
      if (this.held) return `Tekan E untuk memasukkan ${heldName} ke ${st === 2 ? 'panci' : 'wajan'}`;
      return `Tekan E untuk mengambil ${this.getDisplayName(id)}`;
    }
    if (st === 6 && (s === 'paint-border' || s === 'paint-motif')) {
      if (id === 'obj-plate') return 'Tekan E untuk mencelupkan ujung bambu ke pewarna';
      return `Tahan E (atau klik kiri) sambil menggerakkan pandangan untuk mengoles ${s === 'paint-border' ? 'garis tepi' : 'motif'}`;
    }
    const table = {
      2: {
        stir: `Tekan E untuk mengaduk campuran di panci (${this.stirCount}/${STIRS})`,
        cook: 'Tekan E untuk menyalakan tungku dan merebus campuran',
        strain: 'Tekan E untuk memasang saringan di atas ember',
        'strain-pot': 'Tekan E untuk menuang rebusan melalui saringan',
        'pound-place': 'Tekan E untuk memasukkan temulawak ke lesung',
        pound: `Tekan E untuk menumbuk temulawak (${this.poundCount}/${POUNDS})`,
        'plate-mixture': 'Tekan E untuk memindahkan temulawak halus ke piring',
        combine: 'Tekan E untuk mencampurkan temulawak ke larutan di ember'
      },
      4: {
        'dye-setup': 'Tekan E untuk meletakkan wajan di tungku dan mengisi air',
        'dye-stir': `Tekan E untuk mengaduk dengan sendok besi (${this.dyeStirCount}/${STIRS})`,
        'dye-cook': 'Tekan E untuk menyalakan tungku dan merebus cendana',
        'dye-pour': 'Tekan E untuk menuang pewarna ke piring',
        'dye-tool': 'Tekan E untuk menyiapkan ujung bambu sebagai pengoles'
      },
      3: {
        cloth: 'Tekan E untuk mengambil dan membentangkan kain blacu',
        dip: `Tekan E untuk mencelupkan kain ke larutan (${Math.min(REQUIRED_DIPS, this.dipCount + 1)}/${REQUIRED_DIPS})`,
        dry: 'Tekan E untuk menjemur kain di rak'
      },
      5: {
        'lay-cloth': 'Tekan E untuk membentangkan kain di meja',
        'cut-cloth': 'Tekan E untuk merapikan tepi kain dengan gunting',
        'draw-pattern': 'Tekan E untuk menggambar pola motif dengan pensil'
      },
      6: {
        'smooth-cloth': 'Tekan E untuk meratakan kain dan memasang pemberat',
        'prep-dye': 'Tekan E untuk mendekatkan piring pewarna',
        'take-bamboo': 'Tekan E untuk mengambil bambu pengoles',
        'hang-cloth': 'Tekan E untuk menjemur kain bermotif',
        inspect: 'Tekan E untuk memeriksa hasil akhir kain'
      }
    };
    return table[st]?.[s] || `Tekan E untuk menggunakan ${this.getDisplayName(id)}`;
  }

  getInstruction() {
    const s = this.step;
    if (this.isStationComplete()) return 'Aktivitas selesai! Ringkasan dan tahap berikutnya akan terbuka.';
    const waiting = {
      cooking: 'Campuran sedang direbus. Amati api, gelembung, dan uap — tunggu hingga larutan berubah warna.',
      'dye-cooking': 'Kulit kayu cendana sedang direbus hingga larutan merah tua.',
      pouring: 'Larutan mengalir melewati saringan ke dalam ember.',
      drying: 'Kain sedang dijemur. Tunggu hingga kering sebelum pencelupan berikutnya.',
      'finishing-drying': 'Kain bermotif sedang dikeringkan agar warna meresap dan stabil.'
    };
    if (waiting[s]) return waiting[s];
    if (this.seq.busy) return 'Tunggu gerakan selesai…';
    if (this.station === 6 && (s === 'paint-border' || s === 'paint-motif')) {
      const cov = s === 'paint-border' ? this.borderCoverage : this.motifCoverage;
      const target = s === 'paint-border' ? BORDER_TARGET : MOTIF_TARGET;
      if (this.ink <= 0.02) return 'Tinta di ujung bambu habis. Arahkan ke piring pewarna dan tekan E.';
      return `${s === 'paint-border' ? 'Oleskan garis tepi di sepanjang pinggiran kain' : 'Oleskan pewarna mengikuti garis pola motif di tengah kain'}: arahkan crosshair ke kain lalu tahan E/klik kiri. Cakupan ${Math.round(cov * 100)}% dari ${Math.round(target * 100)}%.`;
    }
    const ids = this.allowedIds();
    if (!ids.length) return 'Tunggu proses berjalan.';
    if ((this.station === 2 && s === 'ingredients') || (this.station === 4 && s === 'dye-ingredients')) {
      if (this.held) return `Membawa ${this.getDisplayName(this.held)} — arahkan ke ${this.station === 2 ? 'panci' : 'wajan'} lalu tekan E (R: kembalikan).`;
      return this.station === 2
        ? `Arahkan ke bahan di sisi kanan meja lalu tekan E untuk mengambil (${this.added.size}/6 sudah masuk panci).`
        : 'Arahkan ke kulit kayu cendana di sisi kanan meja, tekan E untuk mengambil.';
    }
    return `Arahkan crosshair ke ${this.getDisplayName(ids[0])}. ${this.getActionPrompt(ids[0])}.`;
  }

  /**
   * V1.15 — perintah utama tahap aktif + progresnya (sumber HUD ringkas & bar progres).
   * Mengembalikan { command, label, cur, max, pct, kind } ; kind: 'count' | 'percent' | 'step'.
   */
  getPrimaryTask() {
    const st = this.station;
    const s = this.step;
    const command = STEP_COMMAND[s] || (this.isStationComplete() ? 'Aktivitas Selesai' : 'Ikuti Instruksi');
    const count = (label, cur, max) => ({ command, label, cur: Math.min(cur, max), max, pct: Math.min(1, cur / max), kind: 'count' });
    const percent = (label, v, target = 1) => ({ command, label, cur: Math.round(v * 100), max: Math.round(target * 100), pct: Math.min(1, v / target), kind: 'percent' });
    if (s === 'ingredients') return count('Bahan', this.added.size, 6);
    if (s === 'stir') return count('Aduk', this.stirCount, STIRS);
    if (s === 'dye-stir') return count('Aduk', this.dyeStirCount, STIRS);
    if (s === 'pound') return count('Tumbuk', this.poundCount, POUNDS);
    if (s === 'dip') return count('Celup', this.dipCount, REQUIRED_DIPS);
    if (s === 'dry' || s === 'drying') {
      if (s === 'drying') return percent('Kering', clamp01(this.dryingElapsed / this.dryDuration()));
      return count('Jemur', this.driedCount, REQUIRED_DIPS);
    }
    if (s === 'cooking' || s === 'dye-cooking') return percent('Rebus', clamp01(this.elapsed / this.cookDuration()));
    if (s === 'finishing-drying') return percent('Kering', clamp01(this.dryingElapsed / this.dryDuration()));
    if (s === 'paint-border') return percent('Tepi', this.borderCoverage, BORDER_TARGET);
    if (s === 'paint-motif') return percent('Motif', this.motifCoverage, MOTIF_TARGET);
    // langkah tunggal: progres = posisi langkah di dalam aktivitas
    const act = getActivityFor(st, s);
    const steps = (act?.steps || []).filter((x) => STEP_LABEL[x]);
    const idx = Math.max(0, steps.indexOf(s));
    if (this.isStationComplete()) return { command, label: 'Tahap', cur: steps.length, max: steps.length || 1, pct: 1, kind: 'step' };
    return { command, label: 'Tahap', cur: idx + 1, max: steps.length || 1, pct: steps.length ? idx / steps.length : 0, kind: 'step' };
  }

  /** V1.15 — daftar tahapan aktivitas aktif dengan status selesai/aktif/belum. */
  getActivitySteps() {
    const act = getActivityFor(this.station, this.step);
    const steps = (act?.steps || []).filter((x) => STEP_LABEL[x]);
    const complete = this.isStationComplete();
    let curIdx = steps.indexOf(this.step);
    if (curIdx < 0) {
      // langkah aktif di luar daftar (mis. 'done') → semua langkah sebelumnya selesai
      const all = act?.steps || [];
      const pos = all.indexOf(this.step);
      curIdx = pos < 0 ? 0 : steps.filter((x) => all.indexOf(x) < pos).length;
    }
    return steps.map((x, i) => ({
      id: x,
      label: STEP_LABEL[x],
      state: complete || i < curIdx ? 'done' : i === curIdx ? 'now' : 'todo'
    }));
  }

  /** V1.15 — bahan & alat yang dibutuhkan aktivitas aktif. */
  getActivityMaterials() {
    const act = getActivityFor(this.station, this.step);
    const ids = [];
    (act?.steps || []).forEach((x) => (STEP_ITEMS[x] || []).forEach((id) => { if (!ids.includes(id)) ids.push(id); }));
    return ids.map((id) => ({
      id,
      name: this.getDisplayName(id) === 'kain-sim' ? 'Kain blacu' : this.getDisplayName(id),
      done: INGREDIENTS.includes(id) && this.station === 2 ? this.added.has(id) : false
    }));
  }

  getHudInfo() {
    if (!this.active) return null;
    const hit = this._hit === undefined ? this.getCenterHit() : this._hit;
    const allowed = this.allowedIds();
    // V1.15: info tambahan untuk chip petunjuk di dekat objek
    const extra = {
      waiting: this.seq.busy || !allowed.length,
      allowedName: allowed.length ? this.getDisplayName(allowed[0]) : '',
      holding: this.held ? this.getDisplayName(this.held) : ''
    };
    if (hit?.allowed) return { targeted: true, name: this.getDisplayName(hit.id), text: this.getActionPrompt(hit.id), id: hit.id, ...extra };
    if (hit && extra.waiting) {
      // sedang animasi / menunggu proses: tampilkan status, bukan penolakan
      return { targeted: false, name: this.getDisplayName(hit.id), text: this.getInstruction(), id: hit.id, ...extra };
    }
    if (hit && !hit.allowed) {
      return { targeted: false, name: this.getDisplayName(hit.id), text: `Bukan untuk langkah ini. ${this.getInstruction()}`, id: hit.id, wrong: true, ...extra };
    }
    return { targeted: false, name: 'Instruksi', text: this.getInstruction(), id: null, ...extra };
  }

  /* ================================================================ */
  /* TARGETING                                                         */
  /* ================================================================ */

  isObjectVisibleInSim(object) {
    let n = object;
    while (n) {
      if (n.visible === false && !n.userData?.isInteractionHitbox) return false;
      if (n === this.group) return true;
      n = n.parent;
    }
    return false;
  }

  getSimId(object) {
    let n = object;
    while (n && n !== this.group) {
      if (n.userData?.simId) return n.userData.simId;
      n = n.parent;
    }
    return null;
  }

  getRaycastTargets() {
    return this.targets;
  }

  getCenterHit(maxDistance = 3.6) {
    if (!this.camera) return null;
    this.camera.updateMatrixWorld(true);
    this.group.updateMatrixWorld(true);
    this.raycaster.setFromCamera(this.pointer.set(0, 0), this.camera);
    this.raycaster.far = maxDistance;
    const hits = this.raycaster.intersectObjects(this.targets, false);
    this.raycaster.far = Infinity;
    let first = null;
    for (const h of hits) {
      if (!this.isObjectVisibleInSim(h.object)) continue;
      const id = this.getSimId(h.object);
      if (!id || (this.held && id === this.held)) continue;
      if (this.isAllowedTarget(id)) return { id, distance: h.distance, allowed: true, uv: h.uv, point: h.point, face: h.face };
      if (!first) first = { id, distance: h.distance, allowed: false };
    }
    return first;
  }

  getCenterTargetId() {
    const h = this.getCenterHit();
    return h?.allowed ? h.id : null;
  }

  setHovered(id) {
    if (this.hoveredTarget === id) return;
    if (this.hoveredTarget) this.applyHighlight(this.hoveredTarget, false);
    this.hoveredTarget = id;
    if (id) this.applyHighlight(id, true);
  }

  applyHighlight(id, enabled) {
    const root = this.obj(id)?.root;
    if (!root) return;
    root.traverse((n) => {
      if (!n.isMesh || !n.material || n.userData.isInteractionHitbox) return;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach((m) => {
        if (!m.emissive) return;
        if (enabled) {
          if (m.userData._em === undefined) m.userData._em = m.emissive.getHex();
          m.emissive.setHex(0x5a3d12);
        } else if (m.userData._em !== undefined) {
          m.emissive.setHex(m.userData._em);
          delete m.userData._em;
        }
      });
    });
  }

  /* ================================================================ */
  /* AKSI (TOMBOL E)                                                    */
  /* ================================================================ */

  interactCenter() {
    if (!this.active) return false;
    const now = performance.now();
    if (this.seq.busy || now - this.lastActionAt < 200) return false;
    const hit = this.getCenterHit();
    if (!hit) {
      this.onNotify(this.getInstruction());
      return false;
    }
    if (!hit.allowed) {
      this.onNotify(`${this.getDisplayName(hit.id)} bukan untuk langkah ini. ${this.getInstruction()}`);
      return false;
    }
    this.lastActionAt = now;
    return this.perform(hit.id, hit);
  }

  /** Tahan untuk mengoles (E ditahan / klik kiri ditahan). */
  setPainting(on) {
    const can = this.active && this.station === 6 && (this.step === 'paint-border' || this.step === 'paint-motif');
    this.painting = Boolean(on) && can;
  }

  pickUp(id) {
    if (this.held) return false;
    this.held = id;
    this.onHeldChange({ id, name: this.getDisplayName(id) });
    this.onNotify(`${this.getDisplayName(id)} diambil. Arahkan ke ${this.station === 2 ? 'panci' : 'wajan'} lalu tekan E.`);
    this.emit();
    return true;
  }

  releaseHeld(notify = true) {
    if (!this.held) return false;
    const id = this.held;
    // bambu saat mengoles tidak dikembalikan ke meja
    if (id === 'obj-bamboo' && this.station === 6 && this.active) return false;
    this.held = null;
    const o = this.obj(id);
    if (o?.home) {
      o.root.position.copy(o.home.pos);
      o.root.rotation.copy(o.home.rot);
      o.root.scale.copy(o.home.scale);
    }
    this.onHeldChange(null);
    if (notify) this.onNotify(`${this.getDisplayName(id)} dikembalikan ke meja.`);
    this.updateStepVisibility();
    if (this.active) this.emit();
    return true;
  }

  /** Titik tangan (lokal grup) di depan kamera. */
  handPoint(offset = new THREE.Vector3(0.24, -0.26, -0.62)) {
    this.camera.updateMatrixWorld(true);
    this.group.updateMatrixWorld(true);
    const p = offset.clone();
    this.camera.localToWorld(p);
    return this.group.worldToLocal(p);
  }

  setStep(step) {
    this.step = step;
    this.updateStepVisibility();
    this.emit();
  }

  emit() {
    this.onProgress(this.getStatus());
  }

  perform(id, hit = null) {
    const st = this.station;
    if (st === 2) return this.performStation2(id);
    if (st === 4) return this.performStation4(id);
    if (st === 3) return this.performStation3(id);
    if (st === 5) return this.performStation5(id);
    if (st === 6) return this.performStation6(id, hit);
    return false;
  }

  /* ---------------- STASIUN 2 ---------------- */

  performStation2(id) {
    const s = this.step;
    const pot = this.obj('obj-pot').root;
    if (s === 'ingredients') {
      if (!this.held) return this.pickUp(id);
      if (id !== 'obj-pot') return false;
      const itemId = this.held;
      const o = this.obj(itemId);
      this.held = null;
      this.onHeldChange(null);
      const start = o.root.position.clone();
      const top = pot.position.clone().add(new THREE.Vector3(0, this.potDims.rim + 0.35, 0));
      const into = pot.position.clone().add(new THREE.Vector3(0, this.potDims.bottom + (this.potDims.rim - this.potDims.bottom) * this.potLevel, 0));
      this.seq.run([
        { duration: 0.45, update: (t) => { const e = ease(t); o.root.position.lerpVectors(start, top, e); o.root.position.y += Math.sin(t * Math.PI) * 0.15; o.root.rotation.z = e * 0.8; } },
        { duration: 0.35, update: (t) => { const e = ease(t); o.root.position.lerpVectors(top, into, e); o.root.scale.copy(o.home.scale).multiplyScalar(1 - 0.7 * e); } },
        () => {
          o.root.visible = false;
          o.root.scale.copy(o.home.scale);
          o.root.rotation.copy(o.home.rot);
          o.root.position.copy(o.home.pos);
          this.added.add(itemId);
          this.potLiquid.amp = 0.03;
          this.potLiquid.color.lerp(MORDANT_COLOR, 0.08);
          this.syncFloaters();
          this.onNotify(`${this.getDisplayName(itemId)} masuk ke panci (${this.added.size}/6).`);
          this.setStep(this.added.size >= 6 ? 'stir' : 'ingredients');
          if (this.added.size >= 6) this.onNotify('Semua bahan sudah masuk. Ambil sendok kayu untuk mengaduk campuran.');
        }
      ]);
      return true;
    }
    if (s === 'stir' && id === 'obj-wooden-spoon') {
      this.runStir(this.woodenSpoon, pot, this.potDims, this.potLevel, this.potLiquid, () => {
        this.stirCount = Math.min(STIRS, this.stirCount + 1);
        this.potLiquid.color.lerp(MORDANT_COLOR, 0.15);
        if (this.stirCount >= STIRS) {
          this.onNotify('Campuran tercampur rata. Aktivitas 2: nyalakan tungku pada panci.');
          this.setStep('cook');
        } else this.emit();
      });
      return true;
    }
    if (s === 'cook' && id === 'obj-pot') {
      this.fire.setOn(true);
      this.elapsed = 0;
      this.setStep('cooking');
      this.onNotify('Tungku menyala. Perebusan dimulai (waktu dipercepat; acuan penelitian ±4 jam).');
      return true;
    }
    if (s === 'strain' && id === 'obj-strainer') {
      const b = this.bucket.position;
      const target = new THREE.Vector3(b.x, TABLE_Y + this.bucketDims.rim + 0.02, b.z);
      const start = this.strainer.position.clone();
      this.seq.run([
        { duration: 0.8, update: (t) => { const e = ease(t); this.strainer.position.lerpVectors(start, target, e); this.strainer.position.y += Math.sin(t * Math.PI) * 0.3; this.strainer.rotation.y = 0.3 * e; } },
        () => this.setStep('strain-pot')
      ]);
      return true;
    }
    if (s === 'strain-pot' && id === 'obj-pot') {
      this.runPour({
        vessel: pot, dims: this.potDims, liquid: this.potLiquid, fromLevel: this.potLevel,
        target: this.strainer.position.clone().add(new THREE.Vector3(0, 0.06, 0)),
        receiver: { liquid: this.bucketLiquid, dims: this.bucketDims, toLevel: 0.6 },
        color: MORDANT_COLOR,
        onMid: () => this.setStep('pouring'),
        onEnd: () => {
          this.potLevel = 0;
          this.bucketLevel = 0.6;
          this.strainerPulp.visible = true;
          this.onNotify('Larutan tersaring ke ember; ampas tertahan di saringan. Sekarang olah temulawak.');
          this.setStep('pound-place');
        }
      });
      return true;
    }
    if (s === 'pound-place' && id === 'obj-turmeric') {
      const tur = this.obj('obj-turmeric').root;
      const start = tur.position.clone();
      const end = this.mortarPoint();
      this.seq.run([
        { duration: 0.8, update: (t) => { const e = ease(t); tur.position.lerpVectors(start, end, e); tur.position.y += Math.sin(t * Math.PI) * 0.35; tur.scale.setScalar(lerp(1, 0.62, e)); } },
        () => this.setStep('pound')
      ]);
      return true;
    }
    if (s === 'pound' && id === 'obj-pestle') {
      const p = this.pestle;
      const home = this.pestleHome.clone();
      const tur = this.obj('obj-turmeric').root;
      this.seq.run([
        { duration: 0.25, update: (t) => { p.position.y = home.y + easeOut(t) * 0.3; p.rotation.z = -0.15 * t; } },
        { duration: 0.12, update: (t) => { p.position.y = home.y + 0.3 * (1 - t * t) - 0.02 * t; } },
        () => {
          this.poundCount = Math.min(POUNDS, this.poundCount + 1);
          tur.scale.set(0.62 * (1 + this.poundCount * 0.06), 0.62 * (1 - this.poundCount * 0.13), 0.62 * (1 + this.poundCount * 0.06));
          this.spawnCrumbs(this.mortarPoint());
        },
        { duration: 0.22, update: (t) => { p.position.y = lerp(home.y - 0.02, home.y, t); p.rotation.z = -0.15 * (1 - t); } },
        () => {
          if (this.poundCount >= POUNDS) {
            this.onNotify('Temulawak sudah halus. Pindahkan ke piring.');
            this.setStep('plate-mixture');
          } else this.emit();
        }
      ]);
      return true;
    }
    if (s === 'plate-mixture' && id === 'obj-plate') {
      const tur = this.obj('obj-turmeric').root;
      const start = tur.position.clone();
      const end = this.plate.position.clone().add(new THREE.Vector3(0, 0.08, 0));
      this.seq.run([
        { duration: 0.8, update: (t) => { const e = ease(t); tur.position.lerpVectors(start, end, e); tur.position.y += Math.sin(t * Math.PI) * 0.3; } },
        () => {
          tur.visible = false;
          this.plateContent.visible = true;
          this.plateContent.material.color.set(0xd8a62a);
          this.setStep('combine');
        }
      ]);
      return true;
    }
    if (s === 'combine' && id === 'obj-bucket') {
      const plate = this.plate;
      const start = plate.position.clone();
      const over = this.bucket.position.clone().add(new THREE.Vector3(0.35, this.bucketDims.rim + 0.35, 0.05));
      const from = this.bucketLiquid.color.clone();
      const to = MORDANT_COLOR.clone().lerp(new THREE.Color(0xc79a2c), 0.35);
      this.seq.run([
        { duration: 0.7, update: (t) => { plate.position.lerpVectors(start, over, ease(t)); } },
        { duration: 0.6, update: (t) => { plate.rotation.z = ease(t) * 1.1; } },
        () => { this.plateContent.visible = false; this.bucketLiquid.amp = 0.03; },
        { duration: 1.0, update: (t) => { this.bucketLiquid.color.copy(from).lerp(to, t); } },
        { duration: 0.6, update: (t) => { plate.rotation.z = 1.1 * (1 - ease(t)); } },
        { duration: 0.6, update: (t) => { plate.position.lerpVectors(over, start, ease(t)); } },
        () => {
          this.onNotify('Larutan pengantik selesai dibuat dan siap dipakai untuk pencelupan.');
          this.setStep('done');
        }
      ]);
      return true;
    }
    return false;
  }

  /** Animasi mengaduk: masuk ke cairan -> 2 putaran melingkar -> angkat -> kembali. */
  runStir(tool, vessel, dims, level, liquid, onDone) {
    const h = tool.holder;
    const p = tool.pivot;
    const startPos = h.position.clone();
    const startRot = h.rotation.clone();
    const startPivot = p.rotation.clone();
    const surfaceY = vessel.position.y + dims.bottom + (dims.rim - dims.bottom) * Math.max(level, 0.3);
    const center = vessel.position.clone();
    const r = dims.innerR * 0.42;
    const tilt = 0.32;
    const above = new THREE.Vector3(center.x + r, surfaceY + 0.55, center.z);
    const inLiquid = new THREE.Vector3(center.x + r, surfaceY - 0.06, center.z);
    const posOnCircle = (a, y) => new THREE.Vector3(center.x + Math.cos(a) * r, y, center.z + Math.sin(a) * r);
    this.seq.run([
      // 1. angkat sendok dan bawa ke atas panci
      { duration: 0.55, update: (t) => {
        const e = ease(t);
        h.position.lerpVectors(startPos, above, e);
        h.position.y += Math.sin(t * Math.PI) * 0.25;
        h.rotation.set(0, lerp(startRot.y, 0, e), 0);
        p.rotation.set(lerp(startPivot.x, 0, e), 0, lerp(startPivot.z, tilt, e));
      } },
      // 2. masukkan ke cairan
      { duration: 0.35, update: (t) => { h.position.lerpVectors(above, inLiquid, ease(t)); } },
      // 3. aduk melingkar dua putaran
      { duration: 1.6, update: (t) => {
        const a = t * Math.PI * 4;
        h.position.copy(posOnCircle(a, surfaceY - 0.06));
        h.rotation.y = -a; // sendok miring mengikuti arah putaran
        liquid.swirl = Math.sin(t * Math.PI) * 0.8;
        liquid.amp = 0.012 + Math.sin(t * Math.PI) * 0.012;
      } },
      // 4. angkat sendok
      { duration: 0.35, update: (t) => { h.position.copy(posOnCircle(0, lerp(surfaceY - 0.06, surfaceY + 0.55, ease(t)))); liquid.swirl *= 0.9; } },
      // 5. kembali ke posisi semula
      { duration: 0.55, update: (t) => {
        const e = ease(t);
        const from = posOnCircle(0, surfaceY + 0.55);
        h.position.lerpVectors(from, startPos, e);
        h.position.y += Math.sin(t * Math.PI) * 0.15;
        h.rotation.set(0, lerp(0, startRot.y, e), 0);
        p.rotation.set(lerp(0, startPivot.x, e), 0, lerp(tilt, startPivot.z, e));
      } },
      () => { liquid.swirl = 0; liquid.amp = 0.004; this.restTool(tool); onDone?.(); }
    ]);
  }

  /** Animasi menuang dari wadah (panci/wajan) ke penerima. */
  runPour({ vessel, dims, liquid, fromLevel, target, receiver, color, onMid, onEnd, levelSetter, tilt = 1.0 }) {
    const start = vessel.position.clone();
    const lift = start.clone().add(new THREE.Vector3(0, 0.45, 0));
    const pourPos = target.clone().add(new THREE.Vector3(dims.innerR * 0.9 + 0.25, dims.height * 0.65 + 0.35, 0));
    const tiltZ = tilt;
    this.stream.material.color.copy(color);
    const rim = new THREE.Vector3();
    const updateStream = (amount) => {
      vessel.updateMatrixWorld(true);
      rim.set(-dims.innerR * 1.05, dims.rim, 0);
      vessel.localToWorld(rim);
      this.props.worldToLocal(rim);
      const top = rim;
      const bottom = target;
      const len = Math.max(0.05, top.y - bottom.y);
      this.stream.visible = amount > 0.01;
      this.stream.position.set((top.x + bottom.x) / 2, (top.y + bottom.y) / 2, (top.z + bottom.z) / 2);
      this.stream.scale.set(amount, len, amount);
      const dir = new THREE.Vector3().subVectors(top, bottom).normalize();
      this.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    };
    this.seq.run([
      { duration: 0.5, update: (t) => vessel.position.lerpVectors(start, lift, ease(t)) },
      { duration: 0.7, update: (t) => vessel.position.lerpVectors(lift, pourPos, ease(t)) },
      { duration: 0.5, update: (t) => { vessel.rotation.z = ease(t) * tiltZ; } },
      () => onMid?.(),
      { duration: 2.0, update: (t) => {
        updateStream(Math.sin(Math.min(1, t * 1.2) * Math.PI) * 0.9 + 0.1);
        const lv = fromLevel * (1 - t);
        (levelSetter || ((v) => this.setLiquidLevel(liquid, dims, v)))(lv);
        if (receiver) this.setLiquidLevel(receiver.liquid, receiver.dims, receiver.toLevel * t);
        if (receiver?.liquid) receiver.liquid.amp = 0.02;
      } },
      () => { this.stream.visible = false; },
      { duration: 0.5, update: (t) => { vessel.rotation.z = tiltZ * (1 - ease(t)); } },
      { duration: 0.8, update: (t) => { vessel.position.lerpVectors(pourPos, start, ease(t)); vessel.position.y += Math.sin(t * Math.PI) * 0.3; } },
      () => { vessel.rotation.z = 0; onEnd?.(); }
    ]);
  }

  spawnCrumbs(at, color = 0xe0a92c) {
    this.crumbs.forEach((c, i) => {
      c.visible = true;
      c.material.color.set(color);
      c.position.copy(at).add(new THREE.Vector3(0, 0.05, 0));
      const a = (i / this.crumbs.length) * Math.PI * 2;
      c.userData.v = new THREE.Vector3(Math.cos(a) * 0.6, 0.9 + (i % 3) * 0.3, Math.sin(a) * 0.6);
      c.userData.life = 0.45;
    });
  }

  /* ---------------- STASIUN 2 AKT 4 (pewarna cendana) ---------------- */

  performStation4(id) {
    const s = this.step;
    const wajan = this.wajan;
    if (s === 'dye-setup' && id === 'obj-pan') {
      const start = wajan.position.clone();
      const end = this.potSeat.clone();
      this.seq.run([
        { duration: 0.9, update: (t) => { wajan.position.lerpVectors(start, end, ease(t)); wajan.position.y += Math.sin(t * Math.PI) * 0.35; } },
        { duration: 1.0, update: (t) => { this.wajanLevel = 0.55 * ease(t); this.setLiquidLevel(this.wajanLiquid, this.wajanDims, this.wajanLevel); this.wajanLiquid.amp = 0.02; } },
        () => { this.onNotify('Wajan berisi air sudah di atas tungku. Masukkan kulit kayu cendana.'); this.setStep('dye-ingredients'); }
      ]);
      return true;
    }
    if (s === 'dye-ingredients') {
      if (!this.held) return this.pickUp(id);
      if (id !== 'obj-pan') return false;
      const o = this.obj(this.held);
      this.held = null;
      this.onHeldChange(null);
      const start = o.root.position.clone();
      const into = wajan.position.clone().add(new THREE.Vector3(0, this.wajanDims.rim, 0));
      this.seq.run([
        { duration: 0.6, update: (t) => { o.root.position.lerpVectors(start, into, ease(t)); o.root.position.y += Math.sin(t * Math.PI) * 0.3; o.root.scale.copy(o.home.scale).multiplyScalar(1 - 0.6 * ease(t)); } },
        () => {
          o.root.visible = false;
          o.root.position.copy(o.home.pos);
          o.root.scale.copy(o.home.scale);
          if (!this.wajanBits.children.length) this.makeWajanBits();
          this.wajanBits.visible = true;
          this.wajanLevel = 0.7;
          this.setLiquidLevel(this.wajanLiquid, this.wajanDims, 0.7);
          this.wajanLiquid.color.lerp(SANDAL_DYE, 0.15);
          this.setStep('dye-stir');
        }
      ]);
      return true;
    }
    if (s === 'dye-stir' && id === 'obj-metal-spoon') {
      this.runStir(this.metalSpoon, wajan, this.wajanDims, this.wajanLevel, this.wajanLiquid, () => {
        this.dyeStirCount = Math.min(STIRS, this.dyeStirCount + 1);
        this.wajanLiquid.color.lerp(SANDAL_DYE, 0.12);
        if (this.dyeStirCount >= STIRS) this.setStep('dye-cook');
        else this.emit();
      });
      return true;
    }
    if (s === 'dye-cook' && id === 'obj-pan') {
      this.fire.setOn(true);
      this.elapsed = 0;
      this.setStep('dye-cooking');
      return true;
    }
    if (s === 'dye-pour' && id === 'obj-plate') {
      const plate = this.plate;
      const pStart = plate.position.clone();
      const pEnd = new THREE.Vector3(0.85, TABLE_Y, 0.35);
      this.seq.run([
        { duration: 0.7, update: (t) => { plate.position.lerpVectors(pStart, pEnd, ease(t)); plate.position.y += Math.sin(t * Math.PI) * 0.2; } }
      ]);
      this.plateContent.visible = true;
      this.plateContent.scale.setScalar(0.01);
      this.plateContent.material.color.copy(SANDAL_DYE);
      this.runPour({
        vessel: wajan, dims: this.wajanDims, liquid: this.wajanLiquid, fromLevel: this.wajanLevel,
        target: pEnd.clone().add(new THREE.Vector3(0, 0.07, 0)),
        receiver: null, color: SANDAL_DYE, tilt: 0.72,
        levelSetter: (v) => {
          this.setLiquidLevel(this.wajanLiquid, this.wajanDims, v);
          this.wajanBits.visible = v > 0.15;
          this.plateContent.scale.setScalar(Math.max(0.01, 1 - v / Math.max(0.01, this.wajanLevel)));
        },
        onEnd: () => {
          this.wajanLevel = 0;
          this.plateContent.scale.setScalar(1);
          this.plate.position.copy(pEnd);
          this.setStep('dye-tool');
          this.onNotify('Pewarna cendana sudah di piring. Siapkan bambu kecil sebagai alat pengoles.');
        }
      });
      return true;
    }
    if (s === 'dye-tool' && id === 'obj-bamboo') {
      const h = this.bamboo.holder;
      const p = this.bamboo.pivot;
      const start = h.position.clone();
      const above = this.plate.position.clone().add(new THREE.Vector3(0, 0.55, 0));
      const dip = this.plate.position.clone().add(new THREE.Vector3(0, 0.07, 0));
      const pv0 = p.rotation.clone();
      this.seq.run([
        { duration: 0.7, update: (t) => { const e = ease(t); h.position.lerpVectors(start, above, e); p.rotation.set(0, 0, lerp(pv0.z, 0.35, e)); } },
        { duration: 0.4, update: (t) => h.position.lerpVectors(above, dip, ease(t)) },
        { duration: 0.6, update: (t) => { this.setBambooTip(t); h.rotation.y = Math.sin(t * Math.PI * 3) * 0.3; } },
        { duration: 0.4, update: (t) => h.position.lerpVectors(dip, above, ease(t)) },
        { duration: 0.7, update: (t) => { const e = ease(t); h.position.lerpVectors(above, start, e); p.rotation.set(0, 0, lerp(0.35, pv0.z, e)); } },
        () => {
          this.restTool(this.bamboo);
          this.setBambooTip(1);
          this.onNotify('Ujung bambu menyerap pewarna dan siap dipakai sebagai kuas.');
          this.setStep('done');
        }
      ]);
      return true;
    }
    return false;
  }

  /* ---------------- STASIUN 3 (pencelupan) ---------------- */

  performStation3(id) {
    const s = this.step;
    if (s === 'cloth' && id === 'obj-blacu') {
      const folded = this.foldedCloth;
      const start = folded.position.clone();
      const lift = start.clone().add(new THREE.Vector3(0, 0.5, 0));
      const hang = new THREE.Vector3(0.75, TABLE_Y + 1.4, 0.45);
      this.cloth.dyeLevel = this.clothState.dyeLevel;
      this.cloth.wetness = 0;
      this.cloth.markDirty();
      this.seq.run([
        { duration: 0.5, update: (t) => folded.position.lerpVectors(start, lift, ease(t)) },
        () => {
          folded.visible = false;
          folded.position.copy(start);
          this.clothRoot.visible = true;
          this.clothRoot.position.copy(lift);
          this.cloth.setShape('gather', 0.0001);
          this.cloth.setShape('hang', 0.9);
        },
        moveTo(this.clothRoot, { pos: hang }, 0.9),
        () => {
          this.clothState.location = 'hang';
          this.onNotify('Kain blacu dibentangkan. Celupkan ke larutan pengantik di ember.');
          this.setStep('dip');
        }
      ]);
      return true;
    }
    if (s === 'dip' && id === 'obj-bucket') {
      const above = this.bucketHangPoint();
      const submerged = above.clone();
      submerged.y = TABLE_Y + this.bucketDims.bottom + this.cloth.height * 0.62 + 0.03;
      const lvlFrom = this.cloth.dyeLevel;
      const lvlTo = DYE_LEVELS[Math.min(this.dipCount, DYE_LEVELS.length - 1)];
      this.cloth.gatherWidth = this.bucketDims.innerR * 1.5;
      this.seq.run([
        () => this.cloth.setShape('gather', 0.8),
        moveTo(this.clothRoot, { pos: above }, 0.8),
        { duration: 0.8, update: (t) => { this.clothRoot.position.lerpVectors(above, submerged, ease(t)); this.bucketLiquid.amp = 0.03 * t; } },
        { duration: 2.0, update: (t) => {
          this.cloth.dyeLevel = lerp(lvlFrom, lvlTo, t);
          this.cloth.wetness = t;
          this.cloth.markDirty();
          this.clothRoot.position.y = submerged.y + Math.sin(t * Math.PI * 4) * 0.04; // digoyang dalam larutan
          this.bucketLiquid.amp = 0.03;
        } },
        { duration: 0.9, update: (t) => { this.clothRoot.position.lerpVectors(submerged, above, ease(t)); } },
        () => {
          this.cloth.setShape('hang', 0.6);
          this.dripping = 1;
          this.dipCount = Math.min(REQUIRED_DIPS, this.dipCount + 1);
          this.clothState.dyeLevel = lvlTo;
          this.bucketLevel = Math.max(0.3, this.bucketLevel - 0.08);
          this.setLiquidLevel(this.bucketLiquid, this.bucketDims, this.bucketLevel);
          this.onNotify(`Pencelupan ${this.dipCount}/${REQUIRED_DIPS} selesai. Jemur kain di rak.`);
          this.setStep('dry');
        }
      ]);
      return true;
    }
    if (s === 'dry' && id === 'Rak penjemuran') {
      this.seq.run([
        this.placeClothOnRack(1.0),
        () => { this.dryingElapsed = 0; this.setStep('drying'); }
      ]);
      return true;
    }
    return false;
  }

  /* ---------------- STASIUN 3 AKT 2 (potong & pola) ---------------- */

  performStation5(id) {
    const s = this.step;
    if (s === 'lay-cloth' && id === 'kain-sim') {
      this.seq.run([
        moveTo(this.clothRoot, { pos: new THREE.Vector3(0, TABLE_Y + 0.5, 0.55) }, 0.6),
        this.placeClothFlat(0.8),
        () => { this.onNotify('Kain dibentangkan. Rapikan tepinya dengan gunting.'); this.setStep('cut-cloth'); }
      ]);
      return true;
    }
    if (s === 'cut-cloth' && id === 'obj-scissors') {
      const sc = this.scissors;
      const start = sc.position.clone();
      const startRot = sc.rotation.clone();
      const c = this.clothRoot.position;
      const H = this.cloth.height;
      const steps = [];
      [1, -1].forEach((side) => {
        const x = c.x + side * 0.81;
        const from = new THREE.Vector3(x, TABLE_Y + 0.06, c.z - H / 2 - 0.05);
        const to = new THREE.Vector3(x, TABLE_Y + 0.06, c.z + H / 2 + 0.05);
        const strip = this.cutStrips[side > 0 ? 1 : 0];
        let w0 = 1.9;
        steps.push(
          moveTo(sc, { pos: from, rot: new THREE.Euler(0, -Math.PI / 2, 0) }, 0.6),
          { duration: 1.4, start: () => { w0 = this.cloth.width; }, update: (t) => {
            sc.position.lerpVectors(from, to, t);
            sc.rotation.y = -Math.PI / 2 + Math.sin(t * Math.PI * 10) * 0.12; // membuka-menutup
            this.cloth.width = lerp(w0, w0 - 0.14, t);
          } },
          () => {
            strip.visible = true;
            strip.material.color.copy(this.cloth.currentBaseColor());
            strip.material.opacity = 1;
            strip.position.set(c.x + side * 0.88, TABLE_Y + 0.008, c.z);
            strip.rotation.set(-Math.PI / 2, 0, 0);
          },
          { duration: 0.7, update: (t) => {
            strip.position.x = c.x + side * (0.88 + 0.5 * ease(t));
            strip.position.y = TABLE_Y + 0.008 + Math.sin(t * Math.PI) * 0.1;
            strip.material.opacity = 1 - t;
          } },
          () => { strip.visible = false; }
        );
      });
      this.seq.run([
        ...steps,
        moveTo(sc, { pos: start, rot: startRot }, 0.7),
        () => {
          sc.position.copy(start);
          sc.rotation.copy(startRot);
          this.cloth.width = 1.62;
          this.clothState.cut = true;
          this.onNotify('Tepi kain sudah rapi. Gambar pola motif dengan pensil.');
          this.setStep('draw-pattern');
        }
      ]);
      return true;
    }
    if (s === 'draw-pattern' && id === 'obj-pencil') {
      const h = this.pencil.holder;
      const p = this.pencil.pivot;
      const start = h.position.clone();
      const pv0 = p.rotation.clone();
      const c = this.clothRoot.position;
      const W = 1.62 * 0.8;
      const H = this.cloth.height * 0.7;
      const motif = SARITA_MOTIFS.find((m) => m.id === this.motifId) || SARITA_MOTIFS[0];
      this.seq.run([
        { duration: 0.7, update: (t) => {
          const e = ease(t);
          h.position.lerpVectors(start, new THREE.Vector3(c.x - W / 2, TABLE_Y + 0.02, c.z), e);
          h.position.y += Math.sin(t * Math.PI) * 0.3;
          h.rotation.set(0, 0, 0);
          p.rotation.set(lerp(pv0.x, 0.45, e), 0, lerp(pv0.z, 0, e));
        } },
        { duration: 4.0, update: (t) => {
          // pensil bergerak zig-zag mengikuti bidang motif, garis pola muncul bertahap
          const x = c.x - W / 2 + W * t;
          const z = c.z + Math.sin(t * Math.PI * 14) * H / 2;
          h.position.set(x, TABLE_Y + 0.02, z);
          this.cloth.patternProgress = t;
          this.cloth.patternAlpha = 0.85;
          this.cloth.markDirty();
        } },
        { duration: 0.7, update: (t) => {
          const e = ease(t);
          h.position.lerpVectors(new THREE.Vector3(c.x + W / 2, TABLE_Y + 0.02, c.z), start, e);
          h.position.y += Math.sin(t * Math.PI) * 0.3;
          p.rotation.set(lerp(0.45, pv0.x, e), 0, lerp(0, pv0.z, e));
        } },
        () => {
          this.restTool(this.pencil);
          this.clothState.pattern = true;
          this.cloth.patternProgress = 1;
          this.onNotify(`Pola motif ${motif?.name || ''} sudah tergambar. Kain siap diberi warna di Stasiun 4.`);
          this.setStep('ready');
        }
      ]);
      return true;
    }
    return false;
  }

  /* ---------------- STASIUN 4 (motif & finishing) ---------------- */

  performStation6(id, hit) {
    const s = this.step;
    if (s === 'smooth-cloth' && id === 'kain-sim') {
      this.placeWeights(true);
      const w0 = this.cloth.wrinkle;
      this.seq.run([
        { duration: 1.2, update: (t) => {
          this.cloth.wrinkle = lerp(w0, 0.15, ease(t));
          this.weights.forEach((w, i) => {
            const k = clamp01(t * 1.6 - i * 0.15);
            w.position.y = TABLE_Y + 0.05 + (1 - easeOut(k)) * 0.4;
          });
        } },
        () => { this.clothState.smoothed = true; this.onNotify('Kain rata dan terkunci pemberat. Siapkan piring pewarna.'); this.setStep('prep-dye'); }
      ]);
      return true;
    }
    if (s === 'prep-dye' && id === 'obj-plate') {
      const start = this.plate.position.clone();
      const end = new THREE.Vector3(1.25, TABLE_Y, 0.25);
      this.seq.run([
        { duration: 0.8, update: (t) => { this.plate.position.lerpVectors(start, end, ease(t)); this.plate.position.y += Math.sin(t * Math.PI) * 0.15; } },
        () => { this.onNotify('Pewarna siap. Ambil bambu kecil pengoles.'); this.setStep('take-bamboo'); }
      ]);
      return true;
    }
    if (s === 'take-bamboo' && id === 'obj-bamboo') {
      this.held = 'obj-bamboo';
      this.ink = 0;
      this.onHeldChange({ id: 'obj-bamboo', name: 'Bambu kecil (pengoles)' });
      this.onNotify('Bambu di tangan. Celupkan ujungnya ke piring pewarna (E pada piring).');
      this.setStep('paint-border');
      return true;
    }
    if ((s === 'paint-border' || s === 'paint-motif') && id === 'obj-plate') {
      const h = this.bamboo.holder;
      const dip = this.plate.position.clone().add(new THREE.Vector3(0, 0.07, 0));
      this.dippingBamboo = true;
      this.seq.run([
        { duration: 0.35, update: (t) => { h.position.lerp(dip, ease(t)); } },
        { duration: 0.45, update: (t) => { h.rotation.y = Math.sin(t * Math.PI * 2) * 0.4; } },
        () => { this.dippingBamboo = false; this.ink = 1; this.setBambooTip(1); this.onNotify('Ujung bambu penuh pewarna. Tahan E/klik kiri sambil mengarahkan ke kain.'); this.emit(); }
      ]);
      return true;
    }
    if ((s === 'paint-border' || s === 'paint-motif') && id === 'kain-sim') {
      this.painting = true;
      this.paintFromHit(hit, 1 / 30);
      return true;
    }
    if (s === 'hang-cloth' && id === 'Rak penjemuran') {
      this.seq.run([
        { duration: 0.6, update: (t) => this.weights.forEach((w) => { w.position.y = TABLE_Y + 0.05 + ease(t) * 0.5; w.scale.setScalar(1 - t); }) },
        () => this.weights.forEach((w) => { w.visible = false; w.scale.set(1.2, 0.6, 1); }),
        moveTo(this.clothRoot, { pos: new THREE.Vector3(0, TABLE_Y + 0.6, 0.4) }, 0.6),
        this.placeClothOnRack(1.0),
        () => { this.cloth.wetness = 0.55; this.cloth.markDirty(); this.dryingElapsed = 0; this.setStep('finishing-drying'); }
      ]);
      return true;
    }
    if (s === 'inspect' && id === 'kain-sim') {
      const start = this.clothRoot.position.clone();
      const show = new THREE.Vector3(0, TABLE_Y + 1.5, 0.75);
      this.seq.run([
        () => this.cloth.setShape('hang', 0.8),
        { duration: 0.9, update: (t) => { this.clothRoot.position.lerpVectors(start, show, ease(t)); } },
        { duration: 2.2, update: (t) => { this.clothRoot.rotation.y = Math.sin(t * Math.PI * 2) * 0.35; } },
        () => {
          this.clothRoot.rotation.y = 0;
          const motif = SARITA_MOTIFS.find((m) => m.id === this.motifId);
          this.onNotify(`Hasil akhir: kain Sarita motif ${motif?.name || ''} — tepi ${Math.round(this.borderCoverage * 100)}%, motif ${Math.round(this.motifCoverage * 100)}% terwarnai rapi.`);
        },
        this.placeClothOnRack(0.9),
        () => this.setStep('complete')
      ]);
      return true;
    }
    return false;
  }

  /** Oles pewarna pada titik UV kain yang dibidik crosshair. */
  paintFromHit(hit, dt) {
    if (!hit?.uv || this.ink <= 0.02) return;
    const zone = this.step === 'paint-border' ? 1 : 2;
    const radius = zone === 1 ? 0.075 : 0.085;
    const last = this.lastPaintUV;
    const steps = last ? Math.min(6, Math.ceil(Math.hypot(hit.uv.x - last.x, hit.uv.y - last.y) / (radius * 0.4))) : 1;
    for (let i = 1; i <= steps; i++) {
      const u = last ? lerp(last.x, hit.uv.x, i / steps) : hit.uv.x;
      const v = last ? lerp(last.y, hit.uv.y, i / steps) : hit.uv.y;
      this.cloth.paintAt(u, v, radius, zone);
    }
    this.lastPaintUV = hit.uv.clone();
    this.ink = Math.max(0, this.ink - dt * 0.26);
    this.setBambooTip(0.35 + this.ink * 0.65);
    this.borderCoverage = this.cloth.coverage(1);
    this.motifCoverage = this.cloth.coverage(2);
    if (this.ink <= 0.02) {
      this.painting = false;
      this.onNotify('Pewarna di ujung bambu habis. Celupkan lagi ke piring (E pada piring).');
    }
    this.checkPaintProgress();
  }

  checkPaintProgress() {
    if (this.step === 'paint-border' && this.borderCoverage >= BORDER_TARGET) {
      this.cloth.fillZone(1);
      this.borderCoverage = 1;
      this.painting = false;
      this.lastPaintUV = null;
      this.onNotify('Garis tepi selesai dan rapi. Lanjutkan mengoles motif mengikuti garis pola.');
      this.setStep('paint-motif');
    } else if (this.step === 'paint-motif' && this.motifCoverage >= MOTIF_TARGET) {
      this.cloth.fillZone(2);
      this.motifCoverage = 1;
      this.painting = false;
      this.lastPaintUV = null;
      this.held = null;
      this.onHeldChange(null);
      this.restTool(this.bamboo);
      this.onNotify('Motif selesai diwarnai! Jemur kain di rak untuk pengeringan akhir.');
      this.setStep('hang-cloth');
    } else if (performance.now() - (this._lastPaintEmit || 0) > 250) {
      this._lastPaintEmit = performance.now();
      this.emit();
    }
  }

  /* ================================================================ */
  /* UPDATE PER FRAME                                                  */
  /* ================================================================ */

  update(dt) {
    if (!dt || dt > 0.25) dt = Math.min(dt || 0.016, 0.1);
    if (this.isPaused?.()) return;
    // perabot (api) tetap dianimasikan halus walau simulasi tidak aktif
    this.fire.update(dt);
    if (!this.active) return;

    this.seq.update(dt);
    this.cloth.updateGeometry(dt);
    this.animateLiquid(this.potLiquid, dt);
    this.animateLiquid(this.bucketLiquid, dt);
    this.animateLiquid(this.wajanLiquid, dt);
    [this.potLiquid, this.bucketLiquid, this.wajanLiquid].forEach((l) => { if (!this.seq.busy && l.swirl === 0) l.amp += (0.004 - l.amp) * Math.min(1, dt * 2); });

    this.updateHeld(dt);
    this.updateEffects(dt);
    this.updateTimers(dt);

    this._hit = this.getCenterHit();
    this.setHovered(this._hit?.allowed ? this._hit.id : null);

    if (this.painting) {
      if (this._hit?.allowed && this._hit.id === 'kain-sim') this.paintFromHit(this._hit, dt);
      else this.lastPaintUV = null;
    } else {
      this.lastPaintUV = null;
    }

    // Tahap selesai: laporkan sekali, lalu keluar otomatis agar ringkasan terbuka.
    if (this.isStationComplete() && !this.seq.busy) {
      this.completionTimer += dt;
      if (this.completionTimer >= 2.0) {
        this.completionTimer = 0;
        this.exit('complete');
      }
    } else {
      this.completionTimer = 0;
    }
  }

  updateHeld() {
    if (!this.held) return;
    if (this.held === 'obj-bamboo') {
      if (this.seq.busy) return;
      const h = this.bamboo.holder;
      const p = this.bamboo.pivot;
      let tip;
      const hit = this._hit;
      if (this.painting && hit?.id === 'kain-sim' && hit.point) {
        tip = this.props.worldToLocal(hit.point.clone()).add(new THREE.Vector3(0, 0.01, 0));
      } else {
        tip = this.handPoint(new THREE.Vector3(0.18, -0.22, -0.55));
      }
      h.position.lerp(tip, 0.5);
      // gagang mengarah ke kamera (miring), ujung menyentuh kain
      const camLocal = this.props.worldToLocal(this.camera.getWorldPosition(new THREE.Vector3()));
      const dir = camLocal.sub(h.position).normalize().add(new THREE.Vector3(0.25, 0.6, 0)).normalize();
      h.rotation.set(0, 0, 0);
      p.rotation.set(0, 0, 0);
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      return;
    }
    const o = this.obj(this.held);
    if (!o) return;
    o.root.visible = true;
    o.root.position.copy(this.handPoint(new THREE.Vector3(0.22, -0.24, -0.78)));
  }

  updateEffects(dt) {
    // uap di atas wadah yang sedang dimasak
    const cooking = this.step === 'cooking' || this.step === 'dye-cooking';
    const target = cooking ? 1 : 0;
    this.steamLevel += (target - this.steamLevel) * Math.min(1, dt * 1.5);
    const vessel = this.station === 4 ? this.wajan : this.obj('obj-pot').root;
    const dims = this.station === 4 ? this.wajanDims : this.potDims;
    const t = performance.now() / 1000;
    this.steam.forEach((p) => {
      const k = (t * 0.35 + p.userData.seed) % 1;
      p.visible = this.steamLevel > 0.02 && vessel.visible;
      p.position.set(
        vessel.position.x + Math.sin(p.userData.seed * 20 + t) * dims.innerR * 0.5,
        vessel.position.y + dims.rim + 0.05 + k * 1.0,
        vessel.position.z + Math.cos(p.userData.seed * 13 + t * 0.7) * dims.innerR * 0.4
      );
      p.scale.setScalar(0.6 + k * 1.6);
      p.material.opacity = this.steamLevel * 0.28 * Math.sin(k * Math.PI);
    });
    // gelembung di dalam panci (stasiun 2)
    const bubbling = this.step === 'cooking';
    this.bubbles.forEach((b) => {
      b.visible = bubbling;
      if (!bubbling) return;
      const k = (t * 0.8 + b.userData.seed) % 1;
      const surf = this.potDims.bottom + (this.potDims.rim - this.potDims.bottom) * this.potLevel;
      const a = b.userData.seed * 4.1;
      const r = this.potDims.innerR * (0.2 + (b.userData.seed % 0.7));
      b.position.set(Math.cos(a) * r, lerp(this.potDims.bottom + 0.02, surf, k), Math.sin(a) * r);
      b.scale.setScalar(0.5 + k);
    });
    if (bubbling || this.step === 'dye-cooking') {
      const liq = this.station === 4 ? this.wajanLiquid : this.potLiquid;
      liq.amp = 0.012 + Math.sin(t * 9) * 0.004;
    }
    // tetesan kain basah
    if (this.dripping > 0) this.dripping = Math.max(0, this.dripping - dt * 0.12);
    const clothBox = this.cloth.geometry.boundingBox;
    this.drops.forEach((d, i) => {
      d.visible = this.dripping > 0.05 && this.clothRoot.visible;
      if (!d.visible) return;
      d.userData.t = (d.userData.t + dt * 1.4) % 1;
      const k = d.userData.t;
      const baseY = this.clothRoot.position.y + (clothBox ? clothBox.min.y : -0.5);
      d.position.set(this.clothRoot.position.x + ((i / this.drops.length) - 0.5) * this.cloth.gatherWidth, baseY - k * 0.6, this.clothRoot.position.z + Math.sin(i * 3) * 0.05);
      d.material.color.copy(MORDANT_COLOR);
      d.material.opacity = 0.85 * (1 - k);
    });
    // serpihan
    this.crumbs.forEach((c) => {
      if (!c.visible) return;
      c.userData.life -= dt;
      c.userData.v.y -= 4 * dt;
      c.position.addScaledVector(c.userData.v, dt);
      if (c.userData.life <= 0) c.visible = false;
    });
  }

  updateTimers(dt) {
    if (this.step === 'cooking' || this.step === 'dye-cooking') {
      this.elapsed += dt;
      const k = clamp01(this.elapsed / this.cookDuration());
      if (this.step === 'cooking') this.potLiquid.color.lerp(MORDANT_COLOR, Math.min(1, dt * 0.5));
      else this.wajanLiquid.color.lerp(SANDAL_DYE, Math.min(1, dt * 0.6));
      if (this.elapsed - (this._lastCookEmit || 0) > 0.5) { this._lastCookEmit = this.elapsed; this.emit(); }
      if (k >= 1) {
        this.fire.setOn(false);
        this._lastCookEmit = 0;
        if (this.step === 'cooking') {
          this.potLiquid.color.copy(MORDANT_COLOR);
          this.onNotify('Larutan sudah matang. Aktivitas 3: pasang saringan di atas ember.');
          this.setStep('strain');
        } else {
          this.wajanLiquid.color.copy(SANDAL_DYE);
          this.onNotify('Pewarna cendana merah tua sudah jadi. Tuang ke piring.');
          this.setStep('dye-pour');
        }
      }
    }
    if (this.step === 'drying' || this.step === 'finishing-drying') {
      this.dryingElapsed += dt;
      const k = clamp01(this.dryingElapsed / this.dryDuration());
      this.cloth.wetness = Math.max(0, (this.step === 'drying' ? 1 : 0.55) * (1 - k));
      this.cloth.markDirty();
      if (this.dryingElapsed - (this._lastDryEmit || 0) > 0.5) { this._lastDryEmit = this.dryingElapsed; this.emit(); }
      if (k >= 1) {
        this._lastDryEmit = 0;
        this.cloth.wetness = 0;
        this.cloth.markDirty();
        if (this.step === 'drying') {
          this.driedCount = Math.min(REQUIRED_DIPS, this.driedCount + 1);
          if (this.dipCount >= REQUIRED_DIPS) {
            this.onNotify('Tiga kali pencelupan dan penjemuran selesai. Warna dasar kain sudah stabil.');
            this.setStep('complete');
          } else {
            this.onNotify(`Kain kering (${this.driedCount}/${REQUIRED_DIPS}). Celupkan lagi ke ember.`);
            this.setStep('dip');
          }
        } else {
          this.onNotify('Kain bermotif sudah kering. Periksa hasil akhir kain.');
          this.setStep('inspect');
        }
      }
    }
  }

  /* ================================================================ */
  /* MOTIF                                                             */
  /* ================================================================ */

  setMotif(motifId) {
    if (!motifId) return;
    this.motifId = motifId;
    const motif = SARITA_MOTIFS.find((m) => m.id === motifId) || SARITA_MOTIFS[0];
    const img = new Image();
    img.onload = () => {
      this.cloth.setMotifImage(img);
      this.cloth.markDirty();
    };
    img.onerror = () => {
      console.warn(`[SARITA SIM] Gambar motif gagal dimuat: ${motif?.texturePath}`);
      this.cloth.setMotifImage(null);
    };
    const base = (import.meta.env?.BASE_URL || '/');
    img.src = `${base}${motif?.texturePath || `textures/motifs/${motifId}.png`}`;
  }

  getFinishedClothDataUrl() {
    return this.cloth.exportPortraitDataUrl(256, 512);
  }

  /**
   * V1.13 — Kembalikan meja kerja ke kondisi awal (siap membuat kain baru).
   * Tidak menyentuh kain yang sudah dipajang di galeri (itu milik FinishingSystem).
   */
  resetAll() {
    if (this.active) this.exit('switch');
    this.seq.clear();
    this.held = null;
    this.painting = false;
    this.added = new Set();
    this.stirCount = 0;
    this.dyeStirCount = 0;
    this.dipCount = 0;
    this.driedCount = 0;
    this.poundCount = 0;
    this.elapsed = 0;
    this.dryingElapsed = 0;
    this.ink = 0;
    this.borderCoverage = 0;
    this.motifCoverage = 0;
    this.completionReported = false;
    this._savedMask = null;
    this._maskStep = null;
    this.lastPaintUV = null;
    this.clothState = { dyeLevel: 0, cut: false, pattern: false, smoothed: false, location: 'folded' };
    // kain simulasi kembali menjadi kain blacu polos
    const c = this.cloth;
    c.resetPaint();
    c.dyeLevel = 0;
    c.wetness = 0;
    c.width = 1.9;
    c.wrinkle = 1;
    c.patternAlpha = 0;
    c.patternProgress = 0;
    c.markDirty();
    this.clothRoot.rotation.set(0, 0, 0);
    // wadah & alat
    this.potLiquid.color.copy(WATER_COLOR);
    this.bucketLiquid.color.copy(MORDANT_COLOR);
    this.wajanLiquid.color.copy(WATER_COLOR);
    this.plateContent.visible = false;
    this.plateContent.scale.setScalar(1);
    this.strainerPulp.visible = false;
    this.setBambooTip(0);
    this.objs.forEach((o, id) => {
      if (id !== 'kain-sim' && o.root) o.root.rotation.copy(o.home?.rot || o.root.rotation);
    });
    this.fire.setOn(false);
    this.fire.snap();
    this.station = 2;
    this.stationInitialized = false;
    this.step = this.initialStep(2);
    this.layoutForStation();
    this.updateStepVisibility();
  }

  /* ================================================================ */
  /* SIMPAN / PULIHKAN                                                 */
  /* ================================================================ */

  exportState() {
    let paintMask = this._savedMask || null;
    const painted = this.borderCoverage > 0 || this.motifCoverage > 0;
    if (this.station === 6 && painted && this._maskStep !== this.step) {
      // mask disimpan saat tahap berubah / keluar simulasi (hemat localStorage)
      this._maskStep = this.step;
      try { paintMask = this.cloth.maskCanvas.toDataURL('image/png'); } catch (_) { paintMask = null; }
      this._savedMask = paintMask;
    }
    return {
      version: SIM_VERSION,
      station: this.station,
      step: this.step,
      added: [...this.added],
      stirCount: this.stirCount,
      dyeStirCount: this.dyeStirCount,
      dipCount: this.dipCount,
      driedCount: this.driedCount,
      poundCount: this.poundCount,
      elapsed: this.elapsed,
      dryingElapsed: this.dryingElapsed,
      clothState: { ...this.clothState },
      motifId: this.motifId,
      borderCoverage: this.borderCoverage,
      motifCoverage: this.motifCoverage,
      paintMask
    };
  }

  restoreState(data = {}) {
    if (!data || Number(data.version) !== SIM_VERSION) {
      // Simpanan versi lama memakai urutan tahap berbeda; stasiun dimulai ulang
      // dari awal (progres workflow antar-stasiun tetap dipertahankan).
      this.stationInitialized = false;
      return false;
    }
    const valid = [2, 3, 4, 5, 6];
    this.station = valid.includes(data.station) ? data.station : 2;
    this.step = this.stepIndex(this.station, data.step) >= 0 ? data.step : this.initialStep(this.station);
    // tahap transisi animasi tidak disimpan setengah jalan
    if (this.step === 'pouring') this.step = 'pound-place';
    this.stationInitialized = true;
    this.added = new Set((data.added || []).filter((i) => INGREDIENTS.includes(i)));
    this.stirCount = Math.min(STIRS, Number(data.stirCount) || 0);
    this.dyeStirCount = Math.min(STIRS, Number(data.dyeStirCount) || 0);
    this.dipCount = Math.min(REQUIRED_DIPS, Number(data.dipCount) || 0);
    this.driedCount = Math.min(REQUIRED_DIPS, Number(data.driedCount) || 0);
    this.poundCount = Math.min(POUNDS, Number(data.poundCount) || 0);
    this.elapsed = Number(data.elapsed) || 0;
    this.dryingElapsed = Number(data.dryingElapsed) || 0;
    this.clothState = { ...this.clothState, ...(data.clothState || {}) };
    this.borderCoverage = Math.min(1, Number(data.borderCoverage) || 0);
    this.motifCoverage = Math.min(1, Number(data.motifCoverage) || 0);
    if (data.motifId) this.setMotif(data.motifId);
    if (this.borderCoverage >= 1) this.cloth.fillZone(1);
    if (this.motifCoverage >= 1) this.cloth.fillZone(2);
    if (data.paintMask && (this.borderCoverage < 1 || this.motifCoverage < 1)) {
      const img = new Image();
      img.onload = () => {
        this.cloth.maskCtx.drawImage(img, 0, 0);
        this.recountPaintedFromMask();
      };
      img.src = data.paintMask;
      this._savedMask = data.paintMask;
    }
    this.layoutForStation();
    this.updateStepVisibility();
    return true;
  }

  recountPaintedFromMask() {
    const c = this.cloth;
    const d = c.maskCtx.getImageData(0, 0, c.maskCanvas.width, c.maskCanvas.height).data;
    for (let gy = 0; gy < c.gridH; gy++) {
      for (let gx = 0; gx < c.gridW; gx++) {
        const px = Math.floor(((gx + 0.5) / c.gridW) * c.maskCanvas.width);
        const py = Math.floor((1 - (gy + 0.5) / c.gridH) * c.maskCanvas.height);
        if (d[(py * c.maskCanvas.width + px) * 4 + 3] > 128) c.painted[gy * c.gridW + gx] = 1;
      }
    }
    this.borderCoverage = Math.max(this.borderCoverage, c.coverage(1));
    this.motifCoverage = Math.max(this.motifCoverage, c.coverage(2));
    c.markDirty();
  }

  dispose() {
    this.exit('switch');
    this.unsubscribeUpdate?.();
    this.collisionSystem?.removeCollider?.(this.benchColliderId);
    this.cloth.dispose();
    this.scene.remove(this.group);
  }
}

export default ProductionSimulation;
