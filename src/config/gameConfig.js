export const GAME_PHASES = [
  'Loading',
  'Main Menu',
  'Introduction',
  'Exploration',
  'Paused'
];

export const PHASE_MISSIONS = {
  Loading: 'Memuat aset lingkungan Rumah Tongkonan dan ruang kerja...',
  'Main Menu': 'Pilih Start Game untuk memulai pembelajaran budaya Sarita Toraja.',
  Introduction: 'Pelajari sejarah budaya Toraja dan lima motif tradisional kain Sarita.',
  Exploration: 'Jelajahi Ruang Menenun, Ruang Materi & Kuis, dan Rumah Tongkonan.',
  Paused: 'Permainan dijeda.'
};

export const GAME_MODES = {
  GUIDED: 'Guided Mode',
  FREE: 'Free Mode'
};

export const GAME_CONFIG = {
  title: 'SARITA SIMULATOR',
  version: '1.0.0',
  fov: 65,
  near: 0.1,
  far: 460, // V1.14: kubah langit (r=205) + perbukitan jauh tidak terpotong
  spawnPosition: { x: 0, y: 1.56, z: 11.5 }
};

export const CAMERA_CONFIG = {
  fov: 65,
  near: 0.1,
  far: 460,
  initialPosition: { x: 0, y: 1.65, z: 11.5 },
  lookAt: { x: 0, y: 1.65, z: -4.5 }
};

export const RENDER_CONFIG = {
  antialias: true,
  maxPixelRatio: 2,
  shadowMapEnabled: true
};

export const PLAYER_CONFIG = {
  // Tinggi mata disesuaikan (V1.12) agar sejajar wajar dengan Ne' Rante (±1.58 m)
  height: 1.68,
  eyeHeight: 1.56,
  radius: 0.35,
  walkSpeed: 4.6,
  sprintSpeed: 6.5,
  mouseSensitivity: 0.0022,
  interactionDistance: 4.5,
  gravity: 22.0,
  spawnPosition: { x: 0, y: 1.56, z: 11.5 }
};

// Batas dunia diperluas untuk model 3D baru: Rumah Informasi menjorok sampai X ≈ 28 dan
// Tongkonan Galeri (panjang ±25 m) berdiri di ujung jalan sampai Z ≈ -36.
export const WORLD_BOUNDS = {
  minX: -27,
  maxX: 31,
  minZ: -40,
  maxZ: 20
};

/**
 * Tata letak kompleks Rumah Tongkonan (pekarangan alami di belakang jalan utama).
 * Jalan utama (pelataran batu) berakhir di Z = -6.55, sehingga seluruh pekarangan
 * dan bangunan berada di belakang garis tersebut dan tidak pernah memotong jalan.
 */
export const TONGKONAN_CONFIG = {
  modelUrl: 'models/environment/tongkonan.glb',
  // Pusat rumah (sumbu panjang rumah searah sumbu Z, tangga menghadap +Z / ke jalan utama)
  position: { x: 0, y: 0, z: -13.5 },
  // Panjang total model (ujung atap tanduk) setelah diskalakan, dalam meter
  targetLength: 8.2,
  // Margin collider di sekeliling lantai rumah (hanya badan rumah, bukan ujung atap)
  colliderMargin: 0.3,
  // Pekarangan tanah padat berbentuk elips
  yard: { cx: 0, cz: -13.2, rx: 9.2, rz: 7.4 },
  roadEndZ: -6.55
};

/** Stand pajangan kain Sarita (di pekarangan, sisi kiri jalur batu menuju tangga rumah). */
export const GALLERY_CONFIG = {
  position: { x: -3.3, z: -8.6 },
  rotationY: 0.38,
  interactionDistance: 5
};

/** Posisi NPC cadangan (hanya dipakai bila model rumah produksi GLB gagal dimuat). Posisi NPC model diambil dari penanda 'Elder_Standing_Marker'. */
export const NPC_CONFIG = {
  position: { x: -13.45, z: 4.2 },
  rotationY: Math.PI / 2
};

/**
 * Jika true, panel Motif & Pewarnaan baru bisa dibuka setelah pemain mendengarkan
 * tutorial dari NPC. Default false agar pemain tidak terkunci; NPC tetap memandu.
 */
export const REQUIRE_TUTORIAL_BEFORE_CRAFTING = false;
