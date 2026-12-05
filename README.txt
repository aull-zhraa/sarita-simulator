JELAJAH PA'SSURA' — STARTUP PROJECT THREE.JS

STRUKTUR FOLDER
- src            : file JavaScript, CSS, dan HTML
- bundler        : konfigurasi Webpack
- static/models  : tempat menyimpan model 3D (.glb/.gltf/.obj)
- static/draco   : decoder untuk model GLTF/GLB terkompresi Draco
- node_modules   : dependensi proyek

CARA MENJALANKAN
1. Extract ZIP ini.
2. Buka folder Jelajah_Passura_Project di Visual Studio Code.
3. Buka Terminal pada folder utama proyek.
4. Jalankan: npm install
5. Setelah instalasi selesai, jalankan: npm run dev
6. Browser akan terbuka otomatis. Jika tidak, buka alamat localhost yang muncul di terminal.

KONTROL GAME
- WASD : bergerak
- Mouse : mengubah arah pandang (klik area game untuk mengunci mouse)
- E : berinteraksi dengan panel ukiran saat dekat dan menghadap panel
- Esc : melepas kontrol mouse

MENGEDIT MATERI
Buka src/script.js:
- Array MOTIFS : ubah nama, simbol, ciri visual, dan keterangan motif.
- Array QUESTIONS : ubah 10 pertanyaan, pilihan, indeks jawaban benar (mulai dari 0), dan umpan balik.

MENAMBAHKAN MODEL 3D
1. Simpan model .glb/.gltf di static/models.
2. Gunakan GLTFLoader pada src/script.js.
3. Jika model dikompresi Draco, decoder sudah diarahkan ke /draco/.
4. Contoh pemanggilan loader tersedia di bagian awal src/script.js.

CATATAN
Proyek ini mengikuti struktur startup 3DModels yang diberikan: Webpack, bundler, src, static, package.json, dan node_modules. Model panel ukiran pada draft masih berupa ilustrasi geometris. Verifikasi ejaan dan makna motif dengan sumber budaya Toraja sebelum digunakan sebagai materi final.
