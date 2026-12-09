/**
 * KONFIGURASI MODEL 3D BUATAN SENDIRI (GLB)
 * ------------------------------------------------------------------
 * Semua posisi, rotasi, skala, dan nama node model ada di SATU file ini.
 */

export const MODEL_BASE_PATH = 'models/';

/** Model alat dan bahan produksi (GLB di public/models/). */
export const PROP_MODEL_FILES = {
  'obj-blacu': 'kain_blacu.glb',
  'obj-sandalwood-bark': 'kulit_kayu_cendana.glb',
  'obj-gambir': 'gambir.glb',
  'obj-slaked-lime': 'kapur_sirih.glb',
  'obj-bangle': 'bangle.glb',
  'obj-turmeric': 'temulawak.glb',
  'obj-betel-leaf': 'daun_sirih.glb',
  'obj-bilante-leaf': 'daun_bilante.glb',
  'obj-wooden-spoon': 'sendok_kayu.glb',
  'obj-strainer': 'saringan.glb',
  'obj-bucket': 'ember.glb',
  'obj-pestle': 'alat_penumbuk.glb',
  'obj-scissors': 'gunting.glb',
  'obj-pan': 'wajan.glb',
  'obj-metal-spoon': 'sendok_besi.glb',
  'obj-plate': 'piring.glb',
  'obj-bamboo': 'bambu_kecil.glb',
  'obj-pencil': 'pensil.glb',
  'obj-pot': 'panci.glb'
};


export const MODEL_FILES = {
  rumahInformasi: 'rumah_informasi.glb',
  rumahProduksi: 'rumah_produksi_tenun.glb',
  sesepuh: 'sesepuh_toraja.glb',
  tongkonan: 'tongkonan_sarita_gallery.glb'
};

export const MODEL_PLACEMENTS = {
  rumahInformasi: { position: { x: 19.4, y: 0, z: 1.85 }, rotationYDeg: -90, scale: 1, yOffset: 0 },
  rumahProduksi: { position: { x: -16.3, y: 0, z: 3.75 }, rotationYDeg: 90, scale: 1, yOffset: 0 },
  tongkonan: { position: { x: 0, y: 0, z: -23.1 }, rotationYDeg: 0, scale: 1, yOffset: 0 }
};

export const NPC_MODEL_CONFIG = {
  scale: 1,
  // V1.12: tinggi Ne' Rante dinormalisasi agar proporsional dengan tinggi mata pemain (1.56 m).
  targetHeight: 1.58,
  autoFitIfOutOfRange: true,
  yOffset: 0,
  yawOffsetDeg: 0,
  fadeSeconds: 0.35,
  animations: {
    idle: 'Idle_Breathing',
    greet: 'Greeting_Nod',
    talk: 'Explaining_Gesture',
    point: 'Pointing_Loom'
  },
  pointKeywords: ['alat pewarna', 'kain blacu', 'pengantik', 'cendana', 'rak pengering', 'meja lukis']
};

export const WALK_CONFIG = {
  stepUp: 0.55,
  margin: 0.03
};

export const MODEL_NODES = {
  rumahInformasi: {
    groundNode: 'Foundation',
    collisionRoot: 'Collision',
    blockingGroups: ['Wall_Collider', 'Pillar_Collider'],
    walkMeshPatterns: ['^Floor_MainStage$', '^Floor_Zone3Stage$', '^Front_Step_\\d+$', '^Rear_Step_\\d+$'],
    extraBlockers: [{ match: '^Front_Stringer_[LR]$' }, { match: '^Yard_Boulder_\\d+$' }],
    hideNodes: [
      'Yard_StonePlaza',
      'Sarita_Display_01',
      'Sarita_Display_02',
      'Sarita_Display_03',
      'Rambu_Solo_Display',
      'Rambu_Tuka_Display'
    ],
    occluderGroups: ['Walls'],
    keepNodes: ['^Motif_Display_\\d+\$'],
    floorNode: 'Floor_MainStage',
    stageFloorNode: 'Floor_Zone3Stage',
    interiorNode: 'Floor',
    historyDisplays: [],
    motifDisplays: ['Motif_Display_01', 'Motif_Display_02', 'Motif_Display_03', 'Motif_Display_04', 'Motif_Display_05'],
    cultureDisplays: [],
    // Podium Kuis tunggal (otomatis diposisikan di tengah Floor_Zone3Stage bekas 2 kotak kaca)
    quizPodium: { width: 0.9, depth: 0.9, height: 1.0 },
    interiorLight: { x: 0, y: 3.9, z: 0 }
  },

  rumahProduksi: {
    groundNode: 'Foundation',
    collisionRoot: 'Collision',
    blockingGroups: ['Wall_Collider', 'Pillar_Collider'],
    walkMeshPatterns: ['^Floor_Plank_\\d+$', '^Stair_Tread_\\d+$'],
    extraBlockers: [
      { match: '^Dye_Workbench$' }, { match: '^Drying_Rack_Interior$' },
      { match: '^Elder_Table$' }, { match: '^Elder_Chair$' },
      { match: '^Dye_Vat_' }, { match: '^Drying_Rack_Exterior$' },
      { match: '^Bamboo_Spool_Rack\$' }, { match: '^Mortar_Stone_Base$' }, { match: '^Exterior_Low_Bench$' }
    ],
    hideNodes: [
      'Elder_Standing_Marker',
      'Interior_Weaving',
      'Thread_Basket_01',
      'Spinning_Tool',
      'Thread_Sample_Yellow',
      'Thread_Sample_Red',
      'Thread_Sample_Blue',
      'Bamboo_Spool_Rack',
      'Drying_Rack_Interior',
      'Dye_Workbench',
      'Elder_Table',
      // V1.13: kain sampel bawaan yang terhampar di area kerja (dulu di atas Dye_Workbench)
      // dihapus agar area pembuatan kain bersih sebelum pemain mulai.
      'Fabric_Sample_02'
    ],
    occluderGroups: ['Walls'],
    keepNodes: [],
    interiorNode: 'Floor',
    npcMarker: 'Elder_Standing_Marker',
    // Dua meja persediaan dibuat berdampingan dengan ukuran identik.
    // V1.12: jarak antarmeja diperlebar (±0.75 m) dan meja digeser menjauhi
    // Meja Kerja Produksi agar ada lorong berdiri yang nyaman bagi pemain.
    materialTable: { x: 0.0, z: 0.05, width: 1.65, depth: 1.5, yaw: 0 },
    toolTable: { x: 2.4, z: 0.05, width: 1.65, depth: 1.5, yaw: 0 },
    // Meja proses awal memakai kembali area meja lama di dekat Ne' Rante.
    prepTable: { x: -2.65, z: -0.55, width: 1.65, depth: 1.25, yaw: 0 },
    storageTable: { x: 0.0, z: 0.05, width: 1.65, depth: 1.5, yaw: 0 },
    tutorialBoard: { x: -3.275, z: -2.2, y: 1.75, width: 2.0, height: 0.92, yaw: Math.PI / 2 },
    interiorLight: { x: 0, y: 4.3, z: -0.6 }
  },

  tongkonan: {
    groundNode: 'Foundation',
    collisionRoot: 'Collision',
    blockingGroups: ['Wall_Collider', 'Pillar_Collider'],
    walkMeshPatterns: ['^Main_Hall_Floor_Deck\$', '^Front_Porch_Deck$', '^Stair_Tread_\\d+$'],
    extraBlockers: [
      { match: '^Stair_Stringer_[LR]\$' },
      { match: '^Lower_Veranda_Deck\$', minY: 0, maxY: 0.9 }
    ],
    hideNodes: [],
    occluderGroups: ['Walls'],
    keepNodes: ['^Display_Assembly_\\d+$', '^Information_Panel$'],
    interiorNode: 'Main_Hall_Floor_Deck',
    footprintNode: 'Structure',
    displayPattern: '^Display_Assembly_(\\d+)\$',
    clothSlotPrefix: 'Sarita_Cloth_Display_',
    infoPanel: 'Information_Panel',
    interiorLight: { x: 0, y: 4.9, z: 0 },
    // V1.13: pintu masuk dibuka penuh. Mesh & collider penghalang dihapus;
    // balok dinding yang melintang di depan pintu dipotong di kedua kusen.
    entrance: {
      remove: ['Entrance_Threshold_Sill'],
      splitAtDoor: ['Wall_Front_Ochre_Rail_Mid'],
      doorJambs: ['Entrance_Jamb_L', 'Entrance_Jamb_R']
    },
    // V1.13: lampu interior hangat (jumlah titik di sepanjang aula)
    interiorLamps: { count: 4, heightAboveFloor: 2.75, color: 0xffd29a, intensity: 9, distance: 10, decay: 1.3 }
  }
};

export const DEBUG_QUERY_FLAG = 'debugModels';