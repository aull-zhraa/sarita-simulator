# 🏛️ Sarita Simulator — 3D Interactive Simulation

**Versi Game: 1.0**

Sarita Simulator merupakan proyek **Tugas Akhir Mata Kuliah Grafika Komputer** yang dikembangkan menggunakan JavaScript, WebGL, dan **Three.js**. Game ini menghadirkan lingkungan 3D interaktif di dalam browser dengan unsur budaya lokal Toraja, termasuk arsitektur tradisional Tongkonan dan aset 3D pendukung.

## ✨ Fitur Utama

- **Lingkungan 3D interaktif:** Pemain dapat menjelajahi area permainan dan berinteraksi dengan objek.
- **Model 3D:** Memuat aset dengan format `.glb`, termasuk model lingkungan dan objek permainan.
- **Pencahayaan dan bayangan:** Menggunakan pencahayaan 3D untuk membangun suasana serta kedalaman visual.
- **Kontrol kamera dan pemain:** Mendukung navigasi di lingkungan permainan.
- **Sistem interaksi:** Pemain dapat membidik objek, menjalankan interaksi, mengambil kain, dan menempatkan hasilnya pada area pajangan.
- **NPC dan tutorial:** NPC Ne' Rante memberikan tutorial proses dalam lima langkah sesuai progres pemain.
- **Ruang dan lingkungan bertema Toraja:** Menghadirkan area permainan, Rumah Informasi, Ruang Proses Menenun, serta kompleks Tongkonan dan pekarangannya.
- **Panel informasi motif:** Menampilkan informasi motif dengan petunjuk kontrol yang terintegrasi.

## 🛠️ Teknologi yang Digunakan

- **Three.js:** Library JavaScript untuk membuat dan merender grafika 3D berbasis WebGL.
- **JavaScript:** Bahasa pemrograman utama untuk logika permainan dan interaksi.
- **Vite:** Development server dan alat build proyek.
- **HTML5 & CSS3:** Struktur halaman dan tampilan antarmuka pengguna.
- **GLB:** Format aset model 3D yang digunakan dalam permainan.

## 🧰 Persyaratan

Pastikan perangkat telah memiliki:

- [Node.js](https://nodejs.org/)
- npm (biasanya terpasang bersama Node.js)
- Browser modern yang mendukung WebGL

## 🚀 Cara Menjalankan Game

Buka terminal pada folder utama proyek, kemudian jalankan perintah berikut:

1. **Instal dependensi**

   ```bash
   npm install
   ```

2. **Jalankan server pengembangan**

   ```bash
   npm run dev
   ```

3. **Buka game**

   Buka alamat lokal yang ditampilkan oleh Vite pada terminal, biasanya `http://localhost:5173`.

4. **Build untuk produksi (opsional)**

   ```bash
   npm run build
   ```

   Hasil build akan dibuat sesuai konfigurasi Vite dan siap disiapkan untuk proses deployment.

## 📝 Catatan Perbaikan — Versi Game 1.0

Bagian ini merangkum perbaikan dan penyempurnaan yang diterapkan pada proyek untuk versi 1.0.

### 1. Perbaikan tabrakan lingkungan dan jalur menuju Tongkonan

**Masalah:**
- Pemain terhalang di jalan dan tidak dapat mencapai Tongkonan.
- Collider beberapa objek terdaftar pada koordinat lokal karena matriks grup induk belum diperbarui.
- Pohon dapat membentuk penghalang tak terlihat yang bertumpuk.
- Collider Tongkonan terlalu besar karena menggunakan bounding box seluruh model, termasuk bagian atap.

**Perbaikan:**
- Pembaruan matriks dunia dilakukan dari akar hierarki agar posisi collider mengikuti transformasi grup induk.
- Ditambahkan fungsi `addBox()` untuk membuat collider secara eksplisit.
- Objek dengan `userData.noCollide` dapat dikecualikan dari tabrakan.
- Ditambahkan mekanisme `pushOut` untuk membantu pemain keluar dari kondisi tersangkut.
- Collider Tongkonan menggunakan footprint lantai (`Dek_LantaiBanua`) dengan margin, bukan keseluruhan bounding box model.

### 2. Perbaikan interaksi kain pada Meja Persiapan

**Masalah:**
- Kain tidak dapat diambil karena zona interaksi `prepTableZone` menutupi kain dan bahan di atas meja.
- Raycast mengenai zona meja terlebih dahulu sehingga interaksi pengambilan objek tidak berjalan.
- Kain terlalu tipis dan bertumpuk dengan bahan yang telah diletakkan.

**Perbaikan:**
- Tinggi zona interaksi meja dibatasi hingga `Y ≤ 0,87`.
- Model kain dibuat lebih tebal dengan bentuk terlipat, pita emas, dan rumbai.
- Ditambahkan kotak bidik yang tidak terlihat untuk membantu pemilihan kain.
- Bahan yang sudah digunakan disembunyikan setelah kain selesai dibuat.
- Pose kain saat dipegang disesuaikan agar motif menghadap kamera.

### 3. Perbaikan penyimpanan kain pada area pajangan

**Masalah:**
- Stand galeri berada di dalam collider Tongkonan.
- Setelah kain dipajang, data interaksi kain masih tertinggal sehingga muncul target interaksi yang tidak terlihat atau disebut “kain hantu”.

**Perbaikan:**
- Stand galeri dipindahkan ke pekarangan, di sisi jalur batu.
- Ditambahkan titik penempatan kain (`galleryAnchor`) dan bingkai pajangan.
- Entri interaksi kain dihapus setelah kain berhasil dipajang.
- Sistem mencegah pembuatan kain ganda.

### 4. Perbaikan bidikan objek yang terhalang dinding

**Masalah:**

Fungsi `setOccluderMeshes` telah disiapkan, tetapi belum digunakan untuk memeriksa apakah target interaksi terhalang dinding.

**Perbaikan:**

`InteractionManager.isOccluded()` digunakan untuk memeriksa penghalang sebelum suatu objek dinyatakan sebagai target bidikan.

### 5. Penyesuaian NPC dan tutorial

**Masalah:**

NPC Ne' Rante sebelumnya berada di pelataran Tongkonan, bukan di area proses menenun.

**Perbaikan:**
- NPC Ne' Rante dipindahkan ke Ruang Proses Menenun melalui konfigurasi `NPC_CONFIG`.
- Dialog tutorial disusun menjadi lima langkah dan mengikuti progres permainan.
- Papan tutorial ditambahkan pada dinding selatan.
- Petunjuk tutorial ditampilkan secara otomatis ketika pemain pertama kali memasuki ruangan.

### 6. Penyempurnaan lingkungan dan stabilitas pergerakan

- Perhitungan bounding box panggung dan dinding belakang pada `src/environment/modelBuildings.js` dipindahkan ke koordinat lokal root model. Penyesuaian ini menangani model Rumah Informasi yang diputar -90°.
- Ditambahkan permukaan tanah pada pot tanaman.
- Pada `src/environment/environmentCollision.js`, pergerakan pemain diproses melalui sub-langkah maksimal sekitar `0,12` unit untuk mengurangi kemungkinan pemain menembus collider tipis saat sprint atau ketika FPS turun.
- Mekanisme sliding pada sumbu X/Z tetap dipertahankan.

### 7. Penyempurnaan panel motif dan input keyboard

- Petunjuk penutupan panel motif hanya menampilkan tombol **E**.
- Tombol **E** digunakan untuk menutup panel motif.
- Event keyboard dihentikan agar input penutupan panel tidak diteruskan ke kontrol pemain.
- Tombol **ESC** tidak lagi digunakan untuk menutup panel motif.
- Listener keyboard dibersihkan ketika UI di-dispose.
- Blok interaksi motif yang tidak valid pada `src/environment/studyQuizRoom.js` dihapus.
- Petunjuk motif fallback menggunakan tombol **E**.

## ⚙️ Konfigurasi Penting

Beberapa pengaturan permainan dapat ditemukan pada file berikut:

| File | Keterangan |
|---|---|
| `src/config/gameConfig.js` | Konfigurasi posisi dan pengaturan kompleks Tongkonan, galeri, serta NPC melalui `TONGKONAN_CONFIG`, `GALLERY_CONFIG`, dan `NPC_CONFIG`. |
| `src/environment/environmentCollision.js` | Pengaturan collider dan tabrakan lingkungan. |
| `src/environment/tongkonanCompound.js` | Pemuatan model Tongkonan dan pembuatan area pekarangan. |
| `src/ui/UIManager.js` | Pengelolaan antarmuka dan input keyboard. |
| `src/ui/motifInfoPanel.js` | Panel informasi motif. |
| `vite.config.js` | Konfigurasi Vite, termasuk `base: './'` agar aset dapat dimuat dari subfolder hosting. |

**Pengaturan tutorial:** `REQUIRE_TUTORIAL_BEFORE_CRAFTING` memiliki nilai bawaan `false`. Ubah menjadi `true` jika panel Motif & Pewarnaan hanya boleh dibuka setelah pemain menyelesaikan tutorial NPC.

## 🏡 Kompleks Tongkonan dan Pekarangan

File `src/environment/tongkonanCompound.js` memuat model `public/models/environment/tongkonan.glb`, memusatkan model, dan menempatkannya pada permukaan tanah. Area pekarangan dibangun di belakang ujung jalan utama (Z < -6,55) agar tidak memotong jalur pemain.

Elemen pekarangan meliputi:
- Tanah padat berbentuk elips.
- Jalur batu berkelok menuju kaki tangga.
- Lumbung padi (Alang).
- Rumpun bambu dan tanaman pisang.
- Batu dan rumput yang dibuat dengan instancing.

Jika model GLB Tongkonan gagal dimuat, game menggunakan model rumah cadangan sederhana agar permainan tetap dapat berjalan.

## 🧱 Integrasi Model 3D Buatan Sendiri

Untuk panduan penempatan dan konfigurasi model 3D, lihat file `PANDUAN_MODEL_3D.md`.

Secara umum:
- Letakkan file GLB pada direktori `public/models/`.
- Atur pemetaan dan konfigurasi model melalui `src/config/modelConfig.js`.
- Periksa kembali posisi, skala, orientasi, dan hasil pemuatan model di dalam game.

## 🧪 Catatan Validasi dan Pengujian

- Seluruh file JavaScript telah lolos pemeriksaan sintaks menggunakan `node --check` pada validasi yang tercatat.
- Instalasi dependensi Vite pada proses validasi tersebut mengalami timeout.
- Karena instalasi dependensi mengalami timeout, **build dan pengujian langsung di browser belum dapat dinyatakan berhasil berdasarkan catatan validasi tersebut**.
- Lakukan pengujian ulang setelah dependensi berhasil diinstal, terutama untuk pergerakan pemain, tabrakan lingkungan, pengambilan kain, penempatan kain pada galeri, bidikan yang terhalang dinding, dan alur tutorial NPC.

Untuk rincian temuan, koordinat, dependensi, dan langkah pengujian manual, lihat `PROJECT_CONTEXT.md` jika file tersebut tersedia di dalam proyek.

## 👥 Anggota Kelompok

Proyek ini disusun oleh **Sarita Craftworks** untuk Mata Kuliah Grafika Komputer.

| Nama Lengkap | NIM | Peran / Kontribusi |
|---|---|---|
| **Auliya Azzahra** | `47226011` | Ketua & Pemrogram |
| **Muhammad Izyan Nabeel** | `47226004` | Pemrogram & Create Assets |
| **Nabila** | `47226015` | Pengatur Audio & Riset |
| **Alyah Ramadhani** | `47226016` | Testing & Kuesioner |

## 📬 Kontak

Untuk pertanyaan, masukan, atau kolaborasi terkait proyek, hubungi tim pengembang **Sarita Craftworks** melalui:

- **Email:** [saritacraftworks@gmail.com](mailto:saritacraftworks@gmail.com)

## 📄 Lisensi

Proyek ini dilisensikan di bawah **MIT License**. Lihat berkas `LICENSE` untuk detail selengkapnya.
