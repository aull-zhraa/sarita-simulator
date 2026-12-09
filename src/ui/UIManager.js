import {
  INTRODUCTION_CONTENT,
  SARITA_MOTIFS,
  HOW_TO_PLAY_CONTROLS,
  ABOUT_INFO
} from '../config/motifData.js';
import { CrosshairUI } from './crosshair.js';
import { InteractionPromptUI } from './interactionPrompt.js';
import { InspectPanelUI } from './inspectPanel.js';
import { PauseMenuUI } from './pauseMenu.js';
import { InventoryPanelUI } from './inventoryPanel.js';
import { PreparationPanelUI } from './preparationPanel.js';
import { QuizPanelUI } from './quizPanel.js';
import { NPCDialogPanelUI } from './npcDialogPanel.js';
import { EndingModalUI } from './endingModal.js';
import { MotifInfoPanelUI } from './motifInfoPanel.js';
import { SaritaHistoryBookUI } from './saritaHistoryBook.js';

export class UIManager {
  constructor(gameState, callbacks = {}) {
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.audioCtx = null;
    this.ambientInterval = null;
    this.isPaused = false;
    this.isInspecting = false;
    this.isModalActivityOpen = false;
    this._motifOpenedAt = 0;
    this.inStudyRoom = false;

    this.studyProgressState = {
      inspectedCount: 0, totalMotifs: 5, hasReadWallHistory: false,
      hasCompletedQuiz: false, quizScore: null, quizTotal: 10
    };
    this.stageProgress = { learning: false, crafting: false, gallery: false };

    this.cacheElements();
    this.initFirstPersonUI();
    this.renderIntroductionContent();
    this.bindEvents();
    this.gameState.subscribe?.(() => this.syncStateUI());
  }

  cacheElements() {
    this.loadingScreen = document.getElementById('loading-screen');
    this.errorScreen = document.getElementById('error-screen');
    this.errorMessage = document.getElementById('error-message');

    this.mainMenu = document.getElementById('main-menu');
    this.introScreen = document.getElementById('introduction-screen');
    this.introContent = document.getElementById('intro-content');

    this.infoModal = document.getElementById('info-modal');
    this.infoModalTitle = document.getElementById('info-modal-title');
    this.infoModalBody = document.getElementById('info-modal-body');

    this.btnSoundToggle = document.getElementById('btn-sound-toggle');
  }

  initFirstPersonUI() {
    const appRoot = document.getElementById('app') || document.body;
    this.crosshair = new CrosshairUI(appRoot);
    this.interactionPrompt = new InteractionPromptUI(appRoot);
    this.inspectPanel = new InspectPanelUI(appRoot);
    this.inventoryPanel = new InventoryPanelUI(appRoot);
    this.preparationPanel = new PreparationPanelUI(appRoot);

    this.createStudyProgressHUD(appRoot);
    this.createTopHUD(appRoot);

    this.motifInfoPanel = new MotifInfoPanelUI(appRoot, {
      onStateChange: (isOpen) => {
        this.setModalActivityState(isOpen);
        if (!isOpen && this.gameState.currentPhase === 'Exploration' && !this.isPaused) {
          this.callbacks.onRequestPointerLock?.();
        }
      }
    });
    this.motifInfoPanel.close();

    this.quizPanel = new QuizPanelUI(appRoot, {
      onStateChange: (isOpen) => {
        this.setModalActivityState(isOpen);
        if (!isOpen && this.gameState.currentPhase === 'Exploration' && !this.isPaused) {
          this.callbacks.onRequestPointerLock?.();
        }
      },
      onQuizCompleted: (quizResult) => {
        this.callbacks.onQuizCompleted?.(quizResult);
      }
    });
    this.quizPanel.hide();

    this.npcDialogPanel = new NPCDialogPanelUI(appRoot, {
      onStateChange: (isOpen) => {
        this.setModalActivityState(isOpen);
      },
      onDialogAction: (action) => {
        this.callbacks.onNpcDialogAction?.(action);
      }
    });
    this.npcDialogPanel.close();

    this.endingModal = new EndingModalUI(appRoot, {
      onStateChange: (isOpen) => {
        this.setModalActivityState(isOpen);
      },
      onContinueExplore: () => {
        this.callbacks.onResumeFromModal?.();
      },
      onStartNewGame: () => {
        this.callbacks.onResetProgress?.();
      }
    });
    this.endingModal.hide();

    this.pauseMenu = new PauseMenuUI(appRoot, {
      onResume: () => {
        this.playClickTone();
        this.resumeFromPause();
      },
      onHowToPlay: () => {
        this.playClickTone();
        this.openHowToPlayModal();
      },
      onMusicVolume: (v, el) => {
        this.callbacks.onMusicVolume?.(v);
        if (el) this.syncVolumeSliders(el);
      },
      getMusicVolume: () => this.callbacks.getMusicVolume?.(),
      onMainMenu: () => {
        this.playClickTone();
        this.isPaused = false;
        this.isInspecting = false;
        this.isModalActivityOpen = false;
        this.pauseMenu.hide();
        this.returnToMainMenuPhase();
        this.callbacks.onExitExploration?.();
        this.updateTopHUD();
      }
    });

    const menuActions = document.querySelector('.menu-actions');
    if (menuActions && !document.getElementById('btn-reset-save')) {
      this.btnResetSave = document.createElement('button');
      this.btnResetSave.id = 'btn-reset-save';
      this.btnResetSave.className = 'menu-btn danger';
      this.btnResetSave.innerHTML = '<span class="mi">↻</span><span class="ml">Reset Progres</span>';
      this.btnResetSave.addEventListener('click', () => {
        if (window.confirm('Hapus seluruh progres dan karya kain yang tersimpan?')) {
          this.callbacks.onResetProgress?.();
        }
      });
      const vol = menuActions.querySelector('.menu-volume');
      menuActions.insertBefore(this.btnResetSave, vol ? vol.nextSibling : null);
    }
    this.saritaHistoryBook = new SaritaHistoryBookUI(appRoot, {
    onStateChange: (isOpen) => {
    this.setModalActivityState(isOpen);

    if (
      !isOpen &&
      this.gameState.currentPhase === 'Exploration' &&
      !this.isPaused
    ) {
      this.callbacks.onRequestPointerLock?.();
      }
    }
  });
}
  openSaritaHistoryBook() {
  this.playClickTone();
  this.saritaHistoryBook?.open();
}
  /**
   * V1.14 — HUD eksplorasi: identitas game (kiri atas), tombol suara & jeda
   * (kanan atas) dan petunjuk kontrol keyboard (bawah tengah).
   */
  createTopHUD(appRoot) {
    this.topHud = document.createElement('div');
    this.topHud.id = 'sarita-top-hud';
    this.topHud.className = 'hidden';
    this.topHud.innerHTML = `
      <div class="th-brand"><span class="th-sun">✺</span> SARITA SIMULATOR</div>
      <div class="th-actions">
        <button type="button" class="th-btn" id="th-sound" title="Suara (M)">🔊</button>
        <button type="button" class="th-btn" id="th-pause" title="Jeda (Esc)">❚❚</button>
      </div>`;
    this.keyHints = document.createElement('div');
    this.keyHints.id = 'sarita-key-hints';
    this.keyHints.className = 'hidden';
    this.keyHints.innerHTML = `
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Gerak</span>
      <span><kbd>E</kbd> Interaksi</span>
      <span><kbd>F</kbd> Periksa</span>
      <span><kbd>Tab</kbd> Ensiklopedia</span>
      <span><kbd>M</kbd> Suara</span>
      <span><kbd>Esc</kbd> Jeda</span>`;
    appRoot.appendChild(this.topHud);
    appRoot.appendChild(this.keyHints);
    this.topHud.querySelector('#th-sound').addEventListener('click', () => this.toggleSoundFromHUD());
    this.topHud.querySelector('#th-pause').addEventListener('click', () => {
      if (!this.isPaused) {
        this.isPaused = true;
        this.studyHudBox?.classList.add('hidden');
        this.pauseMenu.show();
        this.callbacks.onPauseChange?.(true);
        this.updateTopHUD();
      }
    });
    this.encyclopediaIndex = 0;
  }

  toggleSoundFromHUD() {
    this.btnSoundToggle?.click();
    this.updateTopHUD();
  }

  updateTopHUD() {
    if (!this.topHud) return;
    const show = this.gameState.currentPhase === 'Exploration' && !this.isModalActivityOpen && !this.isInspecting;
    this.topHud.classList.toggle('hidden', !show);
    this.keyHints.classList.toggle('hidden', !show || this.isPaused);
    const snd = this.topHud.querySelector('#th-sound');
    if (snd) snd.textContent = this.gameState.soundEnabled ? '🔊' : '🔇';
  }

  /** Kompas menu utama mengikuti arah kamera drone. */
  updateCompass(headingDeg) {
    if (!this._compassRose) this._compassRose = document.getElementById('menu-compass-rose');
    if (this._compassRose) this._compassRose.setAttribute('transform', `rotate(${-headingDeg} 60 60)`);
  }

  syncVolumeSliders(source) {
    document.querySelectorAll('input.sarita-music-volume, #menu-music-volume').forEach((el) => {
      if (el !== source) el.value = source.value;
    });
    document.querySelectorAll('.sarita-music-volume-value, #menu-music-volume-value').forEach((el) => {
      el.textContent = `${source.value}%`;
    });
  }

  /** Ensiklopedia motif (tombol Tab): menjelajah kelima motif tanpa mengubah progres belajar. */
  openEncyclopedia(step = 0) {
    const list = SARITA_MOTIFS || [];
    if (!list.length) return;
    this.encyclopediaIndex = (this.encyclopediaIndex + step + list.length) % list.length;
    this.motifInfoPanel?.open(list[this.encyclopediaIndex], null, {
      encyclopedia: true,
      position: this.encyclopediaIndex + 1,
      total: list.length,
      onPrev: () => this.openEncyclopedia(-1),
      onNext: () => this.openEncyclopedia(1)
    });
  }

  createStudyProgressHUD(appRoot) {
    this.studyHudBox = document.createElement('aside');
    this.studyHudBox.id = 'sarita-study-hud';
    this.studyHudBox.className = 'wood-card hidden';
    Object.assign(this.studyHudBox.style, {
      position: 'fixed',
      bottom: '20px',
      left: '20px',
      width: '330px',
      padding: '13px 15px',
      zIndex: '21',
      pointerEvents: 'none'
    });
    appRoot.appendChild(this.studyHudBox);
    this.renderStudyProgressHUD();
  }

  setStudyHUDVisible(visible) {
    this.inStudyRoom = Boolean(visible);
    if (!this.studyHudBox) return;
    const shouldShow =
      this.gameState.currentPhase === 'Exploration' &&
      !this.isPaused &&
      !this.isInspecting &&
      !this.isModalActivityOpen;
    this.studyHudBox.classList.toggle('hidden', !shouldShow);
  }

  updateStudyProgressHUD(info) {
    if (!info) return;
    this.studyProgressState = { ...this.studyProgressState, ...info };
    this.renderStudyProgressHUD();
  }

  updateStageProgress(progress = {}) {
    this.stageProgress = { ...this.stageProgress, ...progress };
    this.renderStudyProgressHUD();
  }

  renderStudyProgressHUD() {
    if (!this.studyHudBox) return;
    const stages = [
      ['learning', '1. Pelajari budaya & selesaikan kuis'],
      ['crafting', '2. Buat kain Sarita'],
      ['gallery', '3. Pajang kain di Rumah Tongkonan']
    ];
    const activeIndex = this.stageProgress.learning ? (this.stageProgress.crafting ? (this.stageProgress.gallery ? 3 : 2) : 1) : 0;
    this.studyHudBox.innerHTML = `
      <div style="font-size:.72rem;font-weight:800;letter-spacing:.6px;color:#d4a359;text-transform:uppercase;margin-bottom:9px;">PROGRES PERMAINAN</div>
      ${stages.map(([key, label], index) => {
        const done = Boolean(this.stageProgress[key]);
        const active = !done && index === activeIndex;
        const status = done ? 'Selesai' : active ? (key === 'crafting' && this.stageProgress.craftingDetail ? this.stageProgress.craftingDetail : 'Sedang berlangsung') : 'Belum dimulai';
        return `<div style="display:flex;gap:8px;align-items:center;margin:7px 0;">
          <span style="font-weight:900;color:${done ? '#8bd49b' : active ? '#ffd166' : '#a99a87'};">${done ? '✓' : active ? '◉' : '○'}</span>
          <div><div style="font-size:.79rem;font-weight:700;color:${done ? '#c8e6c9' : active ? '#ffe6b8' : '#cbbba6'};">${label}</div>
          <div style="font-size:.68rem;color:#cbbba6;">${status}</div></div>
        </div>`;
      }).join('')}
      ${this.stageProgress.learning ? '' : `<div style="font-size:.7rem;color:#cbbba6;margin-top:8px;">Mulai dari Arsip Budaya, pelajari lima motif, lalu kerjakan kuis.</div>`}
      ${this.stageProgress.galleryCount ? `<div style="font-size:.72rem;color:#e4c17c;margin-top:8px;border-top:1px solid rgba(212,163,89,.3);padding-top:6px;">Koleksi galeri: ${this.stageProgress.galleryCount}/${this.stageProgress.gallerySlots || 7} kain dipajang</div>` : ''}
      ${this.stageProgress.repeatDetail ? `<div style="font-size:.68rem;color:#cbbba6;margin-top:3px;">${this.stageProgress.repeatDetail}</div>` : ''}
    `;
  }

  openStudyRoomPanel() {
    this.quizPanel?.startQuizFlow();
  }

  openMotifInfoPanel(motifData, indexNumber = null) {
    this._motifOpenedAt = performance.now();
    this.playClickTone();
    this.motifInfoPanel?.open(motifData, indexNumber);
  }

  openIntroductionScreen() {
    if (typeof this.gameState.startIntroduction === 'function') {
      this.gameState.startIntroduction();
    } else if (typeof this.gameState.setPhase === 'function') {
      this.gameState.setPhase('Introduction');
    } else {
      this.gameState.currentPhase = 'Introduction';
    }
    this.mainMenu?.classList.add('hidden');
    this.introScreen?.classList.remove('hidden');
    this.syncStateUI();
  }

  enterExplorationPhase() {
    if (typeof this.gameState.completeIntroduction === 'function') {
      this.gameState.completeIntroduction();
    } else if (typeof this.gameState.setPhase === 'function') {
      this.gameState.setPhase('Exploration');
    } else {
      this.gameState.currentPhase = 'Exploration';
    }
    this.mainMenu?.classList.add('hidden');
    this.introScreen?.classList.add('hidden');
    this.quizPanel?.hide();
    this.motifInfoPanel?.close();
    this.syncStateUI();
    this.callbacks.onEnterExploration?.();
  }

  returnToMainMenuPhase() {
    if (typeof this.gameState.returnToMainMenu === 'function') {
      this.gameState.returnToMainMenu();
    } else if (typeof this.gameState.setPhase === 'function') {
      this.gameState.setPhase('Main Menu');
    } else {
      this.gameState.currentPhase = 'Main Menu';
    }
    this.syncStateUI();
  }

  setModalActivityState(isOpen) {
    this.isModalActivityOpen = Boolean(isOpen);
    queueMicrotask(() => this.updateTopHUD());
    if (this.isModalActivityOpen) {
      this.crosshair.hide();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.studyHudBox?.classList.add('hidden');
      this.interactionPrompt.setPrompt('', '');
      this.callbacks.onModalActivityChange?.(true);
    } else if (this.gameState.currentPhase === 'Exploration' && !this.isPaused && !this.isInspecting) {
      this.crosshair.show();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.setStudyHUDVisible(this.inStudyRoom);
      this.callbacks.onModalActivityChange?.(false);
    }
  }

  bindPreparationSystem(preparationSystem) {
    if (!preparationSystem) return;
    preparationSystem.inventory.subscribe((items) => this.inventoryPanel.render(items));
    preparationSystem.progress.subscribe((summary) => this.preparationPanel.render(summary));
    this.inventoryPanel.render(preparationSystem.inventory.getAllItems());
    this.preparationPanel.render(preparationSystem.progress.getSummary());
  }

  bindEvents() {
    document.getElementById('btn-reload')?.addEventListener('click', () => window.location.reload());

    document.getElementById('btn-start-game')?.addEventListener('click', () => {
      this.playClickTone();
      // V1.14: transisi halus (fade) dari panorama drone ke sudut pandang pemain
      const fade = document.getElementById('scene-fade');
      if (!fade) return this.enterExplorationPhase();
      fade.classList.add('on');
      window.setTimeout(() => {
        this.enterExplorationPhase();
        window.setTimeout(() => fade.classList.remove('on'), 120);
      }, 420);
    });

    const vol = document.getElementById('menu-music-volume');
    const volOut = document.getElementById('menu-music-volume-value');
    if (vol) {
      const init = Math.round((this.callbacks.getMusicVolume?.() ?? 0.55) * 100);
      vol.value = String(init);
      if (volOut) volOut.textContent = `${init}%`;
      vol.addEventListener('input', () => {
        const v = Number(vol.value) / 100;
        if (volOut) volOut.textContent = `${vol.value}%`;
        this.callbacks.onMusicVolume?.(v);
        this.syncVolumeSliders?.(vol);
      });
    }

    document.getElementById('btn-how-to-play')?.addEventListener('click', () => {
      this.playClickTone();
      this.openHowToPlayModal();
    });

    document.getElementById('btn-about')?.addEventListener('click', () => {
      this.playClickTone();
      this.openAboutModal();
    });

    this.btnSoundToggle?.addEventListener('click', () => {
      const isSoundOn =
        typeof this.gameState.toggleSound === 'function'
          ? this.gameState.toggleSound()
          : !(this.gameState.soundEnabled = !this.gameState.soundEnabled);
      this.callbacks.onSoundToggle?.(isSoundOn);
      if (isSoundOn) {
        this.startAmbientAudio();
        this.playClickTone();
      } else {
        this.stopAmbientAudio();
      }
      this.syncStateUI();
    });

    document.getElementById('btn-intro-back')?.addEventListener('click', () => {
      this.playClickTone();
      this.returnToMainMenuPhase();
    });

    const btnContinue = document.getElementById('btn-continue');
    if (btnContinue) {
      btnContinue.textContent = 'Mulai Eksplorasi Kawasan Tongkonan →';
      btnContinue.addEventListener('click', () => {
        this.playClickTone();
        this.enterExplorationPhase();
      });
    }

    document.getElementById('btn-close-info')?.addEventListener('click', () => {
      this.playClickTone();
      this.closeInfoModal();
    });

    document.getElementById('btn-confirm-info')?.addEventListener('click', () => {
      this.playClickTone();
      this.closeInfoModal();
    });

    this.handleGlobalKeyDown = (e) => {
      // Saat panel motif terbuka, E hanya boleh menutup panel.
      // Hentikan propagasi agar listener FirstPersonControls tidak menjalankan interaksi kedua.
      if (this.motifInfoPanel?.isOpen && e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          this.playClickTone();
          this.motifInfoPanel.close();
        }
        return;
      }

      if (e.code === 'Tab' && this.gameState.currentPhase === 'Exploration' && !this.isPaused) {
        e.preventDefault();
        if (this.motifInfoPanel?.isOpen && this.motifInfoPanel.encyclopediaMode) {
          this.motifInfoPanel.close();
        } else if (!this.isModalActivityOpen && !this.isInspecting) {
          this.openEncyclopedia(0);
        }
        return;
      }
      if (e.code === 'KeyM' && !e.repeat && this.gameState.currentPhase === 'Exploration' &&
          !(e.target && e.target.closest && e.target.closest('input, textarea'))) {
        this.toggleSoundFromHUD();
        return;
      }
      if (e.code === 'Escape' || e.key === 'Escape') {
        if (this.callbacks.onEscapeModal?.()) {
          e.preventDefault();
          return;
        }
        if (this.quizPanel?.isOpen) {
          e.preventDefault();
          this.quizPanel.hide();
          return;
        }
        if (this.npcDialogPanel?.isOpen) {
          e.preventDefault();
          this.npcDialogPanel.close();
          return;
        }
        if (this.endingModal && !this.endingModal.overlay.classList.contains('hidden')) {
          e.preventDefault();
          this.endingModal.hide();
          return;
        }
        if (this.isInspecting) {
          e.preventDefault();
          this.playClickTone();
          this.callbacks.onRequestCloseInspect?.();
          return;
        }
        if (!this.infoModal.classList.contains('hidden')) {
          this.closeInfoModal();
        }
      }
    };
    window.addEventListener('keydown', this.handleGlobalKeyDown);
  }

  hideLoading() {
    this.loadingScreen?.classList.add('hidden');
    if (this.gameState.currentPhase === 'Loading') {
      this.returnToMainMenuPhase();
    } else {
      this.syncStateUI();
    }
  }

  showError(message) {
    this.loadingScreen?.classList.add('hidden');
    if (this.errorMessage) this.errorMessage.textContent = message;
    this.errorScreen?.classList.remove('hidden');
  }

  syncStateUI() {
    const phase = this.gameState.currentPhase;
    const isExploration = phase === 'Exploration';

    this.mainMenu?.classList.toggle('hidden', phase !== 'Main Menu');
    this.introScreen?.classList.toggle('hidden', phase !== 'Introduction');

    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      const label = this.callbacks.hasSavedProgress?.() ? 'Lanjutkan Permainan' : 'Mulai Permainan (Start)';
      startBtn.innerHTML = `<span class="mi">▶</span><span class="ml">${label}</span>`;
    }

    if (isExploration && !this.isModalActivityOpen) {
      this.crosshair.show();
      this.interactionPrompt.showHUD();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.setStudyHUDVisible(this.inStudyRoom);
    } else if (!isExploration) {
      this.crosshair.hide();
      this.interactionPrompt.hideHUD();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.studyHudBox?.classList.add('hidden');
      this.pauseMenu.hide();
      this.motifInfoPanel?.close();
      this.isPaused = false;
      this.isInspecting = false;
      this.isModalActivityOpen = false;
    }

    const soundOn = Boolean(this.gameState.soundEnabled);
    if (this.btnSoundToggle) {
      this.btnSoundToggle.innerHTML = `<span class="mi">${soundOn ? '🔊' : '🔇'}</span><span class="ml">${soundOn ? 'Suara: Aktif (Sound: On)' : 'Suara: Mati (Sound: Off)'}</span><span class="toggle${soundOn ? ' on' : ''}"><b></b></span>`;
      this.btnSoundToggle.setAttribute('aria-pressed', String(soundOn));
    }
    this.updateTopHUD?.();
  }

  onInspectStateChanged(isOpen) {
    this.isInspecting = Boolean(isOpen);
    if (this.isInspecting) {
      this.crosshair.hide();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.studyHudBox?.classList.add('hidden');
      this.interactionPrompt.setPrompt('', '');
      this.interactionPrompt.setPointerLocked(true);
    } else if (this.gameState.currentPhase === 'Exploration' && !this.isPaused && !this.isModalActivityOpen) {
      this.crosshair.show();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.setStudyHUDVisible(this.inStudyRoom);
    }
  }

  onPointerLockChanged(isLocked) {
    if (this.gameState.currentPhase !== 'Exploration') return;
    if (this.isInspecting || this.isModalActivityOpen) return;

    this.interactionPrompt.setPointerLocked(isLocked);

    if (!isLocked && this.infoModal.classList.contains('hidden')) {
      this.isPaused = true;
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.studyHudBox?.classList.add('hidden');
      this.pauseMenu.show();
      this.callbacks.onPauseChange?.(true);
      this.updateTopHUD();
    }
  }

  resumeFromPause() {
    this.isPaused = false;
    queueMicrotask(() => this.updateTopHUD());
    this.pauseMenu.hide();
    if (this.gameState.currentPhase === 'Exploration' && !this.isInspecting && !this.isModalActivityOpen) {
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.setStudyHUDVisible(this.inStudyRoom);
    }
    this.callbacks.onPauseChange?.(false);
    this.callbacks.onRequestPointerLock?.();
  }

  updateTargetHUD(scanResult) {
    this.interactionPrompt.hideKeyPrompt?.();
    this.setSimKeyHints(false);
    if (
      this.gameState.currentPhase !== 'Exploration' ||
      this.isPaused ||
      this.isInspecting ||
      this.isModalActivityOpen
    ) {
      this.crosshair.setTargeted(false);
      this.interactionPrompt.setPrompt('', '');
      return;
    }

    const targetEntry = scanResult?.target || null;
    const heldObj = scanResult?.heldObject || null;

    if (targetEntry) {
      const promptText = targetEntry.getResolvedPrompt(heldObj);
      this.crosshair.setTargeted(Boolean(promptText));
      this.interactionPrompt.setPrompt(targetEntry.name, promptText);
    } else if (heldObj) {
      this.crosshair.setTargeted(false);
      this.interactionPrompt.setPrompt(
        heldObj.name,
        heldObj.id === 'obj-finished-sarita-cloth'
          ? 'Bawa menuju Ruang Galeri Rumah Tongkonan lalu tekan E'
          : 'Tekan F untuk memeriksa bahan • Bawa ke Meja Persiapan atau tekan R untuk mengembalikan'
      );
    } else {
      this.crosshair.setTargeted(false);
      this.interactionPrompt.setPrompt('', '');
    }
  }

  updateHeldItemHUD(heldObject, hint) {
    this.interactionPrompt.setHeldObject(heldObject, hint);
  }

  /**
   * HUD mode simulasi First Person: nama objek di crosshair + instruksi aksi.
   * Dipanggil tiap frame saat ProductionSimulation aktif (menggantikan
   * updateTargetHUD yang hanya membaca interactable dunia).
   */
  updateSimulationHUD(info) {
    if (this.gameState.currentPhase !== 'Exploration' || this.isPaused || this.isInspecting) {
      this.crosshair.setTargeted(false);
      this.interactionPrompt.hideKeyPrompt();
      return;
    }
    this.setSimKeyHints(true);
    // Instruksi panjang ada di panel kiri atas; di tengah hanya chip singkat dekat objek.
    this.interactionPrompt.setPrompt('', '');
    if (!info) {
      this.crosshair.setTargeted(false);
      this.interactionPrompt.hideKeyPrompt();
      return;
    }
    this.crosshair.show();
    this.crosshair.setTargeted(Boolean(info.targeted));
    if (info.targeted) {
      const { key, text } = this.shortenActionPrompt(info.text);
      this.interactionPrompt.setKeyPrompt(key, text, 'action');
    } else if (info.waiting) {
      this.interactionPrompt.setKeyPrompt('', 'Tunggu proses berjalan…', 'wait');
    } else if (info.wrong) {
      this.interactionPrompt.setKeyPrompt('', `${info.name} — bukan untuk langkah ini`, 'wrong');
    } else if (info.holding) {
      this.interactionPrompt.setKeyPrompt('R', `Kembalikan ${info.holding} · arahkan ke ${info.allowedName}`, 'hint');
    } else if (info.allowedName) {
      this.interactionPrompt.setKeyPrompt('', `Arahkan ke ${info.allowedName}`, 'hint');
    } else {
      this.interactionPrompt.hideKeyPrompt();
    }
  }

  /** "Tekan E untuk mengaduk dengan sendok besi (1/3)" → { key:'E', text:'Aduk dengan sendok besi (1/3)' } */
  shortenActionPrompt(text = '') {
    let key = 'E';
    let t = String(text);
    const hold = t.match(/^Tahan E[^,]*?untuk\s+(.*)$/i);
    if (hold) {
      key = 'Tahan E';
      t = hold[1].replace(/^mengoles\s+/i, 'Oles ');
    } else {
      t = t.replace(/^Tekan E untuk\s+/i, '');
    }
    const VERBS = {
      mengaduk: 'Aduk', menyalakan: 'Nyalakan', memasang: 'Pasang', menuang: 'Tuang', memasukkan: 'Masukkan',
      menumbuk: 'Tumbuk', memindahkan: 'Pindahkan', mencampurkan: 'Campurkan', meletakkan: 'Letakkan',
      menyiapkan: 'Siapkan', mengambil: 'Ambil', mencelupkan: 'Celupkan', menjemur: 'Jemur',
      membentangkan: 'Bentangkan', merapikan: 'Rapikan', menggambar: 'Gambar', meratakan: 'Ratakan',
      mendekatkan: 'Dekatkan', memeriksa: 'Periksa', menggunakan: 'Gunakan', mengoles: 'Oles'
    };
    t = t.replace(/^(\S+)/, (w) => VERBS[w.toLowerCase()] || (w.charAt(0).toUpperCase() + w.slice(1)));
    return { key, text: t };
  }

  /** Petunjuk tombol bawah: versi eksplorasi atau versi simulasi produksi. */
  setSimKeyHints(sim) {
    if (!this.keyHints || this._simHints === sim) return;
    this._simHints = sim;
    this.keyHints.innerHTML = sim
      ? `<span><kbd>E</kbd> Aksi</span><span><kbd>R</kbd> Kembalikan</span><span><kbd>H</kbd> Detail Panel</span><span><kbd>Q</kbd> Keluar</span><span><kbd>M</kbd> Suara</span><span><kbd>Esc</kbd> Jeda</span>`
      : `<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Gerak</span><span><kbd>E</kbd> Interaksi</span><span><kbd>F</kbd> Periksa</span><span><kbd>Tab</kbd> Ensiklopedia</span><span><kbd>M</kbd> Suara</span><span><kbd>Esc</kbd> Jeda</span>`;
  }

  showEnvironmentNotice(message, durationMs = 4500) {
    this.playClickTone();
    this.interactionPrompt.showEnvironmentMessage(message, durationMs);
  }

  renderIntroductionContent() {
    const { torajaCulture, saritaCloth, learningObjectives } = INTRODUCTION_CONTENT;

    const motifsHTML = SARITA_MOTIFS.map(
      (motif) => `
      <article class="motif-card">
        <span class="motif-category">${motif.category}</span>
        <h4>${motif.name}</h4>
        <p style="font-size: 0.9rem; margin-bottom: 6px;">${motif.visualDescription}</p>
        <p style="font-size: 0.84rem; color: #e6dccb;">${motif.culturalMeaning}</p>
        <span class="motif-status">Referensi: ${(motif.references || []).join('; ') || 'Tidak dicantumkan dalam dokumen'}</span>
      </article>
    `
    ).join('');

    this.introContent.innerHTML = `
      <div class="intro-section">
        <h3>${torajaCulture.title}</h3>
        ${torajaCulture.paragraphs.map((p) => `<p style="margin-bottom:8px;">${p}</p>`).join('')}
      </div>
      <div class="intro-section">
        <h3>${saritaCloth.title}</h3>
        ${saritaCloth.paragraphs.map((p) => `<p style="margin-bottom:8px;">${p}</p>`).join('')}
      </div>
      <div class="intro-section">
        <h3>3. Lima Motif Tradisional pada Kain Sarita</h3>
        <div class="motif-grid">${motifsHTML}</div>
      </div>
      <div class="intro-section">
        <h3>${learningObjectives.title}</h3>
        <ul class="intro-list">
          ${learningObjectives.objectives.map((obj) => `<li>${obj}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  openHowToPlayModal() {
    this.infoModalTitle.textContent = 'How to Play — Panduan Kontrol Dasar';
    const cardsHTML = HOW_TO_PLAY_CONTROLS.map(
      (item) => `
      <div class="control-item">
        <span class="key-badge">${item.key}</span>
        <h4>${item.title}</h4>
        <p>${item.description}</p>
      </div>
    `
    ).join('');
    this.infoModalBody.innerHTML = `<div class="controls-grid">${cardsHTML}</div>`;
    this.infoModal.classList.remove('hidden');
  }

  openAboutModal() {
    this.infoModalTitle.textContent = ABOUT_INFO.title;
    this.infoModalBody.innerHTML = `
      <div class="intro-section">
        <p style="font-size: 1rem; color: #f5efe6; margin-bottom: 10px;">${ABOUT_INFO.summary}</p>
        ${ABOUT_INFO.details.map((d) => `<p style="margin-bottom: 8px;">${d}</p>`).join('')}
      </div>
    `;
    this.infoModal.classList.remove('hidden');
  }

  closeInfoModal() {
    this.infoModal.classList.add('hidden');
  }

  ensureAudioContext() {
    if (!this.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.audioCtx = new AC();
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  playClickTone() {
    if (!this.gameState.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(340, this.audioCtx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.09);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.09);
  }

  startAmbientAudio() {
    // V1.14: nada ambient lama diganti musik latar asli di AudioSystem.
    return;
    // eslint-disable-next-line no-unreachable
    this.ensureAudioContext();
    if (!this.audioCtx || this.ambientInterval) return;

    const scaleNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let step = 0;

    const playSoftNote = () => {
      if (!this.gameState.soundEnabled || !this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(scaleNotes[step % scaleNotes.length], now);
      step++;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    };

    playSoftNote();
    this.ambientInterval = window.setInterval(playSoftNote, 2600);
  }

  stopAmbientAudio() {
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
  }

  dispose() {
    this.stopAmbientAudio();
    if (this.handleGlobalKeyDown) {
      window.removeEventListener('keydown', this.handleGlobalKeyDown);
      this.handleGlobalKeyDown = null;
    }
    this.crosshair?.dispose();
    this.interactionPrompt?.dispose();
    this.inspectPanel?.dispose();
    this.inventoryPanel?.dispose();
    this.preparationPanel?.dispose();
    this.studyHudBox?.remove();
    this.motifInfoPanel?.dispose();
    this.pauseMenu?.dispose();
    this.saritaHistoryBook?.dispose();
    if (this.audioCtx) this.audioCtx.close().catch(() => {});
  }
}