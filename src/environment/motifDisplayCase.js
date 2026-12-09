import * as THREE from 'three';
import { SARITA_MOTIFS } from '../config/motifData.js';

const sharedTextureLoader = new THREE.TextureLoader();
const textureCache = new Map();

function resolveTextureUrl(relativePath) {
  const base = (import.meta.env && import.meta.env.BASE_URL) || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = String(relativePath || '').replace(/^\/+/, '');
  return `${cleanBase}${cleanRel}`;
}

export function loadMotifTexture(motif, onLoaded = null) {
  const key = motif.id;
  if (textureCache.has(key)) {
    const cached = textureCache.get(key);
    if (cached.isReady && typeof onLoaded === 'function') {
      onLoaded(cached.texture);
    }
    return cached.texture;
  }

  const fallbackTex = createFallbackMotifTexture(motif.name, 'Memuat motif...');
  const record = { texture: fallbackTex, isReady: false };
  textureCache.set(key, record);

  const url = resolveTextureUrl(motif.texturePath);
  sharedTextureLoader.load(
    url,
    (loadedTex) => {
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      loadedTex.anisotropy = 4;
      loadedTex.needsUpdate = true;
      record.texture = loadedTex;
      record.isReady = true;
      fallbackTex.dispose();
      if (typeof onLoaded === 'function') {
        onLoaded(loadedTex);
      }
    },
    undefined,
    (err) => {
      console.warn(`[MotifGallery] Gagal memuat tekstur "${url}", memakai fallback.`, err);
      const errTex = createFallbackMotifTexture(motif.name, 'Gambar motif tidak ditemukan');
      record.texture = errTex;
      record.isReady = true;
      fallbackTex.dispose();
      if (typeof onLoaded === 'function') {
        onLoaded(errTex);
      }
    }
  );

  return fallbackTex;
}

function createFallbackMotifTexture(title, statusText) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24140b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = '#ffe6b8';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 14);

  ctx.fillStyle = '#cbbba6';
  ctx.font = '22px sans-serif';
  ctx.fillText(statusText, canvas.width / 2, canvas.height / 2 + 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Membangun 1 unit Kotak Kaca Pajangan Motif 3D berdiri.
 * Ukuran kotak otomatis menyesuaikan aspek rasio gambar motif agar pas tanpa ruang kosong berlebih.
 */
export function createMotifGlassCase(motif, index, options = {}) {
  const group = new THREE.Group();
  group.name = `Motif_Glass_Display_${index + 1}_${motif.id}`;

  const pedestalHeight = options.pedestalHeight ?? 0.62;
  const maxBoxHeight = options.boxHeight ?? 1.48;
  const minBoxWidth = options.minBoxWidth ?? 0.56;
  const maxBoxWidth = options.maxBoxWidth ?? 0.92;
  const boxDepth = options.boxDepth ?? 0.34;
  const padX = 0.09; // margin kiri-kanan antara karya & lis kayu
  const padY = 0.11; // margin atas-bawah antara karya & lis kayu

  // Hitung lebar awal kotak dari aspek rasio gambar motif
  const calcCaseDimensions = (aspectRatio) => {
    const innerH = maxBoxHeight - padY;
    let innerW = innerH * aspectRatio;
    let finalW = THREE.MathUtils.clamp(innerW + padX, minBoxWidth, maxBoxWidth);
    const fit = fitAspectBox(aspectRatio, finalW - padX, innerH);
    return {
      boxW: finalW,
      boxH: maxBoxHeight,
      artW: fit.width,
      artH: fit.height
    };
  };

  const initialDim = calcCaseDimensions(motif.aspectRatio || 0.45);
  let currentBoxW = initialDim.boxW;
  const boxHeight = initialDim.boxH;

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2112,
    roughness: 0.72,
    metalness: 0.06
  });
  const backPanelMat = new THREE.MeshStandardMaterial({
    color: 0x22130a,
    roughness: 0.85
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.38,
    metalness: 0.35
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8f2424,
    roughness: 0.7
  });

  const highlightMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xd4a359,
    emissiveIntensity: 0.0,
    roughness: 0.32,
    metalness: 0.4
  });

  const caseCenterY = pedestalHeight + 0.045 + boxHeight / 2;
  const frameThickness = 0.04;
  const frontZ = boxDepth / 2 + 0.002;

  // 1. Alas Kabinet Bawah (Plinth)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(currentBoxW + 0.08, pedestalHeight, boxDepth + 0.08),
    darkWoodMat
  );
  plinth.position.y = pedestalHeight / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plinthTrim = new THREE.Mesh(
    new THREE.BoxGeometry(currentBoxW + 0.12, 0.045, boxDepth + 0.12),
    goldMat
  );
  plinthTrim.position.y = pedestalHeight + 0.022;
  group.add(plinthTrim);

  // 2. Struktur Kabinet Kotak Kaca
  const backBoard = new THREE.Mesh(
    new THREE.BoxGeometry(currentBoxW, boxHeight, 0.032),
    backPanelMat
  );
  backBoard.position.set(0, caseCenterY, -boxDepth / 2 + 0.016);
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;
  group.add(backBoard);

  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(currentBoxW + 0.08, 0.05, boxDepth + 0.08),
    darkWoodMat
  );
  topCap.position.set(0, pedestalHeight + 0.045 + boxHeight + 0.025, 0);
  topCap.castShadow = true;
  group.add(topCap);

  const topCrown = new THREE.Mesh(
    new THREE.BoxGeometry(currentBoxW + 0.12, 0.03, boxDepth + 0.12),
    crimsonMat
  );
  topCrown.position.set(0, pedestalHeight + 0.045 + boxHeight + 0.065, 0);
  group.add(topCrown);

  // 4 Tiang Sudut
  const postGeo = new THREE.BoxGeometry(frameThickness, boxHeight, frameThickness);
  const posts = [
    new THREE.Mesh(postGeo, darkWoodMat),
    new THREE.Mesh(postGeo, darkWoodMat),
    new THREE.Mesh(postGeo, darkWoodMat),
    new THREE.Mesh(postGeo, darkWoodMat)
  ];
  posts.forEach((p) => {
    p.castShadow = true;
    group.add(p);
  });

  // 4 Lis Emas Depan
  const topRim = new THREE.Mesh(new THREE.BoxGeometry(currentBoxW + 0.02, 0.026, 0.018), highlightMat);
  const botRim = new THREE.Mesh(new THREE.BoxGeometry(currentBoxW + 0.02, 0.026, 0.018), highlightMat);
  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(0.026, boxHeight, 0.018), highlightMat);
  const rightRim = new THREE.Mesh(new THREE.BoxGeometry(0.026, boxHeight, 0.018), highlightMat);
  topRim.position.set(0, pedestalHeight + 0.045 + boxHeight - 0.013, frontZ);
  botRim.position.set(0, pedestalHeight + 0.045 + 0.013, frontZ);
  group.add(topRim, botRim, leftRim, rightRim);

  // 3. Bidang Gambar Motif di Tengah Kotak
  const artMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0.02,
    emissive: new THREE.Color(0xfff4df),
    emissiveIntensity: 0.18
  });

  const artPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(initialDim.artW, initialDim.artH),
    artMaterial
  );
  artPlane.position.set(0, caseCenterY, 0.0);
  artPlane.renderOrder = 1;
  group.add(artPlane);

  // 4. Panel Kaca Transparan (Depan, Kiri, Kanan)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6f8,
    transparent: true,
    opacity: 0.2,
    roughness: 0.08,
    metalness: 0.05,
    reflectivity: 0.65,
    depthWrite: false,
    side: THREE.FrontSide
  });

  const frontGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(currentBoxW - 0.05, boxHeight - 0.05),
    glassMat
  );
  frontGlass.position.set(0, caseCenterY, boxDepth / 2 - 0.004);
  frontGlass.renderOrder = 3;
  group.add(frontGlass);

  const sideGlassGeo = new THREE.PlaneGeometry(boxDepth - 0.05, boxHeight - 0.05);
  const leftGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  leftGlass.rotation.y = -Math.PI / 2;
  leftGlass.renderOrder = 3;

  const rightGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  rightGlass.rotation.y = Math.PI / 2;
  rightGlass.renderOrder = 3;
  group.add(leftGlass, rightGlass);

  // 5. Plakat Nama Motif pada Bagian Depan Alas
  const plaqueTex = createPlaqueTexture(`Motif ${index + 1}: ${motif.name}`, motif.category);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(0.52, currentBoxW - 0.04), 0.13, 0.022),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.55 })
  );
  plaque.position.set(0, pedestalHeight * 0.58, boxDepth / 2 + 0.048);
  group.add(plaque);

  // Kotak target raycast tak terlihat
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(currentBoxW + 0.08, boxHeight + 0.12, boxDepth + 0.08),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, caseCenterY, 0);
  group.add(hitBox);

  // Fungsi menyelaraskan lebar kotak kaca dengan dimensi asli gambar yang dimuat
  const applyCaseWidth = (w, artW, artH) => {
    currentBoxW = w;
    const halfW = w / 2 - frameThickness / 2;
    const halfD = boxDepth / 2 - frameThickness / 2;

    plinth.geometry.dispose();
    plinth.geometry = new THREE.BoxGeometry(w + 0.08, pedestalHeight, boxDepth + 0.08);

    plinthTrim.geometry.dispose();
    plinthTrim.geometry = new THREE.BoxGeometry(w + 0.12, 0.045, boxDepth + 0.12);

    backBoard.geometry.dispose();
    backBoard.geometry = new THREE.BoxGeometry(w, boxHeight, 0.032);

    topCap.geometry.dispose();
    topCap.geometry = new THREE.BoxGeometry(w + 0.08, 0.05, boxDepth + 0.08);

    topCrown.geometry.dispose();
    topCrown.geometry = new THREE.BoxGeometry(w + 0.12, 0.03, boxDepth + 0.12);

    posts[0].position.set(-halfW, caseCenterY, halfD);
    posts[1].position.set(halfW, caseCenterY, halfD);
    posts[2].position.set(-halfW, caseCenterY, -halfD);
    posts[3].position.set(halfW, caseCenterY, -halfD);

    topRim.geometry.dispose();
    topRim.geometry = new THREE.BoxGeometry(w + 0.02, 0.026, 0.018);
    botRim.geometry.dispose();
    botRim.geometry = new THREE.BoxGeometry(w + 0.02, 0.026, 0.018);

    leftRim.position.set(-w / 2 + 0.013, caseCenterY, frontZ);
    rightRim.position.set(w / 2 - 0.013, caseCenterY, frontZ);

    frontGlass.geometry.dispose();
    frontGlass.geometry = new THREE.PlaneGeometry(w - 0.05, boxHeight - 0.05);

    leftGlass.position.set(-w / 2 + 0.004, caseCenterY, 0);
    rightGlass.position.set(w / 2 - 0.004, caseCenterY, 0);

    artPlane.geometry.dispose();
    artPlane.geometry = new THREE.PlaneGeometry(artW, artH);

    hitBox.geometry.dispose();
    hitBox.geometry = new THREE.BoxGeometry(w + 0.08, boxHeight + 0.12, boxDepth + 0.08);
  };

  // Terapkan posisi awal
  applyCaseWidth(initialDim.boxW, initialDim.artW, initialDim.artH);

  // Muat tekstur asli lalu sesuaikan ukuran kotak kaca & gambar secara otomatis
  const initialTex = loadMotifTexture(motif, (tex) => {
    artMaterial.map = tex;
    artMaterial.needsUpdate = true;
    const img = tex.image;
    if (img && img.width && img.height) {
      const updated = calcCaseDimensions(img.width / img.height);
      applyCaseWidth(updated.boxW, updated.artW, updated.artH);
    }
  });
  artMaterial.map = initialTex;
  artMaterial.needsUpdate = true;

  const setHighlighted = (active) => {
    highlightMat.emissiveIntensity = active ? 0.7 : 0.0;
    glassMat.opacity = active ? 0.28 : 0.2;
  };

  return {
    group,
    plinth,
    hitBox,
    setHighlighted,
    dispose: () => {
      plaqueTex.dispose();
    }
  };
}

/**
 * Mengganti 5 bingkai dinding bawaan pada Zone_02_Gallery (`Motif_Display_01..05`)
 * menjadi Kotak Kaca Berdiri 3D utuh di atas lantai ruangan dengan posisi & ukuran pas.
 */
export function upgradeGLBMotifDisplaysToGlassCases(modelRoot, findNodeFn, floorLocalY = 1.2) {
  const results = [];
  modelRoot.updateMatrixWorld(true);

  SARITA_MOTIFS.forEach((motif, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const displayNode = findNodeFn(modelRoot, `Motif_Display_${num}`);
    if (!displayNode) return;

    const boxWorld = new THREE.Box3().setFromObject(displayNode);
    if (boxWorld.isEmpty()) return;

    const centerWorld = boxWorld.getCenter(new THREE.Vector3());
    const minWorld = boxWorld.min;
    const centerLocal = modelRoot.worldToLocal(centerWorld.clone());
    const bottomLocalY = modelRoot.worldToLocal(new THREE.Vector3(centerWorld.x, minWorld.y, centerWorld.z)).y;

    // Gunakan tinggi lantai setempat (bagian bawah bingkai/lantai terdekat) agar tidak melayang atau tenggelam
    const baseLocalY = Math.min(floorLocalY, bottomLocalY);

    // Sembunyikan seluruh mesh bingkai lama bawaan GLB
    displayNode.traverse((child) => {
      if (child.isMesh) {
        child.visible = false;
      }
    });

    const inwardSign = centerLocal.x < 0 ? 1 : -1;
    const wallOffset = 0.16;

    const glassCase = createMotifGlassCase(motif, idx, {
      pedestalHeight: 0.62,
      boxHeight: 1.48,
      minBoxWidth: 0.56,
      maxBoxWidth: 0.92,
      boxDepth: 0.34
    });

    glassCase.group.position.set(
      centerLocal.x + inwardSign * wallOffset,
      baseLocalY,
      centerLocal.z
    );
    glassCase.group.rotation.y = inwardSign > 0 ? Math.PI / 2 : -Math.PI / 2;

    modelRoot.add(glassCase.group);

    results.push({
      index: idx + 1,
      motif,
      node: glassCase.hitBox,
      colliderMesh: glassCase.plinth,
      setHighlighted: glassCase.setHighlighted
    });
  });

  return results;
}

function fitAspectBox(aspectRatio, maxWidth, maxHeight) {
  let width = maxWidth;
  let height = width / aspectRatio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }
  return { width, height };
}

function createPlaqueTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1f120a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#ffe6b8';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, 54);

  ctx.fillStyle = '#d8cbb8';
  ctx.font = '18px sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}