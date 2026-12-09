import * as THREE from 'three';
import { SARITA_MOTIFS, INTRODUCTION_CONTENT } from '../config/motifData.js';
import { createMotifGlassCase } from './motifDisplayCase.js';

/**
 * Bangunan Kedua (Sisi Kanan, X = +13.65): Ruangan Materi & Kuis (Cadangan jika GLB tidak dimuat).
 */
export function buildStudyQuizRoom(collisionSystem = null) {
  const group = new THREE.Group();
  group.name = 'Building_2_Study_And_Quiz_Room';

  const centerX = 13.65;
  const centerZ = 1.85;
  group.position.set(centerX, 0, centerZ);

  const occluders = [];
  const interactiveDefinitions = [];

  const woodDark = new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.78 });
  const woodWall = new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.82 });
  const redAccent = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.76 });
  const goldAccent = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45, metalness: 0.3 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x4e301c, roughness: 0.85 });

  // Lantai Panggung Kayu
  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 9.6), floorMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  // Dinding Belakang (Sisi Timur, X lokal = +3.45)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 9.6), woodWall);
  backWall.position.set(3.45, 1.68, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);
  occluders.push(backWall);

  // Dinding Utara & Selatan
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.22), woodWall);
  northWall.position.set(0, 1.68, -4.7);
  northWall.castShadow = true;

  const southWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.22), woodWall);
  southWall.position.set(0, 1.68, 4.7);
  southWall.castShadow = true;
  group.add(northWall, southWall);
  occluders.push(northWall, southWall);

  // Dinding Depan (Sisi Barat, X lokal = -3.45) dengan bukaan pintu lebar di tengah (Z = -1.3 s/d +1.3)
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 3.3), woodWall);
  frontLeft.position.set(-3.45, 1.68, -3.15);
  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 3.3), woodWall);
  frontRight.position.set(-3.45, 1.68, 3.15);
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.65, 2.8), redAccent);
  doorHeader.position.set(-3.45, 2.95, 0);
  group.add(frontLeft, frontRight, doorHeader);
  occluders.push(frontLeft, frontRight);

  // Atap Limas Toraja
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.1, 4), woodDark);
  roof.position.set(0, 4.25, 0);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  // Papan Nama Bangunan di atas pintu masuk
  const signTexture = createTextBoardTexture(
    'RUANG MATERI & KUIS',
    'Sejarah Sarita • 5 Ragam Hias • Evaluasi'
  );
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.56, 2.5),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.6 })
  );
  signMesh.position.set(-3.55, 2.95, 0);
  group.add(signMesh);

  // === 1. PANEL SEJARAH & PROSES KAIN SARITA (Dinding Utara, Z lokal = -4.52) ===
  const historyPanelMesh = createInfoBoardMesh(
    'Sejarah & Fungsi Kain Sarita',
    'Tekan F untuk membaca sejarah Toraja & Kain Sarita',
    0x8f2424
  );
  historyPanelMesh.position.set(-1.35, 1.75, -4.52);
  group.add(historyPanelMesh);

  interactiveDefinitions.push({
    id: 'study-panel-history',
    name: 'Panel Sejarah Budaya Toraja & Kain Sarita',
    interactionType: 'inspect_only',
    description:
      `${INTRODUCTION_CONTENT.torajaCulture.paragraphs.join('\n\n')}\n\n` +
      `${INTRODUCTION_CONTENT.saritaCloth.paragraphs.join('\n\n')}`,
    canPickUp: false,
    canInspect: true,
    interactionDistance: 4.5,
    mesh: historyPanelMesh,
    promptText: () => 'Tekan F untuk membaca materi sejarah & fungsi Kain Sarita'
  });

  const processPanelMesh = createInfoBoardMesh(
    'Alur Edukatif Pembuatan Kain',
    'Tekan F untuk membaca tahapan pembuatan kain',
    0x6e4726
  );
  processPanelMesh.position.set(1.35, 1.75, -4.52);
  group.add(processPanelMesh);

  // === 2. LIMA KOTAK KACA MOTIF TRADISIONAL (Sisi Timur, X lokal = +2.65) ===
  const motifZPositions = [-3.4, -1.7, 0, 1.7, 3.4];
  SARITA_MOTIFS.forEach((motif, idx) => {
    const glassCase = createMotifGlassCase(motif, idx, {
      pedestalHeight: 0.72,
      boxWidth: 0.92,
      boxHeight: 1.18,
      boxDepth: 0.42
    });
    glassCase.group.rotation.y = -Math.PI / 2;
    glassCase.group.position.set(2.65, 0.16, motifZPositions[idx]);
    group.add(glassCase.group);

    if (collisionSystem) {
      collisionSystem.addStaticObjectCollider(glassCase.plinth, `study_motif_case_${idx + 1}`);
    }

    interactiveDefinitions.push({
      id: `study-motif-${motif.id}`,
      name: `Panel Motif ${motif.name}`,
      interactionType: 'motif_info',
      motifData: motif,
      motifIndex: idx + 1,
      canPickUp: false,
      canInspect: true,
      interactionDistance: 4.5,
      mesh: glassCase.hitBox,
      onHoverChange: glassCase.setHighlighted,
      promptText: () => `Tekan E untuk mempelajari motif ${motif.name}`
    });
  });

  // === 3. MEJA BACA & STASIUN KUIS INTERAKTIF (Tengah Ruangan) ===
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 2.2), woodDark);
  desk.position.set(0.1, 0.88, 0.2);
  desk.castShadow = true;
  desk.receiveShadow = true;

  const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.86, 10);
  [
    [-0.55, 0.43, -0.75],
    [0.75, 0.43, -0.75],
    [-0.55, 0.43, 1.15],
    [0.75, 0.43, 1.15]
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodDark);
    leg.position.set(lx, ly, lz);
    group.add(leg);
  });

  const quizBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.04, 0.62),
    new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.75 })
  );
  quizBook.position.set(0.1, 0.94, 0.2);

  const quizBorder = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.66), goldAccent);
  quizBorder.position.set(0.1, 0.925, 0.2);

  group.add(desk, quizBook, quizBorder);

  interactiveDefinitions.push({
    id: 'study-quiz-station',
    name: 'Meja Evaluasi & Kuis Pengetahuan Sarita (10 Soal)',
    interactionType: 'station',
    description: 'Uji pemahamanmu mengenai budaya Toraja, Rumah Tongkonan, dan lima ragam hias kain Sarita.',
    canPickUp: false,
    canInspect: false,
    interactionDistance: 4.2,
    mesh: quizBook,
    promptText: () => 'Tekan E untuk mulai mengerjakan Kuis Pengetahuan Sarita (10 Soal)',
    stationAction: 'open_quiz'
  });

  if (collisionSystem) {
    collisionSystem.addStaticObjectCollider(backWall, 'study_back_wall');
    collisionSystem.addStaticObjectCollider(northWall, 'study_north_wall');
    collisionSystem.addStaticObjectCollider(southWall, 'study_south_wall');
    collisionSystem.addStaticObjectCollider(frontLeft, 'study_front_left');
    collisionSystem.addStaticObjectCollider(frontRight, 'study_front_right');
    collisionSystem.addStaticObjectCollider(desk, 'study_quiz_desk');
  }

  return {
    group,
    occluders,
    interactiveDefinitions
  };
}

function createInfoBoardMesh(title, subtitle, frameHex) {
  const boardGroup = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.05, 0.06),
    new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.7 })
  );
  const tex = createTextBoardTexture(title, subtitle);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.92),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
  );
  face.position.z = 0.034;
  boardGroup.add(frame, face);
  return boardGroup;
}

function createTextBoardTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24140b';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#ffe6b8';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 108);

  ctx.fillStyle = '#dfd2be';
  ctx.font = '19px sans-serif';
  ctx.fillText(subtitle, 256, 155);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}