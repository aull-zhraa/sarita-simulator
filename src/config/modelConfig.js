/**
 * KONFIGURASI MODEL 3D BUATAN SENDIRI (GLB)
 * ------------------------------------------------------------------
 * Semua posisi, rotasi, skala, dan nama node model ada di SATU file ini.
 */

export const MODEL_BASE_PATH = 'models/';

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
  pointKeywords: ['alat tenun', 'gedogan', 'papan tutorial', 'meja motif']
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
      { match: '^Weaving_Loom_Main\$' }, { match: '^Dye_Workbench$' }, { match: '^Drying_Rack_Interior$' },
      { match: '^Elder_Table$' }, { match: '^Elder_Chair$' },
      { match: '^Dye_Vat_' }, { match: '^Drying_Rack_Exterior$' }, { match: '^Spinning_Tool$' },
      { match: '^Bamboo_Spool_Rack\$' }, { match: '^Mortar_Stone_Base$' }, { match: '^Exterior_Low_Bench$' }
    ],
    hideNodes: ['Elder_Standing_Marker'],
    occluderGroups: ['Walls'],
    keepNodes: [],
    interiorNode: 'Floor',
    npcMarker: 'Elder_Standing_Marker',
    prepTable: { x: 0.95, z: -2.45, width: 1.38, depth: 1.95, yaw: 0 },
    storageTable: { x: -1.95, z: 2.8, width: 1.25, depth: 1.85, yaw: Math.PI / 2 },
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
    interiorLight: { x: 0, y: 4.9, z: 0 }
  }
};

export const DEBUG_QUERY_FLAG = 'debugModels';