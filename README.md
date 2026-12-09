# 🏛️ SARITA SIMULATOR — 3D Interactive Educational Game

**Paket proyek:** `sarita-simulator`  
**Versi pada `package.json`:** `1.15.0`  
**Basis pembaruan:** Versi `2.0`

Sarita Simulator adalah game edukasi 3D interaktif yang mengangkat budaya Toraja. Game dikembangkan menggunakan JavaScript ES Modules, Three.js, WebGL, dan Vite. Pemain dapat menjelajahi lingkungan Toraja, mempelajari sejarah serta lima motif Sarita, mengikuti kuis, menjalankan simulasi proses pembuatan kain secara bertahap, dan memajang hasil karya di galeri.

## Pembaruan setelah versi 1.1

Berdasarkan pemeriksaan source code dan struktur arsip yang diberikan, pembaruan utama yang tampak adalah:

### 1. Simulasi produksi kain menjadi lebih rinci dan interaktif

Proses produksi tidak hanya berupa pemilihan motif dan pewarnaan melalui panel. `ProductionSimulation` mengatur interaksi objek, validasi urutan tindakan, animasi, dan progres aktivitas pada Stasiun 2–4.

**Stasiun 1 — Persiapan alat dan bahan**
- Menyiapkan 19 objek alat dan bahan.
- Objek diambil dari meja bahan atau meja peralatan.
- Objek dipindahkan ke meja proses awal.
- Sistem mencatat objek yang sudah dikumpulkan dan progres persiapan.

**Stasiun 2 — Pengolahan bahan pengantik dan pewarna cendana**
- Memasukkan enam bahan pengantik ke panci.
- Mengaduk campuran menggunakan sendok kayu.
- Menyalakan tungku dan memasak campuran.
- Menyaring rebusan ke ember.
- Menumbuk temulawak dan mencampurkannya ke larutan.
- Mengolah pewarna kulit kayu cendana menggunakan wajan.
- Menuangkan pewarna ke piring dan menyiapkan bambu sebagai alat pengoles.

**Stasiun 3 — Pencelupan kain dan pembuatan pola**
- Membentangkan kain blacu.
- Mencelupkan kain ke larutan pengantik.
- Menjemur kain dan mengulangi pencelupan hingga tiga siklus.
- Membentangkan kain untuk proses berikutnya.
- Merapikan tepi kain menggunakan gunting.
- Menggambar pola motif menggunakan pensil.

**Stasiun 4 — Penerapan motif dan finishing**
- Meratakan kain dan memasang pemberat.
- Menyiapkan pewarna cendana.
- Mengambil bambu sebagai alat pengoles.
- Mengoleskan warna pada garis tepi kain.
- Mengoleskan warna mengikuti pola motif.
- Menjemur kain bermotif hingga kering.
- Memeriksa hasil akhir.

### 2. Validasi tindakan dan urutan proses

- Setiap aktivitas memeriksa objek dan tahap yang sedang aktif sebelum tindakan diterima.
- Objek yang tidak sesuai dengan langkah aktif tidak langsung memajukan progres.
- Animasi proses dijalankan menggunakan sequencer berbasis delta time.
- Sistem menyediakan informasi objek yang diperbolehkan untuk langkah aktif.
- Progres aktivitas diperbarui berdasarkan penyelesaian simulasi, bukan sekadar menekan tombol checklist.

### 3. HUD simulasi dan petunjuk tindakan

- Penambahan HUD simulasi dengan tampilan ringkas dan detail.
- Informasi stasiun, aktivitas, instruksi, bahan, dan tahapan ditampilkan sesuai langkah aktif.
- Indikator progres digunakan untuk aktivitas yang memiliki cakupan pengerjaan, seperti pengolesan garis tepi dan motif.
- Petunjuk tombol interaksi menyesuaikan objek dan kondisi simulasi.

### 4. Produksi kain berulang dan koleksi galeri

- Setelah kain selesai dipajang, meja produksi dapat disiapkan kembali untuk membuat kain berikutnya.
- Motif dapat dipilih kembali untuk produksi selanjutnya.
- Sistem galeri mendukung beberapa kain pada display yang berbeda.
- Data hasil karya dan nomor kain disimpan untuk pemulihan koleksi.
- Kain yang sudah dipajang tidak dihapus ketika proses produksi berikutnya dimulai.

### 5. Pemulihan progres dan kompatibilitas simpanan

- Progres workflow dan simulasi disimpan secara terpisah sebagai bagian dari data permainan.
- Sistem mencoba memulihkan tahap simulasi ketika game dibuka kembali.
- Terdapat penanganan untuk simpanan dari versi workflow sebelumnya.
- Data koleksi galeri dapat dipulihkan ke titik pajang masing-masing.
- Sistem menyediakan tindakan reset progres melalui menu jeda.

### 6. Penyempurnaan pengalaman eksplorasi

- Penambahan HUD eksplorasi yang menampilkan identitas game.
- Tombol suara dan jeda tersedia pada HUD.
- Penambahan kamera drone untuk tampilan menu utama.
- Transisi dari panorama drone menuju sudut pandang pemain dibuat lebih halus.
- Musik latar menggunakan aset audio `marendeng.mp3`.
- Pengaturan suara mengikuti preferensi permainan yang tersimpan.
- Objek simulasi yang jumlahnya banyak diatur agar hanya dirender ketika kamera berada dekat ruang produksi.

### 7. Penyempurnaan aset dan lingkungan

Arsip memuat model 3D untuk mendukung simulasi, antara lain:
- Panci dan wajan.
- Ember dan saringan.
- Sendok kayu dan sendok besi.
- Alat penumbuk.
- Gunting, pensil, dan bambu kecil.
- Kain blacu.
- Kulit kayu cendana, gambir, kapur sirih, bangle, temulawak, daun sirih, dan daun bilante.
- Rumah Tongkonan, Rumah Informasi, Rumah Produksi, serta model sesepuh Toraja.

Model disimpan dalam format GLB pada direktori `public/models/`.

## Materi budaya dan motif Sarita

Game menyediakan materi sejarah, informasi budaya, dan lima motif Sarita yang dikonfigurasi melalui `src/config/motifData.js`:

1. Tau-Tau
2. Pa'tedong
3. Pa'tangke Lumu'
4. Pa'bulu Londong
5. Pa'barre Allo

Tekstur dan gambar materi pendukung tersedia pada `public/textures/motifs/`.

## Teknologi

- **JavaScript ES Modules**
- **Three.js `^0.170.0`**
- **Vite `^6.0.0`**
- **WebGL**
- **HTML5 & CSS3**
- **GLB** untuk model 3D

## Struktur Direktori

```text
sarita-simulator-main/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── vercel.json
├── public/
│   ├── audio/
│   │   └── music/
│   │       └── marendeng.mp3
│   ├── models/
│   │   ├── environment/
│   │   └── *.glb
│   └── textures/
│       └── motifs/
├── src/
│   ├── config/
│   ├── core/
│   ├── crafting/
│   ├── environment/
│   ├── interaction/
│   ├── npc/
│   ├── player/
│   ├── systems/
│   ├── ui/
│   ├── world/
│   ├── main.js
│   └── style.css
└── tests/
    ├── browser/
    ├── v1_12/
    └── v1_13/
```

## Modul penting

| File | Fungsi |
|---|---|
| `src/crafting/saritaProductionWorkflow.js` | Mengatur urutan workflow produksi Stasiun 1–4, progres, panel, dan penyimpanan workflow. |
| `src/crafting/productionSimulation.js` | Simulasi 3D, validasi tindakan, urutan aktivitas, animasi, dan progres Stasiun 2–4. |
| `src/crafting/preparation.js` | Sistem persiapan 19 alat dan bahan. |
| `src/crafting/coloringSystem.js` | Palet warna dan zona warna kain. |
| `src/crafting/motifSystem.js` | Pemilihan motif dan pengaturan pola. |
| `src/crafting/finishingSystem.js` | Pembentukan hasil kain dan koleksi pajangan galeri. |
| `src/systems/saveSystem.js` | Penyimpanan dan pemulihan data melalui browser local storage. |
| `src/systems/audioSystem.js` | Pengelolaan audio permainan. |
| `src/ui/UIManager.js` | Pengelolaan antarmuka, HUD, jeda, dan petunjuk interaksi. |
| `src/config/gameConfig.js` | Konfigurasi permainan, pemain, kamera, lingkungan, galeri, dan NPC. |
| `src/main.js` | Inisialisasi dan integrasi sistem utama game. |

## Cara Menjalankan

### Persyaratan
- Node.js.
- npm.
- Browser modern dengan dukungan WebGL.

### Instalasi

1. Ekstrak ZIP proyek.
2. Buka terminal pada folder yang berisi `package.json`.
3. Instal dependensi:

   ```bash
   npm install
   ```

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

5. Buka alamat lokal yang ditampilkan pada terminal.

### Build produksi

```bash
npm run build
```

### Preview hasil build

```bash
npm run preview
```

## Kontrol permainan

Kontrol utama yang digunakan:
- **W, A, S, D** — bergerak.
- **Mouse** — mengarahkan pandangan.
- **E** — berinteraksi atau melakukan tindakan pada objek yang dituju.
- **F** — memeriksa informasi objek.
- **R** — mengembalikan objek yang sedang dipegang pada konteks simulasi.
- **Q** — keluar dari tampilan panel simulasi.
- **Shift** — berlari.
- **ESC** — membuka atau mengelola menu jeda sesuai konteks permainan.

Ikuti petunjuk yang tampil pada HUD karena tombol yang tersedia dapat berbeda menurut aktivitas.

## Pengujian

Arsip menyertakan direktori pengujian browser dan pengujian alur versi internal:
- `tests/browser/`
- `tests/v1_12/`
- `tests/v1_13/`

Dokumentasi `tests/v1_12/README.md` menjelaskan pengujian alur Stasiun 1–4, pemuatan ulang saat proses berlangsung, pemulihan simpanan versi sebelumnya, serta kontrol interaksi. Keberadaan skrip pengujian tidak dengan sendirinya membuktikan bahwa seluruh pengujian telah berhasil dijalankan pada rilis ini.

**Status validasi pada pembuatan README:** source code dan struktur arsip telah diperiksa. Perintah `npm install`, `npm run build`, dan pengujian browser belum dijalankan sebagai bagian dari pemeriksaan dokumentasi ini.

## Anggota Kelompok

Proyek dikembangkan oleh **Sarita Craftworks** untuk Mata Kuliah Grafika Komputer.

| Nama Lengkap | NIM | Peran / Kontribusi |
|---|---|---|
| **Auliya Azzahra** | `47226011` | Ketua & Pemrogram |
| **Muhammad Izyan Nabeel** | `47226004` | Pemrogram & Create Assets |
| **Nabila** | `47226015` | Pengatur Audio & Riset |
| **Alyah Ramadhani** | `47226016` | Testing & Kuesioner |

## Kontak

**Sarita Craftworks**  
Email: [saritacraftworks@gmail.com](mailto:saritacraftworks@gmail.com)

## Lisensi

Repositori menyertakan berkas `LICENSE`. Silakan baca berkas tersebut untuk mengetahui ketentuan penggunaan, modifikasi, dan distribusi proyek.
