import * as THREE from 'three';
import { getElderDialogPages, ELDER_NPC_INFO } from '../config/npcDialogData.js';
import { NPC_CONFIG } from '../config/gameConfig.js';
import { MODEL_FILES, NPC_MODEL_CONFIG } from '../config/modelConfig.js';

// Tinggi permukaan lantai papan Ruang Proses Menenun cadangan (lantai Y = 0.16)
const WORKSHOP_FLOOR_Y = 0.16;

/**
 * NPC pemandu (Ne' Rante). Berdiri di dalam rumah produksi dan memberi tutorial menenun.
 *
 * Tampilan: model GLB sesepuh buatan sendiri (sesepuh_toraja.glb) lengkap dengan animasi bawaan.
 * Jika model gagal dimuat, dipakai karakter prosedural lama sehingga game tetap berjalan.
 * Gunakan TorajaElderNPC.create(...) agar model dimuat lebih dulu.
 */
export class TorajaElderNPC {
  static async create(scene, dialogPanel, collisionSystem = null, options = {}) {
    let modelResult = null;
    const loader = options.loader;
    if (loader) {
      modelResult = await loader.loadModel(MODEL_FILES.sesepuh, null, null, 1, {
        addToScene: false,
        name: 'NPC_Sesepuh_Toraja_Model'
      });
    }
    return new TorajaElderNPC(scene, dialogPanel, collisionSystem, { ...options, modelResult });
  }

  constructor(scene, dialogPanel, collisionSystem = null, options = {}) {
    this.scene = scene;
    this.dialogPanel = dialogPanel;
    this.collisionSystem = collisionSystem;

    const spawn = options.spawn || {};
    const pos = options.position || { x: spawn.x ?? NPC_CONFIG.position.x, z: spawn.z ?? NPC_CONFIG.position.z };
    this.baseY = options.baseY ?? spawn.y ?? WORKSHOP_FLOOR_Y;
    this.facingYaw = options.rotationY ?? spawn.yaw ?? NPC_CONFIG.rotationY;

    this.group = new THREE.Group();
    this.group.name = 'NPC_Toraja_Elder';
    this.group.position.set(pos.x, this.baseY, pos.z);
    this.group.rotation.y = this.facingYaw;

    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.talking = false;
    this.pointing = false;
    this.usesModel = false;

    const modelResult = options.modelResult;
    if (modelResult?.scene) {
      try {
        this.setupModel(modelResult);
        this.usesModel = true;
      } catch (error) {
        console.error('[NPC] Model sesepuh gagal dipasang, memakai karakter cadangan:', error);
        this.group.clear();
        this.buildCharacterMesh();
      }
    } else {
      this.buildCharacterMesh();
    }
    this.scene.add(this.group);

    if (this.collisionSystem && typeof this.collisionSystem.addBox === 'function') {
      // Collider kecil di sekitar kaki NPC (bukan seluruh bounding-box termasuk lengan)
      const r = 0.34;
      this.collisionSystem.addBox(pos.x - r, pos.z - r, pos.x + r, pos.z + r, 'npc_toraja_elder', this.baseY, this.baseY + 1.8);
    }
  }

  /* ---------------- Model GLB + animasi ---------------- */

  setupModel({ scene: model, animations = [] }) {
    const cfg = NPC_MODEL_CONFIG;
    model.scale.setScalar(cfg.scale ?? 1);
    model.rotation.set(0, THREE.MathUtils.degToRad(cfg.yawOffsetDeg || 0), 0);
    model.position.set(0, 0, 0);
    model.updateMatrixWorld(true);

    // Periksa tinggi nyata model. Tinggi manusia wajar 1.2–1.9 m.
    let box = new THREE.Box3().setFromObject(model);
    let height = box.max.y - box.min.y;
    if (cfg.targetHeight && height > 0 && Math.abs(height - cfg.targetHeight) > 0.01) {
      // Normalisasi tinggi agar proporsional dengan kamera First Person (lihat PLAYER_CONFIG.eyeHeight)
      model.scale.multiplyScalar(cfg.targetHeight / height);
      model.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(model);
      height = box.max.y - box.min.y;
    } else if (cfg.autoFitIfOutOfRange && (height < 1.2 || height > 1.9) && height > 0) {
      const fit = 1.55 / height;
      console.warn(`[NPC] Tinggi model ${height.toFixed(2)} m di luar kisaran wajar; skala disesuaikan x${fit.toFixed(2)}.`);
      model.scale.multiplyScalar(fit);
      model.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(model);
      height = box.max.y - box.min.y;
    }
    // Telapak kaki tepat di lantai (Y grup = permukaan lantai)
    model.position.y = -box.min.y + (cfg.yOffset || 0);
    model.updateMatrixWorld(true);

    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false; // mesh berkerangka: hindari hilang saat pose berubah
      }
    });
    this.group.add(model);
    this.model = model;
    this.modelHeight = height;
    // Tulang untuk gerak prosedural tambahan (kepala menoleh, tubuh bergoyang ringan)
    this.bones = {};
    model.traverse((o) => {
      if (!o.isBone) return;
      if (o.name === 'Head' && !this.bones.head) this.bones.head = o;
      if (o.name === 'Neck' && !this.bones.neck) this.bones.neck = o;
      if (o.name === 'Chest' && !this.bones.chest) this.bones.chest = o;
    });
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.talkPhase = 0;

    // Animasi: hanya yang benar-benar ada di file
    if (animations.length > 0) {
      this.mixer = new THREE.AnimationMixer(model);
      animations.forEach((clip) => {
        this.actions[clip.name] = this.mixer.clipAction(clip);
      });
      const names = Object.keys(this.actions);
      console.info(`[NPC] Animasi tersedia: ${names.join(', ')} | tinggi model ${height.toFixed(2)} m`);
      this.playIdle(0);
    } else {
      console.info('[NPC] Model tanpa animasi: ditampilkan dalam pose diam.');
    }
  }

  getAction(key) {
    const name = NPC_MODEL_CONFIG.animations[key];
    return (name && this.actions[name]) || null;
  }

  /** Transisi halus ke animasi baru. once = putar sekali lalu panggil onDone. */
  playAction(action, { once = false, fade = NPC_MODEL_CONFIG.fadeSeconds, onDone = null } = {}) {
    if (!action || action === this.currentAction) return;
    action.reset();
    action.enabled = true;
    action.setEffectiveWeight(1);
    if (once) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    } else {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = false;
    }
    if (this.currentAction) this.currentAction.crossFadeTo(action, fade, false);
    action.play();
    this.currentAction = action;

    if (once && onDone && this.mixer) {
      const handler = (e) => {
        if (e.action !== action) return;
        this.mixer.removeEventListener('finished', handler);
        onDone();
      };
      this.mixer.addEventListener('finished', handler);
    }
  }

  playIdle(fade) {
    this.playAction(this.getAction('idle'), { fade });
  }

  /* ---------------- Karakter cadangan (prosedural) ---------------- */

  buildCharacterMesh() {
    const sarongMat = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.85 });
    const bajuMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc5926a, roughness: 0.72 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.8 });

    const sarong = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.88, 16), sarongMat);
    sarong.position.y = 0.44;
    const sarongTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.272, 0.28, 0.06, 16), goldMat);
    sarongTrim.position.y = 0.07;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.56, 16), bajuMat);
    torso.position.y = 1.14;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.28), goldMat);
    sash.position.y = 1.18;
    sash.rotation.z = 0.38;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), skinMat);
    head.position.y = 1.58;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), hairMat);
    hair.position.y = 1.6;
    const passapu = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 16), hatMat);
    passapu.position.y = 1.67;
    const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.48, 10);
    const leftArm = new THREE.Mesh(armGeo, bajuMat);
    leftArm.position.set(-0.27, 1.12, 0.04);
    leftArm.rotation.z = 0.14;
    const rightArm = new THREE.Mesh(armGeo, bajuMat);
    rightArm.position.set(0.27, 1.12, 0.04);
    rightArm.rotation.z = -0.14;
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.3, 8), woodMat);
    cane.position.set(0.42, 0.65, 0.1);

    this.group.add(sarong, sarongTrim, torso, sash, head, hair, passapu, leftArm, rightArm, cane);
    this.group.traverse((c) => {
      if (c.isMesh) c.castShadow = true;
    });
  }

  /* ---------------- Interaksi & dialog ---------------- */

  getInteractableDefinition(options = {}) {
    return {
      id: ELDER_NPC_INFO.id,
      name: ELDER_NPC_INFO.name,
      interactionType: 'npc',
      canPickUp: false,
      canInspect: false,
      interactionDistance: 3.0,
      mesh: this.group,
      promptText: 'Tekan E untuk berbicara dengan Ne’ Rante (panduan membuat kain Sarita)',
      onInteract: () => {
        const ctx = options.getContext?.() || {};
        this.openDialog(ctx);
      }
    };
  }

  openDialog(ctx = {}) {
    if (!this.dialogPanel) return;
    const pages = getElderDialogPages({
      quizCompleted: Boolean(ctx.quizCompleted),
      preparationCompleted: Boolean(ctx.preparationCompleted),
      finishingCompleted: Boolean(ctx.finishingCompleted),
      displayedInGallery: Boolean(ctx.clothDisplayedInGallery),
      tutorialCompleted: Boolean(ctx.tutorialCompleted),
      galleryCount: Number(ctx.galleryCount) || 0,
      clothNumber: Number(ctx.clothNumber) || 1,
      productionStep: Number(ctx.productionStep) || 0
    });

    if (typeof this.dialogPanel.open === 'function') {
      this.dialogPanel.open(pages);
    } else if (typeof this.dialogPanel.show === 'function') {
      this.dialogPanel.show(pages);
    }
    this.startTalking();
  }

  closeDialog() {
    if (typeof this.dialogPanel?.close === 'function') {
      this.dialogPanel.close();
    } else if (typeof this.dialogPanel?.hide === 'function') {
      this.dialogPanel.hide();
    }
  }

  /** Salam (mengangguk) sekali, lalu menjelaskan selama dialog terbuka. */
  startTalking() {
    this.talking = true;
    this.pointing = false;
    this._lastPage = 0;
    this._lastPages = this.dialogPanel?.pages;
    if (!this.mixer) return;
    const greet = this.getAction('greet');
    const talk = this.getAction('talk');
    if (greet) {
      this.playAction(greet, { once: true, onDone: () => this.talking && this.playAction(talk || this.getAction('idle')) });
    } else if (talk) {
      this.playAction(talk);
    }
  }

  /**
   * Selaraskan gerakan dengan isi halaman dialog. Setiap pergantian halaman
   * memicu gerakan tangan baru: menunjuk bila teks menyebut alat/bahan,
   * menjelaskan (gerak tangan) untuk penjelasan biasa.
   */
  syncGestureWithDialog() {
    const panel = this.dialogPanel;
    const index = panel?.pageIndex ?? 0;
    if (this._lastPage === index && this._lastPages === panel?.pages) return;
    const greet = this.getAction('greet');
    if (this.currentAction === greet && greet?.isRunning()) return;
    this._lastPage = index;
    this._lastPages = panel?.pages;
    const page = panel?.pages?.[index];
    const text = String(page?.text || '').toLowerCase();
    const wantsPoint = page?.gesture === 'point' || NPC_MODEL_CONFIG.pointKeywords.some((k) => text.includes(k));
    const point = this.getAction('point');
    const talk = this.getAction('talk');
    if (wantsPoint && point) {
      this.pointing = true;
      // menunjuk sekali, lalu kembali menjelaskan
      this.playAction(point, { once: true, onDone: () => this.talking && this.playAction(talk || this.getAction('idle')) });
    } else {
      this.pointing = false;
      if (talk) {
        this.currentAction = null; // paksa ulang agar gerak tangan dimulai lagi per halaman
        this.playAction(talk);
      }
    }
  }

  /** Gerak prosedural tambahan di atas animasi klip: kepala menoleh ke pemain, tubuh bernapas. */
  applyProceduralMotion(dt, elapsed, playerPosition) {
    if (!this.bones?.head || !playerPosition) return;
    const head = this.bones.head;
    // arah pemain dalam ruang lokal grup NPC
    const local = this.group.worldToLocal(playerPosition.clone());
    const near = local.lengthSq() < 25;
    const targetYaw = near ? THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -0.6, 0.6) : 0;
    const headWorldY = this.group.position.y + (this.modelHeight || 1.55) * 0.92;
    const dy = playerPosition.y - headWorldY;
    const targetPitch = near ? THREE.MathUtils.clamp(-Math.atan2(dy, Math.hypot(local.x, local.z)), -0.25, 0.25) : 0;
    const k = Math.min(1, dt * 4);
    this.lookYaw += (targetYaw - this.lookYaw) * k;
    this.lookPitch += (targetPitch - this.lookPitch) * k;
    this.talkPhase += dt * (this.talking ? 6 : 1.2);
    const nod = this.talking ? Math.sin(this.talkPhase) * 0.05 : Math.sin(this.talkPhase) * 0.015;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.lookPitch * 0.6 + nod, this.lookYaw, this.talking ? Math.sin(this.talkPhase * 0.5) * 0.04 : 0, 'YXZ'));
    head.quaternion.multiply(q);
    this._headOff = q;
    if (this.bones.chest) {
      const sway = this.talking ? Math.sin(this.talkPhase * 0.5) * 0.03 : Math.sin(elapsed * 1.6) * 0.012;
      const cq = new THREE.Quaternion().setFromEuler(new THREE.Euler(sway * 0.5, sway, 0));
      this.bones.chest.quaternion.multiply(cq);
      this._chestOff = cq;
    }
  }

  /** Lepas offset prosedural frame sebelumnya agar tidak terakumulasi. */
  undoProceduralMotion() {
    if (this._headOff && this.bones?.head) this.bones.head.quaternion.multiply(this._headOff.clone().invert());
    if (this._chestOff && this.bones?.chest) this.bones.chest.quaternion.multiply(this._chestOff.clone().invert());
    this._headOff = null;
    this._chestOff = null;
  }

  update(delta, elapsed, playerPosition) {
    if (!this.group) return;
    const dt = delta || 0.016;

    if (this.mixer) {
      this.undoProceduralMotion();
      this.mixer.update(dt);
      if (this.talking) {
        if (this.dialogPanel && this.dialogPanel.isOpen === false) {
          // Dialog ditutup -> kembali ke animasi diam
          this.talking = false;
          this.pointing = false;
          this._lastPage = null;
          this.playIdle();
        } else {
          this.syncGestureWithDialog();
        }
      }
      this.applyProceduralMotion(dt, elapsed || 0, playerPosition);
    } else if (!this.usesModel) {
      // Karakter cadangan: gerakan bernapas halus
      this.group.position.y = this.baseY + Math.sin((elapsed || 0) * 1.8) * 0.01;
    }

    if (playerPosition) {
      const dx = playerPosition.x - this.group.position.x;
      const dz = playerPosition.z - this.group.position.z;
      if (dx * dx + dz * dz < 36) {
        const target = Math.atan2(dx, dz);
        // Interpolasi sudut lewat jalur terpendek agar tidak berputar 360°
        let diff = target - this.group.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.group.rotation.y += diff * Math.min(1, dt * 4);
      }
    }
  }
}

export default TorajaElderNPC;
