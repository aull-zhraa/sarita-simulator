import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TONGKONAN_CONFIG } from '../config/gameConfig.js';

/**
 * Kompleks Rumah Tongkonan: rumah adat (GLB) + pekarangan alami.
 *
 * Prinsip penataan:
 * - Seluruh pekarangan berada di belakang ujung jalan utama (Z < roadEndZ), jadi tidak
 *   pernah bertabrakan dengan jalan.
 * - Collider rumah dibuat dari footprint LANTAI rumah (bukan bounding-box seluruh model),
 *   sehingga ujung atap tanduk yang menjorok tidak menjadi dinding tak terlihat.
 * - Jalur batu alam yang berkelok menuntun pemain dari jalan utama ke kaki tangga rumah.
 * - Elemen alami (rumpun bambu, pisang, batu, rumput) disebar dengan zona bebas di sekitar
 *   jalur sehingga jalan menuju rumah selalu lapang.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveAssetUrl(relativePath) {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  const cleaned = String(relativePath).replace(/^\/+/, '');
  return `${base}${cleaned}`;
}

/** Titik tengah jalur batu menuju kaki tangga: dari ujung jalan utama ke tangga rumah. */
export function getApproachPathPoint(t) {
  const cfg = TONGKONAN_CONFIG;
  const startZ = cfg.roadEndZ - 0.25;
  const endZ = cfg.position.z + 2.65; // kira-kira kaki tangga setelah skala
  const z = startZ + (endZ - startZ) * t;
  // Berkelok halus lalu lurus tepat ke kaki tangga (x ≈ 0.57 setelah skala model)
  const x = 0.57 * t + Math.sin(t * Math.PI) * 0.45;
  return { x, z };
}

/**
 * Menyusun parameter pekarangan.
 *  - Mode model  : diturunkan dari footprint model Tongkonan GLB buatan sendiri (otomatis mengikuti
 *                  posisi/rotasi/skala di modelConfig.js). Pekarangan berhenti tepat di ujung jalan utama.
 *  - Mode lama   : memakai TONGKONAN_CONFIG (tongkonan.glb bawaan).
 */
function buildYardContext(modelResult) {
  const cfg = TONGKONAN_CONFIG;
  if (!modelResult) {
    return {
      useModel: false,
      yard: cfg.yard,
      exclusion: null,
      barn: { x: cfg.yard.cx + 7.0, z: cfg.yard.cz - 0.2 },
      footprint: null
    };
  }
  const fp = modelResult.footprint;
  const halfW = (fp.max.x - fp.min.x) / 2;
  const zMax = cfg.roadEndZ - 0.05;
  const zMin = fp.min.z - 1.5;
  const cx = (fp.min.x + fp.max.x) / 2;
  return {
    useModel: true,
    yard: { cx, cz: (zMin + zMax) / 2, rx: halfW + 5.5, rz: (zMax - zMin) / 2 },
    // Area yang dikosongkan dari tanaman/batu: badan rumah + margin + halaman depan sampai ujung jalan
    exclusion: { minX: fp.min.x - 2.2, maxX: fp.max.x + 2.2, minZ: fp.min.z - 2.0, maxZ: cfg.roadEndZ },
    barn: { x: fp.max.x + 4.6, z: fp.max.z - 3.5 },
    footprint: fp
  };
}

function inRect(x, z, r, pad = 0) {
  return Boolean(r) && x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;
}

export async function buildTongkonanCompound(collisionSystem, { modelResult = null, onProgress = null } = {}) {
  const cfg = TONGKONAN_CONFIG;
  const compound = new THREE.Group();
  compound.name = 'Tongkonan_Compound';
  const rng = mulberry32(20241);
  const ctx = buildYardContext(modelResult);
  // Rumah legacy tidak berada di titik yang sama dengan rumah model
  ctx.collision = collisionSystem;

  addYardGround(compound, rng, ctx.yard);

  let house;
  if (modelResult) {
    // Model GLB buatan sendiri sudah berada di koordinat dunia (posisi/rotasi/skala dari modelConfig.js)
    // dan jalur batu depannya sudah ada di dalam model -> tidak perlu jalur batu tambahan.
    house = { group: modelResult.group, usedFallback: false };
    compound.add(modelResult.group);
  } else {
    addFlagstonePath(compound, rng);
    house = await loadHouse(onProgress);
    compound.add(house.group);
    compound.updateMatrixWorld(true);
    registerHouseCollider(house, collisionSystem);
  }

  compound.updateMatrixWorld(true);
  addRiceBarn(compound, collisionSystem, ctx.barn);
  addNaturalVegetation(compound, collisionSystem, rng, ctx);
  addGrassTufts(compound, rng, ctx);

  compound.updateMatrixWorld(true);
  return { group: compound, houseGroup: house.group, usedFallback: house.usedFallback, usedModel: Boolean(modelResult), config: cfg };
}

/* ------------------------------------------------------------------ */
/* Rumah                                                               */
/* ------------------------------------------------------------------ */

async function loadHouse(onProgress) {
  const cfg = TONGKONAN_CONFIG;
  const houseGroup = new THREE.Group();
  houseGroup.name = 'Center_Tongkonan_Building';
  houseGroup.position.set(cfg.position.x, cfg.position.y, cfg.position.z);

  let model = null;
  let usedFallback = false;

  try {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(resolveAssetUrl(cfg.modelUrl), (evt) => {
      if (evt && evt.lengthComputable && typeof onProgress === 'function') {
        onProgress(evt.loaded / evt.total);
      }
    });
    model = gltf.scene;
    model.name = 'Tongkonan_Model';
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        // Hindari artefak tepi pada material berlapis dari GLB
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m && m.map) m.map.anisotropy = 4;
        });
      }
    });

    const rawBox = new THREE.Box3().setFromObject(model);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const longest = Math.max(rawSize.x, rawSize.z) || 1;
    model.scale.setScalar(cfg.targetLength / longest);

    model.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = scaledBox.getCenter(new THREE.Vector3());
    // Pusatkan model pada sumbu X/Z dan letakkan dasar tiang tepat di tanah
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= scaledBox.min.y;
  } catch (err) {
    console.warn('[Tongkonan] GLB gagal dimuat, memakai model cadangan:', err);
    usedFallback = true;
    model = buildFallbackHouse();
  }

  houseGroup.add(model);
  return { group: houseGroup, model, usedFallback };
}

function registerHouseCollider(house, collisionSystem) {
  if (!collisionSystem) return;
  const cfg = TONGKONAN_CONFIG;
  const margin = cfg.colliderMargin;

  house.group.updateMatrixWorld(true);

  let box = null;
  const deck = house.model.getObjectByName('Dek_LantaiBanua');
  if (deck) {
    box = new THREE.Box3().setFromObject(deck);
  }
  if (!box || box.isEmpty()) {
    // Cadangan: footprint kira-kira dari bounding-box total
    const whole = new THREE.Box3().setFromObject(house.model);
    const c = whole.getCenter(new THREE.Vector3());
    const s = whole.getSize(new THREE.Vector3());
    box = new THREE.Box3(
      new THREE.Vector3(c.x - s.x * 0.3, 0, c.z - s.z * 0.2),
      new THREE.Vector3(c.x + s.x * 0.3, 3, c.z + s.z * 0.2)
    );
  }

  collisionSystem.addBox(
    box.min.x - margin,
    box.min.z - margin,
    box.max.x + margin,
    box.max.z + margin,
    'tongkonan_main_building',
    0,
    3
  );
}

function buildFallbackHouse() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2f1c10, roughness: 0.85 });
  const red = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.7 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 3.7), wood);
  deck.name = 'Dek_LantaiBanua';
  deck.position.y = 1.45;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 3.4), red);
  body.position.y = 2.15;
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 6.4), dark);
  roofL.position.set(-0.85, 3.4, 0);
  roofL.rotation.z = 0.62;
  const roofR = roofL.clone();
  roofR.position.x = 0.85;
  roofR.rotation.z = -0.62;
  g.add(deck, body, roofL, roofR);

  [-1, 1].forEach((sx) => {
    [-1.4, 0, 1.4].forEach((sz) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.45, 8), wood);
      pillar.position.set(sx * 1.0, 0.72, sz);
      g.add(pillar);
    });
  });
  g.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

/* ------------------------------------------------------------------ */
/* Tanah pekarangan & jalur batu                                       */
/* ------------------------------------------------------------------ */

function addYardGround(parent, rng, yard) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(150, 118, 78, 1)');
  grad.addColorStop(0.55, 'rgba(142, 112, 74, 0.95)');
  grad.addColorStop(0.82, 'rgba(120, 112, 66, 0.55)');
  grad.addColorStop(1, 'rgba(94, 110, 58, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Bercak tanah & kerikil halus agar tidak terlihat datar
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const dx = x - size / 2;
    const dy = y - size / 2;
    if (dx * dx + dy * dy > (size / 2 - 6) * (size / 2 - 6)) continue;
    const r = 1 + rng() * 4;
    const l = 40 + rng() * 25;
    ctx.fillStyle = `hsla(${28 + rng() * 14}, ${22 + rng() * 14}%, ${l}%, ${0.1 + rng() * 0.18})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.scale.set(yard.rx, yard.rz, 1);
  disc.position.set(yard.cx, 0.012, yard.cz);
  disc.receiveShadow = true;
  disc.name = 'Yard_PackedEarth';
  disc.userData.noCollide = true;
  parent.add(disc);
}

function addFlagstonePath(parent, rng) {
  const stoneColors = [0x8c857b, 0x7d776e, 0x9a9388, 0x6f6a62];
  const mats = stoneColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }));
  const geo = new THREE.CylinderGeometry(0.5, 0.54, 0.05, 7);

  const count = 10;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const p = getApproachPathPoint(t);
    const stone = new THREE.Mesh(geo, mats[i % mats.length]);
    const w = 0.62 + rng() * 0.25;
    stone.scale.set(w, 1, w * (0.75 + rng() * 0.25));
    stone.rotation.y = rng() * Math.PI;
    stone.position.set(p.x + (rng() - 0.5) * 0.12, 0.03, p.z);
    stone.receiveShadow = true;
    stone.userData.noCollide = true;
    parent.add(stone);
  }
}

/* ------------------------------------------------------------------ */
/* Lumbung padi (Alang)                                                */
/* ------------------------------------------------------------------ */

function addRiceBarn(parent, collisionSystem, barnPos) {
  const barn = new THREE.Group();
  barn.name = 'Alang_RiceBarn';

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3720, roughness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.88 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x8a6b3e, roughness: 0.95 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.74 });

  // Tiang & penghalang tikus
  [-0.85, 0.85].forEach((px) => {
    [-1.4, 0, 1.4].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.7, 8), woodMat);
      pillar.position.set(px, 0.85, pz);
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12), darkMat);
      guard.position.set(px, 1.5, pz);
      barn.add(pillar, guard);
    });
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 3.6), woodMat);
  floor.position.y = 1.76;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 3.1), darkMat);
  body.position.y = 2.3;
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.1, 3.16), redMat);
  band.position.y = 2.72;
  barn.add(floor, body, band);

  const roof = new THREE.Group();
  roof.position.y = 2.82;
  const slabGeo = new THREE.BoxGeometry(1.5, 0.1, 3.9);
  const slabL = new THREE.Mesh(slabGeo, thatchMat);
  slabL.position.set(-0.55, 0.3, 0);
  slabL.rotation.z = 0.62;
  const slabR = new THREE.Mesh(slabGeo, thatchMat);
  slabR.position.set(0.55, 0.3, 0);
  slabR.rotation.z = -0.62;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 4.0), darkMat);
  ridge.position.set(0, 0.76, 0);
  const hornGeo = new THREE.BoxGeometry(0.24, 0.12, 1.2);
  const hornF = new THREE.Mesh(hornGeo, darkMat);
  hornF.position.set(0, 0.95, 2.3);
  hornF.rotation.x = -0.6;
  const hornB = new THREE.Mesh(hornGeo, darkMat);
  hornB.position.set(0, 0.95, -2.3);
  hornB.rotation.x = 0.6;
  roof.add(slabL, slabR, ridge, hornF, hornB);
  barn.add(roof);

  barn.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const bx = barnPos.x;
  const bz = barnPos.z;
  barn.position.set(bx, 0, bz);
  barn.rotation.y = -Math.PI / 2; // menghadap rumah utama
  parent.add(barn);

  // Setelah rotasi -90°: setengah lebar X lokal (1.25) -> Z dunia, setengah panjang (1.9) -> X dunia
  collisionSystem?.addBox(bx - 1.9, bz - 1.25, bx + 1.9, bz + 1.25, 'alang_rice_barn', 0, 3.5);
}

/* ------------------------------------------------------------------ */
/* Vegetasi & batu alam                                                */
/* ------------------------------------------------------------------ */

function addNaturalVegetation(parent, collisionSystem, rng, ctx) {
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x7a8f3c, roughness: 0.7 });
  const bambooLeafMat = new THREE.MeshStandardMaterial({ color: 0x4f7a2c, roughness: 0.85 });
  const bananaTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8aa04a, roughness: 0.8 });
  const bananaLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3f8a33,
    roughness: 0.8,
    side: THREE.DoubleSide
  });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x77726a, roughness: 0.95, flatShading: true });

  const bambooPositions = [
    [-10.4, -9.4],
    [10.6, -8.2],
    [-9.6, -19.0],
    [9.6, -19.4],
    [-1.8, -21.0],
    [3.6, -21.4]
  ];
  // Mode model: tambahkan rumpun bambu di kedua sisi rumah besar, lalu saring semua posisi
  if (ctx.footprint) {
    const fp = ctx.footprint;
    const halfW = (fp.max.x - fp.min.x) / 2;
    for (let z = fp.min.z + 4; z < fp.max.z - 8; z += 7) {
      [-1, 1].forEach((side) => {
        bambooPositions.push([side * (halfW + 4.2 + rng() * 2), z + rng() * 2]);
      });
    }
  }
  const free = (x, z, pad = 0.8) =>
    !inRect(x, z, ctx.exclusion, pad) &&
    !(Math.abs(x - ctx.barn.x) < 2.8 && Math.abs(z - ctx.barn.z) < 2.2);
  const keepFree = (list) => list.filter(([x, z]) => free(x, z));

  keepFree(bambooPositions).forEach(([x, z], idx) => {
    const clump = new THREE.Group();
    clump.name = `Bambu_${idx}`;
    const culms = 7 + Math.floor(rng() * 3);
    for (let i = 0; i < culms; i++) {
      const h = 4.2 + rng() * 2.6;
      const ang = rng() * Math.PI * 2;
      const rad = 0.15 + rng() * 0.45;
      const culm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 6), bambooMat);
      culm.position.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad);
      culm.rotation.z = Math.cos(ang) * 0.07;
      culm.rotation.x = Math.sin(ang) * 0.07;
      culm.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 5), bambooLeafMat);
      leaves.position.set(culm.position.x, h - 0.2, culm.position.z);
      leaves.castShadow = true;
      clump.add(culm, leaves);
    }
    clump.position.set(x, 0, z);
    parent.add(clump);
    collisionSystem?.addBox(x - 0.7, z - 0.7, x + 0.7, z + 0.7, `bambu_${idx}`, 0, 5);
  });

  const bananaPositions = [
    [5.6, -17.0],
    [9.0, -10.4],
    [-7.6, -17.6],
    [-8.6, -11.4]
  ];
  keepFree(bananaPositions).forEach(([x, z], idx) => {
    const plant = new THREE.Group();
    plant.name = `Pisang_${idx}`;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.7, 8), bananaTrunkMat);
    trunk.position.y = 0.85;
    trunk.castShadow = true;
    plant.add(trunk);
    const leafGeo = new THREE.PlaneGeometry(0.55, 1.7);
    leafGeo.translate(0, 0.85, 0);
    const leaves = 6;
    for (let i = 0; i < leaves; i++) {
      const pivot = new THREE.Group();
      pivot.position.y = 1.65;
      pivot.rotation.y = (i / leaves) * Math.PI * 2 + rng() * 0.4;
      const leaf = new THREE.Mesh(leafGeo, bananaLeafMat);
      leaf.rotation.x = 1.0 + rng() * 0.35;
      leaf.castShadow = true;
      pivot.add(leaf);
      plant.add(pivot);
    }
    plant.position.set(x, 0, z);
    parent.add(plant);
    collisionSystem?.addBox(x - 0.3, z - 0.3, x + 0.3, z + 0.3, `pisang_${idx}`, 0, 2);
  });

  const rockPositions = [
    [-4.8, -17.8, 0.55],
    [4.4, -18.4, 0.7],
    [6.9, -8.4, 0.4],
    [-6.2, -9.6, 0.36],
    [-8.2, -14.4, 0.62],
    [8.2, -15.6, 0.34]
  ];
  rockPositions.filter(([x, z]) => free(x, z)).forEach(([x, z, r], idx) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
    rock.scale.set(1.15, 0.62, 0.95);
    rock.position.set(x, r * 0.34, z);
    rock.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.4);
    rock.castShadow = true;
    rock.receiveShadow = true;
    parent.add(rock);
    if (r >= 0.5) {
      collisionSystem?.addBox(x - r * 0.9, z - r * 0.8, x + r * 0.9, z + r * 0.8, `batu_${idx}`, 0, 1);
    }
  });
}

function addGrassTufts(parent, rng, ctx) {
  const count = 420;
  const geo = new THREE.ConeGeometry(0.05, 0.34, 4);
  geo.translate(0, 0.17, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'Grass_Tufts';
  mesh.userData.noCollide = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const cfg = TONGKONAN_CONFIG;
  const yard = ctx.yard;
  let placed = 0;
  let guard = 0;

  const blocked = (x, z) => {
    if (Math.abs(x) < 4.6 && z > -6.9 && z < 14) return true; // jalan utama
    if (Math.abs(z - 1.85) < 2.2 && Math.abs(x) < 10.6) return true; // jalur silang
    if (x > -22 && x < -4.5 && z > -3.4 && z < 11) return true; // rumah produksi + kebun pewarna
    if (x > 9.5 && x < 29 && z > -4.5 && z < 8) return true; // rumah informasi
    if (x > -2.6 && x < 3.0 && z < -6.2 && z > -11.6) return true; // jalur ke tangga
    if (!ctx.useModel && Math.abs(x - cfg.position.x) < 3.2 && Math.abs(z - cfg.position.z) < 4.2) return true; // rumah lama
    if (inRect(x, z, ctx.exclusion, 0.4)) return true; // rumah model + halaman depannya
    return false;
  };

  while (placed < count && guard < count * 12) {
    guard++;
    const x = -24 + rng() * 48;
    const z = -25 + rng() * 38;
    if (blocked(x, z)) continue;
    // Lebih jarang di dalam tanah pekarangan, lebih rapat di tepi
    const ex = (x - yard.cx) / yard.rx;
    const ez = (z - yard.cz) / yard.rz;
    const inside = ex * ex + ez * ez < 0.55;
    if (inside && rng() < 0.85) continue;

    const s = 0.7 + rng() * 0.9;
    dummy.position.set(x, 0, z);
    dummy.rotation.set((rng() - 0.5) * 0.2, rng() * Math.PI, (rng() - 0.5) * 0.2);
    dummy.scale.set(s, 0.8 + rng() * 1.1, s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.setHSL(0.24 + rng() * 0.06, 0.45 + rng() * 0.2, 0.26 + rng() * 0.12);
    mesh.setColorAt(placed, color);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export default buildTongkonanCompound;
