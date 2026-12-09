# Catatan Perbaikan — Sarita Simulator

Jalankan: `npm install` lalu `npm run dev`.

## Akar penyebab bug & perbaikannya

| Masalah | Penyebab | Perbaikan |
|---|---|---|
| Pemain terhalang di jalan, tidak bisa ke Tongkonan | `EnvironmentCollision` menghitung collider dengan `updateMatrixWorld` pada mesh saja; matriks grup induk (Ruang Materi, Ruang Tenun, pohon) belum pernah diperbarui, sehingga collider terdaftar di koordinat **lokal**. Dinding selatan Ruang Materi jadi tembok tak terlihat di Z≈5 tepat di tengah jalan, dan 8 pohon menumpuk jadi pilar tak terlihat di titik (0,0). Collider Tongkonan juga memakai bounding-box seluruh model (termasuk ujung atap tanduk) sehingga ada dinding tak terlihat ±2,3 m di depan rumah. | `environmentCollision.js`: matriks dunia diperbarui dari akar hierarki; ditambah `addBox()` eksplisit, abaikan `userData.noCollide`, dan anti-macet (`pushOut`). Collider rumah kini dari footprint lantai (`Dek_LantaiBanua` + margin). |
| Kain tenun tidak bisa diambil | Zona interaksi Meja Persiapan (`prepTableZone`) setinggi 0,95 m membungkus kain (Y=0,88) dan bahan di meja; raycast selalu kena zona meja dulu sehingga E membuka panel lagi, bukan mengambil kain. Kain juga setipis 2,4 cm dan menimpa bahan yang sudah diletakkan. | Zona dipendekkan ke Y≤0,87; kain dibuat lebih tebal (terlipat, pita emas, rumbai) dengan kotak bidik tak terlihat; bahan yang sudah terpakai disembunyikan setelah kain jadi; pose pegangan kain diatur (motif menghadap kamera). |
| Kain tidak bisa disimpan di pajangan | Stand galeri menempel di dalam collider Tongkonan; setelah dipajang, entri interaksi kain tertinggal sehingga muncul "kain hantu" yang masih terbidik. | Stand dipindah ke pekarangan (sisi jalur batu), punya titik gantung kain (`galleryAnchor`) dan bingkai; entri interaksi kain dihapus setelah dipajang; pembuatan kain ganda dicegah. |
| Bidikan menembus dinding | `setOccluderMeshes` tersimpan tetapi tidak pernah dipakai. | `InteractionManager.isOccluded()` memeriksa dinding sebelum target dianggap terbidik. |
| NPC di luar ruang tenun | NPC berdiri di pelataran Tongkonan. | NPC Ne' Rante dipindah ke Ruang Proses Menenun (`NPC_CONFIG`), dialog tutorial 5 langkah sesuai progres, papan tutorial di dinding selatan, petunjuk otomatis saat pertama masuk ruangan. |

## Rumah Tongkonan & pekarangan
- `src/environment/tongkonanCompound.js` memuat `public/models/environment/tongkonan.glb`, memusatkan & menanamkannya ke tanah, lalu membangun pekarangan alami di **belakang** ujung jalan utama (Z < -6,55) sehingga tidak pernah memotong jalan: tanah padat berbentuk elips, jalur batu berkelok ke kaki tangga, lumbung padi (Alang), rumpun bambu, pisang, batu, dan rumput instancing.
- Jika GLB gagal dimuat, dipakai rumah cadangan sederhana (game tetap berjalan).
- Semua posisi penting ada di `src/config/gameConfig.js` (`TONGKONAN_CONFIG`, `GALLERY_CONFIG`, `NPC_CONFIG`).
- `REQUIRE_TUTORIAL_BEFORE_CRAFTING` (default `false`): ubah ke `true` bila panel Motif & Pewarnaan baru boleh dibuka setelah tutorial NPC.
- `vite.config.js`: `base: './'` agar aset termuat dari sub-folder hosting.

## Integrasi model 3D buatan sendiri
Lihat `PANDUAN_MODEL_3D.md` (letak file GLB di `public/models/`, konfigurasi di `src/config/modelConfig.js`, cara memeriksa).


## Pembaruan versi ZIP terbaru — 3 Desember 2026

| File | Perubahan |
|---|---|
| `src/environment/modelBuildings.js` | Perhitungan bounding box panggung dan dinding belakang dipindahkan ke koordinat lokal root model. Ini memperbaiki kasus model Rumah Informasi yang diputar -90° sehingga AABB dunia tidak boleh dikonversi hanya dari dua sudut. Ditambahkan permukaan tanah pada pot tanaman. |
| `src/environment/environmentCollision.js` | Pergerakan pemain diproses per sub-langkah maksimal sekitar 0,12 unit untuk mengurangi tunneling melewati collider tipis saat sprint/FPS turun. Sliding sumbu X/Z tetap dipertahankan. |
| `src/ui/motifInfoPanel.js` | Semua petunjuk penutupan panel motif hanya menampilkan tombol E. |
| `src/ui/UIManager.js` | E menutup panel motif dan event dihentikan agar tidak diteruskan ke kontrol pemain. ESC tidak lagi menutup panel motif. Listener keyboard dibersihkan saat dispose. |
| `src/environment/studyQuizRoom.js` | Menghapus blok interaksi motif yang berada di luar loop dan menggunakan variabel yang belum didefinisikan; petunjuk motif fallback memakai E. |

**Catatan validasi:** seluruh file JavaScript lolos `node --check`. Instalasi dependensi Vite mengalami timeout, sehingga build dan pengujian browser belum dapat dinyatakan berhasil. Lihat `PROJECT_CONTEXT.md` untuk rincian temuan, koordinat, dependensi, dan langkah uji manual.
