import { SARITA_MOTIFS } from '../config/motifData.js';
import { ACTIVITY_INFO, STATION_TITLE, getActivityFor } from './productionSimulation.js';

/**
 * SaritaProductionWorkflow (V1.12)
 * ------------------------------------------------------------------
 * Sumber tunggal progres produksi Stasiun 1–4.
 *
 * PERBAIKAN UTAMA:
 *  - Progres tidak lagi bergantung pada tombol yang hanya muncul ketika
 *    simulasi aktif. Begitu simulasi melaporkan tahap SELESAI untuk stasiun
 *    yang sesuai dengan langkah workflow, langkah langsung di-commit
 *    (idempoten: dijaga oleh pencocokan stasiun & langkah).
 *  - Panel memiliki tiga mode yang jelas:
 *      'hidden'  : tertutup, kontrol First Person aktif.
 *      'hud'     : simulasi 3D berjalan; panel kecil non-modal.
 *      'modal'   : ringkasan/arah langkah berikutnya; kursor bebas.
 *  - Keluar dengan Q menutup panel sepenuhnya (tidak meninggalkan panel menetap).
 *  - Selesai satu aktivitas -> panel ringkasan menampilkan stasiun berikutnya
 *    yang sudah AKTIF beserta tombol untuk melanjutkan.
 */

const WORKFLOW_VERSION = 12;

export const WORKFLOW_STEPS = [
  { station: 0, sim: null, label: 'Stasiun 1 · Aktivitas 1', title: 'Persiapan Alat dan Bahan' },
  { station: 1, sim: 2, label: 'Stasiun 2 · Aktivitas 1–3', title: 'Pengolahan Bahan Pengantik' },
  { station: 1, sim: 4, label: 'Stasiun 2 · Aktivitas 4', title: 'Pewarna Cendana & Alat Pengoles' },
  { station: 2, sim: 3, label: 'Stasiun 3 · Aktivitas 1', title: 'Pencelupan & Pengeringan Kain' },
  { station: 2, sim: 5, label: 'Stasiun 3 · Aktivitas 2', title: 'Pemotongan Kain & Pembuatan Pola' },
  { station: 3, sim: 6, label: 'Stasiun 4 · Aktivitas 1–7', title: 'Penerapan Motif & Finishing' }
];

const STATIONS = [
  { title: 'Stasiun 1 · Persiapan alat dan bahan', activities: 1 },
  { title: 'Stasiun 2 · Pengolahan bahan & pewarna', activities: 4 },
  { title: 'Stasiun 3 · Pencelupan kain & pola', activities: 2 },
  { title: 'Stasiun 4 · Penerapan motif & finishing', activities: 7 }
];

const MATERIALS = [
  ['obj-blacu', 'Kain blacu', 'Bahan dasar kain.'],
  ['obj-sandalwood-bark', 'Kulit kayu cendana', 'Bahan pengantik dan pewarna motif.'],
  ['obj-gambir', 'Gambir', 'Bahan campuran pengantik.'],
  ['obj-slaked-lime', 'Kapur sirih', 'Bahan campuran pengantik.'],
  ['obj-bangle', 'Bangle', 'Bahan campuran pengantik.'],
  ['obj-turmeric', 'Temulawak', 'Ditumbuk lalu dicampurkan ke larutan pengantik.'],
  ['obj-betel-leaf', 'Daun sirih', 'Bahan campuran pengantik.'],
  ['obj-bilante-leaf', 'Daun bilante', 'Bahan campuran pengantik.'],
  ['obj-pot', 'Panci', 'Wadah perebusan bahan pengantik.'],
  ['obj-wooden-spoon', 'Sendok kayu', 'Mengaduk campuran di panci.'],
  ['obj-strainer', 'Saringan', 'Menyaring hasil rebusan.'],
  ['obj-bucket', 'Ember', 'Menampung larutan pengantik.'],
  ['obj-pestle', 'Alat penumbuk', 'Menghaluskan temulawak.'],
  ['obj-scissors', 'Gunting', 'Merapikan tepi kain.'],
  ['obj-pan', 'Wajan', 'Merebus pewarna kulit kayu cendana.'],
  ['obj-metal-spoon', 'Sendok besi', 'Mengaduk pewarna cendana.'],
  ['obj-plate', 'Piring', 'Wadah pewarna cendana.'],
  ['obj-bamboo', 'Bambu kecil', 'Alat pengoles warna menyerupai kuas.'],
  ['obj-pencil', 'Pensil', 'Membuat pola motif.']
];

const C = {
  gold: '#e4c17c',
  text: '#f5ead9',
  dim: '#d4c0a8',
  done: '#8fc69a',
  active: '#e3b967',
  locked: '#a99583'
};

export class SaritaProductionWorkflow {
  constructor({ root = document.body, saveSystem, onStateChange, onComplete, onNotify, simulation } = {}) {
    this.root = root;
    this.saveSystem = saveSystem;
    this.onStateChange = onStateChange || (() => {});
    this.onComplete = onComplete || (() => {});
    this.onNotify = onNotify || (() => {});
    this.onStepChange = null;
    this.simulation = simulation || null;

    this.saved = this.saveSystem?.load?.()?.productionWorkflow || {};
    const oldVersion = Number(this.saved.version || 0) !== WORKFLOW_VERSION;

    this.collected = new Set(this.saved.collected || []);
    const allCollected = MATERIALS.every(([id]) => this.collected.has(id));
    this.completed = Boolean(this.saved.completed);
    this.step = this.completed ? 5 : allCollected ? Math.max(0, Math.min(5, Number(this.saved.step) || 0)) : 0;
    // Stasiun 1 selesai otomatis jika semua objek sudah terkumpul.
    if (allCollected && this.step === 0) this.step = 1;
    // Migrasi simpanan V1.11: jika simulasi lama sudah mencapai tahap selesai
    // untuk stasiun pada langkah ini (kasus Stasiun 3 macet), langkah dilanjutkan.
    const OLD_DONE = { 2: 'done', 3: 'complete', 4: 'done', 5: 'ready', 6: 'complete' };
    const oldSim = this.saved.simulation;
    if (oldVersion && !this.completed && this.step > 0 && oldSim &&
        oldSim.station === WORKFLOW_STEPS[this.step]?.sim && OLD_DONE[oldSim.station] === oldSim.step) {
      if (this.step < 5) {
        this.step += 1;
        this._migratedNote = 'Progres versi sebelumnya dipulihkan: aktivitas yang sudah selesai dilanjutkan ke tahap berikutnya.';
      }
    }
    this.motifId = this.saved.motifId || SARITA_MOTIFS[0]?.id || 'tau-tau';
    this.motifChosen = Boolean(this.saved.motifChosen) || this.step >= 5;
    this.lastCompleted = this._migratedNote || null;
    this.mode = 'hidden';
    this.isOpen = false;
    // V1.13: nomor kain yang sedang dibuat (1, 2, 3, ...). Produksi dapat diulang.
    this.clothNumber = Math.max(1, Number(this.saved.clothNumber) || 1);
    this._committedKey = null;

    if (this.simulation) {
      this.simulation.setMotif?.(this.motifId);
      let restored = false;
      if (this.saved.simulation && !oldVersion) {
        try {
          restored = this.simulation.restoreState?.(this.saved.simulation);
        } catch (error) {
          console.warn('[SARITA] Gagal memulihkan progres simulasi:', error);
        }
      }
      if (!restored) this.prepareSimulationForStep(true);
      // simpanan harus cocok dengan langkah workflow
      if (restored && this.simulation.station !== WORKFLOW_STEPS[this.step]?.sim) this.prepareSimulationForStep(true);
    }

    this.panel = this.buildPanel();
    this.root.appendChild(this.panel);
    this.persist();
  }

  /* ------------------------------------------------------------------ */
  /* STATE                                                                */
  /* ------------------------------------------------------------------ */

  get activeStation() {
    return this.completed ? 4 : WORKFLOW_STEPS[this.step]?.station ?? 0;
  }

  get currentSimStation() {
    return WORKFLOW_STEPS[this.step]?.sim ?? null;
  }

  /** Pastikan objek simulasi berada pada keadaan awal stasiun yang sesuai langkah. */
  prepareSimulationForStep(reset = false) {
    const sim = this.simulation;
    const st = this.currentSimStation;
    if (!sim || !st) return;
    // Kondisi kain dari stasiun sebelumnya diturunkan dari langkah workflow,
    // sehingga simpanan lama tetap konsisten.
    const cs = sim.clothState;
    if (this.step >= 4) { sim.dipCount = 3; sim.driedCount = 3; cs.dyeLevel = Math.max(cs.dyeLevel, 0.95); }
    if (this.step >= 5) { cs.cut = true; cs.pattern = true; }
    if (this.step >= 2) { sim.added = new Set(['obj-sandalwood-bark', 'obj-gambir', 'obj-slaked-lime', 'obj-bangle', 'obj-betel-leaf', 'obj-bilante-leaf']); sim.stirCount = 3; sim.poundCount = 5; }
    if (reset || sim.station !== st) {
      sim.stationInitialized = false;
      sim.station = st;
      sim.step = sim.initialStep(st);
      sim.layoutForStation?.();
      sim.updateStepVisibility?.();
    }
  }

  persist() {
    this.saved = {
      ...this.saved,
      version: WORKFLOW_VERSION,
      step: this.step,
      collected: [...this.collected],
      motifId: this.motifId,
      motifChosen: this.motifChosen,
      completed: this.completed,
      dried: this.completed,
      clothNumber: this.clothNumber,
      simulation: this.simulation?.exportState?.() || this.saved.simulation || null
    };
    this.saveSystem?.save?.({ productionWorkflow: this.saved });
  }

  collectMaterial(id) {
    if (!MATERIALS.some(([m]) => m === id)) return;
    this.collected.add(id);
    if (this.step === 0 && MATERIALS.every(([m]) => this.collected.has(m))) {
      this.lastCompleted = 'Stasiun 1 selesai — seluruh 19 alat dan bahan sudah terkumpul.';
      this.step = 1;
      this.prepareSimulationForStep(true);
      this.onStepChange?.();
      this.onNotify('Stasiun 1 selesai! Stasiun 2 kini AKTIF. Dekati Meja Kerja Produksi atau buka panel produksi untuk mulai mengolah bahan pengantik.');
    }
    this.persist();
    if (this.isOpen && this.mode === 'modal') this.render();
  }

  /**
   * Dipanggil setiap kali simulasi melaporkan progres. Jika aktivitas stasiun
   * yang sedang dikerjakan selesai, langkah workflow di-commit SEKALI.
   */
  onSimulationProgress(status) {
    if (status?.complete && status.station === this.currentSimStation && !this.completed) {
      this.commitStep(status);
    }
    this.persist();
    if (this.mode === 'hud') this.renderHud();
  }

  commitStep(status) {
    const key = `${this.step}:${status.station}`;
    if (this._committedKey === key) return; // cegah callback ganda
    this._committedKey = key;
    const done = WORKFLOW_STEPS[this.step];
    if (this.step >= 5) {
      this.lastCompleted = 'Stasiun 4 selesai — kain Sarita sudah diwarnai, dikeringkan, dan diperiksa.';
      this.complete();
      return;
    }
    this.step += 1;
    const next = WORKFLOW_STEPS[this.step];
    const stationChanged = next.station !== done.station;
    this.lastCompleted = `${done.label} selesai: ${done.title}.`;
    this.onNotify(stationChanged
      ? `${STATIONS[done.station].title.split(' · ')[0]} selesai! ${STATIONS[next.station].title.split(' · ')[0]} kini AKTIF.`
      : `${done.title} selesai! Berikutnya: ${next.title}.`);
    this.persist();
    this.onStepChange?.();
  }

  complete() {
    if (this.completed) return;
    this.completed = true;
    this.step = 5;
    const motif = SARITA_MOTIFS.find((m) => m.id === this.motifId) || SARITA_MOTIFS[0];
    let paintDataUrl = null;
    try { paintDataUrl = this.simulation?.getFinishedClothDataUrl?.() || null; } catch (_) { paintDataUrl = null; }
    const craftResult = {
      motif,
      repeatCount: 1,
      patternScale: 1,
      color: {
        id: 'sandalwood-red',
        name: 'Pewarna kulit kayu cendana',
        hex: '#9e3028',
        zones: { base: '#d9b98a', primary_motif: '#9e3028', accent_motif: '#b84b35', border: '#70251f' }
      },
      productionMethod: 'Penerapan warna dan motif secara langsung pada kain blacu',
      paintDataUrl,
      completedAt: new Date().toLocaleString('id-ID')
    };
    this.persist();
    this.onComplete(craftResult);
  }

  /**
   * V1.13 — Produksi berulang. Dipanggil setelah kain dipajang di galeri:
   * meja kerja kembali ke awal Stasiun 2 (Stasiun 1 tetap selesai, alat &
   * bahan sudah tersedia), sedangkan kain yang sudah dipajang tidak disentuh.
   */
  resetForNewCloth() {
    if (this.simulation?.active) this.simulation.exit('switch');
    this.completed = false;
    this.step = 1;
    this.motifChosen = false;
    this._committedKey = null;
    this.clothNumber += 1;
    this.lastCompleted = `Meja produksi siap untuk kain ke-${this.clothNumber}. Pilih motif baru di Stasiun 3.`;
    this.simulation?.resetAll?.();
    this.persist();
    this.onStepChange?.();
    if (this.mode === 'modal') this.render();
  }

  /* ------------------------------------------------------------------ */
  /* PANEL                                                                */
  /* ------------------------------------------------------------------ */

  buildPanel() {
    const panel = document.createElement('section');
    panel.id = 'sarita-production-workflow';
    panel.className = 'sarita-prod-panel hidden';
    panel.addEventListener('click', (e) => this.handleClick(e));
    return panel;
  }

  open() {
    if (this.simulation?.active) {
      this.setMode('hud');
      return;
    }
    this.isOpen = true;
    this.setMode('modal');
  }

  close() {
    if (this.simulation?.active) this.simulation.exit('user');
    this.isOpen = false;
    this.setMode('hidden');
  }

  setMode(mode) {
    this.mode = mode;
    const p = this.panel;
    p.classList.toggle('hidden', mode === 'hidden');
    p.classList.toggle('is-hud', mode === 'hud');
    p.classList.toggle('is-modal', mode === 'modal');
    if (mode === 'modal') this.render();
    if (mode === 'hud') this.renderHud(true);
    p.classList.toggle('sp-compact', mode === 'hud' && this.hudCompact);
    if (mode === 'hud') document.activeElement?.blur?.();
    this.onStateChange(mode === 'modal');
  }

  /**
   * Dipanggil main.js setiap mode simulasi berubah.
   * active=true  -> HUD non-modal.
   * active=false -> 'complete' membuka ringkasan; 'user' menutup panel.
   */
  syncModalState(reason = null) {
    const active = Boolean(this.simulation?.active);
    if (active) {
      this.isOpen = true;
      this.setMode('hud');
      return;
    }
    if (reason === 'complete') {
      this.isOpen = true;
      this.setMode('modal');
    } else if (reason === 'user') {
      this.isOpen = false;
      this.setMode('hidden');
      if (!this.completed) this.onNotify('Progres tersimpan. Dekati Meja Kerja Produksi lalu tekan E untuk melanjutkan.');
    } else if (this.mode !== 'hidden') {
      this.setMode(this.isOpen ? 'modal' : 'hidden');
    }
  }

  startSimulation() {
    const st = this.currentSimStation;
    if (!st || this.completed || !this.simulation) return;
    if (this.step === 4 && !this.motifChosen) {
      this.render();
      return;
    }
    this.lastCompleted = null;
    this.prepareSimulationForStep(false);
    this.simulation.setMotif?.(this.motifId);
    this.simulation.enter(st);
  }

  handleClick(event) {
    const btn = event.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;
    event.preventDefault();
    event.stopPropagation();
    if (action === 'close') return this.close();
    if (action === 'hud-toggle') {
      this.toggleHudDetail();
      btn.blur?.();
      return;
    }
    if (action === 'start') return this.startSimulation();
    if (action === 'exit-simulation') {
      this.simulation?.exit('user');
      return;
    }
    if (action === 'motif') {
      this.motifId = btn.dataset.motif;
      this.motifChosen = true;
      this.simulation?.setMotif?.(this.motifId);
      this.persist();
      this.render();
    }
  }

  /* ---------- HUD (simulasi aktif) ---------- */

  /** Dipanggil tiap frame dari main.js: HUD disegarkan ±4x per detik. */
  tickHud(dt) {
    if (this.mode !== 'hud') return;
    this._hudT = (this._hudT || 0) + dt;
    if (this._hudT < 0.25) return;
    this._hudT = 0;
    this.renderHud();
  }

  /**
   * V1.15 — HUD simulasi dengan dua mode:
   *  - detail (expanded): judul stasiun, aktivitas N/total, progres, instruksi, bahan, tahapan;
   *  - ringkas (compact): hanya perintah utama + progres kecil + tombol mata.
   * Kerangka DOM dibangun sekali; isi diperbarui per bagian agar animasi tidak terulang.
   * Status ringkas/detail disimpan (localStorage) dan TIDAK menyentuh progres simulasi.
   */
  get hudCompact() {
    if (this._hudCompact === undefined) {
      try { this._hudCompact = window.localStorage.getItem('sarita_sim_hud_compact') === '1'; } catch (_) { this._hudCompact = false; }
    }
    return this._hudCompact;
  }

  setHudCompact(compact) {
    this._hudCompact = Boolean(compact);
    try { window.localStorage.setItem('sarita_sim_hud_compact', this._hudCompact ? '1' : '0'); } catch (_) { /* */ }
    this.panel.classList.toggle('sp-compact', this._hudCompact);
    if (this.mode === 'hud') this.renderHud(true);
  }

  toggleHudDetail() {
    if (this.mode !== 'hud') return false;
    this.setHudCompact(!this.hudCompact);
    return true;
  }

  buildHudSkeleton() {
    this.panel.innerHTML = `
      <div class="sp-hud-root">
        <section class="sp-full" aria-label="Detail aktivitas">
          <i class="sp-corner tl"></i><i class="sp-corner tr"></i><i class="sp-corner bl"></i><i class="sp-corner br"></i>
          <header class="sp-full-head">
            <h3 class="sp-hud-title" data-f="title"></h3>
            <button type="button" class="sp-eye" data-action="hud-toggle" title="Sembunyikan detail (H)" aria-label="Sembunyikan detail">
              <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4l16 16"/></svg>
            </button>
          </header>
          <div class="sp-badge" data-f="activity"></div>
          <div class="sp-progress-row">
            <span class="sp-prog-label" data-f="plabel"></span>
            <div class="sp-seg" data-f="pbar"></div>
          </div>
          <p class="sp-hud-instr" data-f="instr"></p>
          <div class="sp-scroll">
            <div class="sp-block">
              <div class="sp-block-title">Bahan & alat</div>
              <ul class="sp-mats" data-f="mats"></ul>
            </div>
            <div class="sp-block">
              <div class="sp-block-title">Tahapan pengerjaan</div>
              <ol class="sp-steps" data-f="steps"></ol>
            </div>
          </div>
          <footer class="sp-full-foot">
            <span><kbd>H</kbd> Ringkas</span>
            <button class="sp-btn small" data-action="exit-simulation">Keluar (Q)</button>
          </footer>
        </section>
        <section class="sp-mini" aria-label="Perintah utama">
          <div class="sp-mini-bar">
            <button type="button" class="sp-eye" data-action="hud-toggle" title="Tampilkan detail (H)" aria-label="Tampilkan detail">
              <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
            <span class="sp-mini-text" data-f="mini"></span>
            <span class="sp-mini-pill"><span data-f="minilabel"></span><span class="sp-mini-track"><i data-f="minifill"></i></span></span>
          </div>
          <button type="button" class="sp-mini-detail" data-action="hud-toggle"><b>+</b> Tampilkan Detail <kbd>H</kbd></button>
        </section>
      </div>`;
    this._hudFields = {};
    this.panel.querySelectorAll('[data-f]').forEach((el) => { this._hudFields[el.dataset.f] = el; });
    this._hudCache = {};
    this.panel.classList.toggle('sp-compact', this.hudCompact);
  }

  setHudField(key, html, prop = 'innerHTML') {
    if (this._hudCache[key] === html) return;
    this._hudCache[key] = html;
    const el = this._hudFields[key];
    if (el) el[prop] = html;
  }

  renderHud(force = false) {
    const sim = this.simulation;
    if (!sim) return;
    if (force || !this.panel.querySelector('.sp-hud-root')) this.buildHudSkeleton();
    const status = sim.getStatus();
    const activity = getActivityFor(status.station, status.step);
    const total = STATIONS[this.activeStation]?.activities || 1;
    const task = sim.getPrimaryTask();
    const title = STATION_TITLE[status.station] || 'Simulasi Produksi';
    const stationShort = (title.split('—')[0] || title).trim();
    const progressText = task.kind === 'percent' ? `${task.cur}%` : `${task.cur}/${task.max}`;

    this.setHudField('title', title, 'textContent');
    this.setHudField('activity', `Aktivitas ${activity?.no || 1}/${total} • ${activity?.title || ''}`, 'textContent');
    this.setHudField('plabel', `${task.label}: ${task.kind === 'percent' ? `${task.cur}% / ${task.max}%` : `${task.cur}/${task.max}`}`, 'textContent');
    // bar bersegmen untuk hitungan (mis. Aduk 1/3), bar halus untuk persentase
    let bar;
    if (task.kind === 'count' && task.max <= 8) {
      bar = Array.from({ length: task.max }, (_, i) => `<i class="${i < task.cur ? 'on' : ''}${i === task.cur - 1 ? ' knob' : ''}"></i>`).join('');
    } else {
      bar = `<i class="smooth"><b style="width:${Math.round(task.pct * 100)}%"></b></i>`;
    }
    this.setHudField('pbar', bar);
    this.setHudField('instr', sim.getInstruction(), 'textContent');
    const mats = sim.getActivityMaterials();
    this.setHudField('mats', mats.length
      ? mats.map((m) => `<li class="${m.done ? 'done' : ''}">${m.done ? '✓' : '•'} ${m.name}</li>`).join('')
      : '<li class="none">Tidak ada bahan tambahan</li>');
    this.setHudField('steps', sim.getActivitySteps()
      .map((x) => `<li class="${x.state}"><span></span>${x.label}</li>`).join(''));
    this.setHudField('mini', `${stationShort} • Perintah Utama: <b>${task.command}</b> (${progressText})`);
    this.setHudField('minilabel', `${task.label}: ${progressText}`, 'textContent');
    const fill = this._hudFields.minifill;
    if (fill) fill.style.width = `${Math.round(task.pct * 100)}%`;
  }

  /* ---------- MODAL ---------- */

  stationState(i) {
    if (this.completed || i < this.activeStation) return 'SELESAI';
    return i === this.activeStation ? 'AKTIF' : 'TERKUNCI';
  }

  render() {
    if (this.mode !== 'modal') return;
    const pct = this.completed ? 100 : Math.round((this.step / WORKFLOW_STEPS.length) * 100);
    const stepper = STATIONS.map((s, i) => {
      const st = this.stationState(i);
      return `<span class="sp-chip ${st.toLowerCase()}">${s.title} · ${st}</span>`;
    }).join('');
    let body;
    if (this.completed) body = this.renderCompleted();
    else if (this.step === 0) body = this.renderMaterials();
    else body = this.renderStep();
    const actNo = this.activityNumberForStatus();
    this.panel.innerHTML = `
      <header class="sp-head">
        <div>
          <div class="sp-kicker">SARITA SIMULATOR</div>
          <h2>Ruang Produksi Kain Sarita${this.clothNumber > 1 ? ` · Kain ke-${this.clothNumber}` : ''}</h2>
          <p>Teknik penerapan warna dan motif langsung pada kain — bukan proses menenun.</p>
        </div>
        <button class="sp-btn" data-action="close">Tutup ✕</button>
      </header>
      <div class="sp-stepper">${stepper}</div>
      <div class="sp-progress"><span style="width:${pct}%"></span></div>
      ${this.lastCompleted ? `<div class="sp-banner">✓ ${this.lastCompleted}</div>` : ''}
      <div class="sp-content">${body}</div>
      <footer class="sp-foot">
        <small>${this.completed ? 'Produksi selesai' : `Stasiun ${this.activeStation + 1} dari 4 · Aktivitas ${actNo}/${STATIONS[this.activeStation].activities}`} · Progres ${pct}%</small>
        <button class="sp-btn" data-action="close">Kembali ke permainan</button>
      </footer>
    `;
  }

  activityNumberForStatus() {
    if (this.step === 0) return 1;
    const st = this.currentSimStation;
    const sim = this.simulation;
    const step = sim?.station === st ? sim.step : sim?.initialStep?.(st);
    return getActivityFor(st, step)?.no || 1;
  }

  renderMaterials() {
    const rows = MATERIALS.map(([id, name, desc]) => {
      const ok = this.collected.has(id);
      return `<div class="sp-row"><span class="sp-dot ${ok ? 'ok' : ''}">${ok ? '✓' : '·'}</span>
        <span class="sp-row-main"><b>${name}</b><small>${desc}</small></span>
        <small class="${ok ? 'sp-ok' : 'sp-wait'}">${ok ? 'DIAMBIL' : 'DI MEJA'}</small></div>`;
    }).join('');
    const count = MATERIALS.filter(([id]) => this.collected.has(id)).length;
    return `
      <h3>Stasiun 1 — Persiapan Alat dan Bahan</h3>
      <p class="sp-lead">Ambil setiap objek dari <b>Meja Bahan</b> dan <b>Meja Peralatan</b> (arahkan crosshair, tekan <b>E</b>; tekan <b>F</b> untuk membaca fungsinya), lalu letakkan di Meja Proses Awal dekat Ne' Rante. Stasiun 2 terbuka otomatis setelah semua objek terkumpul.</p>
      <div class="sp-count">${count}/${MATERIALS.length} objek diambil</div>
      <div class="sp-list">${rows}</div>`;
  }

  renderStep() {
    const ws = WORKFLOW_STEPS[this.step];
    const sim = this.simulation;
    const st = ws.sim;
    const acts = ACTIVITY_INFO[st] || [];
    const simStep = sim?.station === st ? sim.step : sim?.initialStep?.(st);
    const curAct = getActivityFor(st, simStep);
    const started = sim?.station === st && sim.stepIndex(st, simStep) > 0;
    const list = acts.map((a) => {
      const state = a.no < (curAct?.no || 0) ? 'done' : a === curAct ? 'now' : 'todo';
      return `<li class="sp-act ${state}"><span>${state === 'done' ? '✓' : state === 'now' ? '▶' : '○'}</span>
        <div><b>Aktivitas ${a.no}: ${a.title}</b><small>${a.desc}</small></div></li>`;
    }).join('');
    const motifPicker = this.step === 4 ? this.renderMotifPicker() : '';
    const motifInfo = this.step === 5 ? this.renderChosenMotif() : '';
    const needMotif = this.step === 4 && !this.motifChosen;
    const research = {
      2: 'Durasi perebusan acuan sekitar 4 jam; waktu permainan dipercepat.',
      3: 'Penjemuran acuan ±30 menit di antara pencelupan; waktu permainan dipercepat.',
      6: 'Pengeringan akhir dilakukan di tempat teduh; waktu permainan dipercepat.'
    }[st] || '';
    return `
      <h3>${ws.label} — ${ws.title}</h3>
      <ol class="sp-acts">${list}</ol>
      ${research ? `<p class="sp-note">${research}</p>` : ''}
      ${motifPicker}${motifInfo}
      <div class="sp-cta">
        <button class="sp-btn primary" data-action="start" ${needMotif ? 'disabled' : ''}>
          ${needMotif ? 'Pilih motif terlebih dahulu' : `${started ? 'Lanjutkan' : 'Mulai'}: ${curAct ? `Aktivitas ${curAct.no} — ${curAct.title}` : ws.title}`}
        </button>
        <small>Simulasi berlangsung di Meja Kerja Produksi. Arahkan crosshair ke objek yang ditunjuk lalu tekan E.</small>
      </div>`;
  }

  renderMotifPicker() {
    const base = import.meta.env?.BASE_URL || './';
    const cards = SARITA_MOTIFS.map((m) => `
      <button class="sp-motif ${m.id === this.motifId && this.motifChosen ? 'sel' : ''}" data-action="motif" data-motif="${m.id}">
        <img src="${base}${m.texturePath}" alt="${m.name}" loading="lazy">
        <span>${m.name}</span>
      </button>`).join('');
    return `<div class="sp-motif-wrap"><b>Pilih motif yang akan digambar sebagai pola dan diwarnai di Stasiun 4:</b>
      <div class="sp-motifs">${cards}</div></div>`;
  }

  renderChosenMotif() {
    const base = import.meta.env?.BASE_URL || './';
    const m = SARITA_MOTIFS.find((x) => x.id === this.motifId) || SARITA_MOTIFS[0];
    return `<div class="sp-chosen"><img src="${base}${m.texturePath}" alt="${m.name}">
      <div><b>Motif: ${m.name}</b><small>Pola motif ini sudah digambar dengan pensil. Oleskan pewarna cendana dengan bambu: garis tepi dahulu, kemudian bidang motif.</small></div></div>`;
  }

  renderCompleted() {
    const m = SARITA_MOTIFS.find((x) => x.id === this.motifId) || SARITA_MOTIFS[0];
    return `<div class="sp-done">
      <div class="sp-done-icon">✦</div>
      <h2>Kain Sarita berhasil dibuat!</h2>
      <p>Motif <b>${m.name}</b> diwarnai dengan pewarna kulit kayu cendana di atas kain blacu yang telah dicelup tiga kali dalam larutan pengantik.</p>
      <p>Ambil kain di <b>Meja Proses Awal</b> (dekat Ne' Rante), lalu bawa ke <b>Rumah Tongkonan</b> dan tekan E pada salah satu display kain untuk memajangnya.</p>
    </div>`;
  }

  dispose() {
    this.simulation?.dispose?.();
    this.panel.remove();
  }
}

export default SaritaProductionWorkflow;
