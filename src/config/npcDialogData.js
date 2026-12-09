export const ELDER_NPC_INFO = {
  id: 'npc-toraja-elder',
  name: "Ne' Rante (Sesepuh Pembimbing)",
  role: 'Tetua & Pendamping Edukasi Budaya Toraja'
};

/**
 * Dialog Ne' Rante (V1.12) — bertahap, singkat, dan sesuai tahap produksi.
 *
 * progressState: {
 *   quizCompleted, tutorialCompleted, productionStep (0..6),
 *   finishingCompleted, displayedInGallery
 * }
 * productionStep: 0 = Stasiun 1, 1–2 = Stasiun 2, 3–4 = Stasiun 3, 5 = Stasiun 4, 6 = selesai.
 * gesture: 'point' -> Ne' Rante menunjuk (alat/bahan), selain itu gerak tangan menjelaskan.
 * actionType halaman terakhir dikirim ke onNpcDialogAction:
 *   'start_practice' | 'open_crafting' | 'close' | 'OPEN_ENDING'
 */
export function getElderDialogPages(progressState = {}) {
  const speaker = ELDER_NPC_INFO.name;
  const page = (stageLabel, text, extra = {}) => ({ speaker, stageLabel, text, actionType: 'next', ...extra });
  const finish = (pages, actionType = 'close') => {
    pages[pages.length - 1].actionType = actionType;
    return pages;
  };

  const galleryCount = Number(progressState.galleryCount) || 0;

  if (progressState.finishingCompleted || progressState.productionStep >= 6) {
    return finish([
      page('Tahap Akhir', 'Indah sekali! Motif dan warnanya rapi, dan kainnya sudah kering sempurna.'),
      page('Tahap Akhir', 'Ambil kain di Meja Proses Awal di dekatku dengan tombol E.', { gesture: 'point' }),
      page('Tahap Akhir', 'Bawa ke Rumah Tongkonan di ujung jalan utama, lalu tekan E pada salah satu display kain untuk memajangnya.')
    ]);
  }

  if (!progressState.quizCompleted) {
    return finish([
      page('Perkenalan', "Salama'! Saya Ne' Rante. Saya akan membimbingmu membuat kain Sarita Toraja."),
      page('Tahap 1 • Belajar Dahulu', 'Sebelum mulai, kunjungi Rumah Informasi: baca Arsip Budaya dan pelajari lima motif Sarita.'),
      page('Tahap 1 • Belajar Dahulu', 'Setelah itu jawab kuis di podium. Kembalilah ke sini bila sudah selesai.')
    ]);
  }

  const step = Number(progressState.productionStep) || 0;

  // V1.13: produksi berulang — sudah ada kain di galeri dan meja kerja siap lagi.
  if (galleryCount > 0 && step <= 1) {
    return finish([
      page('Galeri Tongkonan', `Sudah ${galleryCount} kain Sarita karyamu terpajang di Galeri Rumah Tongkonan. Luar biasa!`),
      page('Kain Berikutnya', `Meja kerja sudah bersih dan alat serta bahan tersedia lagi. Mari membuat kain ke-${Number(progressState.clothNumber) || galleryCount + 1} dengan motif yang berbeda.`, { gesture: 'point' })
    ], 'open_crafting');
  }

  if (!progressState.tutorialCompleted) {
    return finish([
      page('Perkenalan', "Salama'! Selamat datang di Ruang Produksi Kain Sarita. Saya Ne' Rante."),
      page('Konsep Produksi', 'Kain Sarita di sini dibuat dengan menerapkan warna dan motif langsung pada kain blacu — bukan ditenun.'),
      page('Alur Empat Stasiun', 'Ada empat stasiun: persiapan alat & bahan, pengolahan pengantik & pewarna, pencelupan & pola, lalu penerapan motif & finishing.'),
      page('Stasiun 1', 'Mulailah dari Meja Bahan dan Meja Peralatan. Arahkan crosshair ke objek, tekan E untuk mengambil dan F untuk membaca fungsinya.', { gesture: 'point' }),
      page('Stasiun 1', 'Letakkan setiap objek di Meja Proses Awal di dekatku. Setelah 19 objek terkumpul, Stasiun 2 terbuka otomatis.')
    ], 'start_practice');
  }

  const guide = {
    0: [
      page('Stasiun 1 • Persiapan', 'Kumpulkan semua alat dan bahan: delapan bahan di Meja Bahan dan sebelas alat di Meja Peralatan.', { gesture: 'point' }),
      page('Stasiun 1 • Persiapan', 'Tekan F untuk memeriksa fungsi setiap objek. Stasiun 2 akan terbuka otomatis.')
    ],
    1: [
      page('Stasiun 2 • Pengantik', 'Sekarang kita membuat larutan pengantik di Meja Kerja Produksi dekat dinding.', { gesture: 'point' }),
      page('Stasiun 2 • Aktivitas 1', 'Masukkan enam bahan — kulit kayu cendana, gambir, kapur sirih, bangle, daun sirih, dan daun bilante — ke panci, lalu aduk dengan sendok kayu.'),
      page('Stasiun 2 • Aktivitas 2–3', 'Rebus di tungku, saring ke ember, tumbuk temulawak, lalu campurkan ke larutan.')
    ],
    2: [
      page('Stasiun 2 • Aktivitas 4', 'Pengantik sudah jadi. Kini buat pewarna merah dari kulit kayu cendana di wajan.', { gesture: 'point' }),
      page('Stasiun 2 • Aktivitas 4', 'Aduk dengan sendok besi, rebus, tuang ke piring, lalu siapkan bambu kecil sebagai kuas.')
    ],
    3: [
      page('Stasiun 3 • Pencelupan', 'Celupkan kain blacu ke larutan pengantik di ember, lalu jemur di rak.', { gesture: 'point' }),
      page('Stasiun 3 • Pencelupan', 'Ulangi tiga kali agar warna dasar meresap dan stabil.')
    ],
    4: [
      page('Stasiun 3 • Pola', 'Bentangkan kain, rapikan tepinya dengan gunting, lalu gambar pola dengan pensil.'),
      page('Stasiun 3 • Pola', 'Pilih satu dari lima motif: Tau-Tau\', Pa\'tedong, Pa\'tangke Lumu\', Pa\'bulu Londong, atau Pa\'barre Allo.')
    ],
    5: [
      page('Stasiun 4 • Motif', 'Ratakan kain dan dekatkan piring pewarna cendana.', { gesture: 'point' }),
      page('Stasiun 4 • Motif', 'Celupkan ujung bambu, oleskan garis tepi dahulu, kemudian bidang motif mengikuti pola.'),
      page('Stasiun 4 • Finishing', 'Jemur kain hingga kering, lalu periksa hasil akhirnya.')
    ]
  };
  const pages = guide[Math.min(5, Math.max(0, step))] || guide[0];
  return finish(pages.map((p) => ({ ...p })), step === 0 ? 'close' : 'open_crafting');
}
