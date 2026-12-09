import * as THREE from 'three';

/**
 * Bangunan Pertama (Sisi Kiri, X = -13.65, Z = +1.85): Ruang Produksi dan Penerapan Motif Kain Sarita.
 * Selaras secara koordinat dan ketinggian (Y = 0.88) dengan PreparationSystem:
 * - Meja Bahan dan Meja Peralatan dipisah, ukurannya sama.
 * - Meja Proses Awal ditempatkan dekat area Ne' Rante.
 */
export function buildWorkshopRoom(collisionSystem = null) {
  const group = new THREE.Group();
  group.name = 'Building_1_Weaving_Workshop_Room';

  const centerX = -13.65;
  const centerZ = 1.85;
  group.position.set(centerX, 0, centerZ);

  const occluders = [];
  const textures = createWorkshopTextures();

  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.darkWoodTex,
    roughness: 0.76,
    metalness: 0.04
  });

  const warmWoodMat = new THREE.MeshStandardMaterial({
    map: textures.warmWoodTex,
    roughness: 0.72,
    metalness: 0.04
  });

  const wallWoodMat = new THREE.MeshStandardMaterial({
    map: textures.wallPlankTex,
    roughness: 0.84
  });

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.floorPlankTex,
    roughness: 0.86
  });

  const redTorajaMat = new THREE.MeshStandardMaterial({
    color: 0x8f2424,
    roughness: 0.74
  });

  const goldTorajaMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.42,
    metalness: 0.32
  });

  // === 1. LANTAI PAPAN KAYU & PONDASI ===
  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.16, 9.8), floorMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  // Tikar anyaman bambu di area tengah ruang kerja
  const wovenMat = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.014, 4.6),
    new THREE.MeshStandardMaterial({
      map: textures.bambooWeaveTex,
      roughness: 0.9
    })
  );
  wovenMat.position.set(0, 0.167, -1.35);
  wovenMat.receiveShadow = true;
  group.add(wovenMat);

  // === 2. STRUKTUR DINDING, TIANG & ATAP ===
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 9.8), wallWoodMat);
  backWall.position.set(-3.55, 1.7, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);
  occluders.push(backWall);

  const northWall = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.25, 0.22), wallWoodMat);
  northWall.position.set(0, 1.7, -4.8);
  northWall.castShadow = true;
  northWall.receiveShadow = true;

  const southWall = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.25, 0.22), wallWoodMat);
  southWall.position.set(0, 1.7, 4.8);
  southWall.castShadow = true;
  southWall.receiveShadow = true;

  group.add(northWall, southWall);
  occluders.push(northWall, southWall);

  // Dinding Depan (Sisi Timur, X lokal = +3.55) dengan bukaan pintu lebar di Z lokal = -1.4 s/d +1.4
  const frontNorthWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 3.4), wallWoodMat);
  frontNorthWall.position.set(3.55, 1.7, -3.2);
  frontNorthWall.castShadow = true;

  const frontSouthWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 3.4), wallWoodMat);
  frontSouthWall.position.set(3.55, 1.7, 3.2);
  frontSouthWall.castShadow = true;

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 3.0), redTorajaMat);
  doorHeader.position.set(3.55, 3.0, 0);
  doorHeader.castShadow = true;

  group.add(frontNorthWall, frontSouthWall, doorHeader);
  occluders.push(frontNorthWall, frontSouthWall);

  // Tiang Sudut & Kusen Pintu Kayu Gelap
  const pillarGeo = new THREE.BoxGeometry(0.28, 3.3, 0.28);
  [
    [-3.52, 1.72, -4.75],
    [-3.52, 1.72, 4.75],
    [3.52, 1.72, -4.75],
    [3.52, 1.72, 4.75],
    [3.52, 1.72, -1.45],
    [3.52, 1.72, 1.45]
  ].forEach(([px, py, pz]) => {
    const pillar = new THREE.Mesh(pillarGeo, darkWoodMat);
    pillar.position.set(px, py, pz);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Sabuk Ornamen Ukiran Merah-Emas
  const trimNorth = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.14, 0.06), goldTorajaMat);
  trimNorth.position.set(0, 2.85, -4.66);
  const trimBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 9.5), goldTorajaMat);
  trimBack.position.set(-3.41, 2.85, 0);
  group.add(trimNorth, trimBack);

  // Atap Limas Kayu Khas Toraja
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.15, 4), darkWoodMat);
  roof.position.set(0, 4.35, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  // Papan Nama Bangunan di atas pintu masuk
  const signTex = createSignTexture(
    'RUANG PRODUKSI KAIN SARITA',
    'Persiapan Bahan • Motif • Pewarnaan • Finishing'
  );
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.56, 2.7),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.62 })
  );
  signBoard.position.set(3.68, 3.0, 0);
  group.add(signBoard);

  // === 3. MEJA PENYIMPANAN BAHAN & MEJA KERJA PERSIAPAN (PERMUKAAN Y = 0.88) ===
  const materialTable = buildCraftTable(1.85, 1.65, 0.88, warmWoodMat, darkWoodMat);
  materialTable.group.position.set(-1.05, 0, -1.65);
  group.add(materialTable.group);
  occluders.push(materialTable.topMesh);

  const toolTable = buildCraftTable(1.85, 1.65, 0.88, warmWoodMat, darkWoodMat);
  toolTable.group.position.set(1.05, 0, -1.65);
  group.add(toolTable.group);
  occluders.push(toolTable.topMesh);

  const prepTable = buildCraftTable(1.75, 1.25, 0.88, warmWoodMat, darkWoodMat);
  prepTable.group.position.set(0.15, 0, 1.65);
  group.add(prepTable.group);
  occluders.push(prepTable.topMesh);

  // Bangku Kayu Tradisional (Bangko)
  const stool1 = buildWoodenStool(darkWoodMat, warmWoodMat);
  stool1.position.set(1.45, 0, -0.35);
  const stool2 = buildWoodenStool(darkWoodMat, warmWoodMat);
  stool2.position.set(-1.45, 0, -0.35);
  group.add(stool1, stool2);

  // === 4. RAK PENYIMPANAN BERTINGKAT DI DINDING UTARA ===
  const shelfUnit = buildStorageShelfUnit(darkWoodMat, warmWoodMat, textures);
  shelfUnit.position.set(-0.95, 0, -4.28);
  group.add(shelfUnit);
  occluders.push(shelfUnit);

  // === 5. AREA PENGOLAHAN PEWARNA DAN PENYIMPANAN ALAT ===
  // Area produksi menggunakan meja persiapan dan meja lukis; tidak menampilkan alat tenun.
  const dyeJar = buildTerracottaDyeJar(darkWoodMat);
  dyeJar.position.set(2.65, 0.16, -4.05);
  group.add(dyeJar);

  // === 7. LENTERA GANTUNG HANGAT ===
  const lantern1 = buildHangingLantern(darkWoodMat, goldTorajaMat);
  lantern1.position.set(-1.45, 2.72, -1.7);
  const lantern2 = buildHangingLantern(darkWoodMat, goldTorajaMat);
  lantern2.position.set(1.45, 2.72, -1.7);
  group.add(lantern1, lantern2);

  // === 7b. PAPAN TUTORIAL (dinding selatan, di atas tempat Ne' Rante berdiri) ===
  const tutorialBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.55, 0.06),
    new THREE.MeshStandardMaterial({ map: createTutorialBoardTexture(), roughness: 0.65 })
  );
  tutorialBoard.position.set(0.2, 2.05, 4.64);
  tutorialBoard.castShadow = true;
  group.add(tutorialBoard);

  // === 8. COLLISION ===
  if (collisionSystem && typeof collisionSystem.addStaticObjectCollider === 'function') {
    collisionSystem.addStaticObjectCollider(backWall, 'workshop_back_wall');
    collisionSystem.addStaticObjectCollider(northWall, 'workshop_north_wall');
    collisionSystem.addStaticObjectCollider(southWall, 'workshop_south_wall');
    collisionSystem.addStaticObjectCollider(frontNorthWall, 'workshop_front_north');
    collisionSystem.addStaticObjectCollider(frontSouthWall, 'workshop_front_south');
    collisionSystem.addStaticObjectCollider(materialTable.topMesh, 'workshop_material_table');
    collisionSystem.addStaticObjectCollider(toolTable.topMesh, 'workshop_tool_table');
    collisionSystem.addStaticObjectCollider(prepTable.topMesh, 'workshop_prep_table');
    collisionSystem.addStaticObjectCollider(shelfUnit, 'workshop_storage_shelf');
    collisionSystem.addStaticObjectCollider(stool1, 'workshop_stool_1');
    collisionSystem.addStaticObjectCollider(stool2, 'workshop_stool_2');
  }

  return {
    group,
    occluders
  };
}

export default buildWorkshopRoom;

export function buildCraftTable(width, depth, topSurfaceY, topMat, legMat) {
  const tableGroup = new THREE.Group();
  const topThickness = 0.08;

  const topMesh = new THREE.Mesh(new THREE.BoxGeometry(width, topThickness, depth), topMat);
  topMesh.position.y = topSurfaceY - topThickness / 2;
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  tableGroup.add(topMesh);

  const apronHeight = 0.09;
  const apronY = topSurfaceY - topThickness - apronHeight / 2;
  const apronFront = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, apronHeight, 0.05), legMat);
  apronFront.position.set(0, apronY, depth / 2 - 0.09);
  const apronBack = apronFront.clone();
  apronBack.position.z = -depth / 2 + 0.09;

  const apronLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, apronHeight, depth - 0.14), legMat);
  apronLeft.position.set(-width / 2 + 0.09, apronY, 0);
  const apronRight = apronLeft.clone();
  apronRight.position.x = width / 2 - 0.09;
  tableGroup.add(apronFront, apronBack, apronLeft, apronRight);

  const legHeight = topSurfaceY - topThickness;
  const legGeo = new THREE.BoxGeometry(0.085, legHeight, 0.085);
  const offsetX = width / 2 - 0.11;
  const offsetZ = depth / 2 - 0.11;

  [
    [-offsetX, -offsetZ],
    [offsetX, -offsetZ],
    [-offsetX, offsetZ],
    [offsetX, offsetZ]
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, legHeight / 2, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    tableGroup.add(leg);
  });

  const stretcherGeo = new THREE.BoxGeometry(0.05, 0.05, depth - 0.22);
  [-offsetX, offsetX].forEach((sx) => {
    const stretcher = new THREE.Mesh(stretcherGeo, legMat);
    stretcher.position.set(sx, 0.24, 0);
    tableGroup.add(stretcher);
  });

  return { group: tableGroup, topMesh };
}

function buildWoodenStool(legMat, seatMat) {
  const stool = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.34), seatMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  stool.add(seat);

  const legGeo = new THREE.BoxGeometry(0.05, 0.46, 0.05);
  [
    [-0.18, -0.12],
    [0.18, -0.12],
    [-0.18, 0.12],
    [0.18, 0.12]
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.23, lz);
    leg.castShadow = true;
    stool.add(leg);
  });

  return stool;
}

function buildStorageShelfUnit(frameMat, plankMat, textures) {
  const shelfGroup = new THREE.Group();
  const width = 2.4;
  const depth = 0.56;
  const height = 2.15;

  const postGeo = new THREE.BoxGeometry(0.07, height, 0.07);
  [
    [-width / 2 + 0.05, -depth / 2 + 0.05],
    [width / 2 - 0.05, -depth / 2 + 0.05],
    [-width / 2 + 0.05, depth / 2 - 0.05],
    [width / 2 - 0.05, depth / 2 - 0.05]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(px, height / 2 + 0.16, pz);
    post.castShadow = true;
    shelfGroup.add(post);
  });

  [0.42, 1.15, 1.88].forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, depth), plankMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    shelfGroup.add(plank);
  });

  [0x8f2424, 0xeadfce, 0x241b16, 0xc78d38].forEach((col, i) => {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.44, 14),
      new THREE.MeshStandardMaterial({
        map: textures.bambooWeaveTex,
        color: col,
        roughness: 0.85
      })
    );
    roll.rotation.x = Math.PI / 2;
    roll.position.set(-0.82 + i * 0.24, 1.25, 0);
    roll.castShadow = true;
    shelfGroup.add(roll);
  });

  [
    [0.55, 1.17, 0x6b3a20],
    [0.88, 1.17, 0x874624],
    [-0.65, 1.9, 0x52301b],
    [-0.28, 1.9, 0x7d3b1e]
  ].forEach(([jx, jy, jCol]) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.11, 0.24, 14),
      new THREE.MeshStandardMaterial({ color: jCol, roughness: 0.72 })
    );
    jar.position.set(jx, jy + 0.12, 0);
    jar.castShadow = true;
    shelfGroup.add(jar);
  });

  return shelfGroup;
}

function buildTraditionalLoomFrame(darkWoodMat, redMat, goldMat, textures) {
  const loom = new THREE.Group();

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.65, 0.07), darkWoodMat);
  leftPost.position.set(0, 0, -0.78);
  const rightPost = leftPost.clone();
  rightPost.position.z = 0.78;

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.72), redMat);
  topBeam.position.set(0.02, 0.78, 0);
  const bottomBeam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.72), darkWoodMat);
  bottomBeam.position.set(0.02, -0.72, 0);

  const warpCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 1.38),
    new THREE.MeshStandardMaterial({
      map: textures.bambooWeaveTex,
      color: 0xe6d8be,
      roughness: 0.88,
      side: THREE.DoubleSide
    })
  );
  warpCloth.rotation.y = Math.PI / 2;
  warpCloth.position.set(0.03, 0.03, 0);

  const belira = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 1.62), goldMat);
  belira.position.set(0.06, -0.12, 0);

  loom.add(leftPost, rightPost, topBeam, bottomBeam, warpCloth, belira);
  return loom;
}

function buildWovenBasketWithRolls(textures, redMat) {
  const group = new THREE.Group();
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.21, 0.42, 16, 1, true),
    new THREE.MeshStandardMaterial({
      map: textures.bambooWeaveTex,
      color: 0xb58d52,
      roughness: 0.88,
      side: THREE.DoubleSide
    })
  );
  basket.position.y = 0.21;
  basket.castShadow = true;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x5c3b1e, roughness: 0.75 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;

  const roll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.56, 12), redMat);
  roll1.position.set(-0.06, 0.34, 0.04);
  roll1.rotation.z = 0.22;

  const roll2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.52, 12),
    new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.85 })
  );
  roll2.position.set(0.07, 0.32, -0.04);
  roll2.rotation.z = -0.18;

  group.add(basket, rim, roll1, roll2);
  return group;
}

function buildTerracottaDyeJar(woodMat) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.21, 0.18),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.13, 0.44),
    new THREE.Vector2(0.15, 0.48),
    new THREE.Vector2(0.11, 0.48),
    new THREE.Vector2(0.0, 0.42)
  ];
  const jar = new THREE.Mesh(
    new THREE.LatheGeometry(points, 18),
    new THREE.MeshStandardMaterial({ color: 0x7c3b22, roughness: 0.78 })
  );
  jar.castShadow = true;

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.035, 16), woodMat);
  lid.position.y = 0.49;

  group.add(jar, lid);
  return group;
}

function buildHangingLantern(darkWoodMat, goldMat) {
  const lantern = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 8), darkWoodMat);
  cord.position.y = 0.32;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 6), darkWoodMat);
  cap.position.y = 0.02;

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.2, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffdfa0,
      emissive: 0xffb347,
      emissiveIntensity: 0.85,
      roughness: 0.35
    })
  );
  core.position.y = -0.12;

  const bottomRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 8, 12), goldMat);
  bottomRing.rotation.x = Math.PI / 2;
  bottomRing.position.y = -0.22;

  lantern.add(cord, cap, core, bottomRing);
  return lantern;
}

export function createWorkshopTextures() {
  const darkWoodTex = makeWoodPlankTexture('#3e2313', '#271409', '#5a351e');
  const warmWoodTex = makeWoodPlankTexture('#7c4c29', '#593319', '#996238');
  const wallPlankTex = makeWoodPlankTexture('#5c361e', '#3c2110', '#734528');
  const floorPlankTex = makeWoodPlankTexture('#4a2c18', '#2f1a0d', '#613b22');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128;
  bCanvas.height = 128;
  const bctx = bCanvas.getContext('2d');
  bctx.fillStyle = '#a6824c';
  bctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      bctx.fillStyle = (x + y) % 32 === 0 ? 'rgba(68, 48, 22, 0.28)' : 'rgba(226, 194, 138, 0.25)';
      bctx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  const bambooWeaveTex = new THREE.CanvasTexture(bCanvas);
  bambooWeaveTex.wrapS = THREE.RepeatWrapping;
  bambooWeaveTex.wrapT = THREE.RepeatWrapping;
  bambooWeaveTex.repeat.set(6, 6);
  bambooWeaveTex.colorSpace = THREE.SRGBColorSpace;

  return { darkWoodTex, warmWoodTex, wallPlankTex, floorPlankTex, bambooWeaveTex };
}

function makeWoodPlankTexture(baseHex, seamHex, highlightHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 32 === 0 ? seamHex : highlightHex;
    ctx.globalAlpha = y % 32 === 0 ? 0.55 : 0.14;
    ctx.fillRect(0, y, 256, y % 32 === 0 ? 2 : 1.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24140b';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 492, 124);

  ctx.fillStyle = '#ffe6b8';
  ctx.font = 'bold 25px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 62);

  ctx.fillStyle = '#dfd2be';
  ctx.font = '17px sans-serif';
  ctx.fillText(subtitle, 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTutorialBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 470;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24140b';
  ctx.fillRect(0, 0, 1024, 470);
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 450);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe6b8';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('ALUR MEMBUAT KAIN SARITA', 512, 70);

  ctx.textAlign = 'left';
  ctx.font = '29px sans-serif';
  const steps = [
    ['1', 'Stasiun 1: ambil 19 alat & bahan dari meja BAHAN dan PERALATAN (E/F)'],
    ['2', 'Stasiun 2: olah pengantik & pewarna cendana di Meja Kerja Produksi'],
    ['3', 'Stasiun 3: celup kain 3x, jemur, potong tepi, gambar pola motif'],
    ['4', 'Stasiun 4: oles tepi & motif dengan bambu, keringkan, periksa'],
    ['5', 'Ambil kain di Meja Proses Awal (E), pajang di Galeri Tongkonan']
  ];
  steps.forEach(([n, text], i) => {
    const y = 130 + i * 62;
    ctx.fillStyle = '#8f2424';
    ctx.beginPath();
    ctx.arc(64, y - 10, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe6b8';
    ctx.textAlign = 'center';
    ctx.fillText(n, 64, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#efe4d0';
    ctx.fillText(text, 106, y);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d4a359';
  ctx.font = 'italic 24px sans-serif';
  ctx.fillText("Bicara dengan Ne' Rante (tekan E) untuk panduan lengkap", 512, 442);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
