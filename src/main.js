import './style.css';
import { Engine } from './core/Engine.js';
import { GameStateManager } from './core/GameStateManager.js';
import { EnvironmentManager } from './environment/environmentManager.js';
import { Player } from './player/player.js';
import { FirstPersonControls } from './player/controls.js';
import { PlayerHands } from './player/hands.js';
import { HandAnimationController } from './player/handAnimation.js';
import { PreparationSystem } from './crafting/preparation.js';
import { MotifSystem } from './crafting/motifSystem.js';
import { ColoringSystem } from './crafting/coloringSystem.js';
import { FinishingSystem } from './crafting/finishingSystem.js';
import { MotifColorPanelUI } from './ui/motifColorPanel.js';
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

  let engine = null;
  let environmentManager = null;
  let player = null;
  let fpControls = null;
  let playerHands = null;
  let handAnim = null;
  let preparationSystem = null;
  let motifSystem = null;
  let coloringSystem = null;
  let finishingSystem = null;
  let motifColorPanel = null;
  let interactionManager = null;
  let elderNpc = null;
  const savedProgress = saveSystem.load() || {};
  let quizCompleted = Boolean(savedProgress.quizCompleted);
  let lastQuizResult = savedProgress.lastQuizResult || null;
  let clothDisplayedInGallery = Boolean(savedProgress.clothDisplayedInGallery);
  let learningCheckpoint = Boolean(savedProgress.learningCheckpoint || savedProgress.quizCompleted);
  let craftingCheckpoint = Boolean(savedProgress.craftingCheckpoint);
  let galleryCheckpoint = Boolean(savedProgress.galleryCheckpoint || savedProgress.clothDisplayedInGallery);
  let tutorialCompleted = false;
  let workshopHintShown = false;
  let studyRoomHintShown = false;

  const uiManager = new UIManager(gameState, {
    hasSavedProgress: () => saveSystem.hasSave(),
    onSoundToggle: (isOn) => {
      audioSystem.setEnabled(isOn);
    },
    onQuizCompleted: (result) => {
      quizCompleted = true;
      learningCheckpoint = true;
      lastQuizResult = result;
      saveSystem.save({ quizCompleted, learningCheckpoint, lastQuizResult });
      uiManager.updateStageProgress({ learning: true });
      environmentManager?.recordQuizCompleted?.(result);
      audioSystem.playStepComplete();
      uiManager.showEnvironmentNotice(
        `Evaluasi selesai (${result.score}/${result.total})! Lanjutkan ke Ruang Proses Menenun di sebelah kiri, temui Ne' Rante untuk tutorial, lalu buat kain Sarita.`,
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
        uiManager.showEnvironmentNotice(
          'Tutorial selesai! Ambil bahan di Meja Penyimpanan (kiri) lalu susun di Meja Persiapan (kanan).',
          6000
        );
      } else if (action === 'open_crafting') {
        tutorialCompleted = true;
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
      audioSystem.setEnabled(Boolean(gameState.soundEnabled));
      if (player) {
        player.setPosition(0, 1.65, 11.5);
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
    onResetProgress: () => {
      saveSystem.clear();
      window.location.reload();
    }
  });

  uiManager.updateStageProgress({ learning: learningCheckpoint, crafting: craftingCheckpoint, gallery: galleryCheckpoint });

  function openCraftingPanelSafe() {
    if (!learningCheckpoint) {
      uiManager.showEnvironmentNotice('Selesaikan tahap pembelajaran dan kuis di Rumah Informasi sebelum membuat kain Sarita.');
      return;
    }
    if (clothDisplayedInGallery) {
      uiManager.showEnvironmentNotice('Kain Sarita sudah dipajang di Galeri Rumah Tongkonan.');
      return;
    }
    if (finishingSystem?.hasUnclaimedFinishedCloth?.()) {
      uiManager.showEnvironmentNotice(
        'Kain Sarita sudah selesai. Ambil kain di Meja Persiapan (E) lalu pajang di salah satu display kain Galeri Tongkonan.'
      );
      return;
    }
    if (REQUIRE_TUTORIAL_BEFORE_CRAFTING && !tutorialCompleted) {
      uiManager.showEnvironmentNotice("Temui Ne' Rante di ruang tenun dan dengarkan tutorial dahulu.");
      return;
    }
    motifColorPanel?.open();
  }

  function isInsideBounds(pos, b) {
    if (!b || !pos) return false;
    return (
      pos.x > b.minX &&
      pos.x < b.maxX &&
      pos.z > b.minZ &&
      pos.z < b.maxZ &&
      pos.y - 1.65 > (b.floorY ?? 0) - 0.35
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
      artworkCanvasDataUrl: finishingSystem?.lastCraftResult?.dataUrl || null
    });
  }

  try {
    engine = new Engine(container);

    environmentManager = new EnvironmentManager(engine.scene, engine.renderer);
    await environmentManager.init();
    environmentManager.restoreStudyCheckpoint?.(learningCheckpoint);

    player = new Player(engine.camera, environmentManager.collisionSystem);
    player.setPosition(0, 1.65, 11.5);
    player.setYaw(0);

    fpControls = new FirstPersonControls(player, engine.renderer.domElement, {
      onLockChange: (isLocked) => {
        uiManager.onPointerLockChanged(isLocked);
      },
      onInteractPrimary: () => {
        interactionManager?.triggerPrimaryInteraction();
      },
      onInteractInspect: () => {
        interactionManager?.triggerInspectInteraction();
      },
      onReturnItem: () => {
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
        }
      },
      workshopLayout
    );
    uiManager.bindPreparationSystem(preparationSystem);

    motifSystem = new MotifSystem();
    coloringSystem = new ColoringSystem();
    finishingSystem = new FinishingSystem(engine.scene, workshopLayout);
    finishingSystem.setGalleryAnchor(environmentManager.galleryAnchor);

    motifColorPanel = new MotifColorPanelUI(
      document.getElementById('app') || document.body,
      motifSystem,
      coloringSystem,
      finishingSystem,
      {
        onStateChange: (isOpen) => {
          uiManager.setModalActivityState(isOpen);
        },
        onBrushStroke: () => {
          audioSystem.playBrushStroke();
        },
        onCraftCompleted: (craftResult) => {
          craftingCheckpoint = true;
          saveSystem.save({ quizCompleted, learningCheckpoint, craftingCheckpoint, lastQuizResult, craftResult, craftedMotif: craftResult?.motif?.id || null });
          uiManager.updateStageProgress({ learning: learningCheckpoint, crafting: true });
          audioSystem.playStepComplete();
          preparationSystem?.consumeMaterials?.();
          const finishedInteractable = finishingSystem.spawnFinishedClothOnTable?.(craftResult);
          if (finishedInteractable && interactionManager) {
            interactionManager.registerInteractable(finishedInteractable);
          }
          uiManager.showEnvironmentNotice(
            'Kain Sarita selesai dibuat! Bidik kain di Meja Persiapan lalu tekan E untuk mengambilnya, kemudian bawa ke Galeri di dalam Rumah Tongkonan (ujung jalan utama, naik tangga).',
            7500
          );
        }
      }
    );
    motifColorPanel.hide();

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

    if (savedProgress.craftResult && craftingCheckpoint) {
      if (galleryCheckpoint) {
        finishingSystem.completeFinishing(savedProgress.craftResult);
        finishingSystem.displayClothInGallery?.();
      } else {
        const restoredCloth = finishingSystem.spawnFinishedClothOnTable?.(savedProgress.craftResult);
        if (restoredCloth) interactionManager.registerInteractable(restoredCloth);
      }
    }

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
            'Galeri Sarita: pajang Kain Sarita hasil tenunmu di salah satu dari tujuh display kain di dalam aula Tongkonan.',
            6000
          );
        },
        onDisplayFinishedCloth: (heldObj, displayAnchor) => {
          if (!heldObj || heldObj.id !== 'obj-finished-sarita-cloth') {
            if (clothDisplayedInGallery) {
              openEndingSummary();
            } else {
              uiManager.showEnvironmentNotice(
                'Bawa kain Sarita yang telah selesai dibuat dari Rumah Produksi untuk dipajang di display ini.'
              );
            }
            return;
          }
          interactionManager.pickupSystem.clearHeldObject();
          interactionManager.unregisterInteractable?.('obj-finished-sarita-cloth');
          finishingSystem.displayClothInGallery?.(displayAnchor);
          clothDisplayedInGallery = true;
          galleryCheckpoint = true;
          audioSystem.playStepComplete();
          saveSystem.save({
            quizCompleted, learningCheckpoint, craftingCheckpoint, galleryCheckpoint,
            lastQuizResult, clothDisplayedInGallery, craftResult: finishingSystem?.lastCraftResult || savedProgress.craftResult || null,
            motif: motifSystem?.getSelectedMotif?.()?.id || 'pa-tedong'
          });
          uiManager.updateStageProgress({ learning: true, crafting: true, gallery: true });
          uiManager.showEnvironmentNotice(
            'Kain Sarita berhasil dipajang di Galeri Rumah Tongkonan! Menampilkan ringkasan pencapaian simulasi...',
            5000
          );
          window.setTimeout(() => {
            openEndingSummary();
          }, 1200);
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
        finishingCompleted: Boolean(finishingSystem?.isFinished)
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

      const scanResult = interactionManager.update(delta);
      uiManager.updateTargetHUD(scanResult);
    });

    engine.start();
    uiManager.hideLoading();
  } catch (error) {
    console.error('[SARITA SIMULATOR] Gagal memuat simulasi:', error);
    uiManager.showError(error?.message || 'Terjadi kesalahan saat memuat simulasi 3D.');
  }
}

bootstrap();