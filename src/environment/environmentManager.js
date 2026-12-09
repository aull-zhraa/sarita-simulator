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
import { buildVillageNature } from './villageNature.js';
import { WORLD_BOUNDS } from '../config/gameConfig.js';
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
    this.buildNature();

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

  /**
   * V1.12: pencahayaan pengisi hangat di rumah produksi agar meja, alat, dan
   * Ne' Rante terlihat jelas dari sudut pandang First Person (tanpa bayangan
   * tambahan supaya tetap ringan).
   */
  addWorkshopFillLights(model) {
    const L = model.layout;
    const y = (model.floorY ?? 2.05) + 2.55;
    const spots = [];
    if (L?.storage?.center && L?.tools?.center) {
      spots.push(L.storage.center.clone().lerp(L.tools.center, 0.5));
    }
    if (L?.prep?.center) spots.push(L.prep.center.clone());
    const b = model.interiorBounds;
    if (b) spots.push(new THREE.Vector3(b.minX + 1.4, 0, (b.minZ + b.maxZ) / 2));
    spots.forEach((p) => {
      const light = new THREE.PointLight(0xffe0b0, 5.5, 7.5, 1.4);
      light.position.set(p.x, y, p.z);
      this.scene.add(light);
    });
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
      this.addWorkshopFillLights(model);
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
    // V1.14: cahaya langit + pantulan tanah (ambient alami), matahari hangat
    // dengan bayangan lembut, dan cahaya pengisi agar ukiran tidak terlalu gelap.
    const hemiLight = new THREE.HemisphereLight(0xd7e9ff, 0x5a6a3c, 1.05);
    hemiLight.position.set(0, 40, 0);
    this.scene.add(hemiLight);
    const ambient = new THREE.AmbientLight(0xfff2e0, 0.18);
    this.scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xffeccc, 1.9);
    sunLight.position.set(22, 34, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 140;
    const d = 46;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    sunLight.shadow.radius = 3;
    sunLight.target.position.set(0, 0, -6);
    this.scene.add(sunLight, sunLight.target);
    this.sunLight = sunLight;

    const fill = new THREE.DirectionalLight(0xc9dcff, 0.35);
    fill.position.set(-20, 14, -10);
    this.scene.add(fill);

    // kabut atmosfer halus berwarna cakrawala
    this.scene.fog = new THREE.FogExp2(0xc4d6dc, 0.0046);
    this.scene.background = new THREE.Color(0xc4d6dc);
  }

  buildOutdoorAndPaths() {
    const outdoorGroup = new THREE.Group();
    outdoorGroup.name = 'Toraja_Outdoor_Environment';
    // V1.14: tanah & perbukitan kini dibuat di villageNature.js (medan bergelombang,
    // sawah bertingkat). Di sini hanya jalan setapak tanah padat.
    this.grassTexture = this.createGrassTexture();
    const earthTex = this.createEarthPathTexture();
    const pathMat = new THREE.MeshStandardMaterial({ map: earthTex, color: 0xffffff, roughness: 0.97 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x6d5638, roughness: 0.95 });

    const addPath = (w, d, x, z, name) => {
      const tex = earthTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(w / 3, d / 3);
      const mat = pathMat.clone();
      mat.map = tex;
      const path = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat);
      path.position.set(x, 0.025, z);
      path.receiveShadow = true;
      path.name = name;
      outdoorGroup.add(path);
      // bingkai tepi (batu kecil/tanah lebih gelap) agar jalan terlihat tegas
      const edgeL = new THREE.Mesh(new THREE.BoxGeometry(w > d ? w : 0.18, 0.07, w > d ? 0.18 : d), edgeMat);
      const edgeR = edgeL.clone();
      if (w > d) {
        edgeL.position.set(x, 0.03, z - d / 2);
        edgeR.position.set(x, 0.03, z + d / 2);
      } else {
        edgeL.position.set(x - w / 2, 0.03, z);
        edgeR.position.set(x + w / 2, 0.03, z);
      }
      edgeL.receiveShadow = edgeR.receiveShadow = true;
      outdoorGroup.add(edgeL, edgeR);
      return path;
    };
    addPath(7.5, 19.5, 0, 3.2, 'Jalan_Utama_Tanah');
    addPath(20.5, 3.4, 0, 1.85, 'Jalan_Silang_Tanah');

    this.scene.add(outdoorGroup);
  }

  /** V1.14: tekstur tanah padat jalan setapak desa. */
  createEarthPathTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#a3845c';
    ctx.fillRect(0, 0, size, size);
    let seed = 31;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 2600; i++) {
      const l = 30 + rand() * 30;
      ctx.fillStyle = `hsla(${28 + rand() * 12}, ${25 + rand() * 20}%, ${l}%, ${0.18 + rand() * 0.3})`;
      const r = 1 + rand() * 3.5;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(${150 + rand() * 50},${140 + rand() * 40},${120 + rand() * 30},0.55)`;
      ctx.beginPath();
      ctx.ellipse(rand() * size, rand() * size, 2 + rand() * 4, 1.5 + rand() * 3, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  /** V1.14: vegetasi, medan, langit, desa sekitar (villageNature.js). */
  buildNature() {
    const pad = (b, m) => b && { minX: b.minX - m, maxX: b.maxX + m, minZ: b.minZ - m, maxZ: b.maxZ + m };
    const fp = this.tongkonanModelResult?.footprint;
    const exclusions = [
      { minX: -3.9, maxX: 3.9, minZ: -6.8, maxZ: 13.1 },     // jalan utama
      { minX: -10.4, maxX: 10.4, minZ: 0, maxZ: 3.7 },       // jalan silang
      { minX: -2, maxX: 2, minZ: 9, maxZ: 16 },              // titik awal pemain
      pad(this.workshopBounds, 2.6),
      pad(this.infoHouseBounds, 2.6),
      fp ? { minX: fp.min.x - 3, maxX: fp.max.x + 3, minZ: fp.min.z - 3, maxZ: fp.max.z + 3 } : { minX: -10, maxX: 10, minZ: -38, maxZ: -6 },
      { minX: -9.6, maxX: 9.6, minZ: -21, maxZ: -6 },        // pekarangan Tongkonan
      { minX: -21, maxX: -10, minZ: -36, maxZ: -18 },        // rumah adat desa (barat)
      { minX: 12, maxX: 23, minZ: -36, maxZ: -18 },          // rumah adat desa (timur)
      { minX: -7.5, maxX: -1.5, minZ: 4.5, maxZ: 8.5 }       // papan petunjuk
    ].filter(Boolean);
    // jejak nyata seluruh bangunan (atap termasuk) agar tidak ada pohon menembus atap
    const box = new THREE.Box3();
    this.scene.children.forEach((child) => {
      if (child.isLight || child.name === 'Toraja_Outdoor_Environment') return;
      box.setFromObject(child);
      if (box.isEmpty()) return;
      const sx = box.max.x - box.min.x;
      const sz = box.max.z - box.min.z;
      if (sx > 70 || sz > 70) return;
      exclusions.push({ minX: box.min.x - 1.8, maxX: box.max.x + 1.8, minZ: box.min.z - 1.8, maxZ: box.max.z + 1.8 });
    });
    this.nature = buildVillageNature({
      scene: this.scene,
      collision: this.collisionSystem,
      exclusions,
      grassTexture: this.grassTexture,
      tongkonanModel: this.tongkonanModelResult?.group || null
    });
  }

  /** V1.13: anchor display galeri berdasarkan nomor display. */
  getGalleryAnchor(slotIndex) {
    const d = (this.galleryDisplays || []).find((x) => x.index === slotIndex);
    return d?.anchor || null;
  }

  async buildTongkonanCenter(modelResult = null) {
    this.tongkonanModelResult = modelResult;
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
        'Pajang Kain Sarita Selesai Produksi di Stand Ini'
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

    this.buildSignpost(group);
  }

  /**
   * V1.14 — Papan petunjuk desa: tiang kayu berukir, papan atas (lurus ke depan)
   * dan dua papan panah yang benar-benar mengarah ke bangunannya.
   * Tulisan dibuat di kedua sisi; arah panah di sisi belakang ikut dibalik.
   */
  buildSignpost(group) {
    const pos = new THREE.Vector3(-5.0, 0, 6.2);
    const sign = new THREE.Group();
    sign.name = 'Papan_Petunjuk_Desa';
    sign.position.copy(pos);
    const woodTex = this.createWoodTexture();
    const wood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8a5a36, roughness: 0.82 });
    const darkWood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x4a2d1a, roughness: 0.86 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.9 });

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.1, 0.2), darkWood);
    post.position.y = 1.55;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0x7d7a72, roughness: 0.9, flatShading: true }));
    base.position.y = 0.11;
    sign.add(post, base);

    // papan atas: Tongkonan & Galeri (lurus ke depan / utara)
    const topBoard = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 0.09), wood);
    topBoard.position.set(0, 2.62, 0.06);
    sign.add(topBoard);
    const plaque = (front) => this.createSignPlankTexture({
      title: 'RUMAH ADAT TONGKONAN',
      subtitle: 'GALERI SARITA • LURUS ±25 M',
      arrow: 'up',
      wide: true
    });
    [1, -1].forEach((side) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.64), new THREE.MeshStandardMaterial({ map: plaque(side > 0), roughness: 0.7 }));
      m.position.set(0, 2.62, 0.06 + side * 0.051);
      if (side < 0) m.rotation.y = Math.PI;
      sign.add(m);
    });
    // atap kecil bergaya Tongkonan di atas papan
    const roofGeo = new THREE.PlaneGeometry(2.7, 0.62, 10, 1);
    const rp = roofGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i);
      rp.setZ(i, rp.getY(i) * 0.9);
      rp.setY(i, Math.pow(Math.abs(x) / 1.35, 2.4) * 0.38);
    }
    roofGeo.computeVertexNormals();
    const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.9, side: THREE.DoubleSide }));
    roof.position.set(0, 3.06, 0.06);
    roof.rotation.x = -0.15;
    sign.add(roof);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.12), roofMat);
    ridge.position.set(0, 3.03, 0.06);
    sign.add(ridge);

    // papan panah: arah dihitung dari posisi bangunan sebenarnya
    const targets = [
      { title: 'RUANG PRODUKSI', subtitle: 'Kain Sarita • Ne\' Rante', target: this.workshopBounds, y: 1.95 },
      { title: 'RUANG MATERI & KUIS', subtitle: 'Arsip Budaya • 5 Motif', target: this.infoHouseBounds, y: 1.38 }
    ];
    targets.forEach((t) => {
      const cx = (t.target.minX + t.target.maxX) / 2;
      const dirRight = cx > pos.x; // timur = kanan bagi pemain yang menghadap utara
      const arm = new THREE.Group();
      arm.position.set(0, t.y, 0.12);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.46, 0.08), wood);
      plank.position.x = dirRight ? 0.9 : -0.9;
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 3), wood);
      tip.rotation.x = Math.PI / 2;
      tip.rotation.y = dirRight ? -Math.PI / 2 : Math.PI / 2;
      tip.position.set(dirRight ? 1.95 : -1.95, 0, 0);
      tip.scale.set(1, 1, 0.75);
      arm.add(plank, tip);
      [1, -1].forEach((side) => {
        // dari belakang (menghadap selatan) arah kiri/kanan terbalik
        const pointsRight = side > 0 ? dirRight : !dirRight;
        const tex = this.createSignPlankTexture({ title: t.title, subtitle: t.subtitle, arrow: pointsRight ? 'right' : 'left' });
        const face = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.42), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
        face.position.set(plank.position.x, 0, side * 0.042);
        if (side < 0) face.rotation.y = Math.PI;
        arm.add(face);
      });
      sign.add(arm);
    });
    sign.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    group.add(sign);
    this.signpost = sign;
    this.collisionSystem?.addBox?.(pos.x - 0.3, pos.z - 0.3, pos.x + 0.3, pos.z + 0.3, 'papan_petunjuk_desa', 0, 3.2);
  }

  createWoodTexture() {
    if (this._woodTex) return this._woodTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#9b6b43';
    g.fillRect(0, 0, 256, 128);
    let seed = 5;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let y = 0; y < 128; y += 2) {
      g.strokeStyle = `rgba(${60 + rand() * 30},${35 + rand() * 20},${20 + rand() * 10},${0.15 + rand() * 0.25})`;
      g.lineWidth = 1 + rand() * 1.5;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 2);
      g.stroke();
    }
    this._woodTex = new THREE.CanvasTexture(c);
    this._woodTex.colorSpace = THREE.SRGBColorSpace;
    this._woodTex.wrapS = this._woodTex.wrapT = THREE.RepeatWrapping;
    return this._woodTex;
  }

  /** Tekstur papan bertulisan emas-krem dengan bingkai & ornamen geometris Toraja. */
  createSignPlankTexture({ title, subtitle = '', arrow = null, wide = false }) {
    const W = 1024;
    const H = wide ? 300 : 230;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#3b2213');
    grad.addColorStop(1, '#24140b');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    // serat kayu
    for (let y = 0; y < H; y += 3) {
      g.strokeStyle = `rgba(120,78,45,${0.06 + (y % 7) * 0.012})`;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + 3, W * 0.6, y - 3, W, y + 1);
      g.stroke();
    }
    // bingkai emas + jalur ornamen segitiga/belah ketupat (pa'sekong)
    g.strokeStyle = '#d4a359';
    g.lineWidth = 8;
    g.strokeRect(10, 10, W - 20, H - 20);
    g.strokeStyle = 'rgba(212,163,89,0.5)';
    g.lineWidth = 2;
    g.strokeRect(26, 26, W - 52, H - 52);
    g.fillStyle = '#9e2a2b';
    for (let x = 40; x < W - 40; x += 28) {
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x + 10, 42);
      g.lineTo(x, 50);
      g.lineTo(x - 10, 42);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(x, H - 50);
      g.lineTo(x + 10, H - 42);
      g.lineTo(x, H - 34);
      g.lineTo(x - 10, H - 42);
      g.closePath();
      g.fill();
    }
    // panah
    const drawArrow = (x, y, dir) => {
      g.fillStyle = '#f0c56b';
      g.beginPath();
      if (dir === 'up') {
        g.moveTo(x, y - 34); g.lineTo(x + 30, y + 4); g.lineTo(x + 11, y + 4); g.lineTo(x + 11, y + 34);
        g.lineTo(x - 11, y + 34); g.lineTo(x - 11, y + 4); g.lineTo(x - 30, y + 4);
      } else {
        const s = dir === 'right' ? 1 : -1;
        g.moveTo(x + 36 * s, y); g.lineTo(x - 2 * s, y - 30); g.lineTo(x - 2 * s, y - 11); g.lineTo(x - 36 * s, y - 11);
        g.lineTo(x - 36 * s, y + 11); g.lineTo(x - 2 * s, y + 11); g.lineTo(x - 2 * s, y + 30);
      }
      g.closePath();
      g.fill();
    };
    const cy = H / 2;
    let textX = W / 2;
    if (arrow === 'left') { drawArrow(96, cy, 'left'); textX = W / 2 + 46; }
    if (arrow === 'right') { drawArrow(W - 96, cy, 'right'); textX = W / 2 - 46; }
    if (arrow === 'up') { drawArrow(96, cy, 'up'); drawArrow(W - 96, cy, 'up'); }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffe2a8';
    g.shadowColor = 'rgba(0,0,0,0.6)';
    g.shadowBlur = 6;
    let size = wide ? 76 : 70;
    g.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
    while (g.measureText(title).width > W - 300 && size > 36) {
      size -= 2;
      g.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
    }
    g.fillText(title, textX, subtitle ? cy - (wide ? 26 : 20) : cy);
    if (subtitle) {
      g.fillStyle = '#ecd9b8';
      g.font = `600 ${wide ? 40 : 34}px 'Segoe UI', Arial, sans-serif`;
      g.fillText(subtitle, textX, cy + (wide ? 50 : 42));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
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
        const slotPrompt = (heldObj) => {
          const info = handlers.getSlotInfo?.(d.index);
          const holding = heldObj && heldObj.id === 'obj-finished-sarita-cloth';
          if (info && holding) return `${label} sudah berisi kain ke-${info.number} (${info.motifName}). ${info.allFull ? 'Tekan E untuk mengganti kain ini' : 'Pilih display yang masih kosong'}`;
          if (info) return `${label}: Kain Sarita ke-${info.number} • motif ${info.motifName}`;
          return promptFor(label)(heldObj);
        };
        interactionManager.registerInteractable({
          id: `station-tongkonan-display-${d.index}`,
          name: `${label} • Galeri Tongkonan`,
          interactionType: 'station',
          canPickUp: false,
          canInspect: false,
          interactionDistance: 4.8,
          mesh: d.node,
          promptText: slotPrompt,
          onInteract: (heldObj) => handlers.onDisplayFinishedCloth?.(heldObj, d.anchor, d.index)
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
          : 'Stand Pajangan Kain Sarita (Bawa kain selesai dari Ruang Produksi)',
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