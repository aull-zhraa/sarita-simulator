# 🏛️ Sarita Simulator - 3D Interactive Simulation

Proyek ini merupakan **Tugas Akhir Mata Kuliah Grafika Komputer** yang dikembangkan menggunakan teknologi WebGL dan *library* **Three.js**. **Sarita Simulator** menghadirkan visualisasi dan simulasi interaktif berbasis 3D di dalam browser yang mengangkat unsur budaya lokal Toraja (seperti arsitektur tradisional Tongkonan dan aset 3D terkait).

## ✨ Fitur Utama & Implementasi Grafika Komputer

Dalam pengembangan aplikasi simulasi 3D ini, beberapa konsep fundamental dan lanjutan dalam **Grafika Komputer** telah diterapkan, antara lain:

* **3D Model Loading & Draco Compression:** Memuat aset model 3D beresolusi tinggi dengan format `.glb` yang telah dikompresi menggunakan algoritma **Draco** (`ciken-compressed.glb`) untuk mempercepat waktu *rendering* di web.
* **Lighting & Shading:** Implementasi pencahayaan dinamis (*Ambient*, *Directional*, atau *Point Light*) untuk memberikan kedalaman visual dan bayangan (*shadows*) yang realistis pada objek.
* **Camera Controls & Navigation:** Sistem kontrol kamera interaktif yang memungkinkan pengguna melakukan eksplorasi lingkungan 3D dari berbagai sudut pandang.
* **Texture Mapping & Environment:** Penerapan tekstur permukaan dan elemen lingkungan visual yang terinspirasi dari budaya Toraja (*Tongkonan*).
* **Interactive UI:** Antarmuka pengguna berbasis HTML/CSS yang terintegrasi dengan kanvas WebGL untuk memberikan informasi atau kontrol simulasi.

## 🛠️ Teknologi yang Digunakan

* [**Three.js**](https://threejs.org/)**:** *Library* utama JavaScript untuk merender grafik 3D berbasis WebGL.
* **Draco Decoder:** Untuk mendekompresi geometri model 3D agar lebih ringan saat dimuat.
* [**Webpack**](https://webpack.js.org/)**:** *Module bundler* untuk mengelola aset, kompilasi kode sumber, dan optimasi *build* produksi.
* **HTML5 & CSS3:** Untuk struktur halaman web dan tata letak antarmuka pengguna (*User Interface*).

## 📂 Struktur Direktori Proyek

```text
sarita-simulator-main/
├── bundler/                  # Konfigurasi Webpack (Common, Dev, Prod)
│   ├── webpack.common.js
│   ├── webpack.dev.js
│   └── webpack.prod.js
├── src/                      # Kode sumber utama aplikasi
│   ├── index.html            # Struktur halaman utama & kanvas WebGL
│   ├── script.js             # Logika Three.js (Scene, Camera, Renderer, Lighting, Controls)
│   └── style.css             # Styling antarmuka pengguna
├── static/                   # Aset statis proyek
│   ├── draco/                # Decoder Draco & model 3D terkompresi (ciken-compressed.glb)
│   ├── images/               # Aset gambar & referensi tekstur (Tongkonan)
│   └── models/               # Direktori penyimpanan model 3D tambahan
├── package.json              # Daftar dependensi dan skrip NPM
└── README.md                 # Dokumentasi proyek
```

## 🚀 Cara Menjalankan Proyek (Instalasi Lokal)

Pastikan Anda sudah menginstal [**Node.js**](https://nodejs.org/) di komputer Anda sebelum menjalankan proyek ini.

1. **Clone repositori ini**

   ```bash
   git clone https://github.com/username-anda/sarita-simulator.git
   cd sarita-simulator
   ```

2. **Instal semua dependensi**

   ```bash
   npm install
   ```

3. **Jalankan server pengembangan (Development Mode)**

   ```bash
   npm run dev
   ```

   Setelah perintah dijalankan, aplikasi akan otomatis terbuka di browser (biasanya pada alamat `http://localhost:8080`).

4. **Build untuk Produksi (Opsional)**
   Jika ingin mengompilasi proyek menjadi file statis siap *deploy*:

   ```bash
   npm run build
   ```

## 👥 Anggota Kelompok

Proyek ini disusun oleh **Sarita Craftworks** — Mata Kuliah Grafika Komputer:

| Nama Lengkap | NIM | Peran / Kontribusi |
| :--- | :--- | :--- |
| **Auliya Azzahra** | `47226011` | *Ketua & Pemrogram* |
| **Muhammad Izyan Nabeel** | `47226004` | *Pemrogram & Create Assets* |
| **Nabila** | `47226015` | *Pengatur Audio & Riset* |
| **Alyah Ramadhani** | `47226016` | *Testing & Kuesioner* |

## 📬 Kontak

Untuk pertanyaan, masukan, atau kolaborasi terkait proyek ini, silakan hubungi tim pengembang (**Sarita Craftworks**) melalui email:

* **Email:** [saritacraftworks@gmail.com](mailto:saritacraftworks@gmail.com)

## 📄 Lisensi

Proyek ini dilisensikan di bawah **MIT License** — lihat berkas [LICENSE](LICENSE) untuk detail selengkapnya.
