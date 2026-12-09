/**
 * Sistem Pelacakan Tugas & Progres Persiapan Bahan (Bagian 5).
 * Status setiap tugas: 'Belum dikerjakan' | 'Sedang dikerjakan' | 'Selesai'
 */
export const TASK_STATUS = {
  NOT_STARTED: 'Belum dikerjakan',
  IN_PROGRESS: 'Sedang dikerjakan',
  COMPLETED: 'Selesai'
};

export class PreparationProgressSystem {
  constructor() {
    this.tasks = [];
    this.listeners = new Set();
    this.isCompleted = false;
    this.reset();
  }

  reset() {
    this.isCompleted = false;
    this.tasks = [
      {
        id: 'task-inspect-materials',
        title: 'Periksa bahan dan peralatan (Tombol F)',
        detail: 'Periksa minimal 3 bahan/alat untuk mengenal kegunaannya (0/3)',
        status: TASK_STATUS.IN_PROGRESS
      },
      {
        id: 'task-collect-fabric',
        title: 'Ambil potongan kain dasar (Tombol E)',
        detail: 'Kumpulkan kain dasar dari meja penyimpanan bahan',
        status: TASK_STATUS.NOT_STARTED
      },
      {
        id: 'task-collect-dye',
        title: 'Siapkan wadah & bahan pewarna alami',
        detail: 'Ambil wadah pewarna dan serbuk bahan pewarna alami',
        status: TASK_STATUS.NOT_STARTED
      },
      {
        id: 'task-collect-tool',
        title: 'Siapkan alat pengaplikasi warna',
        detail: 'Ambil alat gores/aplikasi warna dari meja bahan',
        status: TASK_STATUS.NOT_STARTED
      },
      {
        id: 'task-place-all',
        title: 'Tempatkan seluruh bahan di meja persiapan',
        detail: 'Letakkan kain, wadah, pewarna, dan alat pada slot meja persiapan (0/4)',
        status: TASK_STATUS.NOT_STARTED
      },
      {
        id: 'task-prepare-cloth',
        title: 'Lakukan aktivitas penyiapan permukaan kain',
        detail: 'Gunakan stasiun persiapan pada meja setelah seluruh bahan terpasang',
        status: TASK_STATUS.NOT_STARTED
      }
    ];
    this.notify();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    const summary = this.getSummary();
    this.listeners.forEach((cb) => cb(summary, this));
  }

  updateFromState({
    inspectedCount,
    hasFabric,
    hasBowl,
    hasPigment,
    hasTool,
    placedCount,
    totalRequired,
    clothPrepared
  }) {
    // 1. Periksa bahan
    const tInspect = this.tasks[0];
    const cappedInspect = Math.min(inspectedCount, 3);
    tInspect.detail = `Periksa minimal 3 bahan/alat untuk mengenal kegunaannya (${cappedInspect}/3)`;
    tInspect.status =
      cappedInspect >= 3
        ? TASK_STATUS.COMPLETED
        : cappedInspect > 0
        ? TASK_STATUS.IN_PROGRESS
        : TASK_STATUS.IN_PROGRESS;

    // 2. Kain dasar
    this.tasks[1].status = hasFabric ? TASK_STATUS.COMPLETED : TASK_STATUS.NOT_STARTED;

    // 3. Wadah & bahan pewarna
    if (hasBowl && hasPigment) {
      this.tasks[2].status = TASK_STATUS.COMPLETED;
    } else if (hasBowl || hasPigment) {
      this.tasks[2].status = TASK_STATUS.IN_PROGRESS;
    } else {
      this.tasks[2].status = TASK_STATUS.NOT_STARTED;
    }

    // 4. Alat aplikasi warna
    this.tasks[3].status = hasTool ? TASK_STATUS.COMPLETED : TASK_STATUS.NOT_STARTED;

    // 5. Tempatkan semua bahan
    const tPlace = this.tasks[4];
    tPlace.detail = `Letakkan kain, wadah, pewarna, dan alat pada slot meja persiapan (${placedCount}/${totalRequired})`;
    if (placedCount >= totalRequired) {
      tPlace.status = TASK_STATUS.COMPLETED;
    } else if (placedCount > 0) {
      tPlace.status = TASK_STATUS.IN_PROGRESS;
    } else {
      tPlace.status = TASK_STATUS.NOT_STARTED;
    }

    // 6. Aktivitas persiapan kain
    const tPrep = this.tasks[5];
    if (clothPrepared) {
      tPrep.status = TASK_STATUS.COMPLETED;
      this.isCompleted = true;
    } else if (placedCount >= totalRequired) {
      tPrep.status = TASK_STATUS.IN_PROGRESS;
    } else {
      tPrep.status = TASK_STATUS.NOT_STARTED;
    }

    this.notify();
  }

  getSummary() {
    const completedCount = this.tasks.filter((t) => t.status === TASK_STATUS.COMPLETED).length;
    const percentage = Math.round((completedCount / this.tasks.length) * 100);
    return {
      tasks: this.tasks,
      completedCount,
      totalCount: this.tasks.length,
      percentage,
      isCompleted: this.isCompleted
    };
  }
}