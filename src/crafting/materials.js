/**
 * Katalog Bahan dan Peralatan Tahap Persiapan (Bagian 5) — SARITA SIMULATOR
 * Catatan: Teks informasi budaya dan teknis di bawah ini disusun secara modular
 * agar mudah disesuaikan kembali berdasarkan referensi budaya Toraja yang terverifikasi.
 */

export const MATERIAL_ITEMS = {
  'obj-fabric-piece': {
    id: 'obj-fabric-piece',
    name: 'Potongan Kain Dasar',
    category: 'Bahan Utama',
    shortDesc: 'Media kain katun polos berwarna alami yang telah dibersihkan untuk proses penyiapan.',
    functionText: 'Berfungsi sebagai bidang dasar tempat permukaan kain diratakan dan disiapkan sebelum pemberian motif.',
    educationalNote: 'Dalam tradisi tekstil Toraja, kesiapan serat dan kerapatan tenunan kain dasar sangat memengaruhi ketajaman garis ragam hias yang akan dibuat.',
    isVerifiedReference: false,
    targetSpotId: 'motif-spot-1',
    requiredForPrep: true
  },
  'obj-material-bowl': {
    id: 'obj-material-bowl',
    name: 'Wadah Bahan Pewarna',
    category: 'Peralatan Wadah',
    shortDesc: 'Mangkuk kayu tradisional untuk menampung dan mencampur bahan pewarna.',
    functionText: 'Digunakan sebagai tempat penyiapan larutan pewarna agar mudah dijangkau saat proses aplikasi.',
    educationalNote: 'Wadah berbahan kayu atau tempurung dipilih karena tidak bereaksi dengan pigmen alami yang disiapkan.',
    isVerifiedReference: false,
    targetSpotId: 'motif-spot-2',
    requiredForPrep: true
  },
  'obj-natural-pigment': {
    id: 'obj-natural-pigment',
    name: 'Bahan Pewarna Alami',
    category: 'Bahan Pewarna',
    shortDesc: 'Serbuk pigmen alami berwarna cokelat-kemerahan yang disiapkan untuk pengolahan warna.',
    functionText: 'Bahan dasar pemberi warna yang dimasukkan ke dalam wadah pewarna pada meja persiapan.',
    educationalNote: 'Warna-warna khas Toraja seperti merah tanah, hitam, kuning, dan putih memiliki nilai filosofis yang erat dengan tradisi aluk dan kehidupan masyarakat Toraja.',
    isVerifiedReference: false,
    targetSpotId: 'motif-spot-3',
    requiredForPrep: true
  },
  'obj-simulation-tool': {
    id: 'obj-simulation-tool',
    name: 'Alat Pengaplikasi Warna & Gores',
    category: 'Alat Utama',
    shortDesc: 'Alat bantu genggam berujung runcing tumpul untuk menorehkan dan mengoleskan bahan pada kain.',
    functionText: 'Digunakan untuk meratakan permukaan persiapan serta mengaplikasikan bahan pada media kain.',
    educationalNote: 'Ketelitian kendali tangan saat memegang alat bantu menentukan kerapian garis tepi dan keseimbangan pola.',
    isVerifiedReference: false,
    targetSpotId: 'motif-spot-4',
    requiredForPrep: true
  },
  'obj-thread-spool': {
    id: 'obj-thread-spool',
    name: 'Gulungan Benang & Pengikat',
    category: 'Peralatan Pendukung',
    shortDesc: 'Gulungan benang katun merah alami sebagai perlengkapan pendukung penataan kain.',
    functionText: 'Digunakan sebagai perlengkapan pendukung untuk mengukur dan menandai batas tepi kain.',
    educationalNote: 'Benang katun dipintal dan digulung rapi agar mudah ditarik saat menentukan garis batas bidang kain.',
    isVerifiedReference: false,
    targetSpotId: null,
    requiredForPrep: false
  }
};

export function getMaterialMeta(itemId) {
  return MATERIAL_ITEMS[itemId] || null;
}

export function buildRichInspectDescription(itemId) {
  const meta = getMaterialMeta(itemId);
  if (!meta) return '';

  const refBadge = meta.isVerifiedReference
    ? '[Referensi Terverifikasi]'
    : '[Informasi Umum — Dapat Disesuaikan]';

  return (
    `${meta.shortDesc}\n\n` +
    `• Fungsi & Kegunaan: ${meta.functionText}\n` +
    `• Konteks Edukatif: ${meta.educationalNote} ${refBadge}`
  );
}