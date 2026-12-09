import * as THREE from 'three';
import { MODEL_FILES, MODEL_PLACEMENTS, MODEL_NODES } from '../config/modelConfig.js';
import {
  findNode,
  worldBox,
  placeModel,
  hideNodes,
  registerModelCollision,
  mergeStaticMeshes,
  finalizeStaticModel,
  reportModel
} from './modelIntegration.js';
import {
  buildCraftTable,
  createWorkshopTextures,
  createTutorialBoardTexture,
  createSignTexture
} from './workshopRoom.js';
import { createWorkshopLayout } from './workshopLayout.js';
import { upgradeGLBMotifDisplaysToGlassCases } from './motifDisplayCase.js';

async function loadPlaced(loader, key, label) {
  const placement = MODEL_PLACEMENTS[key];
  const cfg = MODEL_NODES[key];
  const res = await loader.loadModel(
    MODEL_FILES[key],
    placement.position,
    THREE.MathUtils.degToRad(placement.rotationYDeg || 0),
    placement.scale ?? 1,
    { addToScene: false, name: label }
  );
  if (!res) return null;
  placeModel(res.scene, placement, cfg.groundNode);
  return { model: res.scene, cfg, placement };
}

function worldYToLocal(model, worldY) {
  return model.worldToLocal(new THREE.Vector3(0, worldY, 0)).y;
}

/**
 * Hitung bounding box objek dalam koordinat lokal root model.
 * Box3.setFromObject() menghasilkan AABB dunia; mengubah hanya dua sudutnya
 * ke lokal akan salah ketika root diputar (misalnya Rumah Informasi -90 derajat).
 */
function getBoundsInModelSpace(model, object3D) {
  const bounds = new THREE.Box3();
  if (!model || !object3D) return bounds;

  model.updateMatrixWorld(true);
  const inverseRoot = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const relativeMatrix = new THREE.Matrix4();

  object3D.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    if (!node.geometry.boundingBox) return;

    relativeMatrix.multiplyMatrices(inverseRoot, node.matrixWorld);
    const meshBounds = node.geometry.boundingBox.clone().applyMatrix4(relativeMatrix);
    bounds.union(meshBounds);
  });

  return bounds;
}

/* ------------------------------------------------------------------ */
/* 1. RUMAH INFORMASI (RUANG MATERI & KUIS)                            */
/* ------------------------------------------------------------------ */

export async function buildInfoHouseFromModel({ loader, collision }) {
  const loaded = await loadPlaced(loader, 'rumahInformasi', 'Rumah_Informasi');
  if (!loaded) return null;
  const { model, cfg } = loaded;

  const mainFloorBox = worldBox(findNode(model, cfg.floorNode) || model);
  const floorY = mainFloorBox.isEmpty() ? 0 : mainFloorBox.max.y;

  // Hitung posisi panggung belakang (Floor_Zone3Stage)
  const stageNode = findNode(model, cfg.stageFloorNode || 'Floor_Zone3Stage');
  const stageBox = stageNode ? worldBox(stageNode) : mainFloorBox;
  const stageLocalBox = stageNode
    ? getBoundsInModelSpace(model, stageNode)
    : getBoundsInModelSpace(model, findNode(model, cfg.floorNode) || model);
  const stageTopWorldY = stageBox.isEmpty() ? floorY : stageBox.max.y;
  const stageCenterWorld = stageBox.getCenter(new THREE.Vector3());

  // Hitung pusat bekas 2 kotak kaca (Rambu_Solo_Display & Rambu_Tuka_Display) sebelum dihapus
  const displayNodes = ['Rambu_Solo_Display', 'Rambu_Tuka_Display']
    .map((n) => findNode(model, n))
    .filter(Boolean);
  let podiumTargetWorld = stageCenterWorld.clone();
  if (displayNodes.length > 0) {
    const combinedBox = new THREE.Box3();
    displayNodes.forEach((n) => combinedBox.expandByObject(n));
    if (!combinedBox.isEmpty()) {
      podiumTargetWorld = combinedBox.getCenter(new THREE.Vector3());
    }
  }

  // Gunakan batas Z lokal yang sebenarnya. Rumah Informasi diputar -90 derajat,
  // sehingga sumbu Z dunia tidak sama dengan sumbu Z lokal model.
  const stageBackLocalZ = stageLocalBox.isEmpty() ? -4.8 : stageLocalBox.min.z;
  const stageFrontLocalZ = stageLocalBox.isEmpty() ? -3.2 : stageLocalBox.max.z;

  // HAPUS TOTAL 2 manekin di lorong utama + display lama SEBELUM registerModelCollision & mergeStaticMeshes
  removeLegacyDisplaysAndMannequins(model, floorY, stageFrontLocalZ);

  const stats = registerModelCollision(model, cfg, collision, 'info');
  hideNodes(model, cfg.hideNodes);

  const merge = mergeStaticMeshes(model, { keepNodes: cfg.keepNodes, occluderGroups: cfg.occluderGroups });

  const floorLocalY = worldYToLocal(model, floorY);
  const stageFloorLocalY = worldYToLocal(model, stageTopWorldY);
  const podiumLocalPos = model.worldToLocal(podiumTargetWorld.clone());

  // 1. Ubah 5 display motif di dinding samping menjadi Kotak Kaca Berdiri 3D (Tombol E)
  const upgradedMotifCases = upgradeGLBMotifDisplaysToGlassCases(model, findNode, floorLocalY);
  const motifCases = upgradedMotifCases.map((item) => ({
    id: `station-info-motif-${item.motif.id}`,
    name: `Panel Motif ${item.motif.name}`,
    prompt: `Tekan E untuk mempelajari motif ${item.motif.name}`,
    mesh: item.node,
    motif: item.motif,
    motifIndex: item.index,
    onHoverChange: item.setHighlighted
  }));

  // 2. Satu Podium Kuis tunggal ditempatkan di area panggung belakang
  const pcfg = cfg.quizPodium;
  const podium = buildQuizPodium(pcfg);
  const finalPodiumZ = Math.max(podiumLocalPos.z, stageBackLocalZ + 1.35);
  podium.group.position.set(podiumLocalPos.x, stageFloorLocalY, finalPodiumZ);
  podium.group.rotation.y = 0;
  model.add(podium.group);

  // 3. Bingkai Besar Lukisan Lingkungan Toraja menempel rapat di dinding belakang podium kuis
  const backWallZ = findRearWallInnerLocalZ(model, stageBackLocalZ, stageFrontLocalZ);
  const wallFrameZ = backWallZ + 0.06;

  const torajaPaintingFrame = buildTorajaLandscapePaintingFrame();
  torajaPaintingFrame.group.position.set(
    podiumLocalPos.x,
    stageFloorLocalY + 1.85,
    wallFrameZ
  );
  torajaPaintingFrame.group.rotation.y = 0;
  model.add(torajaPaintingFrame.group);

  // 4. Dekorasi & Aset Interior Budaya Toraja (Karpet Tenun, Meja Baca Manuskrip, Pilar Ukiran, Tanaman Hias)
  const roomDecor = buildInfoHouseDecorations(
    model,
    floorLocalY,
    stageFloorLocalY,
    stageFrontLocalZ,
    podiumLocalPos,
    wallFrameZ
  );

  // 5. Lampu-lampu interior di dalam Ruangan Materi & Kuis agar terang merata
  const roomLights = buildInfoHouseLights(model, floorLocalY, stageFloorLocalY, podiumLocalPos, wallFrameZ);

  model.updateMatrixWorld(true);
  collision.addStaticObjectCollider(podium.body, 'info:quiz_podium');
  upgradedMotifCases.forEach((item) => {
    collision.addStaticObjectCollider(item.colliderMesh, `info:motif_case_${item.index}`);
  });
  roomDecor.colliders.forEach((mesh, idx) => {
    collision.addStaticObjectCollider(mesh, `info:decor_${idx + 1}`);
  });
  // V1.14: batas interior dihitung SEBELUM mesh digabung (node 'Floor' kosong setelah merge,
  // sehingga dulu batasnya menjadi ±Infinity dan HUD Ruang Materi tidak pernah muncul).
  let interiorBox = worldBox(findNode(model, cfg.interiorNode) || model);
  if (!Number.isFinite(interiorBox.min.x)) interiorBox = worldBox(model);
  finalizeStaticModel(model);

  const material = [
    {
      id: 'station-info-wall-history',
      name: 'Bingkai Lukisan Lingkungan Toraja • Sejarah Kain Sarita',
      prompt: 'Tekan E untuk membaca Sejarah & Informasi Umum Kain Tenun Sarita',
      mesh: torajaPaintingFrame.hitBox,
      onHoverChange: torajaPaintingFrame.setHighlighted
    },
    ...roomDecor.manuscriptInteractables
  ];

  const quiz = [
    {
      id: 'station-study-quiz-podium',
      name: 'Podium Evaluasi Kuis Budaya Sarita',
      prompt: 'Tekan E untuk memulai Kuis Evaluasi (10 Soal)',
      mesh: podium.group
    }
  ];

  const light = model.localToWorld(new THREE.Vector3(cfg.interiorLight.x, floorLocalY + 2.8, cfg.interiorLight.z));
  reportModel('Rumah Informasi', model, {
    collider: stats,
    gabung: merge && { sebelum: merge.before, mesh_digabung: merge.removed, hasil: merge.created }
  });

  return {
    group: model,
    occluders: merge.occluders,
    studyTargets: { material, motifCases, quiz },
    lightPosition: light,
    extraLights: roomLights,
    floorY,
    interiorBounds: {
      minX: interiorBox.min.x,
      maxX: interiorBox.max.x,
      minZ: interiorBox.min.z,
      maxZ: interiorBox.max.z
    }
  };
}

/**
 * Membangun aset tambahan untuk memperkaya interior Ruangan Materi & Kuis:
 * - Karpet tenun adat Toraja (merah bata & ukiran emas) di lorong utama & panggung kuis
 * - 2 Meja baca kayu ukiran lengkap dengan gulungan manuskrip, buku kajian, & wadah tinta
 * - 2 Pilar ukiran Pa'ssura' dengan miniatur Tau-Tau di kaki tangga panggung
 * - 2 Pot tanaman hias pakis di sudut dinding belakang
 */
function buildInfoHouseDecorations(model, floorLocalY, stageFloorLocalY, stageFrontLocalZ, podiumLocalPos, wallFrameZ) {
  const decorGroup = new THREE.Group();
  decorGroup.name = 'InfoHouse_Cultural_Decorations';
  const colliders = [];
  const manuscriptInteractables = [];

  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.72 });
  const warmWood = new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.68 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.4, metalness: 0.35 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.75 });
  const parchmentMat = new THREE.MeshStandardMaterial({ color: 0xf3e6cd, roughness: 0.82 });

  // 1. Karpet Tenun Toraja di Lorong Utama
  const hallCarpetTex = createTorajaCarpetTexture();
  const hallCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.014, 3.6),
    new THREE.MeshStandardMaterial({ map: hallCarpetTex, roughness: 0.88 })
  );
  hallCarpet.position.set(0, floorLocalY + 0.007, stageFrontLocalZ + 2.35);
  hallCarpet.receiveShadow = true;
  decorGroup.add(hallCarpet);

  // Karpet Panggung Podium Kuis
  const stageCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.014, 1.85),
    new THREE.MeshStandardMaterial({ map: hallCarpetTex, roughness: 0.88 })
  );
  stageCarpet.position.set(podiumLocalPos.x, stageFloorLocalY + 0.007, wallFrameZ + 1.15);
  stageCarpet.receiveShadow = true;
  decorGroup.add(stageCarpet);

  // 2. Sepasang Meja Baca Kajian & Bangku Kayu di sisi tengah ruangan
  const createStudyDeskSet = (xPos, zPos, yaw, labelSuffix) => {
    const setGroup = new THREE.Group();
    setGroup.position.set(xPos, floorLocalY, zPos);
    setGroup.rotation.y = yaw;

    // Daun meja
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 1.32), warmWood);
    top.position.y = 0.76;
    top.castShadow = true;
    top.receiveShadow = true;

    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.025, 1.36), goldMat);
    rim.position.y = 0.725;

    // 4 Kaki meja
    const legGeo = new THREE.BoxGeometry(0.06, 0.74, 0.06);
    [
      [-0.31, 0.37, -0.56],
      [0.31, 0.37, -0.56],
      [-0.31, 0.37, 0.56],
      [0.31, 0.37, 0.56]
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkWood);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      setGroup.add(leg);
    });

    // Bangku kayu panjang di samping meja
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 1.05), darkWood);
    benchTop.position.set(0.56, 0.44, 0);
    benchTop.castShadow = true;
    const benchLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.06), darkWood);
    benchLeg1.position.set(0.56, 0.21, -0.38);
    const benchLeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.06), darkWood);
    benchLeg2.position.set(0.56, 0.21, 0.38);
    setGroup.add(benchTop, benchLeg1, benchLeg2);

    // Buku Manuskrip Budaya Terbuka di atas meja
    const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.48), crimsonMat);
    bookCover.position.set(-0.04, 0.797, -0.22);
    const pageLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.44), parchmentMat);
    pageLeft.position.set(-0.12, 0.806, -0.22);
    pageLeft.rotation.z = 0.05;
    const pageRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.44), parchmentMat);
    pageRight.position.set(0.04, 0.806, -0.22);
    pageRight.rotation.z = -0.05;

    // Gulungan Naskah Lontar & Bambu Penyimpan
    const scroll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.38, 14), parchmentMat);
    scroll1.rotation.z = Math.PI / 2;
    scroll1.rotation.y = 0.25;
    scroll1.position.set(0.05, 0.812, 0.28);

    const scroll2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 14), parchmentMat);
    scroll2.rotation.z = Math.PI / 2;
    scroll2.rotation.y = -0.18;
    scroll2.position.set(-0.02, 0.81, 0.36);

    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 14), crimsonMat);
    ribbon.rotation.z = Math.PI / 2;
    ribbon.rotation.y = 0.25;
    ribbon.position.set(0.05, 0.812, 0.28);

    // Collider meja baca
    const deskCollider = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.82, 1.38),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    deskCollider.position.set(0.18, 0.41, 0);
    setGroup.add(top, rim, bookCover, pageLeft, pageRight, scroll1, scroll2, ribbon, deskCollider);
    colliders.push(deskCollider);

    // Hitbox interaktif pada buku/gulungan materi
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.35, 1.25),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, 0.9, 0);
    setGroup.add(hitBox);

    manuscriptInteractables.push({
      id: `station-info-manuscript-${labelSuffix}`,
      name: `Meja Manuskrip Budaya Sarita (${labelSuffix})`,
      prompt: 'Tekan E untuk membaca Ringkasan Sejarah & Ragam Hias Sarita',
      mesh: hitBox
    });

    decorGroup.add(setGroup);
  };

  createStudyDeskSet(-1.22, stageFrontLocalZ + 2.25, 0, 'Barat');
  createStudyDeskSet(1.22, stageFrontLocalZ + 2.25, Math.PI, 'Timur');

  // 3. Sepasang Pedestal Ukiran Pa'ssura' di sisi kiri & kanan depan panggung kuis
  [-1.95, 1.95].forEach((px) => {
    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(px, floorLocalY, stageFrontLocalZ + 0.38);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), darkWood);
    base.position.y = 0.07;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.92, 0.34), crimsonMat);
    shaft.position.y = 0.6;
    const goldBand1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), goldMat);
    goldBand1.position.y = 0.25;
    const goldBand2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), goldMat);
    goldBand2.position.y = 0.95;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), darkWood);
    cap.position.y = 1.1;

    // Miniatur simbol tanduk kerbau / matahari Toraja di atas pedestal
    const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 24), goldMat);
    emblemRing.position.y = 1.28;
    const emblemCore = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), crimsonMat);
    emblemCore.position.y = 1.28;

    const col = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 1.35, 0.48),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    col.position.y = 0.68;
    colliders.push(col);

    pillarGroup.add(base, shaft, goldBand1, goldBand2, cap, emblemRing, emblemCore, col);
    pillarGroup.traverse((o) => {
      if (o.isMesh && o.material.visible !== false) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    decorGroup.add(pillarGroup);
  });

  // 4. Sepasang Pot Tanaman Pakis Hias Toraja di sudut dinding panggung belakang
  const potMat = new THREE.MeshStandardMaterial({ color: 0x6e351e, roughness: 0.72 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x302015, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e5a27, roughness: 0.78 });
  [-2.05, 2.05].forEach((px) => {
    const plantGroup = new THREE.Group();
    plantGroup.position.set(px, stageFloorLocalY, wallFrameZ + 0.42);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 16), potMat);
    pot.position.y = 0.18;
    pot.castShadow = true;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 18), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.36;

    // Permukaan tanah di dalam pot menutup celah visual di pangkal daun.
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.025, 16), soilMat);
    soil.position.y = 0.342;
    soil.receiveShadow = true;
    plantGroup.add(pot, potRim, soil);

    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 6), leafMat);
      frond.position.set(Math.cos(angle) * 0.12, 0.54, Math.sin(angle) * 0.12);
      frond.rotation.z = -Math.cos(angle) * 0.52;
      frond.rotation.x = Math.sin(angle) * 0.52;
      frond.castShadow = true;
      plantGroup.add(frond);
    }

    decorGroup.add(plantGroup);
  });

  model.add(decorGroup);
  return { colliders, manuscriptInteractables };
}

function createTorajaCarpetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Dasar merah tua tenun Toraja
  ctx.fillStyle = '#6b1919';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Bingkai hitam & emas
  ctx.strokeStyle = '#1c120d';
  ctx.lineWidth = 36;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 8;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  // Ornamen belah ketupat geometris khas Pa'ssura' di sepanjang tengah karpet
  ctx.strokeStyle = '#f2dfb6';
  ctx.lineWidth = 5;
  for (let y = 130; y <= canvas.height - 130; y += 150) {
    ctx.beginPath();
    ctx.moveTo(256, y - 55);
    ctx.lineTo(340, y);
    ctx.lineTo(256, y + 55);
    ctx.lineTo(172, y);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#d4a359';
    ctx.beginPath();
    ctx.arc(256, y, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Menghapus total dari scene graph seluruh manekin di koridor tengah
 * serta kotak display lama sebelum proses penggabungan mesh (mergeStaticMeshes) berjalan.
 */
function removeLegacyDisplaysAndMannequins(model, floorY, stageFrontLocalZ) {
  const toRemove = new Set();

  const markSubtreeForRemoval = (rootObj) => {
    if (!rootObj) return;
    toRemove.add(rootObj);
    rootObj.visible = false;
    rootObj.traverse((child) => {
      child.visible = false;
    });
  };

  [
    'Sarita_Display_01',
    'Sarita_Display_02',
    'Sarita_Display_03',
    'Rambu_Solo_Display',
    'Rambu_Tuka_Display'
  ].forEach((name) => markSubtreeForRemoval(findNode(model, name)));

  const namePattern =
    /(mannequin|manekin|dummy|figure|statue|patung|sarita_wear|cloth_wear|toraja_wear|person|human|body|head|torso|hat|topi|sarita_cloth)/i;
  model.traverse((obj) => {
    if (obj === model) return;
    if (namePattern.test(obj.name)) {
      markSubtreeForRemoval(obj);
    }
  });

  const objBox = new THREE.Box3();
  const objSize = new THREE.Vector3();
  const objCenterWorld = new THREE.Vector3();
  const structuralPattern =
    /(wall|floor|roof|ceiling|pillar|beam|stair|step|foundation|motif_display|door|window|frame|ramp)/i;

  model.updateMatrixWorld(true);
  model.traverse((obj) => {
    if (!obj.isMesh || toRemove.has(obj)) return;

    let curr = obj;
    while (curr && curr !== model) {
      if (structuralPattern.test(curr.name)) return;
      curr = curr.parent;
    }

    objBox.setFromObject(obj);
    if (objBox.isEmpty()) return;

    objBox.getSize(objSize);
    objBox.getCenter(objCenterWorld);
    const localCenter = model.worldToLocal(objCenterWorld.clone());

    const isInMainHall = localCenter.z > stageFrontLocalZ + 0.15;
    const isInsideCorridor = Math.abs(localCenter.x) < 2.35;
    const isStandingOnMainFloor = objBox.min.y >= floorY - 0.15 && objBox.max.y <= floorY + 2.55;
    const isCompactProp = objSize.x < 1.45 && objSize.z < 1.45;

    if (isInMainHall && isInsideCorridor && isStandingOnMainFloor && isCompactProp) {
      let targetRoot = obj;
      if (
        obj.parent &&
        obj.parent !== model &&
        !structuralPattern.test(obj.parent.name) &&
        obj.parent.children.length <= 16
      ) {
        const parentBox = worldBox(obj.parent);
        const parentSize = parentBox.getSize(new THREE.Vector3());
        if (parentSize.x < 1.5 && parentSize.z < 1.5 && parentBox.max.y <= floorY + 2.6) {
          targetRoot = obj.parent;
        }
      }
      markSubtreeForRemoval(targetRoot);
    }
  });

  toRemove.forEach((node) => {
    if (node.parent) {
      node.parent.remove(node);
    }
  });
}

function findRearWallInnerLocalZ(model, stageBackLocalZ, stageFrontLocalZ) {
  let detectedWallInnerZ = null;

  model.updateMatrixWorld(true);
  model.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    if (!/wall/i.test(obj.name) && !/wall/i.test(obj.parent?.name || '')) return;

    const localBox = getBoundsInModelSpace(model, obj);
    if (localBox.isEmpty()) return;

    const xSpan = localBox.max.x - localBox.min.x;
    const zSpan = localBox.max.z - localBox.min.z;
    const innerFaceZ = localBox.max.z;

    if (
      xSpan > 3.0 &&
      zSpan < 1.2 &&
      innerFaceZ <= stageBackLocalZ + 0.45 &&
      innerFaceZ >= stageBackLocalZ - 1.2
    ) {
      if (detectedWallInnerZ === null || innerFaceZ > detectedWallInnerZ) {
        detectedWallInnerZ = innerFaceZ;
      }
    }
  });

  if (detectedWallInnerZ !== null) return detectedWallInnerZ;
  return Math.min(stageBackLocalZ, stageFrontLocalZ) + 0.04;
}

function buildTorajaLandscapePaintingFrame() {
  const group = new THREE.Group();
  group.name = 'Toraja_Landscape_Painting_Frame';

  const artW = 3.1;
  const artH = 1.68;

  const outerFrameMat = new THREE.MeshStandardMaterial({
    color: 0x3b2112,
    roughness: 0.65,
    metalness: 0.1
  });
  const innerGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    emissive: 0xd4a359,
    emissiveIntensity: 0.18,
    roughness: 0.34,
    metalness: 0.42
  });
  const crimsonAccentMat = new THREE.MeshStandardMaterial({
    color: 0x8f2424,
    roughness: 0.68
  });

  const backBoard = new THREE.Mesh(
    new THREE.BoxGeometry(artW + 0.34, artH + 0.34, 0.08),
    outerFrameMat
  );
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;
  group.add(backBoard);

  const crimsonFrame = new THREE.Mesh(
    new THREE.BoxGeometry(artW + 0.22, artH + 0.22, 0.095),
    crimsonAccentMat
  );
  const goldFrame = new THREE.Mesh(
    new THREE.BoxGeometry(artW + 0.12, artH + 0.12, 0.11),
    innerGoldMat
  );
  group.add(crimsonFrame, goldFrame);

  const paintingTex = createTorajaLandscapeCanvasTexture();
  const paintingMat = new THREE.MeshStandardMaterial({
    map: paintingTex,
    roughness: 0.52,
    metalness: 0.02,
    emissive: new THREE.Color(0xfff3dc),
    emissiveIntensity: 0.14
  });

  const texLoader = new THREE.TextureLoader();
  const base = (import.meta.env && import.meta.env.BASE_URL) || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  texLoader.load(
    `${cleanBase}textures/toraja_painting.jpg`,
    (customTex) => {
      customTex.colorSpace = THREE.SRGBColorSpace;
      customTex.anisotropy = 4;
      paintingMat.map = customTex;
      paintingMat.needsUpdate = true;
      paintingTex.dispose();
    },
    undefined,
    () => {}
  );

  const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), paintingMat);
  canvasMesh.position.z = 0.062;
  group.add(canvasMesh);

  const plaqueTex = createSignTexture(
    'ALAM & BUDAYA TORAJA • SEJARAH KAIN SARITA',
    'Tekan E untuk membaca Sejarah & Pengetahuan Umum Kain Tenun Sarita'
  );
  const plaqueMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.24, 0.04),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.55 })
  );
  plaqueMesh.position.set(0, -(artH / 2 + 0.22), 0.065);
  group.add(plaqueMesh);

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(artW + 0.4, artH + 0.45, 0.35),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  group.add(hitBox);

  const setHighlighted = (active) => {
    innerGoldMat.emissiveIntensity = active ? 0.85 : 0.18;
    paintingMat.emissiveIntensity = active ? 0.26 : 0.14;
  };

  return { group, hitBox, setHighlighted };
}

function createTorajaLandscapeCanvasTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');

  const skyGrad = ctx.createLinearGradient(0, 0, 0, 380);
  skyGrad.addColorStop(0, '#2c1f18');
  skyGrad.addColorStop(0.45, '#6e472b');
  skyGrad.addColorStop(0.85, '#c98e49');
  skyGrad.addColorStop(1, '#ecd09b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 236, 185, 0.32)';
  ctx.beginPath();
  ctx.arc(240, 145, 72, 0, Math.PI * 2);
  ctx.fill();

  const drawMountain = (points, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  };

  drawMountain(
    [[0, 340], [160, 195], [340, 275], [530, 165], [740, 260], [950, 175], [1140, 240], [1280, 190], [1280, 420], [0, 420]],
    '#344332'
  );
  drawMountain(
    [[0, 380], [210, 260], [430, 330], [660, 240], [890, 320], [1110, 255], [1280, 310], [1280, 460], [0, 460]],
    '#283824'
  );

  const valleyGrad = ctx.createLinearGradient(0, 360, 0, 700);
  valleyGrad.addColorStop(0, '#3a5228');
  valleyGrad.addColorStop(0.5, '#2b3e1d');
  valleyGrad.addColorStop(1, '#1b2612');
  ctx.fillStyle = valleyGrad;
  ctx.fillRect(0, 365, canvas.width, 335);

  ctx.strokeStyle = 'rgba(218, 179, 108, 0.35)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 6; row++) {
    const yBase = 415 + row * 42;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    ctx.bezierCurveTo(320, yBase - 24, 640, yBase + 26, 1280, yBase - 14);
    ctx.stroke();
  }

  const drawTongkonan = (cx, baseY, scale) => {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#24130a';
    [-78, -38, 0, 38, 78].forEach((px) => {
      ctx.fillRect(px - 6, -95, 12, 95);
    });
    ctx.fillStyle = '#4a2815';
    ctx.fillRect(-92, -62, 184, 12);
    ctx.fillRect(-92, -98, 184, 14);

    ctx.fillStyle = '#7a1f1f';
    ctx.fillRect(-84, -175, 168, 78);
    ctx.strokeStyle = '#e3b364';
    ctx.lineWidth = 4;
    ctx.strokeRect(-84, -175, 168, 78);

    ctx.fillStyle = '#1d120c';
    ctx.fillRect(-72, -162, 144, 16);
    ctx.fillStyle = '#e3b364';
    for (let ox = -64; ox <= 56; ox += 24) {
      ctx.fillRect(ox, -158, 12, 8);
    }

    ctx.fillStyle = '#1f1916';
    ctx.beginPath();
    ctx.moveTo(-148, -268);
    ctx.quadraticCurveTo(0, -185, 148, -268);
    ctx.lineTo(102, -172);
    ctx.lineTo(-102, -172);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-148, -268);
    ctx.quadraticCurveTo(0, -185, 148, -268);
    ctx.stroke();

    ctx.fillStyle = '#3b2112';
    ctx.fillRect(-98, -238, 10, 140);
    ctx.fillRect(88, -238, 10, 140);

    ctx.strokeStyle = '#f2e6cf';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-93, -152, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  };

  drawTongkonan(510, 565, 1.05);
  drawTongkonan(815, 550, 0.92);

  ctx.fillStyle = '#181310';
  ctx.beginPath();
  ctx.ellipse(980, 610, 44, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(948, 622, 9, 28);
  ctx.fillRect(968, 622, 9, 28);
  ctx.fillRect(994, 622, 9, 28);
  ctx.fillRect(1010, 622, 9, 28);
  ctx.beginPath();
  ctx.arc(932, 602, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5d5b7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(930, 592, 16, Math.PI, 2 * Math.PI);
  ctx.stroke();

  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildInfoHouseLights(model, floorLocalY, stageFloorLocalY, podiumLocalPos, wallFrameZ) {
  const lights = [];
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0x3b2112,
    roughness: 0.65,
    metalness: 0.2
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffcf75,
    emissiveIntensity: 1.6,
    roughness: 0.2
  });

  const addLampUnit = (lx, ly, lz, intensity = 2.0, distance = 15) => {
    const lampGroup = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), fixtureMat);
    cord.position.y = 0.22;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 16, 1, true), fixtureMat);
    shade.position.y = 0.02;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), bulbMat);
    bulb.position.y = -0.04;
    lampGroup.add(cord, shade, bulb);
    lampGroup.position.set(lx, ly, lz);
    model.add(lampGroup);

    const pointLight = new THREE.PointLight(0xffe2ad, intensity, distance, 1.45);
    pointLight.position.set(lx, ly - 0.12, lz);
    model.add(pointLight);
    lights.push(pointLight);
  };

  addLampUnit(0, floorLocalY + 3.05, 1.8, 2.2, 16);
  addLampUnit(-1.8, floorLocalY + 2.95, 0.4, 1.7, 13);
  addLampUnit(1.8, floorLocalY + 2.95, 0.4, 1.7, 13);
  addLampUnit(podiumLocalPos.x, stageFloorLocalY + 2.95, wallFrameZ + 1.15, 2.5, 15);

  return lights;
}

function buildQuizPodium({ width = 0.9, depth = 0.9, height = 1.0 }) {
  const group = new THREE.Group();
  group.name = 'Quiz_Podium';
  const redMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), redMat);
  body.name = 'Quiz_Podium_Body';
  body.position.y = height / 2;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.07, depth + 0.06), goldMat);
  trim.position.y = height + 0.035;
  const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.08, depth + 0.1), darkMat);
  base.position.y = 0.04;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.9, width * 0.9 * 0.28),
    new THREE.MeshStandardMaterial({ map: createSignTexture('KUIS EVALUASI', 'Uji pemahaman Sarita'), roughness: 0.6 })
  );
  sign.position.set(0, height * 0.62, depth / 2 + 0.006);
  group.add(body, trim, base, sign);
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group, body };
}

/* ------------------------------------------------------------------ */
/* 2. RUMAH PRODUKSI TENUN                                             */
/* ------------------------------------------------------------------ */

export async function buildWorkshopFromModel({ loader, collision }) {
  const loaded = await loadPlaced(loader, 'rumahProduksi', 'Rumah_Produksi_Tenun');
  if (!loaded) return null;
  const { model, cfg } = loaded;

  const floorNode = findNode(model, cfg.interiorNode);
  const floorBox = floorNode ? worldBox(floorNode) : worldBox(model);
  const floorY = floorBox.max.y;

  const markerNode = findNode(model, cfg.npcMarker);
  let npcSpawn = null;
  if (markerNode) {
    const c = worldBox(markerNode).getCenter(new THREE.Vector3());
    npcSpawn = { x: c.x, z: c.z };
  } else {
    const c = floorBox.getCenter(new THREE.Vector3());
    npcSpawn = { x: c.x, z: c.z };
  }

  const stats = registerModelCollision(model, cfg, collision, 'workshop');
  hideNodes(model, cfg.hideNodes);
  const merge = mergeStaticMeshes(model, { keepNodes: cfg.keepNodes, occluderGroups: cfg.occluderGroups });

  const floorLocalY = worldYToLocal(model, floorY);
  const tex = createWorkshopTextures();
  const warmWood = new THREE.MeshStandardMaterial({ map: tex.warmWoodTex, roughness: 0.72, metalness: 0.04 });
  const darkWood = new THREE.MeshStandardMaterial({ map: tex.darkWoodTex, roughness: 0.76, metalness: 0.04 });

  const mkTable = (t) => {
    const table = buildCraftTable(t.width, t.depth, 0.88, warmWood, darkWood);
    table.group.position.set(t.x, floorLocalY, t.z);
    table.group.rotation.y = t.yaw || 0;
    table.group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    model.add(table.group);
    return table;
  };
  // Dua meja persediaan terpisah. V1.15.4: meja proses lama di dekat Ne' Rante
  // (yang menghalangi kursi) tidak dibuat lagi; cfg.prepTable hanya dipakai sebagai
  // titik acuan tata letak Meja Proses Awal yang baru (lihat preparation.js).
  const materialTable = mkTable(cfg.materialTable || cfg.storageTable);
  const toolTable = mkTable(cfg.toolTable || cfg.storageTable);
  const storageTable = materialTable;

  const tb = cfg.tutorialBoard;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(tb.width, tb.height, 0.05),
    new THREE.MeshStandardMaterial({ map: createTutorialBoardTexture(), roughness: 0.65 })
  );
  board.name = 'Tutorial_Board';
  board.position.set(tb.x, floorLocalY + tb.y, tb.z);
  board.rotation.y = tb.yaw;
  board.castShadow = true;
  model.add(board);

  model.updateMatrixWorld(true);
  collision.addStaticObjectCollider(materialTable.topMesh, 'workshop:material_table');
  collision.addStaticObjectCollider(toolTable.topMesh, 'workshop:tool_table');
  finalizeStaticModel(model);

  const modelYaw = model.rotation.y;
  const layout = createWorkshopLayout({
    prepCenter: model.localToWorld(new THREE.Vector3(cfg.prepTable.x, floorLocalY + 0.88, cfg.prepTable.z)),
    prepYaw: modelYaw + (cfg.prepTable.yaw || 0),
    storageCenter: model.localToWorld(new THREE.Vector3((cfg.materialTable || cfg.storageTable).x, floorLocalY + 0.88, (cfg.materialTable || cfg.storageTable).z)),
    storageYaw: modelYaw + ((cfg.materialTable || cfg.storageTable).yaw || 0),
    toolCenter: model.localToWorld(new THREE.Vector3((cfg.toolTable || cfg.storageTable).x, floorLocalY + 0.88, (cfg.toolTable || cfg.storageTable).z)),
    toolYaw: modelYaw + ((cfg.toolTable || cfg.storageTable).yaw || 0)
  });

  const doorWorld = model.localToWorld(new THREE.Vector3(0, floorLocalY, 1.8));
  const npcYaw = Math.atan2(doorWorld.x - npcSpawn.x, doorWorld.z - npcSpawn.z);

  const light = model.localToWorld(new THREE.Vector3(cfg.interiorLight.x, floorLocalY + 2.25, cfg.interiorLight.z));
  reportModel('Ruang Produksi Kain Sarita', model, {
    collider: stats,
    gabung: { sebelum: merge.before, mesh_digabung: merge.removed, hasil: merge.created },
    layout: { meja_proses_dekat_ne_rante: layout.prep.center, meja_bahan: layout.storage.center, meja_peralatan: layout.tools.center }
  });

  return {
    group: model,
    occluders: merge.occluders,
    layout,
    npcSpawn: { x: npcSpawn.x, y: floorY, z: npcSpawn.z, yaw: npcYaw },
    lightPosition: light,
    floorY,
    interiorBounds: { minX: floorBox.min.x, maxX: floorBox.max.x, minZ: floorBox.min.z, maxZ: floorBox.max.z }
  };
}

/* ------------------------------------------------------------------ */
/* 3. TONGKONAN GALERI                                                 */
/* ------------------------------------------------------------------ */

/**
 * V1.13 — Membuka pintu masuk Tongkonan.
 *  - Node pada `remove` dihapus beserta collider-nya (bila ada).
 *  - Node pada `splitAtDoor` (balok melintang di depan pintu) diganti dua
 *    potongan di kiri & kanan kusen, sehingga dinding tetap utuh tetapi
 *    lubang pintu benar-benar terbuka.
 */
function openTongkonanEntrance(model, cfg, collision) {
  const report = { dihapus: [], dipotong: [] };
  if (!cfg) return report;
  model.updateMatrixWorld(true);
  const dropCollider = (name) => {
    ['extra', 'Wall_Collider', 'Pillar_Collider'].forEach((g) => collision?.removeCollider?.(`tongkonan:${g}:${name}`));
    collision?.removeCollider?.(`tongkonan:extra:${name}`);
  };
  (cfg.remove || []).forEach((name) => {
    const node = findNode(model, name);
    if (!node) return;
    node.removeFromParent();
    dropCollider(name);
    report.dihapus.push(name);
  });

  // batas lubang pintu dari kedua kusen (ruang lokal model)
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const localBox = (node) => {
    const b = new THREE.Box3();
    node.updateMatrixWorld(true);
    node.traverse((n) => {
      if (!n.isMesh || !n.geometry) return;
      n.geometry.computeBoundingBox();
      b.union(n.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld)));
    });
    return b;
  };
  const jambs = (cfg.doorJambs || []).map((n) => findNode(model, n)).filter(Boolean).map(localBox);
  if (jambs.length < 2) return report;
  jambs.sort((a, b) => a.min.x - b.min.x);
  const gapMin = jambs[0].min.x;           // tepi luar kusen kiri
  const gapMax = jambs[1].max.x;           // tepi luar kusen kanan

  (cfg.splitAtDoor || []).forEach((name) => {
    const node = findNode(model, name);
    if (!node) return;
    const b = localBox(node);
    if (b.isEmpty() || b.max.x <= gapMin || b.min.x >= gapMax) return;
    let material = null;
    node.traverse((n) => { if (!material && n.isMesh) material = n.material; });
    const h = b.max.y - b.min.y;
    const d = b.max.z - b.min.z;
    [[b.min.x, gapMin], [gapMax, b.max.x]].forEach(([x0, x1], i) => {
      if (x1 - x0 < 0.01) return;
      const piece = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, d), material);
      piece.name = `${name}_Potongan_${i ? 'R' : 'L'}`;
      piece.position.set((x0 + x1) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2);
      piece.castShadow = true;
      piece.receiveShadow = true;
      model.add(piece);
    });
    node.removeFromParent();
    dropCollider(name);
    report.dipotong.push(name);
  });
  return report;
}

/**
 * V1.13 — Lampu interior hangat Tongkonan: lentera gantung + PointLight
 * berjajar di sepanjang aula agar ruang dalam tidak gelap.
 */
function buildTongkonanInteriorLamps(model, hallBox, floorY, cfg = {}) {
  const count = cfg.count || 4;
  const y = floorY + (cfg.heightAboveFloor || 2.75);
  const lamps = [];
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x6b3d1f, roughness: 0.7 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe0a8, emissive: 0xffb35c, emissiveIntensity: 2.2, roughness: 0.4 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.9 });
  const zMin = hallBox.min.z + 1.2;
  const zMax = hallBox.max.z - 1.0;
  const cx = (hallBox.min.x + hallBox.max.x) / 2;
  for (let i = 0; i < count; i++) {
    const z = count === 1 ? (zMin + zMax) / 2 : zMin + ((zMax - zMin) * i) / (count - 1);
    const world = new THREE.Vector3(cx, y, z);
    const lamp = new THREE.Group();
    lamp.name = `Tongkonan_Lampu_Interior_${i + 1}`;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 6), cordMat);
    cord.position.y = 0.55;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 12, 1, true), shadeMat);
    shade.position.y = 0.1;
    shade.material.side = THREE.DoubleSide;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), glowMat);
    lamp.add(cord, shade, bulb);
    const light = new THREE.PointLight(cfg.color ?? 0xffd29a, cfg.intensity ?? 9, cfg.distance ?? 10, cfg.decay ?? 1.3);
    light.position.y = -0.05;
    lamp.add(light);
    lamp.position.copy(model.worldToLocal(world.clone()));
    model.add(lamp);
    lamps.push(lamp);
  }
  // cahaya pengisi lembut dekat pintu (agar ambang & beranda tidak gelap)
  const porch = new THREE.PointLight(0xffd7a8, 4, 7, 1.5);
  porch.position.copy(model.worldToLocal(new THREE.Vector3(cx, y, hallBox.max.z - 0.4)));
  model.add(porch);
  return lamps;
}

export async function buildTongkonanFromModel({ loader, collision }) {
  const loaded = await loadPlaced(loader, 'tongkonan', 'Tongkonan_Galeri_Sarita');
  if (!loaded) return null;
  const { model, cfg } = loaded;

  const hallNode = findNode(model, cfg.interiorNode);
  const hallBox = hallNode ? worldBox(hallNode) : worldBox(model);
  const floorY = hallBox.max.y;
  const hallCenter = hallBox.getCenter(new THREE.Vector3());
  const footprint = worldBox(findNode(model, cfg.footprintNode) || model);

  const stats = registerModelCollision(model, cfg, collision, 'tongkonan');
  hideNodes(model, cfg.hideNodes);
  const entranceReport = openTongkonanEntrance(model, cfg.entrance, collision);
  const interiorLamps = buildTongkonanInteriorLamps(model, hallBox, floorY, cfg.interiorLamps);
  const merge = mergeStaticMeshes(model, { keepNodes: cfg.keepNodes, occluderGroups: cfg.occluderGroups });
  finalizeStaticModel(model);

  const anchorsGroup = new THREE.Group();
  anchorsGroup.name = 'Gallery_Display_Anchors';
  const displays = [];
  const re = new RegExp(cfg.displayPattern);
  model.traverse((o) => {
    const m = re.exec(o.name);
    if (!m) return;
    const index = m[1];
    const slotNode = findNode(o, `${cfg.clothSlotPrefix}${index}`) || o;
    const box = worldBox(slotNode);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const thinIsX = size.x <= size.z;
    const normal = thinIsX
      ? new THREE.Vector3(Math.sign(hallCenter.x - c.x) || 1, 0, 0)
      : new THREE.Vector3(0, 0, Math.sign(hallCenter.z - c.z) || 1);
    const thin = thinIsX ? size.x : size.z;
    const anchor = new THREE.Object3D();
    anchor.name = `Gallery_Cloth_Anchor_${index}`;
    anchor.position.copy(c).addScaledVector(normal, thin / 2 + 0.03);
    anchorsGroup.add(anchor);
    anchor.lookAt(anchor.position.clone().add(normal));
    anchor.userData.fitSize = { w: thinIsX ? size.z : size.x, h: size.y };
    anchor.userData.onFilled = () => {
      if (slotNode !== o) slotNode.visible = false;
    };
    displays.push({ index: Number(index), name: o.name, node: o, anchor });
  });
  displays.sort((a, b) => a.index - b.index);

  const light = model.localToWorld(
    new THREE.Vector3(cfg.interiorLight.x, worldYToLocal(model, floorY) + 2.3, cfg.interiorLight.z)
  );
  reportModel('Tongkonan Galeri', model, {
    collider: stats,
    pintu_masuk: entranceReport,
    lampu_interior: interiorLamps.length,
    display_kain: displays.length,
    gabung: { sebelum: merge.before, mesh_digabung: merge.removed, hasil: merge.created }
  });

  return {
    group: model,
    anchorsGroup,
    occluders: merge.occluders,
    displays,
    infoPanel: findNode(model, cfg.infoPanel),
    footprint,
    lightPosition: light,
    floorY
  };
}