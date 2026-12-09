import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Engine } from './core/Engine.js';
import { setMetalEnvironment } from './crafting/simKit.js';
import { DroneCamera } from './systems/droneCamera.js';
import { GameStateManager } from './core/GameStateManager.js';
import { EnvironmentManager } from './environment/environmentManager.js';
import { Player } from './player/player.js';
import { FirstPersonControls } from './player/controls.js';
import { PlayerHands } from './player/hands.js';
import { HandAnimationController } from './player/handAnimation.js';
import { PreparationSystem } from './crafting/preparation.js';
import { SaritaProductionWorkflow } from './crafting/saritaProductionWorkflow.js';
import { ProductionSimulation } from './crafting/productionSimulation.js';
import { MotifSystem } from './crafting/motifSystem.js';
import { FinishingSystem } from './crafting/finishingSystem.js';
import { InteractionManager } from './interaction/interactionManager.js';
import { TorajaElderNPC } from './npc/torajaElderNPC.js';
import { AudioSystem } from './systems/audioSystem.js';
import { SaveSystem } from './systems/saveSystem.js';
import { UIManager } from './ui/UIManager.js';
import { REQUIRE_TUTORIAL_BEFORE_CRAFTING } from './config/gameConfig.js';

async function bootstrap() {
  const container = document.getElementById('canvas-container');
  const gameState = new GameStateManager();
  const audioSystem = new AudioSystem();
  const saveSystem = new SaveSystem();
  // V1.14: status suara mengikuti preferensi tersimpan (default: aktif).
  gameState.soundEnabled = audioSystem.enabled;

  let engine = null;
  let environmentManager = null;
  let player = null;
  let fpControls = null;
  let playerHands = null;
  let handAnim = null;
  let preparationSystem = null;
  let motifSystem = null;
  let finishingSystem = null;
  let productionWorkflow = null;
  let productionSimulation = null;
  let interactionManager = null;
  let elderNpc = null;
  const savedProgress = saveSystem.load() || {};
  let quizCompleted = Boolean(savedProgress.quizCompleted);
  let lastQuizResult = savedProgress.lastQuizResult || null;
  let clothDisplayedInGallery = Boolean(savedProgress.clothDisplayedInGallery);
  let learningCheckpoint = Boolean(savedProgress.learningCheckpoint || savedProgress.quizCompleted);
  let craftingCheckpoint = Boolean(savedProgress.craftingCheckpoint);
  let galleryCheckpoint = Boolean(savedProgress.galleryCheckpoint || savedProgress.clothDisplayedInGallery);
  let tutorialCompleted = Boolean(savedProgress.tutorialCompleted);
  let workshopHintShown = false;
  let studyRoomHintShown = false;

  const uiManager = new UIManager(gameState, {
    hasSavedProgress: () => saveSystem.hasSave(),
    onSoundToggle: (isOn) => {
      audioSystem.setEnabled(isOn);
    },
    onMusicVolume: (v) => audioSystem.setMusicVolume(v),
    getMusicVolume: () => audioSystem.musicVolume,
    onQuizCompleted: (result) => {
      quizCompleted = true;
      learningCheckpoint = true;
      lastQuizResult = result;
      saveSystem.save({ quizCompleted, learningCheckpoint, lastQuizResult });
      uiManager.updateStageProgress({ learning: true });
      environmentManager?.recordQuizCompleted?.(result);
      audioSystem.playStepComplete();
      uiManager.showEnvironmentNotice(
        `Evaluasi selesai (${result.score}/${result.total})! Lanjutkan ke Ruang Produksi Kain Sarita di sebelah kiri, temui Ne' Rante untuk tutorial, lalu buat kain Sarita.`,
        6500
      );
    },
    onNpcDialogAction: (action) => {
      if (action === 'OPEN_STUDY_ROOM') {
        elderNpc?.closeDialog();
        uiManager.openStudyRoomPanel('material');
      } else if (action === 'OPEN_ENDING') {
        elderNpc?.closeDialog();
        openEndingSummary();
      } else if (action === 'start_practice') {
        if (!learningCheckpoint) {
          uiManager.showEnvironmentNotice('Selesaikan pembelajaran dan kuis terlebih dahulu sebelum memulai praktik.');
          return;
        }
        tutorialCompleted = true;
        saveSystem.save({ tutorialCompleted: true });
        uiManager.showEnvironmentNotice(
          'Tutorial selesai! Mulai Stasiun 1: ambil seluruh alat dan bahan dari Meja Bahan dan Meja Peralatan.',
          6000
        );
      } else if (action === 'open_crafting') {
        tutorialCompleted = true;
        saveSystem.save({ tutorialCompleted: true });
        window.setTimeout(() => openCraftingPanelSafe(), 0);
      }
    },
    onModalActivityChange: (isOpen) => {
      if (isOpen) {
        fpControls?.setEnabled(false);
        fpControls?.unlock();
      } else if (
        gameState.currentPhase === 'Exploration' &&
        !uiManager.isPaused &&
        !uiManager.isInspecting
      ) {
        fpControls?.setEnabled(true);
        fpControls?.lock();
      }
    },
    onEnterExploration: () => {
      if (gameState.soundEnabled) audioSystem.startMusic();
      if (player) {
        player.setPosition(0, player.eyeHeight, 11.5);
        player.setYaw(0);
      }
      if (interactionManager) {
        interactionManager.enabled = true;
      }
      fpControls?.setEnabled(true);
      fpControls?.lock();

      const welcome = galleryCheckpoint
        ? 'Progres tersimpan: simulasi sebelumnya telah selesai. Kamu dapat menjelajahi kembali kawasan Tongkonan.'
        : craftingCheckpoint
          ? 'Progres tersimpan: kain sudah pernah dibuat. Lanjutkan dengan membawa kain ke Galeri Rumah Tongkonan.'
          : learningCheckpoint
            ? 'Tahap pembelajaran telah tersimpan. Lanjutkan ke Ruang Produksi dan temui Ne’ Rante.'
            : 'Selamat datang! Mulailah dari Ruang Materi: baca Arsip Budaya, pelajari kelima motif, lalu kerjakan kuis di podium.';
      uiManager.showEnvironmentNotice(welcome, 7000);
    },
    onExitExploration: () => {
      if (interactionManager) interactionManager.enabled = false;
      fpControls?.setEnabled(false);
      fpControls?.unlock();
    },
    onPauseChange: (isPaused) => {
      if (isPaused) {
        fpControls?.setEnabled(false);
      } else if (!uiManager.isInspecting && !uiManager.isModalActivityOpen) {
        fpControls?.setEnabled(true);
      }
    },
    onRequestPointerLock: () => {
      fpControls?.lock();
    },
    onRequestCloseInspect: () => {
      interactionManager?.inspectSystem?.closeInspect();
    },
    onResumeFromModal: () => {
      fpControls?.setEnabled(true);
      fpControls?.lock();
    },
    onEscapeModal: () => {
      if (productionWorkflow?.mode === 'modal') {
        productionWorkflow.close();
        return true;
      }
      return false;
    },
    onResetProgress: () => {
      saveSystem.clear();
      window.location.reload();
    }
  });

  uiManager.updateStageProgress({ learning: learningCheckpoint, crafting: craftingCheckpoint, gallery: galleryCheckpoint });

  function openCraftingPanelSafe() {
    if (!learningCheckpoint) {
      uiManager.showEnvironmentNotice('Selesaikan tahap pembelajaran dan kuis di Rumah Informasi sebelum memasuki produksi kain Sarita.');
      return;
    }
    if (finishingSystem?.hasUnclaimedFinishedCloth?.()) {
      uiManager.showEnvironmentNotice(
        'Kain Sarita sudah selesai. Ambil kain di Meja Persiapan (E) lalu pajang di salah satu display kain Galeri Tongkonan.'
      );
      return;
    }
    if (REQUIRE_TUTORIAL_BEFORE_CRAFTING && !tutorialCompleted) {
      uiManager.showEnvironmentNotice("Temui Ne' Rante di ruang produksi dan dengarkan tutorial dahulu.");
      return;
    }
    productionWorkflow?.open();
  }

  function isInsideBounds(pos, b) {
    if (!b || !pos) return false;
    return (
      pos.x > b.minX &&
      pos.x < b.maxX &&
      pos.z > b.minZ &&
      pos.z < b.maxZ &&
      pos.y - (player?.eyeHeight || 1.56) > (b.floorY ?? 0) - 0.35
    );
  }

  function openEndingSummary() {
    const motifInfo = motifSystem?.getSelectedMotif?.() || { name: "Pa'tedong" };
    const prepSummary = preparationSystem?.progress?.getSummary?.() || { completedSteps: 0, totalSteps: 6 };
    uiManager.endingModal?.show({
      motifName: motifInfo.name,
      quizCompleted,
      quizScore: lastQuizResult?.score,
      quizTotal: lastQuizResult?.total || 10,
      clothDisplayed: clothDisplayedInGallery,
      preparationDone: prepSummary.completedSteps >= prepSummary.totalSteps,
      artworkCanvasDataUrl: finishingSystem?.lastCraftResult?.dataUrl
        || finishingSystem?.galleryItems?.[finishingSystem.galleryItems.length - 1]?.craftResult?.paintDataUrl || null
    });
  }

  try {
    engine = new Engine(container);
    // V1.14: peta lingkungan untuk pantulan logam (wajan, alat besi)
    try {
      const pmrem = new THREE.PMREMGenerator(engine.renderer);
      setMetalEnvironment(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
      pmrem.dispose();
    } catch (error) {
      console.warn('[SARITA] Env map logam gagal dibuat:', error);
    }

    environmentManager = new EnvironmentManager(engine.scene, engine.renderer);
    await environmentManager.init();
    environmentManager.restoreStudyCheckpoint?.(learningCheckpoint);

    const drone = new DroneCamera(engine.camera);
    player = new Player(engine.camera, environmentManager.collisionSystem);
    player.setPosition(0, player.eyeHeight, 11.5);
    player.setYaw(0);

    fpControls = new FirstPersonControls(player, engine.renderer.domElement, {
      onLockChange: (isLocked) => {
        uiManager.onPointerLockChanged(isLocked);
      },
      onInteractPrimary: () => {
        // Satu jalur aksi untuk E: saat simulasi stasiun aktif, E dikirim ke
        // simulasi (raycast crosshair); selain itu ke InteractionManager dunia.
        if (productionSimulation?.active) {
          productionSimulation.interactCenter();
          return;
        }
        interactionManager?.triggerPrimaryInteraction();
      },
      onInteractPrimaryRelease: () => {
        productionSimulation?.setPainting?.(false);
      },
      onPrimaryMouse: (down) => {
        if (productionSimulation?.active) {
          if (down) {
            const hit = productionSimulation.getCenterHit();
            if (hit?.allowed && hit.id === 'kain-sim') productionSimulation.interactCenter();
          } else productionSimulation.setPainting(false);
        }
      },
      onInteractInspect: () => {
        if (productionSimulation?.active) return;
        interactionManager?.triggerInspectInteraction();
      },
      onExitStation: () => {
        if (productionSimulation?.active) {
          productionSimulation.exit('user');
        }
      },
      onToggleHudDetail: () => {
        if (productionSimulation?.active) productionWorkflow?.toggleHudDetail?.();
      },
      onReturnItem: () => {
        if (productionSimulation?.active) {
          productionSimulation.releaseHeld(true);
          return;
        }
        const held = interactionManager?.pickupSystem?.getHeldObject();
        if (held) {
          interactionManager.pickupSystem.returnToOrigin();
          preparationSystem?.onObjectReturnedToOrigin(held);
          uiManager.showEnvironmentNotice(`${held.name} dikembalikan ke tempat semula.`);
        }
      }
    });

    playerHands = new PlayerHands(engine.camera);
    handAnim = new HandAnimationController(playerHands);

    const workshopLayout = environmentManager.workshopLayout;

    preparationSystem = new PreparationSystem(
      engine.scene,
      {
        onNotification: (msg) => {
          uiManager.showEnvironmentNotice(msg);
        },
        onOpenCraftingPanel: () => {
          openCraftingPanelSafe();
        },
        onMaterialCollected: (materialId) => {
          productionWorkflow?.collectMaterial?.(materialId);
        }
      },
      workshopLayout
    );
    // Tunggu pemuatan 19 GLB sebelum permainan aktif agar model sudah siap
    // ketika pemain mulai berinteraksi. Jika ada GLB gagal, fallback tetap ada.
    await preparationSystem.waitForModels();
    // V1.15.2: collider Meja Proses · Bahan & Meja Proses · Alat
    preparationSystem.registerProcessTableColliders?.(environmentManager.collisionSystem);
    console.info('[SARITA GLB] Ringkasan pemuatan aset:', preparationSystem.modelLoadReport);

    // Inventory lama digantikan oleh inventory bertahap pada panel produksi baru.

    motifSystem = new MotifSystem();
    finishingSystem = new FinishingSystem(engine.scene, workshopLayout);
    finishingSystem.setGalleryAnchor(environmentManager.galleryAnchor);

    productionSimulation = new ProductionSimulation({
      scene: engine.scene,
      camera: engine.camera,
      renderer: engine.renderer,
      engine,
      preparationSystem,
      player,
      collisionSystem: environmentManager.collisionSystem,
      workshopBounds: environmentManager.workshopBounds,
      isPaused: () => uiManager.isPaused || gameState.currentPhase !== 'Exploration',
      onNotify: (msg) => {
        uiManager.showEnvironmentNotice(msg, 3200);
      },
      onHeldChange: (held) => {
        uiManager.updateHeldItemHUD(held, '(R: Kembalikan ke meja)');
      },
      onModeChange: (active, reason) => {
        // Mode simulasi = mode First Person biasa: interaksi dunia dimatikan
        // sementara (sim memakai raycast sendiri), panel berubah menjadi HUD
        // non-modal sehingga kontrol pemain (mouse/WASD) tetap aktif.
        if (interactionManager) {
          interactionManager.enabled = !active && gameState.currentPhase === 'Exploration';
        }
        uiManager.updateHeldItemHUD(null);
        if (active) uiManager.setStudyHUDVisible?.(false);
        if (productionWorkflow) {
          productionWorkflow.syncModalState(reason);
          if (active) {
            fpControls?.setEnabled(true);
            fpControls?.lock();
          }
        } else {
          fpControls?.setEnabled(Boolean(active));
        }
      },
      onProgress: (status) => {
        productionWorkflow?.onSimulationProgress?.(status);
      }
    });

    productionWorkflow = new SaritaProductionWorkflow({
      root: document.getElementById('app') || document.body,
      saveSystem,
      simulation: productionSimulation,
      onStateChange: (isOpen) => uiManager.setModalActivityState(isOpen),
      onNotify: (msg) => uiManager.showEnvironmentNotice(msg, 6000),
      onComplete: (craftResult) => {
        motifSystem?.selectMotif?.(craftResult?.motif?.id);
        craftingCheckpoint = true;
        saveSystem.save({
          quizCompleted, learningCheckpoint, craftingCheckpoint, lastQuizResult,
          craftResult, pendingCraftResult: craftResult, craftedMotif: craftResult?.motif?.id || null
        });
        uiManager.updateStageProgress({ learning: true, crafting: true, craftingDetail: null });
        productionWorkflow?.onStepChange?.();
        audioSystem.playStepComplete();
        preparationSystem?.consumeMaterials?.();
        const finishedInteractable = finishingSystem.spawnFinishedClothOnTable?.(craftResult);
        if (finishedInteractable && interactionManager) {
          interactionManager.registerInteractable(finishedInteractable);
        }
        uiManager.showEnvironmentNotice(
          "Kain Sarita selesai dibuat! Ambil kain di Meja Proses Awal (dekat Ne' Rante), lalu bawa ke display kain di Rumah Tongkonan.",
          7500
        );
      }
    });
    preparationSystem.restoreCollectedMaterials?.([...productionWorkflow.collected]);

    interactionManager = new InteractionManager(
      engine.scene,
      engine.camera,
      playerHands,
      uiManager.inspectPanel,
      {
        preparationSystem,
        onPlayPickup: () => {
          audioSystem.playPickup();
          handAnim?.triggerActionPulse();
        },
        onPlayPlace: () => {
          audioSystem.playPlace();
          handAnim?.triggerActionPulse();
        },
        onHeldStatusChange: (heldObj) => {
          uiManager.updateHeldItemHUD(heldObj);
        },
        onInspectStateChange: (isOpen) => {
          if (isOpen) audioSystem.playInspect();
          uiManager.onInspectStateChanged(isOpen);
        },
        onOpenMotifInfo: (motifData, indexNumber) => {
          uiManager.openMotifInfoPanel(motifData, indexNumber);
        },
        onOpenCraftingPanel: () => {
          openCraftingPanelSafe();
        },
        onNotification: (msg) => {
          uiManager.showEnvironmentNotice(msg);
        }
      }
    );

    // Meja Kerja Produksi: titik masuk simulasi Stasiun 2–4 di dunia 3D.
    interactionManager.registerInteractable({
      id: 'station-production-bench',
      name: 'Meja Kerja Produksi',
      interactionType: 'station',
      canPickUp: false,
      canInspect: false,
      interactionDistance: 3.2,
      mesh: productionSimulation.tableTop,
      promptText: () => {
        if (productionWorkflow?.completed) return 'Produksi selesai — ambil kain di Meja Proses Awal';
        if (productionWorkflow?.step === 0) return 'Selesaikan Stasiun 1 dahulu (kumpulkan 19 alat & bahan)';
        return 'Tekan E untuk membuka panel produksi dan melanjutkan stasiun';
      },
      onInteract: () => openCraftingPanelSafe()
    });

    const refreshCraftingDetail = () => {
      if (!productionWorkflow) return;
      const st = productionWorkflow.activeStation + 1;
      const n = productionWorkflow.clothNumber;
      const detail = productionWorkflow.completed
        ? `Kain ke-${n} selesai — bawa ke Tongkonan`
        : `${n > 1 ? `Kain ke-${n} · ` : ''}Stasiun ${Math.min(st, 4)} dari 4 sedang berlangsung`;
      uiManager.updateStageProgress({
        craftingDetail: craftingCheckpoint ? null : detail,
        repeatDetail: craftingCheckpoint ? detail : null,
        galleryCount: finishingSystem?.galleryItems?.length || 0,
        gallerySlots: environmentManager.galleryDisplays?.length || 7
      });
    };
    refreshCraftingDetail();
    productionWorkflow.onStepChange = refreshCraftingDetail;

    // V1.13: pulihkan koleksi galeri (banyak kain) dan kain yang belum dipajang.
    let galleryCloths = Array.isArray(savedProgress.galleryCloths) ? savedProgress.galleryCloths : null;
    let pendingCraftResult = savedProgress.pendingCraftResult ?? null;
    if (!galleryCloths) {
      // migrasi simpanan lama (satu kain)
      galleryCloths = [];
      if (savedProgress.craftResult && galleryCheckpoint) {
        const firstSlot = environmentManager.galleryDisplays?.[0]?.index ?? 1;
        galleryCloths.push({ slotIndex: firstSlot, number: 1, craftResult: savedProgress.craftResult });
      } else if (savedProgress.craftResult && craftingCheckpoint && pendingCraftResult === null && savedProgress.pendingCraftResult === undefined) {
        pendingCraftResult = savedProgress.craftResult;
      }
    }
    finishingSystem.restoreGallery(galleryCloths, (slot) => environmentManager.getGalleryAnchor?.(slot));
    if (pendingCraftResult && productionWorkflow.completed) {
      const restoredCloth = finishingSystem.spawnFinishedClothOnTable?.(pendingCraftResult);
      if (restoredCloth) interactionManager.registerInteractable(restoredCloth);
    } else if (productionWorkflow.completed && galleryCloths.length > 0) {
      // kain terakhir sudah dipajang tetapi meja belum direset (simpanan lama)
      productionWorkflow.resetForNewCloth();
      preparationSystem.replenishMaterials?.();
    }
    saveSystem.save({ galleryCloths: finishingSystem.getGallerySaveData(), pendingCraftResult: pendingCraftResult || null });
    refreshCraftingDetail();

    if (environmentManager.occluderMeshes) {
      interactionManager.setOccluderMeshes(environmentManager.occluderMeshes);
    }

    // Daftarkan interaksi Ruang Materi & Kuis (termasuk callback membuka Panel 5 Motif)
    if (typeof environmentManager.registerStudyRoomInteractables === 'function') {
      environmentManager.registerStudyRoomInteractables(interactionManager, {
        onInspectMotif: (motifData, indexNumber) => {
          audioSystem.playInspect();
          uiManager.openMotifInfoPanel(motifData, indexNumber);
        },
        onOpenMaterial: () => {
          audioSystem.playInspect();
          uiManager.openSaritaHistoryBook();
        },
        onOpenQuiz: () => {
          uiManager.openStudyRoomPanel('quiz');
        },
        onStudyProgressChange: (progressInfo) => {
          uiManager.updateStudyProgressHUD?.(progressInfo);
          if (progressInfo?.justCompletedAllMotifs) {
            audioSystem.playStepComplete();
            uiManager.showEnvironmentNotice(
              'Seluruh 5 motif Sarita telah dipelajari! Lanjutkan membaca Bingkai Sejarah Toraja di dinding belakang.',
              6000
            );
          } else if (progressInfo?.justCompletedHistory) {
            audioSystem.playStepComplete();
            uiManager.showEnvironmentNotice(
              'Materi sejarah selesai dibaca! Sekarang dekati Podium Evaluasi Kuis dan tekan E untuk mulai kuis.',
              6000
            );
          }
        },
        onNotification: (msg) => {
          uiManager.showEnvironmentNotice(msg, 4500);
        }
      });
    }

    if (typeof environmentManager.registerGalleryInteractables === 'function') {
      environmentManager.registerGalleryInteractables(interactionManager, {
        onInfoPanel: () => {
          uiManager.showEnvironmentNotice(
            'Galeri Sarita: pajang Kain Sarita hasil produksimu di salah satu dari tujuh display kain di dalam aula Tongkonan.',
            6000
          );
        },
        getSlotInfo: (slotIndex) => {
          const item = finishingSystem.getGalleryItem(slotIndex);
          if (!item) return null;
          const total = environmentManager.galleryDisplays?.length || 7;
          return {
            number: item.number,
            motifName: item.craftResult?.motif?.name || 'Sarita',
            allFull: finishingSystem.galleryItems.length >= total
          };
        },
        onDisplayFinishedCloth: (heldObj, displayAnchor, slotIndex) => {
          const holding = heldObj && heldObj.id === 'obj-finished-sarita-cloth';
          const existing = finishingSystem.getGalleryItem(slotIndex);
          if (!holding) {
            if (existing) {
              uiManager.showEnvironmentNotice(
                `Display ${slotIndex}: Kain Sarita ke-${existing.number} bermotif ${existing.craftResult?.motif?.name || ''} (selesai ${existing.craftResult?.completedAt || ''}).`
              );
            } else {
              uiManager.showEnvironmentNotice(
                'Display ini masih kosong. Buat kain Sarita di Rumah Produksi, lalu bawa ke sini untuk dipajang.'
              );
            }
            return;
          }
          const total = environmentManager.galleryDisplays?.length || 7;
          if (existing && finishingSystem.galleryItems.length < total) {
            uiManager.showEnvironmentNotice(`Display ${slotIndex} sudah berisi kain ke-${existing.number}. Pajang kain baru di display yang masih kosong.`);
            return;
          }
          const isFirst = finishingSystem.galleryItems.length === 0;
          interactionManager.pickupSystem.clearHeldObject();
          interactionManager.unregisterInteractable?.('obj-finished-sarita-cloth');
          const number = productionWorkflow.clothNumber;
          finishingSystem.displayClothInGallery?.(displayAnchor, slotIndex, number);
          const displayedResult = finishingSystem.lastCraftResult;
          clothDisplayedInGallery = true;
          galleryCheckpoint = true;
          audioSystem.playStepComplete();

          // a. simpan koleksi galeri (kain lama tetap di tempatnya)
          // b. reset meja produksi agar siap membuat kain berikutnya
          finishingSystem.resetForNextCloth();
          productionWorkflow.resetForNewCloth();
          preparationSystem?.replenishMaterials?.();
          saveSystem.save({
            quizCompleted, learningCheckpoint, craftingCheckpoint, galleryCheckpoint,
            lastQuizResult, clothDisplayedInGallery,
            craftResult: displayedResult || savedProgress.craftResult || null,
            pendingCraftResult: null,
            galleryCloths: finishingSystem.getGallerySaveData(),
            motif: motifSystem?.getSelectedMotif?.()?.id || 'pa-tedong'
          });
          uiManager.updateStageProgress({ learning: true, crafting: true, gallery: true });
          refreshCraftingDetail();
          if (isFirst) {
            uiManager.showEnvironmentNotice(
              'Kain Sarita berhasil dipajang di Galeri Rumah Tongkonan! Meja produksi sudah siap bila ingin membuat kain berikutnya.',
              5000
            );
            window.setTimeout(() => openEndingSummary(), 1200);
          } else {
            uiManager.showEnvironmentNotice(
              `Kain ke-${number} dipajang di Display ${slotIndex}. Koleksi galeri: ${finishingSystem.galleryItems.length}/${total}. Meja produksi siap untuk kain berikutnya.`,
              6500
            );
          }
        }
      });
    }

    elderNpc = await TorajaElderNPC.create(
      engine.scene,
      uiManager.npcDialogPanel,
      environmentManager.collisionSystem,
      { loader: environmentManager.modelLoader, spawn: environmentManager.npcSpawn }
    );
    const npcInteractable = elderNpc.getInteractableDefinition?.({
      getContext: () => ({
        quizCompleted,
        clothDisplayedInGallery,
        preparationCompleted: Boolean(preparationSystem?.progress?.getSummary?.().isCompleted),
        finishingCompleted: Boolean(finishingSystem?.isFinished),
        tutorialCompleted,
        galleryCount: finishingSystem?.galleryItems?.length || 0,
        clothNumber: productionWorkflow?.clothNumber || 1,
        productionStep: productionWorkflow?.completed ? 6 : productionWorkflow?.step ?? 0
      })
    });
    if (npcInteractable) {
      interactionManager.registerInteractable(npcInteractable);
    }

    engine.onUpdate((delta, elapsed) => {
      if (
        gameState.currentPhase === 'Exploration' &&
        !uiManager.isPaused &&
        !uiManager.isInspecting &&
        !uiManager.isModalActivityOpen
      ) {
        fpControls.update(delta);
        player.update(delta);
        handAnim.update(delta, elapsed, player.isMoving);
        audioSystem.updateFootsteps(delta, player.isMoving, player.isSprinting);
      }

      elderNpc?.update?.(delta, elapsed, player.position);
      environmentManager.nature?.update?.(delta, elapsed);
      // V1.14: ±1000 mesh kecil alat simulasi hanya dirender bila kamera dekat ruang produksi
      if (productionSimulation?.group) {
        const cp = engine.camera.position;
        const near = Math.hypot(cp.x + 16.3, cp.z - 3.7) < 32;
        productionSimulation.group.visible = near || Boolean(productionSimulation.active);
      }

      // V1.14: kamera drone di menu utama; volume musik mengikuti kondisi permainan
      if (gameState.currentPhase !== 'Exploration') {
        drone.update(delta);
        uiManager.updateCompass?.(drone.heading);
        if (playerHands?.root && playerHands.root.visible) {
          playerHands.root.visible = false;
          drone.hidHands = true;
        }
        audioSystem.setDuck(0.85);
      } else {
        drone.reset();
        if (drone.hidHands && playerHands?.root) {
          playerHands.root.visible = true;
          drone.hidHands = false;
        }
        const reading = uiManager.quizPanel?.isOpen || uiManager.saritaHistoryBook?.isOpen || uiManager.motifInfoPanel?.isOpen;
        audioSystem.setDuck(uiManager.isPaused ? 0.35 : reading ? 0.4 : productionSimulation?.active ? 0.7 : 1);
      }

      if (gameState.currentPhase === 'Exploration') {
        const inStudyRoom = isInsideBounds(player.position, environmentManager.infoHouseBounds);
        uiManager.setStudyHUDVisible?.(inStudyRoom);

        if (inStudyRoom && !studyRoomHintShown) {
          studyRoomHintShown = true;
          uiManager.showEnvironmentNotice(
            'Ruang Materi & Kuis: (1) Periksa 5 kotak kaca motif (Tekan E), (2) Baca Bingkai Sejarah Toraja, lalu (3) Kerjakan Kuis di Podium.',
            7500
          );
        }

        if (!workshopHintShown && isInsideBounds(player.position, environmentManager.workshopBounds)) {
          workshopHintShown = true;
          if (!tutorialCompleted) {
            uiManager.showEnvironmentNotice(
              "Ne' Rante menunggu di dekat papan tutorial. Bidik beliau dan tekan E untuk panduan membuat kain Sarita.",
              6500
            );
          }
        }
      }

      productionWorkflow?.tickHud?.(delta);
      const scanResult = interactionManager.update(delta);
      if (productionSimulation?.active) {
        uiManager.updateSimulationHUD(productionSimulation.getHudInfo());
      } else {
        uiManager.updateTargetHUD(scanResult);
      }
    });

    // Hook diagnostik untuk pengujian otomatis (tidak mengubah perilaku game).
    window.__SARITA__ = {
      engine, player, fpControls, gameState, uiManager, environmentManager,
      preparationSystem, productionSimulation, productionWorkflow, interactionManager, elderNpc, finishingSystem, audioSystem
    };

    drone.update(0);
    engine.start();
    uiManager.hideLoading();
    audioSystem.startMusic(); // berjalan jika browser mengizinkan; selain itu menunggu interaksi pertama
  } catch (error) {
    console.error('[SARITA SIMULATOR] Gagal memuat simulasi:', error);
    uiManager.showError(error?.message || 'Terjadi kesalahan saat memuat simulasi 3D.');
  }
}

bootstrap();