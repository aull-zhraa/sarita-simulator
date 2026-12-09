import * as THREE from 'three';
import { EnvironmentCollision } from './environmentCollision.js';
import { buildWorkshopRoom } from './workshopRoom.js';
import { buildTongkonanCompound } from './tongkonanCompound.js';
import { GALLERY_CONFIG, NPC_CONFIG } from '../config/gameConfig.js';
import { SARITA_MOTIFS as MOTIF_LIST } from '../config/motifData.js';
import { DEBUG_QUERY_FLAG } from '../config/modelConfig.js';
import { ModelLoader } from '../systems/modelLoader.js';
import { createCollisionDebugGroup } from './modelIntegration.js';
import { createLegacyWorkshopLayout } from './workshopLayout.js';
import { createMotifGlassCase } from './motifDisplayCase.js';
import {
  buildInfoHouseFromModel,
  buildWorkshopFromModel,
  buildTongkonanFromModel
} from './modelBuildings.js';

export class EnvironmentManager {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.collisionSystem = new EnvironmentCollision();
    this.occluderMeshes = [];
    this.studyDeskMesh = null;
    this.quizPodiumMesh = null;
    this.galleryStandMesh = null;
    this.galleryAnchor = null;
    this.workshopGroup = null;
    this.tongkonanInfo = null;

    this.modelLoader = null;
    this.modelStatus = { rumahInformasi: false, rumahProduksi: false, tongkonan: false };
    this.workshopLayout = createLegacyWorkshopLayout();
    this.npcSpawn = { x: NPC_CONFIG.position.x, y: 0.16, z: NPC_CONFIG.position.z, yaw: NPC_CONFIG.rotationY };
    this.workshopBounds = { minX: -16.8, maxX: -10.6, minZ: -2.8, maxZ: 6.6, floorY: 0.16 };
    this.infoHouseBounds = { minX: 9.8, maxX: 29.0, minZ: -3.5, maxZ: 7.2, floorY: 0.16 };
    this.studyTargets = { material: [], motifCases: [], quiz: [] };
    this.galleryDisplays = [];
    this.galleryInfoPanel = null;

    this.studyFlowState = {
      inspectedMotifs: new Set(),
      hasReadWallHistory: false,
      hasCompletedQuiz: false,
      quizScore: null,
      quizTotal: 10
    };
    this.studyHandlers = {};
  }

  async init() {
    this.setupLighting();
    this.buildOutdoorAndPaths();

    this.modelLoader = new ModelLoader(this.scene);
    const ctx = { loader: this.modelLoader, collision: this.collisionSystem };
    const safe = (name, fn) =>
      fn(ctx).catch((error) => {
        console.error(`[EnvironmentManager] Integrasi model "${name}" gagal, memakai bangunan cadangan:`, error);
        return null;
      });
    const [tongkonanModel, workshopModel, infoModel] = await Promise.all([
      safe('tongkonan', buildTongkonanFromModel),
      safe('rumahProduksi', buildWorkshopFromModel),
      safe('rumahInformasi', buildInfoHouseFromModel)
    ]);
    this.modelStatus = {
      rumahInformasi: Boolean(infoModel),
      rumahProduksi: Boolean(workshopModel),
      tongkonan: Boolean(tongkonanModel)
    };

    await this.buildTongkonanCenter(tongkonanModel);
    this.setupWorkshop(workshopModel);
    this.setupInfoHouse(infoModel);

    this.buildGalleryAndWayfinding();

    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has(DEBUG_QUERY_FLAG)) {
      this.scene.add(createCollisionDebugGroup(this.collisionSystem));
    }
    if (typeof window !== 'undefined') window.__saritaEnv = this;
  }

  addInteriorLight(position, color = 0xffb86c) {
    const light = new THREE.PointLight(color, 1.8, 16);
    light.position.copy(position);
    this.scene.add(light);
    return light;
  }

  setupWorkshop(model) {
    if (model) {
      this.workshopGroup = model.group;
      this.scene.add(model.group);
      this.occluderMeshes.push(...model.occluders);
      this.workshopLayout = model.layout;
      this.npcSpawn = model.npcSpawn;
      this.workshopBounds = { ...model.interiorBounds, floorY: model.floorY };
      this.addInteriorLight(model.lightPosition, 0xffb86c);
      return;
    }
    const workshop = buildWorkshopRoom(this.collisionSystem);
    if (workshop?.group) {
      this.workshopGroup = workshop.group;
      this.scene.add(workshop.group);
      if (Array.isArray(workshop.occluders)) this.occluderMeshes.push(...workshop.occluders);
    }
    this.addInteriorLight(new THREE.Vector3(-13.65, 2.75, 0.8), 0xffb86c);
  }

  setupInfoHouse(model) {
    if (model) {
      this.scene.add(model.group);
      this.occluderMeshes.push(...model.occluders);
      if (model.interiorBounds) {
        this.infoHouseBounds = { ...model.interiorBounds, floorY: model.floorY };
      }
      this.studyTargets = {
        material: model.studyTargets.material || [],
        motifCases: model.studyTargets.motifCases || [],
        quiz: model.studyTargets.quiz || []
      };
      this.addInteriorLight(model.lightPosition, 0xffe4b5);
      return;
    }
    const fallbackMotifCases = this.buildStudyAndQuizBuilding();
    this.infoHouseBounds = { minX: 10.0, maxX: 17.3, minZ: -2.8, maxZ: 6.5, floorY: 0.16 };
    this.studyTargets = {
      material: [
        {
          id: 'station-study-material-desk',
          name: 'Bingkai Lukisan Lingkungan Toraja • Sejarah Kain Sarita',
          prompt: 'Tekan E untuk membaca Sejarah & Informasi Umum Kain Tenun Sarita',
          mesh: this.studyDeskMesh
        }
      ],
      motifCases: fallbackMotifCases,
      quiz: [
        {
          id: 'station-study-quiz-podium',
          name: 'Podium Evaluasi Kuis Budaya Sarita',
          prompt: 'Tekan E untuk memulai Kuis Evaluasi (10 Soal)',
          mesh: this.quizPodiumMesh
        }
      ]
    };
    this.addInteriorLight(new THREE.Vector3(13.65, 2.85, 1.2), 0xffe4b5);
  }

  restoreStudyCheckpoint(completed = false) {
    if (!completed) return;
    this.studyFlowState.inspectedMotifs = new Set(
      (this.studyTargets.motifCases || []).map((item) => item.id).filter(Boolean)
    );
    this.studyFlowState.hasReadWallHistory = true;
    this.studyFlowState.hasCompletedQuiz = true;
    this.studyFlowState.quizScore = null;
    this.studyFlowState.quizTotal = 10;
  }

  emitStudyProgress(flags = {}) {
    const totalMotifs = this.studyTargets.motifCases.length || 5;
    this.studyHandlers.onStudyProgressChange?.({
      inspectedCount: this.studyFlowState.inspectedMotifs.size,
      totalMotifs,
      hasReadWallHistory: this.studyFlowState.hasReadWallHistory,
      hasCompletedQuiz: this.studyFlowState.hasCompletedQuiz,
      quizScore: this.studyFlowState.quizScore,
      quizTotal: this.studyFlowState.quizTotal,
      ...flags
    });
  }

  recordMotifInspected(motifIdOrStationId) {
    if (!motifIdOrStationId) return;
    const totalMotifs = this.studyTargets.motifCases.length || 5;
    const beforeSize = this.studyFlowState.inspectedMotifs.size;
    const matched = this.studyTargets.motifCases.find(
      (mc) => mc.id === motifIdOrStationId || mc.motif?.id === motifIdOrStationId
    );
    this.studyFlowState.inspectedMotifs.add(matched ? matched.id : motifIdOrStationId);
    const afterSize = this.studyFlowState.inspectedMotifs.size;
    const justCompletedAllMotifs = beforeSize < totalMotifs && afterSize >= totalMotifs;
    this.emitStudyProgress({ justCompletedAllMotifs });
  }

  recordWallHistoryRead() {
    const wasRead = this.studyFlowState.hasReadWallHistory;
    this.studyFlowState.hasReadWallHistory = true;
    this.emitStudyProgress({ justCompletedHistory: !wasRead });
  }

  recordQuizCompleted(result = null) {
    this.studyFlowState.hasCompletedQuiz = true;
    if (result) {
      this.studyFlowState.quizScore = result.score ?? this.studyFlowState.quizScore;
      this.studyFlowState.quizTotal = result.total ?? this.studyFlowState.quizTotal;
    }
    this.emitStudyProgress();
  }

  setupLighting() {
    const hemiLight = new THREE.HemisphereLight(0xfff4e0, 0x4a5d3f, 0.95);
    hemiLight.position.set(0, 35, 0);
    this.scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
    sunLight.position.set(22, 34, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(3072, 3072);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 130;
    const d = 44;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    this.scene.add(sunLight);
  }

  buildOutdoorAndPaths() {
    const outdoorGroup = new THREE.Group();
    outdoorGroup.name = 'Toraja_Outdoor_Environment';

    const grassTex = this.createGrassTexture();
    grassTex.repeat.set(37, 37);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grassTex,
      roughness: 0.94
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.noCollide = true;
    outdoorGroup.add(ground);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8c857b,
      roughness: 0.88
    });

    const centralPlaza = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.05, 19.5), stoneMat);
    centralPlaza.position.set(0, 0.025, 3.2);
    centralPlaza.receiveShadow = true;
    outdoorGroup.add(centralPlaza);

    const crossPath = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.05, 3.4), stoneMat);
    crossPath.position.set(0, 0.026, 1.85);
    crossPath.receiveShadow = true;
    outdoorGroup.add(crossPath);

    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b572b, roughness: 0.95 });
    [
      [-40, 6, -60, 22],
      [0, 8, -70, 28],
      [42, 7, -58, 24],
      [-44, 5, 12, 20],
      [44, 6, 14, 22]
    ].forEach(([hx, hy, hz, hr]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hy * 2.2, 16), hillMat);
      hill.position.set(hx, hy * 0.8, hz);
      outdoorGroup.add(hill);
    });

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a301d, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d4c22, roughness: 0.85 });
    [
      [-18, -6],
      [-24, 13],
      [-17, 14],
      [18, -6],
      [24, 13],
      [17, 14],
      [-12.5, -12.5],
      [14.5, -12],
      [-10.5, -21.8],
      [10.5, -22.2],
      [-15.5, -19],
      [16, -20]
    ].forEach(([tx, tz]) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3.2, 8), trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;

      const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.4, 10), leafMat);
      crown1.position.y = 4.1;
      crown1.castShadow = true;

      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 10), leafMat);
      crown2.position.y = 5.6;
      crown2.castShadow = true;

      tree.add(trunk, crown1, crown2);
      tree.position.set(tx, 0, tz);
      outdoorGroup.add(tree);
      this.addSafeCollider(trunk, `tree_${tx}_${tz}`);
    });

    this.scene.add(outdoorGroup);
  }

  async buildTongkonanCenter(modelResult = null) {
    try {
      this.tongkonanInfo = await buildTongkonanCompound(this.collisionSystem, { modelResult });
      this.scene.add(this.tongkonanInfo.group);
      if (modelResult) {
        this.scene.add(modelResult.anchorsGroup);
        this.occluderMeshes.push(...modelResult.occluders);
        this.galleryDisplays = modelResult.displays;
        this.galleryInfoPanel = modelResult.infoPanel;
        this.addInteriorLight(modelResult.lightPosition, 0xffd9a0);
      }
    } catch (error) {
      console.error('[EnvironmentManager] Gagal membangun kompleks Tongkonan:', error);
    }
  }

  buildStudyAndQuizBuilding() {
    const group = new THREE.Group();
    group.name = 'Building_2_Study_Quiz_Room';
    group.position.set(13.65, 0, 1.85);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x633b22, roughness: 0.82 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.78 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45 });

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.16, 9.4),
      new THREE.MeshStandardMaterial({ color: 0x4c2e1b, roughness: 0.85 })
    );
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    group.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 9.4), wallMat);
    backWall.position.set(3.45, 1.7, 0);
    backWall.castShadow = true;

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.25, 0.22), wallMat);
    northWall.position.set(0, 1.7, -4.6);

    const southWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.25, 0.22), wallMat);
    southWall.position.set(0, 1.7, 4.6);

    const frontNorth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 3.2), wallMat);
    frontNorth.position.set(-3.45, 1.7, -3.1);

    const frontSouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 3.2), wallMat);
    frontSouth.position.set(-3.45, 1.7, 3.1);

    const header = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 3.0), redMat);
    header.position.set(-3.45, 3.0, 0);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.1, 4), darkWoodMat);
    roof.position.set(0, 4.3, 0);
    roof.rotation.y = Math.PI / 4;

    group.add(backWall, northWall, southWall, frontNorth, frontSouth, header, roof);
    this.occluderMeshes.push(backWall, northWall, southWall, frontNorth, frontSouth);

    const quizPodium = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.98, 1.0), redMat);
    quizPodium.position.set(1.85, 0.57, 0);
    quizPodium.castShadow = true;

    const podiumTrim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.06), goldMat);
    podiumTrim.position.set(1.85, 1.06, 0);
    group.add(quizPodium, podiumTrim);
    this.quizPodiumMesh = quizPodium;

    const wallBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.3, 2.6),
      new THREE.MeshStandardMaterial({
        map: this.createSignTexture(
          'SEJARAH & INFORMASI KAIN SARITA TORAJA',
          'Tekan E untuk membaca materi lengkap sebelum kuis'
        ),
        roughness: 0.55
      })
    );
    wallBoard.position.set(3.28, 1.75, 0);
    group.add(wallBoard);
    this.studyDeskMesh = wallBoard;

    const motifCases = [];
    const motifXPositions = [-2.0, -0.8, 0.4, 1.6, 2.8];
    MOTIF_LIST.forEach((motif, idx) => {
      const glassCase = createMotifGlassCase(motif, idx, {
        pedestalHeight: 0.62,
        boxHeight: 1.48,
        minBoxWidth: 0.56,
        maxBoxWidth: 0.92,
        boxDepth: 0.34
      });
      glassCase.group.position.set(motifXPositions[idx], 0.16, -3.9);
      group.add(glassCase.group);
      this.addSafeCollider(glassCase.plinth, `study_motif_case_${idx + 1}`);

      motifCases.push({
        id: `station-info-motif-${motif.id}`,
        name: `Panel Motif ${motif.name}`,
        prompt: `Tekan E untuk mempelajari motif ${motif.name}`,
        mesh: glassCase.hitBox,
        motif,
        motifIndex: idx + 1,
        onHoverChange: glassCase.setHighlighted
      });
    });

    this.scene.add(group);

    this.addSafeCollider(backWall, 'study_back');
    this.addSafeCollider(northWall, 'study_north');
    this.addSafeCollider(southWall, 'study_south');
    this.addSafeCollider(frontNorth, 'study_fn');
    this.addSafeCollider(frontSouth, 'study_fs');
    this.addSafeCollider(quizPodium, 'study_quiz_podium');

    return motifCases;
  }

  buildGalleryAndWayfinding() {
    const group = new THREE.Group();
    group.name = 'Gallery_And_Wayfinding';
    this.scene.add(group);
    const useLegacyStand = this.galleryDisplays.length === 0;

    if (useLegacyStand) {
      const stand = new THREE.Group();
      stand.name = 'Gallery_Stand_Sarita';
      stand.position.set(GALLERY_CONFIG.position.x, 0, GALLERY_CONFIG.position.z);
      stand.rotation.y = GALLERY_CONFIG.rotationY;

      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4d2c18, roughness: 0.78 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x2f1b0e, roughness: 0.82 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.7 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45, metalness: 0.25 });

      const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.7), woodMat);
      standBase.position.set(0, 0.45, 0);
      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.78), goldMat);
      baseTrim.position.set(0, 0.93, 0);

      const postGeo = new THREE.CylinderGeometry(0.07, 0.08, 2.5, 10);
      const postL = new THREE.Mesh(postGeo, darkMat);
      postL.position.set(-0.82, 1.25, -0.1);
      const postR = new THREE.Mesh(postGeo, darkMat);
      postR.position.set(0.82, 1.25, -0.1);

      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.14), redMat);
      beam.position.set(0, 2.5, -0.1);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), goldMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 2.27, -0.04);

      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.45, 0.04), redMat);
      backPanel.position.set(0, 1.55, -0.12);

      const gallerySignTex = this.createSignTexture(
        'GALERI KARYA KAIN SARITA',
        'Pajang Kain Sarita Selesai Tenun di Stand Ini'
      );
      const gallerySign = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.42, 0.08),
        new THREE.MeshStandardMaterial({ map: gallerySignTex, roughness: 0.6 })
      );
      gallerySign.position.set(0, 2.82, -0.1);

      const anchor = new THREE.Object3D();
      anchor.name = 'Gallery_Cloth_Anchor';
      anchor.position.set(0, 1.55, -0.06);
      this.galleryAnchor = anchor;

      [
        [0, 0.74, 0.86, 0.03],
        [0, -0.74, 0.86, 0.03],
        [-0.43, 0, 0.03, 1.48],
        [0.43, 0, 0.03, 1.48]
      ].forEach(([fx, fy, fw, fh]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.02), goldMat);
        bar.position.set(fx, fy, 0.03);
        anchor.add(bar);
      });

      stand.add(standBase, baseTrim, postL, postR, beam, rod, backPanel, gallerySign, anchor);
      stand.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });

      group.add(stand);
      this.galleryStandMesh = stand;
      this.scene.add(group);
      this.addSafeCollider(standBase, 'tongkonan_gallery_stand');
    }

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 2.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.8 })
    );
    post.position.set(-2.4, 1.1, 5.2);

    const dirTex = this.createSignTexture(
      '← RUANG MENENUN   |   RUANG MATERI & KUIS →',
      '↑ Rumah Adat Tongkonan & Galeri Sarita'
    );
    const dirBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ map: dirTex, roughness: 0.6 })
    );
    dirBoard.position.set(-2.4, 1.95, 5.2);
    dirBoard.rotation.y = 0.25;

    group.add(post, dirBoard);
  }

  addSafeCollider(mesh, id) {
    if (!this.collisionSystem || !mesh) return;
    if (typeof this.collisionSystem.addStaticObjectCollider === 'function') {
      this.collisionSystem.addStaticObjectCollider(mesh, id);
    } else if (typeof this.collisionSystem.addBoxCollider === 'function') {
      this.collisionSystem.addBoxCollider(mesh);
    }
  }

  registerStudyRoomInteractables(interactionManager, handlers = {}) {
    if (!interactionManager) return;
    this.studyHandlers = handlers;
    this.emitStudyProgress();

    this.studyTargets.material.forEach((t) => {
      if (!t?.mesh) return;
      interactionManager.registerInteractable({
        id: t.id,
        name: t.name,
        interactionType: 'station',
        canPickUp: false,
        canInspect: false,
        interactionDistance: 4.5,
        mesh: t.mesh,
        onHoverChange: t.onHoverChange,
        promptText: () => {
          const total = this.studyTargets.motifCases.length || 5;
          const done = this.studyFlowState.inspectedMotifs.size;
          if (done < total) {
            return `Tekan E untuk membaca Sejarah Kain Sarita (Disarankan periksa ${done}/${total} motif dahulu)`;
          }
          return t.prompt;
        },
        onInteract: () => {
          this.recordWallHistoryRead();
          handlers.onOpenMaterial?.();
        }
      });
    });

    this.studyTargets.quiz.forEach((t) => {
      if (!t?.mesh) return;
      interactionManager.registerInteractable({
        id: t.id,
        name: t.name,
        interactionType: 'station',
        canPickUp: false,
        canInspect: false,
        interactionDistance: 4.5,
        mesh: t.mesh,
        promptText: () => {
          const total = this.studyTargets.motifCases.length || 5;
          const done = this.studyFlowState.inspectedMotifs.size;
          if (done < total) {
            return `Pelajari semua kotak kaca motif dahulu (${done}/${total}) • Tekan E untuk tetap membuka Kuis`;
          }
          if (!this.studyFlowState.hasReadWallHistory) {
            return 'Baca Bingkai Lukisan Sejarah Kain Sarita dahulu • Tekan E untuk tetap membuka Kuis';
          }
          return t.prompt;
        },
        onInteract: () => {
          const total = this.studyTargets.motifCases.length || 5;
          const done = this.studyFlowState.inspectedMotifs.size;
          if (done < total || !this.studyFlowState.hasReadWallHistory) {
            handlers.onNotification?.('Selesaikan materi terlebih dahulu: pelajari kelima motif dan baca Arsip Budaya Toraja, lalu kembali ke podium.');
            return;
          }
          handlers.onOpenQuiz?.();
        }
      });
    });

    (this.studyTargets.motifCases || []).forEach((mc) => {
      if (!mc?.mesh) return;
      const openMotifDetail = () => {
        this.recordMotifInspected(mc.id);
        handlers.onInspectMotif?.(mc.motif, mc.motifIndex);
      };

      interactionManager.registerInteractable({
        id: mc.id,
        name: mc.name,
        interactionType: 'station',
        motifData: mc.motif,
        motifIndex: mc.motifIndex,
        canPickUp: false,
        canInspect: false,
        interactionDistance: 4.5,
        mesh: mc.mesh,
        onHoverChange: mc.onHoverChange,
        promptText: () => {
          const isDone = this.studyFlowState.inspectedMotifs.has(mc.id);
          const countText = `${this.studyFlowState.inspectedMotifs.size}/${this.studyTargets.motifCases.length || 5}`;
          return isDone
            ? `Tekan E untuk melihat kembali motif ${mc.motif?.name || ''} (Sudah dipelajari • ${countText})`
            : `Langkah 1 (${countText}) • Tekan E untuk mempelajari motif ${mc.motif?.name || ''}`;
        },
        onInteract: openMotifDetail,
        onInspect: openMotifDetail
      });
    });
  }

  registerGalleryInteractables(interactionManager, handlers = {}) {
    if (!interactionManager) return;

    const promptFor = (label) => (heldObj) =>
      heldObj && heldObj.id === 'obj-finished-sarita-cloth'
        ? `Tekan E untuk memajang Kain Sarita di ${label}`
        : `${label} (bawa kain selesai dari Rumah Produksi untuk memajangnya)`;

    if (this.galleryDisplays.length > 0) {
      this.galleryDisplays.forEach((d) => {
        const label = `Display Kain ${d.index}`;
        interactionManager.registerInteractable({
          id: `station-tongkonan-display-${d.index}`,
          name: `${label} • Galeri Tongkonan`,
          interactionType: 'station',
          canPickUp: false,
          canInspect: false,
          interactionDistance: 4.8,
          mesh: d.node,
          promptText: promptFor(label),
          onInteract: (heldObj) => handlers.onDisplayFinishedCloth?.(heldObj, d.anchor)
        });
      });
      if (this.galleryInfoPanel) {
        interactionManager.registerInteractable({
          id: 'station-tongkonan-info-panel',
          name: 'Panel Informasi Galeri',
          interactionType: 'station',
          canPickUp: false,
          canInspect: false,
          interactionDistance: 4.5,
          mesh: this.galleryInfoPanel,
          promptText: 'Tekan E untuk membaca informasi Galeri Tongkonan',
          onInteract: () => handlers.onInfoPanel?.()
        });
      }
      return;
    }

    if (!this.galleryStandMesh) return;
    interactionManager.registerInteractable({
      id: 'station-tongkonan-gallery',
      name: 'Stand Galeri Rumah Tongkonan',
      interactionType: 'station',
      canPickUp: false,
      canInspect: false,
      interactionDistance: 4.8,
      mesh: this.galleryStandMesh,
      promptText: (heldObj) =>
        heldObj && heldObj.id === 'obj-finished-sarita-cloth'
          ? 'Tekan E untuk memajang Kain Sarita di Galeri Tongkonan'
          : 'Stand Pajangan Kain Sarita (Bawa kain selesai dari Ruang Menenun)',
      onInteract: (heldObj) => handlers.onDisplayFinishedCloth?.(heldObj, null)
    });
  }

  createGrassTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#527238';
    ctx.fillRect(0, 0, size, size);

    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const hue = 80 + rand() * 30;
      const light = 22 + rand() * 18;
      ctx.fillStyle = `hsla(${hue}, ${35 + rand() * 25}%, ${light}%, ${0.18 + rand() * 0.25})`;
      ctx.fillRect(x, y, 1 + rand() * 3, 2 + rand() * 5);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  createSignTexture(title, subtitle) {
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
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 60);

    ctx.fillStyle = '#dfd2be';
    ctx.font = '16px sans-serif';
    ctx.fillText(subtitle, 256, 102);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}

export default EnvironmentManager;