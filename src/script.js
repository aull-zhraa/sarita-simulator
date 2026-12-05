import * as THREE from "three";
import "./style.css";

import villageImage from "../static/images/tongkonan-village.jpg";
import houseImage from "../static/images/tongkonan-house.jpg";

import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
// ===================================
// PENGATURAN MODEL 3D
// ===================================

const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();

dracoLoader.setDecoderPath("/draco/");
gltfLoader.setDRACOLoader(dracoLoader);

// ===================================
// DATA EMPAT KOLEKSI KAIN
// ===================================

const MOTIFS = [
  {
    name: "Koleksi Kain Tenun 01",
    symbol: "01",
    category: "Galeri kain • Bingkai 1",
    visual: "Bingkai ini disiapkan sebagai tempat foto kain tenun pertama. Saat foto ditambahkan nanti, amati warna dasar, susunan benang, pola, dan detail tepi kain.",
    meaning: "Area ini merupakan placeholder. Foto dan keterangan kain tenun belum dimasukkan agar dapat diisi dengan dokumentasi yang sudah dipastikan asal dan namanya.",
    task: "Amati bidang kosong pada bingkai dan bayangkan foto kain akan ditempatkan di bagian tengah.",
    fact: "Koleksi ini dapat diperbarui dengan foto kain tenun dan informasi asal daerah."
  },
  {
    name: "Koleksi Kain Tenun 02",
    symbol: "02",
    category: "Galeri kain • Bingkai 2",
    visual: "Bingkai kedua disediakan untuk dokumentasi kain tenun yang berbeda. Perhatikan perbedaan warna, motif, dan teknik susunan benang setelah foto ditambahkan.",
    meaning: "Belum ada foto atau identitas kain pada versi ini. Jangan menganggap pola atau makna tertentu sebelum data kain diverifikasi.",
    task: "Bandingkan bingkai kedua dengan bingkai pertama dari segi tata letak galeri.",
    fact: "Setiap foto sebaiknya dilengkapi nama kain dan sumber dokumentasi."
  },
  {
    name: "Koleksi Kain Tenun 03",
    symbol: "03",
    category: "Galeri kain • Bingkai 3",
    visual: "Bingkai ketiga menjadi ruang untuk foto kain tenun berikutnya. Bagian tengah sengaja dikosongkan agar gambar dapat diganti dengan mudah.",
    meaning: "Informasi budaya untuk koleksi ini akan ditambahkan setelah jenis kain dan asalnya diketahui secara jelas.",
    task: "Bayangkan informasi apa yang perlu ditampilkan bersama foto kain.",
    fact: "Dokumentasi yang baik mencantumkan asal, nama, dan sumber foto."
  },
  {
    name: "Koleksi Kain Tenun 04",
    symbol: "04",
    category: "Galeri kain • Bingkai 4",
    visual: "Bingkai keempat melengkapi galeri dengan tempat untuk satu foto kain tenun tambahan.",
    meaning: "Foto dan penjelasan belum tersedia. Bagian ini disiapkan sebagai placeholder yang dapat diisi pada tahap pengembangan berikutnya.",
    task: "Periksa keempat bingkai dan pastikan semuanya sudah ditemukan.",
    fact: "Galeri dapat dikembangkan menjadi media pengenalan ragam kain tenun."
  }
];

// ===================================
// DATA PERTANYAAN KUIS
// ===================================

const QUESTIONS = [
  [
    "Apa yang ditampilkan pada empat bingkai di dalam Tongkonan?",
    ["Foto kain tenun yang akan ditambahkan", "Foto kendaraan", "Peta kota", "Alat musik modern"],
    0,
    "Empat bingkai disiapkan sebagai tempat foto koleksi kain tenun."
  ],
  [
    "Apa yang sebaiknya diamati dari sebuah kain tenun?",
    ["Hanya ukuran bingkai", "Warna, pola, susunan benang, dan detail", "Kecepatan permainan", "Jumlah pintu rumah"],
    1,
    "Pengamatan kain dapat memperhatikan warna, pola, susunan benang, dan detailnya."
  ],
  [
    "Mengapa foto kain tenun belum ditampilkan pada versi ini?",
    ["Agar bingkai bisa diisi dengan foto yang sudah diverifikasi", "Karena game tidak memiliki galeri", "Agar kuis lebih pendek", "Karena rumah tidak memiliki dinding"],
    0,
    "Bingkai sengaja dikosongkan agar nantinya dapat diisi dokumentasi yang tepat."
  ],
  [
    "Informasi apa yang baik disertakan bersama foto kain?",
    ["Nama dan asal kain serta sumber foto", "Nama pemain saja", "Waktu bermain", "Ukuran monitor"],
    0,
    "Nama, asal, dan sumber dokumentasi membantu menjaga ketepatan informasi."
  ],
  [
    "Bagaimana cara membuka informasi bingkai saat eksplorasi?",
    ["Dekati bingkai lalu tekan E", "Tekan Q dari pintu", "Klik tombol Menu", "Tekan spasi"],
    0,
    "Dekati bingkai hingga cukup dekat, arahkan pandangan ke panel, lalu tekan E."
  ],
  [
    "Tombol apa yang digunakan untuk bergerak?",
    ["W, A, S, D", "F1, F2, F3", "Angka 1 sampai 4", "Ctrl dan Alt"],
    0,
    "WASD digunakan untuk menggerakkan karakter."
  ],
  [
    "Apa fungsi mouse ketika menjelajahi area 3D?",
    ["Mengganti warna rumah", "Melihat ke sekeliling", "Membuka kuis otomatis", "Menghapus bingkai"],
    1,
    "Gerakan mouse mengubah arah pandangan pemain."
  ],
  [
    "Di mana empat bingkai koleksi kain ditempatkan?",
    ["Di dalam bangunan Tongkonan", "Di tengah laut", "Di atas pohon", "Di dalam kendaraan"],
    0,
    "Empat bingkai diletakkan di bagian dalam bangunan Tongkonan pada demo ini."
  ],
  [
    "Apa tujuan kuis setelah eksplorasi?",
    ["Menguji pemahaman pemain", "Mengubah bentuk atap", "Menghapus semua koleksi", "Menutup browser"],
    0,
    "Kuis digunakan untuk memeriksa pemahaman setelah pemain menjelajahi galeri."
  ],
  [
    "Mengapa informasi budaya tentang kain perlu diperiksa dari sumber tepercaya?",
    ["Agar keterangan tidak menjadi klaim tanpa dasar", "Agar permainan lebih berat", "Agar warna lebih terang", "Agar pemain berjalan lebih cepat"],
    0,
    "Informasi budaya perlu ditelusuri agar nama, asal, dan keterangannya akurat."
  ]
];

// ===================================
// PENGATURAN HALAMAN
// ===================================

const $ = id => document.getElementById(id);

const screens = [...document.querySelectorAll(".screen")];

function show(id) {
  screens.forEach(screen => {
    screen.classList.toggle("active", screen.id === id);
  });
}

$("start").onclick = () => show("objectives");
$("toMap").onclick = () => show("worldmap");

$("enter").onclick = () => {
  show("game");
  init();
};

$("exit").onclick = () => {
  dispose();
  show("worldmap");
};

$("close").onclick = () => {
  $("modal").classList.add("hidden");
};

// ===================================
// VARIABEL THREE.JS
// ===================================

let scene;
let camera;
let renderer;
let player;
let panels = [];
let raycaster;
let clock;
let anim;

let yaw = 0;
let pitch = -0.12;

let keys = {};
let found = new Set();
let active = 0;
let locked = false;

// ===================================
// MATERIAL KAYU
// ===================================

function wood() {
  const canvas = document.createElement("canvas");

  canvas.width = 256;
  canvas.height = 256;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#795235";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = "rgba(30,15,5,.15)";

    ctx.beginPath();
    ctx.moveTo(0, Math.random() * 256);

    ctx.bezierCurveTo(
      80, Math.random() * 256,
      170, Math.random() * 256,
      256, Math.random() * 256
    );

    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

// ===================================
// MEMBUAT OBJEK KOTAK
// ===================================

function box(w, h, d, x, y, z, mat) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mat
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  scene.add(mesh);

  return mesh;
}

// ===================================
// MEMULAI DUNIA 3D
// ===================================

function init() {

  if (renderer) return;

  scene = new THREE.Scene();

  scene.background = new THREE.Color(0xaaa49a);
  scene.fog = new THREE.Fog(0xaaa49a, 65, 145);

  camera = new THREE.PerspectiveCamera(
    65,
    innerWidth / innerHeight,
    0.1,
    220
  );

  renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector(".draw"),
    antialias: true
  });

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  clock = new THREE.Clock();
  raycaster = new THREE.Raycaster();

  // Pencahayaan
  scene.add(
    new THREE.HemisphereLight(0xffe8ce, 0x534638, 2)
  );

  const sun = new THREE.DirectionalLight(0xffd7a0, 2.2);

  sun.position.set(-25, 35, 20);
  sun.castShadow = true;

  scene.add(sun);

  // Material
  const woodMat = new THREE.MeshStandardMaterial({
    map: wood(),
    roughness: 0.92
  });

  const darkWood = new THREE.MeshStandardMaterial({
    color: 0x3b2418,
    roughness: 1
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x342a24,
    roughness: 1
  });

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x746b5b,
    roughness: 1
  });

  // ===================================
  // HALAMAN KAMPUNG
  // ===================================

  function ground(w, d, x, z, mat = groundMat) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      mat
    );

    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, -0.05, z);
    mesh.receiveShadow = true;

    scene.add(mesh);
  }

  ground(180, 180, 0, 0);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 90),
    new THREE.MeshStandardMaterial({ color: 0x8c8170 })
  );

  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.005, 0);

  scene.add(path);

  // ===================================
  // FOTO LATAR KAMPUNG
  // ===================================

 const loader = new THREE.TextureLoader();

loader.load(villageImage, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;

    const background = new THREE.Mesh(
        new THREE.PlaneGeometry(150, 48),
        new THREE.MeshBasicMaterial({
            map: texture
        })
    );

    background.position.set(0, 23, -78);
    scene.add(background);
});

loader.load(houseImage, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;

    const backgroundHouse = new THREE.Mesh(
        new THREE.PlaneGeometry(45, 25),
        new THREE.MeshBasicMaterial({
            map: texture
        })
    );

    backgroundHouse.position.set(-57, 13, -35);
    backgroundHouse.rotation.y = 0.5;

    scene.add(backgroundHouse);
});

  loader.load("/images/tongkonan-house.jpg", tex => {
    tex.colorSpace = THREE.SRGBColorSpace;

    const bg2 = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 22),
      new THREE.MeshBasicMaterial({ map: tex })
    );

    bg2.position.set(-48, 11, -30);
    bg2.rotation.y = 0.45;

    scene.add(bg2);
  });

  // ===================================
  // POHON DI SEKITAR KAMPUNG
  // ===================================

  for (let i = 0; i < 24; i++) {

    const x = (i % 2 ? 1 : -1) * (24 + Math.random() * 24);
    const z = -38 + Math.random() * 76;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.55, 5, 7),
      darkWood
    );

    trunk.position.set(x, 2.5, z);

    scene.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(3 + Math.random() * 2, 9, 7),
      new THREE.MeshStandardMaterial({ color: 0x40533a })
    );

    crown.position.set(x, 6.5, z);

    scene.add(crown);
  }

  // ===================================
  // MEMBANGUN RUMAH TONGKONAN
  // ===================================

  const house = new THREE.Group();

  scene.add(house);

  function hbox(w, h, d, x, y, z, mat = woodMat) {

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      mat
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    house.add(mesh);

    return mesh;
  }

  // Lantai rumah
  hbox(25, 0.45, 21, 0, 2, 0, darkWood);

  // Tiang rumah
  for (let x of [-11, -7, -3, 3, 7, 11]) {
    for (let z of [-9, 9]) {

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.42, 4, 8),
        darkWood
      );

      pillar.position.set(x, 0, z);

      house.add(pillar);
    }
  }

  // Dinding belakang dan samping
  hbox(25, 6, 0.45, 0, 5, -10, woodMat);
  hbox(0.45, 6, 20, -12, 5, 0, woodMat);
  hbox(0.45, 6, 20, 12, 5, 0, woodMat);

  // Dinding depan dengan pintu masuk
  hbox(8, 6, 0.45, -8.5, 5, 10, woodMat);
  hbox(8, 6, 0.45, 8.5, 5, 10, woodMat);

  hbox(25, 0.35, 0.45, 0, 8, 10, darkWood);

  // Papan dinding
  for (let y = 3; y < 8; y += 0.8) {
    hbox(24.6, 0.08, 0.5, 0, y, -9.72, darkWood);
  }

  // Atap Tongkonan
  const roof1 = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.55, 24),
    roofMat
  );

  roof1.position.set(-4.4, 10.2, 0);
  roof1.rotation.z = -0.48;

  house.add(roof1);

  const roof2 = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.55, 24),
    roofMat
  );

  roof2.position.set(4.4, 10.2, 0);
  roof2.rotation.z = 0.48;

  house.add(roof2);

  // Ujung atap
  for (let x of [-12, 12]) {

    const horn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.55, 11, 8),
      darkWood
    );

    horn.position.set(x, 8.5, 0);
    horn.rotation.z = x < 0 ? -0.28 : 0.28;

    house.add(horn);
  }

  // ===================================
  // EMPAT BINGKAI KAIN TENUN
  // ===================================

  const blankMat = new THREE.MeshStandardMaterial({
    color: 0xc8b99e,
    roughness: 0.95
  });

  const positions = [-9, -3, 3, 9];

  MOTIFS.forEach((motif, i) => {

    const x = positions[i];

    // Bingkai luar
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 3.5, 0.28),
      darkWood
    );

    frame.position.set(x, 5.2, -9.35);

    house.add(frame);

    // Bagian tengah kosong
    const blank = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 3.05),
      blankMat
    );

    blank.position.set(x, 5.2, -9.18);
    blank.userData.idx = i;

    house.add(blank);

    panels.push(blank);

    // Label bingkai
    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.38, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xd5b77f })
    );

    tag.position.set(x, 3.15, -9.1);

    house.add(tag);
  });

  // Tiang bagian dalam
  for (let x of [-11.7, 11.7]) {
    for (let z of [-9, 0, 9]) {

      hbox(0.35, 6, 0.35, x, 5, z, darkWood);
    }
  }

  // ===================================
  // KARAKTER PEMAIN
  // ===================================

  player = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.38, 0.75, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x3e7180 })
  );

  body.position.y = 1.05;

  player.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xc78e64 })
  );

  head.position.y = 1.72;

  player.add(head);

  scene.add(player);

  // Pemain mulai dari halaman kampung
  player.position.set(0, 0, 27);

  found.clear();
  updateFound();

  // Kontrol mouse
  renderer.domElement.addEventListener("click", () => {
    renderer.domElement.requestPointerLock();
  });

  document.addEventListener("pointerlockchange", () => {
    locked = document.pointerLockElement === renderer.domElement;
  });

  document.addEventListener("mousemove", mouse);
  document.addEventListener("keydown", down);
  document.addEventListener("keyup", up);

  window.addEventListener("resize", resize);

  animate();
}

// ===================================
// KONTROL PEMAIN
// ===================================

function mouse(e) {
  if (locked) {
    yaw -= e.movementX * 0.0025;

    pitch = THREE.MathUtils.clamp(
      pitch - e.movementY * 0.0018,
      -0.5,
      0.2
    );
  }
}

function down(e) {
  keys[e.code] = true;

  if (e.code === "KeyE") {
    interact();
  }

  if (e.code === "Escape") {
    document.exitPointerLock();
  }
}

function up(e) {
  keys[e.code] = false;
}

// ===================================
// RESPONSIVE
// ===================================

function resize() {
  if (!camera || !renderer) return;

  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
}

// ===================================
// INTERAKSI BINGKAI
// ===================================

function interact() {

  if (!player || !$("modal").classList.contains("hidden")) {
    return;
  }

  const direction = new THREE.Vector3(
    Math.sin(yaw),
    0,
    -Math.cos(yaw)
  );

  raycaster.set(
    player.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
    direction
  );

  const hits = raycaster.intersectObjects(panels);

  if (hits.length && hits[0].distance < 5) {

    active = hits[0].object.userData.idx;

    const eye = player.position.clone().add(
      new THREE.Vector3(0, 1.65, 0)
    );

    camera.position.copy(eye);

    camera.lookAt(
      eye.clone().add(
        new THREE.Vector3(
          Math.sin(yaw),
          pitch,
          -Math.cos(yaw)
        ).multiplyScalar(5)
      )
    );

    const motif = MOTIFS[active];

    $("mTitle").textContent = motif.name;
    $("mArt").textContent = motif.symbol;
    $("mVisual").textContent = motif.visual;
    $("mMeaning").textContent = motif.meaning;
    $("mCategory").textContent = motif.category;
    $("mTask").textContent = motif.task;
    $("mFact").textContent = motif.fact;

    $("modal").classList.remove("hidden");

    document.exitPointerLock();
  }
}

// ===================================
// PROGRES PEMBELAJARAN
// ===================================

$("learn").onclick = () => {

  found.add(active);

  updateFound();

  $("modal").classList.add("hidden");

  if (found.size === 4) {
    dispose();
    show("challengeIntro");
  }
};

function updateFound() {

  $("found").textContent = found.size;

  $("progressText").textContent =
    found.size === 4
      ? "Semua bingkai sudah diamati!"
      : `Cari ${4 - found.size} bingkai kain lainnya`;

  panels.forEach((panel, i) => {

    panel.material.emissive = new THREE.Color(
      found.has(i) ? 0x493015 : 0x000000
    );

    panel.material.emissiveIntensity =
      found.has(i) ? 0.55 : 0;
  });
}

// ===================================
// ANIMASI DAN PERGERAKAN
// ===================================

function animate() {

  anim = requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  const forward = new THREE.Vector3(
    Math.sin(yaw), 0, -Math.cos(yaw)
  );

  const right = new THREE.Vector3(
    Math.cos(yaw), 0, Math.sin(yaw)
  );

  const movement = new THREE.Vector3();

  if (keys.KeyW) movement.add(forward);
  if (keys.KeyS) movement.sub(forward);
  if (keys.KeyD) movement.add(right);
  if (keys.KeyA) movement.sub(right);

  if (movement.lengthSq()) {
    player.position.add(
      movement.normalize().multiplyScalar(4 * dt)
    );
  }

  // Batas area eksplorasi
  player.position.x = THREE.MathUtils.clamp(
    player.position.x, -75, 75
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z, -65, 65
  );

  if ($("modal").classList.contains("hidden")) {

    const target = player.position.clone().add(
      new THREE.Vector3(0, 1.2, 0)
    );

    camera.position.lerp(
      target.clone().add(
        new THREE.Vector3(
          -Math.sin(yaw) * 5,
          3,
          Math.cos(yaw) * 5
        )
      ),
      0.13
    );

    camera.lookAt(target);

    const near = panels.some(panel =>
      panel.position.distanceTo(player.position) < 5.2
    );

    $("interactHint").classList.toggle("visible", near);
  }

  renderer.render(scene, camera);
}

// ===================================
// MENGHENTIKAN GAME
// ===================================

function dispose() {

  if (anim) {
    cancelAnimationFrame(anim);
  }

  if (renderer) {
    renderer.dispose();
  }

  document.removeEventListener("mousemove", mouse);
  document.removeEventListener("keydown", down);
  document.removeEventListener("keyup", up);

  window.removeEventListener("resize", resize);

  document.exitPointerLock();

  scene = null;
  camera = null;
  renderer = null;
  player = null;

  panels = [];
}

// ===================================
// SISTEM KUIS
// ===================================

let qi = 0;
let score = 0;
let answered = false;

$("startQuiz").onclick = () => {
  qi = 0;
  score = 0;

  show("quiz");
  renderQ();
};

function renderQ() {

  answered = false;

  const q = QUESTIONS[qi];

  $("counter").textContent = `SOAL ${qi + 1} / 10`;
  $("bar").style.width = `${qi * 10}%`;

  $("question").textContent = q[0];
  $("feedback").textContent = "";

  $("next").classList.add("hidden");
  $("answers").innerHTML = "";

  q[1].forEach((answer, i) => {

    const button = document.createElement("button");

    button.textContent =
      String.fromCharCode(65 + i) + ". " + answer;

    button.onclick = () => answerQuestion(i);

    $("answers").appendChild(button);
  });
}

function answerQuestion(i) {

  if (answered) return;

  answered = true;

  const q = QUESTIONS[qi];

  if (i === q[2]) {
    score++;
  }

  [...$("answers").children].forEach((button, j) => {

    button.disabled = true;

    if (j === q[2]) {
      button.classList.add("correct");
    }

    if (j === i && i !== q[2]) {
      button.classList.add("wrong");
    }
  });

  $("feedback").textContent =
    (i === q[2] ? "✓ Jawaban benar! " : "✕ Belum tepat. ") + q[3];

  $("next").classList.remove("hidden");

  $("next").textContent =
    qi === 9 ? "Lihat hasil →" : "Soal berikutnya →";
}

$("next").onclick = () => {

  qi++;

  if (qi < 10) {
    renderQ();
  } else {

    show("result");

    $("score").textContent = score + " / 10";

    $("resultTitle").textContent =
      score >= 8
        ? "Luar biasa!"
        : score >= 5
          ? "Bagus, terus belajar!"
          : "Terus eksplorasi!";

    $("resultText").textContent =
      `Kamu menjawab ${score} dari 10 pertanyaan dengan benar.`;
  }
};

// ===================================
// REFLEKSI DAN PENUTUP
// ===================================

$("reflectionGo").onclick = () => {
  show("reflection");
};

$("finish").onclick = () => {

  const reflection =
    $("reflectionText").value.trim() ||
    "Belum ada refleksi tertulis.";

  $("summary").textContent =
    `Skor: ${score}/10 • Pemahaman: ${$("confidence").value} • Refleksi: ${reflection}`;

  show("closing");
};