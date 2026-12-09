export const ELDER_NPC_INFO = {
  id: 'npc-toraja-elder',
  name: "Ne' Rante (Sesepuh Pembimbing)",
  role: 'Tetua & Pendamping Edukasi Budaya Toraja'
};

/**
 * Halaman dialog Ne' Rante, disesuaikan dengan kemajuan pemain.
 * progressState: {
 *   quizCompleted, preparationCompleted, finishingCompleted, displayedInGallery
 * }
 * actionType halaman terakhir dikirim ke onNpcDialogAction:
 *   'start_practice' | 'open_crafting' | 'close' | 'OPEN_ENDING'
 */
export function getElderDialogPages(progressState = {}) {
  const speaker = ELDER_NPC_INFO.name;

  // Sudah dipajang di galeri
  if (progressState.displayedInGallery) {
    return [
      {
        speaker,
        stageLabel: 'Simulasi Selesai',
        text: 'Kain Sarita karyamu kini terpasang dengan anggun di Galeri Rumah Tongkonan. Kamu dapat mendekatinya kapan saja untuk melihat hasil karyamu.',
        actionType: 'next'
      },
      {
        speaker,
        stageLabel: 'Simulasi Selesai',
        text: 'Mau melihat ringkasan pencapaian simulasi? Tekan tombol di bawah.',
        actionType: 'OPEN_ENDING'
      }
    ];
  }

  // Kain sudah jadi -> arahkan ke galeri
  if (progressState.finishingCompleted) {
    return [
      {
        speaker,
        stageLabel: 'Tahap Akhir • Pameran di Tongkonan',
        text: 'Selamat! Kain Sarita karyamu telah selesai dengan komposisi motif dan perpaduan warna yang rapi.',
        actionType: 'next'
      },
      {
        speaker,
        stageLabel: 'Tahap Akhir • Pameran di Tongkonan',
        text: 'Ambil kain di Meja Persiapan dengan tombol E, lalu bawa ke Galeri di dalam Rumah Tongkonan (ikuti jalan utama sampai ke ujung, lalu naik tangga rumah adat) dan tekan E pada salah satu display kain untuk memajangnya.',
        actionType: 'close'
      }
    ];
  }

  // Persiapan selesai -> buka Meja Motif & Pewarnaan
  if (progressState.preparationCompleted) {
    return [
      {
        speaker,
        stageLabel: 'Tahap Motif, Pewarnaan & Finishing',
        text: 'Bagus sekali! Seluruh bahan dan media kain sudah siap di meja kerja. Kini saatnya memilih ragam hias Sarita.',
        actionType: 'next'
      },
      {
        speaker,
        stageLabel: 'Tahap Motif, Pewarnaan & Finishing',
        text: "Pilih satu dari lima motif (Tau-Tau', Pa'tedong, Pa'tangke Lumu', Pa'bulu Londong, atau Pa'barre Allo), atur pengulangan dan warnanya, lalu tekan Selesaikan & Finishing.",
        actionType: 'open_crafting'
      }
    ];
  }

  // Tutorial awal sebelum proses menenun dimulai
  const pages = [
    {
      speaker,
      stageLabel: 'Perkenalan & Bimbingan Awal',
      text: "Salama'! Selamat datang di Ruang Proses Menenun. Saya Ne' Rante, sesepuh yang akan mendampingimu membuat kain Sarita Toraja langkah demi langkah.",
      actionType: 'next'
    }
  ];

  if (!progressState.quizCompleted) {
    pages.push({
      speaker,
      stageLabel: 'Tahap 1 • Pelajari Budaya Sarita',
      text: 'Sebelum memulai produksi, silakan menuju Rumah Informasi. Baca Arsip Budaya Toraja, pelajari kelima display motif, kemudian jawab 10 soal pada podium kuis. Setelah tahap pembelajaran selesai, kembalilah ke sini untuk memulai proses pembuatan kain.',
      actionType: 'close'
    });
    return pages;
  }

  pages.push(
    {
      speaker,
      stageLabel: 'Langkah 1 • Ambil & Periksa Bahan',
      text: 'Di Meja Penyimpanan (meja sebelah kiri) ada lima bahan: kain dasar, wadah pewarna, bahan pewarna alami, alat pengaplikasi warna, dan gulungan benang. Arahkan titik tengah layar ke benda, tekan F untuk memeriksa (minimal 3 benda) dan E untuk mengambil.',
      actionType: 'next'
    },
    {
      speaker,
      stageLabel: 'Langkah 2 • Susun di Meja Persiapan',
      text: 'Bawa empat bahan utama (kain dasar, wadah pewarna, pewarna alami, dan alat) ke Meja Persiapan di sebelah kanan, lalu tekan E untuk meletakkannya. Jika salah ambil, tekan R untuk mengembalikan benda ke tempat semula.',
      actionType: 'next'
    },
    {
      speaker,
      stageLabel: 'Langkah 3 • Ratakan Kain',
      text: 'Setelah empat bahan utama berada di meja, tekan E pada meja untuk meratakan serat kain dasar. Tekan E sekali lagi untuk membuka Meja Motif, Pewarnaan & Finishing.',
      actionType: 'next'
    },
    {
      speaker,
      stageLabel: 'Langkah 4 • Motif, Warna & Finishing',
      text: "Pilih motif (Tau-Tau', Pa'tedong, Pa'tangke Lumu', Pa'bulu Londong, atau Pa'barre Allo), atur pengulangan dan skala, beri warna pada setiap bagian kain, lalu tekan Selesaikan & Finishing.",
      actionType: 'next'
    },
    {
      speaker,
      stageLabel: 'Langkah 5 • Pajang di Tongkonan',
      text: 'Kain yang sudah jadi akan muncul di Meja Persiapan. Ambil dengan tombol E, bawa keluar ruangan lewat jalan utama ke arah Rumah Tongkonan, lalu naik ke Galeri di dalam Rumah Tongkonan dan tekan E pada salah satu display kain untuk memajangnya.',
      actionType: 'start_practice'
    }
  );

  return pages;
}
