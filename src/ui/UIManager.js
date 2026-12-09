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
      onMainMenu: () => {
        this.playClickTone();
        this.isPaused = false;
        this.isInspecting = false;
        this.isModalActivityOpen = false;
        this.pauseMenu.hide();
        this.returnToMainMenuPhase();
        this.callbacks.onExitExploration?.();
      }
    });

    const menuActions = document.querySelector('.menu-actions');
    if (menuActions && !document.getElementById('btn-reset-save')) {
      this.btnResetSave = document.createElement('button');
      this.btnResetSave.id = 'btn-reset-save';
      this.btnResetSave.className = 'btn-wood ghost';
      this.btnResetSave.textContent = 'Reset Progres';
      this.btnResetSave.addEventListener('click', () => {
        if (window.confirm('Hapus seluruh progres dan karya kain yang tersimpan?')) {
          this.callbacks.onResetProgress?.();
        }
      });
      menuActions.appendChild(this.btnResetSave);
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
        const status = done ? 'Selesai' : active ? 'Sedang berlangsung' : 'Belum dimulai';
        return `<div style="display:flex;gap:8px;align-items:center;margin:7px 0;">
          <span style="font-weight:900;color:${done ? '#8bd49b' : active ? '#ffd166' : '#a99a87'};">${done ? '✓' : active ? '◉' : '○'}</span>
          <div><div style="font-size:.79rem;font-weight:700;color:${done ? '#c8e6c9' : active ? '#ffe6b8' : '#cbbba6'};">${label}</div>
          <div style="font-size:.68rem;color:#cbbba6;">${status}</div></div>
        </div>`;
      }).join('')}
      ${this.stageProgress.learning ? '' : `<div style="font-size:.7rem;color:#cbbba6;margin-top:8px;">Mulai dari Arsip Budaya, pelajari lima motif, lalu kerjakan kuis.</div>`}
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
    if (this.isModalActivityOpen) {
      this.crosshair.hide();
      this.inventoryPanel.hide();
      this.preparationPanel.hide();
      this.studyHudBox?.classList.add('hidden');
      this.interactionPrompt.setPrompt('', '');
      this.callbacks.onModalActivityChange?.(true);
    } else if (this.gameState.currentPhase === 'Exploration' && !this.isPaused && !this.isInspecting) {
      this.crosshair.show();
      this.inventoryPanel.show();
      this.preparationPanel.show();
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
      this.enterExplorationPhase();
    });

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

      if (e.code === 'Escape' || e.key === 'Escape') {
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
      startBtn.textContent = this.callbacks.hasSavedProgress?.()
        ? 'Lanjutkan Permainan'
        : 'Start Game';
    }

    if (isExploration && !this.isModalActivityOpen) {
      this.crosshair.show();
      this.interactionPrompt.showHUD();
      this.inventoryPanel.show();
      this.preparationPanel.show();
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
      this.btnSoundToggle.textContent = soundOn ? '🔊 Sound: On' : '🔇 Sound: Off';
      this.btnSoundToggle.setAttribute('aria-pressed', String(soundOn));
    }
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
      this.inventoryPanel.show();
      this.preparationPanel.show();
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
    }
  }

  resumeFromPause() {
    this.isPaused = false;
    this.pauseMenu.hide();
    if (this.gameState.currentPhase === 'Exploration' && !this.isInspecting && !this.isModalActivityOpen) {
      this.inventoryPanel.show();
      this.preparationPanel.show();
      this.setStudyHUDVisible(this.inStudyRoom);
    }
    this.callbacks.onPauseChange?.(false);
    this.callbacks.onRequestPointerLock?.();
  }

  updateTargetHUD(scanResult) {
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

  updateHeldItemHUD(heldObject) {
    this.interactionPrompt.setHeldObject(heldObject);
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