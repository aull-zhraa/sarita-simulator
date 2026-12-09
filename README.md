# 🏛️ SARITA SIMULATOR — 3D Interactive Educational Game

<text></text>

**Versi rilis yang dituju: 1.1**

Sarita Simulator adalah game edukasi 3D interaktif bertema budaya Toraja yang dikembangkan menggunakan JavaScript, Three.js, dan WebGL. Pemain dapat menjelajahi lingkungan permainan, mempelajari sejarah dan lima motif kain Sarita, mengikuti kuis, berinteraksi dengan NPC, membuat karya melalui sistem simulasi, dan memajang hasilnya di area galeri Tongkonan.

> README ini disusun berdasarkan pemeriksaan isi paket `Sarita-SimulatorV1.1.zip`. Karena arsip kode versi 1.0 tidak disertakan untuk dibandingkan secara langsung, daftar di bawah menjelaskan fitur dan penyempurnaan yang teridentifikasi pada paket 1.1, bukan klaim bahwa seluruh fitur tersebut baru pertama kali muncul pada versi 1.1.

## ✨ Fitur dan penyempurnaan pada paket 1.1

### 1. Alur pembelajaran budaya yang lebih terstruktur
- Halaman pengenalan budaya Toraja dan Rumah Tongkonan.
- Arsip atau buku sejarah Sarita dengan beberapa halaman materi.
- Informasi lima motif Sarita: Tau-Tau, Pa'tedong, Pa'tangke Lumu', Pa'bulu Londong, dan Pa'barre Allo.
- Kotak pajangan bermaterial kaca untuk menampilkan motif.
- Kuis edukasi dengan bank soal, pilihan jawaban, umpan balik, dan hasil evaluasi.

### 2. Sistem simulasi pembuatan karya
- Sistem persiapan alat dan bahan dengan penempatan objek pada area kerja.
- Sistem pemilihan motif.
- Sistem pewarnaan dengan palet warna dan pengaturan zona warna.
- Sistem finishing untuk membentuk kain hasil karya berdasarkan motif yang dipilih.
- Kain hasil simulasi dapat diambil dan dipajang pada titik pajang di area galeri.

### 3. Interaksi pemain dan NPC
- Kontrol pemain sudut pandang orang pertama.
- Sistem bidik dan interaksi dengan objek.
- Sistem mengambil, memegang, memeriksa, dan meletakkan objek.
- Animasi tangan untuk mendukung interaksi.
- NPC Ne' Rante sebagai pemandu tutorial dan dialog berdasarkan progres permainan.

### 4. Progres, penyimpanan, dan penyelesaian permainan
- Progres pembelajaran, pembuatan karya, dan galeri ditampilkan sebagai checkpoint.
- Progres penting disimpan menggunakan `SaveSystem` pada penyimpanan browser.
- Data kuis dan hasil karya dapat dipulihkan dari progres tersimpan.
- Modal akhir menampilkan ringkasan hasil pembelajaran dan karya yang dibuat.

### 5. Lingkungan 3D dan aset budaya Toraja
Paket ini menyertakan model GLB untuk:
- Rumah Tongkonan.
- Rumah Informasi.
- Rumah Produksi Tenun.
- Model sesepuh Toraja.
- Galeri Sarita di lingkungan Tongkonan.

Lingkungan juga dilengkapi dekorasi, pencahayaan, area luar ruang, interior, dan penataan ruang kerja serta ruang pembelajaran.

### 6. Antarmuka dan audio
- Panel informasi motif, buku sejarah, kuis, dialog NPC, inventaris, persiapan, dan inspeksi objek.
- Menu jeda dan modal akhir permainan.
- Sistem audio untuk langkah kaki, pengambilan dan peletakan objek, inspeksi, goresan kuas, serta tanda penyelesaian langkah.

## 🎨 Lima motif Sarita

Materi motif dikonfigurasi dalam `src/config/motifData.js`.

| Motif | Keterangan visual pada materi game |
|---|---|
| Tau-Tau | Motif figuratif yang menggambarkan sosok manusia atau orang-orangan. |
| Pa'tedong | Motif fauna yang menggambarkan kerbau. |
| Pa'tangke Lumu' | Motif flora yang menggambarkan tanaman lumut. |
| Pa'bulu Londong | Motif fauna yang menggambarkan bulu ayam jantan. |
| Pa'barre Allo | Motif kosmos atau alam yang menyerupai matahari. |

## 🛠️ Teknologi

- **JavaScript ES Modules** — logika game dan sistem interaksi.
- **Three.js `^0.170.0`** — grafika 3D berbasis WebGL.
- **Vite `^6.0.0`** — server pengembangan dan proses build.
- **HTML5 & CSS3** — struktur halaman dan antarmuka.
- **GLB** — format model 3D.

## 📂 Struktur Direktori

```text
Sarita-SimulatorV.1.1/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── models/
│   │   ├── environment/
│   │   ├── rumah_informasi.glb
│   │   ├── rumah_produksi_tenun.glb
│   │   ├── sesepuh_toraja.glb
│   │   └── tongkonan_sarita_gallery.glb
│   └── textures/
│       └── motifs/
└── src/
    ├── config/
    ├── core/
    ├── crafting/
    ├── environment/
    ├── interaction/
    ├── npc/
    ├── player/
    ├── systems/
    ├── ui/
    └── main.js
```

## 🚀 Cara Menjalankan

### Persyaratan
- Node.js versi yang kompatibel dengan Vite 6.
- npm.
- Browser modern dengan dukungan WebGL.

### Instalasi dan menjalankan game

1. Ekstrak arsip proyek.
2. Buka terminal pada folder proyek yang berisi `package.json`.
3. Instal dependensi:

   ```bash
   npm install
   ```

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

5. Buka alamat lokal yang ditampilkan Vite pada terminal.

### Build dan preview

Build untuk produksi:

```bash
npm run build
```

Menjalankan preview hasil build:

```bash
npm run preview
```

## 🗂️ File Konfigurasi Penting

| File | Fungsi |
|---|---|
| `src/config/gameConfig.js` | Konfigurasi fase game, kamera, pemain, batas dunia, Tongkonan, galeri, dan NPC. |
| `src/config/modelConfig.js` | Daftar model, penempatan, dan konfigurasi model 3D. |
| `src/config/motifData.js` | Materi budaya, lima motif, panduan kontrol, informasi aplikasi, dan bank soal. |
| `src/config/npcDialogData.js` | Informasi dan halaman dialog NPC sesepuh. |
| `src/crafting/preparation.js` | Sistem persiapan alat dan bahan. |
| `src/crafting/motifSystem.js` | Sistem pemilihan motif. |
| `src/crafting/coloringSystem.js` | Palet warna dan zona pewarnaan. |
| `src/crafting/finishingSystem.js` | Pembentukan kain hasil karya dan penempatan di galeri. |
| `src/systems/saveSystem.js` | Penyimpanan dan pemulihan progres. |
| `src/systems/progress.js` | Perhitungan progres persiapan. |
| `src/main.js` | Inisialisasi dan integrasi sistem utama game. |

## 🎮 Panduan Kontrol

Kontrol yang dikonfigurasi pada game meliputi:
- **W, A, S, D** — bergerak.
- **Mouse** — mengarahkan pandangan.
- **E** — melakukan interaksi pada objek atau NPC yang sedang dibidik.
- **Shift** — berlari.
- **ESC** — membuka atau mengelola menu jeda sesuai konteks permainan.

Petunjuk yang tampil di dalam game tetap menjadi acuan utama untuk kontrol pada setiap panel dan objek.

## 🧪 Catatan Versi dan Validasi

- Arsip yang diperiksa bernama `Sarita-SimulatorV1.1.zip` dan berisi struktur proyek Vite serta modul-modul game di atas.
- Pada `package.json`, nilai `version` masih `1.0.0`.
- Pada `src/config/gameConfig.js`, `GAME_CONFIG.version` juga masih `1.0.0`.

**Sebelum menerbitkan rilis GitHub v1.1.0**, sesuaikan kedua metadata versi tersebut menjadi `1.1.0` agar konsisten dengan nama rilis. README ini tidak menyatakan build atau pengujian browser berhasil karena proses pengujian tersebut belum dijalankan dalam pemeriksaan arsip ini.

## 👥 Anggota Kelompok

Proyek dikembangkan oleh **Sarita Craftworks** untuk Mata Kuliah Grafika Komputer.

| Nama Lengkap | NIM | Peran / Kontribusi |
|---|---|---|
| **Auliya Azzahra** | `47226011` | Ketua & Pemrogram |
| **Muhammad Izyan Nabeel** | `47226004` | Pemrogram & Create Assets |
| **Nabila** | `47226015` | Pengatur Audio & Riset |
| **Alyah Ramadhani** | `47226016` | Testing & Kuesioner |

## 📬 Kontak

**Sarita Craftworks**  
Email: [saritacraftworks@gmail.com](mailto:saritacraftworks@gmail.com)

## 📄 Lisensi

Proyek menggunakan lisensi MIT apabila berkas `LICENSE` disertakan pada repositori. Silakan merujuk berkas lisensi tersebut untuk ketentuan penggunaan dan distribusi.
