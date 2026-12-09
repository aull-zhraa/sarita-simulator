/**
 * Konfigurasi Materi Budaya Toraja, Lima Motif Kain Sarita,
 * Panduan Kontrol, Informasi Aplikasi (ABOUT_INFO), dan Bank Soal Kuis.
 *
 * Catatan: Setiap materi budaya dapat diedit secara langsung pada file ini.
 */

export const INTRODUCTION_CONTENT = {
  torajaCulture: {
    title: '1. Mengenal Budaya Toraja dan Rumah Tongkonan',
    paragraphs: [
      'Masyarakat Toraja di Sulawesi Selatan memiliki tradisi seni rupa, ukiran kayu (Pa\'ssura\'), dan tekstil tradisional yang diwariskan lintas generasi.',
      'Tongkonan merupakan rumah adat sekaligus pusat kehidupan sosial, kekerabatan, dan upacara adat masyarakat Toraja, dengan atap melengkung menyerupai perahu dan dinding berukir motif geometris.'
    ]
  },
  saritaCloth: {
    title: '2. Mengenal Kain Tradisional Sarita',
    paragraphs: [
      'Kain Sarita adalah kain tradisional Toraja berbentuk panjang dan sempit yang dihiasi ragam hias geometris serta figuratif khas Toraja.',
      'Dalam tradisi masyarakat Toraja, kain Sarita digunakan sebagai perlengkapan upacara adat, penanda status sosial, serta hiasan sakral pada berbagai prosesi adat dan bangunan Tongkonan.'
    ]
  },
  learningObjectives: {
    title: '4. Tujuan Pembelajaran Simulasi',
    objectives: [
      'Mengenali sejarah singkat budaya Toraja, Rumah Tongkonan, dan fungsi kain Sarita.',
      'Membedakan bentuk visual lima motif tradisional: Tau-Tau, Pa\'tedong, Pa\'tangke Lumu\', Pa\'bulu Londong, dan Pa\'barre Allo.',
      'Mempraktikkan alur simulasi edukatif penyiapan bahan, penyusunan motif, pewarnaan, finishing, hingga memajang karya di Rumah Tongkonan.'
    ]
  }
};

export const SARITA_MOTIFS = [
  {
    id: 'tau-tau',
    name: 'Tau-Tau',
    category: 'Motif Figuratif',
    texturePath: 'textures/motifs/tau-tau.png',
    aspectRatio: 0.72,
    visualDescription: 'Ragam hias yang menggambarkan sosok manusia atau orang-orangan.',
    culturalMeaning: 'Marante (2018) mencatat motif Tau-Tau banyak ditemukan pada kain Sarita yang dikenal sebagai kain antik dan berkaitan dengan status sosial pemiliknya. Secara budaya, Tau-Tau berhubungan dengan penghormatan kepada orang yang telah meninggal serta kepercayaan terhadap roh leluhur. Aswar (2023) menjelaskan bahwa Tau-Tau menjadi bagian dari simbol budaya dalam upacara Rambu Solo’ dan bersinergi dengan busana serta ornamen untuk menggambarkan struktur dan hierarki masyarakat Toraja.',
    references: ['Marante (2018)', 'Aswar (2023)'],
    isVerified: true
  },
  {
    id: 'pa-tedong',
    name: "Pa'tedong",
    category: 'Motif Fauna',
    texturePath: 'textures/motifs/pa-tedong.png',
    aspectRatio: 0.72,
    visualDescription: 'Menggambarkan kerbau (tedong), hewan yang memiliki peran penting dalam kehidupan masyarakat Toraja.',
    culturalMeaning: 'Pa’tedong merupakan simbol kekuatan, kemakmuran, dan kebangsawanan masyarakat Toraja. Kerbau dimanfaatkan untuk membajak karena kekuatannya, digunakan dalam upacara Rambu Solo’ sebagai hewan kurban yang berkaitan dengan penanda status seseorang, dan pada masa dahulu juga digunakan sebagai alat tukar.',
    references: ['Marante (2018)'],
    isVerified: true
  },
  {
    id: 'pa-tangke-lumu',
    name: "Pa'tangke Lumu'",
    category: 'Motif Flora',
    texturePath: 'textures/motifs/pa-tangke-lumu.png',
    aspectRatio: 0.72,
    visualDescription: 'Menggambarkan tanaman lumut yang dapat tumbuh di batu-batu.',
    culturalMeaning: 'Motif ini menggambarkan cara hidup masyarakat Toraja dalam memenuhi kebutuhan atau mencari makanan. Masyarakat diharapkan mampu mencari makanan dengan cara jujur di mana pun berada, seperti tanaman lumut yang dapat tumbuh di batu-batu. Motif ini juga menjadi harapan agar keluarga hidup harmonis dan saling berhubungan satu sama lain.',
    references: ['Marante (2018)'],
    isVerified: true
  },
  {
    id: 'pa-bulu-londong',
    name: "Pa'bulu Londong",
    category: 'Motif Fauna',
    texturePath: 'textures/motifs/pa-bulu-londong.png',
    aspectRatio: 0.72,
    visualDescription: 'Menggambarkan bulu ayam jantan. Kata bulu berarti bulu, sedangkan londong berarti ayam jantan.',
    culturalMeaning: 'Motif ini melambangkan kepemimpinan yang arif dan bijaksana, dapat dipercaya, serta selalu menyampaikan kebenaran. Motif ini mengandung harapan agar seseorang berani membela kebenaran dan melindungi pihak yang lemah. Nilai yang tercermin ialah kepemimpinan, keberanian, kejujuran, dan tanggung jawab.',
    references: ['Marante (2018)', 'Sirande, Arrang, dan Tulaktondok (2024)'],
    isVerified: true
  },
  {
    id: 'pa-barre-allo',
    name: "Pa'barre Allo",
    category: 'Motif Kosmos / Alam',
    texturePath: 'textures/motifs/pa-barre-allo.png',
    aspectRatio: 0.72,
    visualDescription: 'Ukiran yang menyerupai matahari yang bersinar terang.',
    culturalMeaning: 'Matahari dipercaya memberi kehidupan kepada seluruh makhluk penghuni alam semesta. Masyarakat Toraja percaya bahwa sumber kehidupan dan segala sesuatu di dunia berasal dari Puang Matua (Tuhan Yang Maha Esa). Pemilik Tongkonan mempunyai kedudukan yang tertinggi dan mulia.',
    references: [],
    isVerified: true
  }
];

export const HOW_TO_PLAY_CONTROLS = [
  {
    key: 'W A S D',
    title: 'Bergerak & Berjalan',
    description: 'Gunakan tombol W, A, S, D atau tombol Panah untuk berjalan di halaman Tongkonan dan ruang kerja.'
  },
  {
    key: 'Mouse',
    title: 'Arahkan Pandangan (FPP)',
    description: 'Klik layar permainan untuk mengunci kursor dan gerakkan mouse untuk melihat ke sekeliling.'
  },
  {
    key: 'E',
    title: 'Interaksi Utama & Motif',
    description: 'Berbicara dengan Sesepuh, membuka/menutup panel detail 5 motif Sarita, membaca sejarah, memulai kuis, mengambil/meletakkan bahan, dan memajang karya.'
  },
  {
    key: 'F',
    title: 'Periksa Objek Bahan 3D',
    description: 'Memeriksa detail 3D bahan dan peralatan produksi saat membidik atau memegang objek di ruang produksi.'
  },
  {
    key: 'R',
    title: 'Kembalikan Bahan',
    description: 'Mengembalikan bahan yang sedang dipegang kembali ke posisi asalnya di meja rak bahan.'
  },
  {
    key: 'ESC',
    title: 'Pause & Tutup Panel',
    description: 'Membuka menu jeda (Pause Menu) saat bermain atau menutup panel pemeriksaan yang aktif.'
  }
];

export const ABOUT_INFO = {
  title: 'Tentang SARITA SIMULATOR',
  summary:
    'SARITA SIMULATOR adalah media pembelajaran interaktif 3D berbasis web untuk memperkenalkan warisan budaya Toraja, arsitektur Rumah Tongkonan, dan proses edukatif pembuatan kain tradisional Sarita.',
  details: [
    'Simulasi ini memadukan eksplorasi sudut pandang orang pertama (First Person Perspective), pengenalan lima ragam hias tradisional Toraja, kuis evaluasi pemahaman, bimbingan tokoh sesepuh, serta simulasi penyusunan motif dan pewarnaan kain.',
    'Dikembangkan menggunakan Three.js, JavaScript ES Modules, dan Vite sebagai media edukasi budaya yang interaktif dan mudah diakses melalui browser desktop.',
    'Musik latar: "Marendeng" (versi karaoke, lagu daerah Toraja) — file lagu milik pengembang proyek.'
  ]
};

export const SARITA_QUIZ_QUESTIONS = [
  {
    question: 'Berasal dari daerah manakah tradisi kain Sarita dan rumah adat Tongkonan?',
    options: [
      'Tana Toraja & Toraja Utara, Sulawesi Selatan',
      'Minangkabau, Sumatera Barat',
      'Dayak Kenyah, Kalimantan Timur',
      'Sasak, Lombok'
    ],
    correctIndex: 0,
    explanation:
      'Kain Sarita dan rumah adat Tongkonan merupakan warisan budaya masyarakat Toraja di Sulawesi Selatan.'
  },
  {
    question: 'Apa ciri bentuk fisik yang paling menonjol dari kain tradisional Sarita?',
    options: [
      'Berbentuk kain panjang dan sempit dengan ragam hias geometris khas Toraja',
      'Berbentuk jubah bundar tanpa hiasan',
      'Berbentuk topi kerucut anyaman bambu',
      'Berbentuk kain segi empat polos'
    ],
    correctIndex: 0,
    explanation:
      'Kain Sarita dikenal memiliki bentuk panjang dan sempit dengan susunan motif tradisional Toraja.'
  },
  {
    question: 'Apa nama rumah adat tradisional masyarakat Toraja yang menjadi latar utama simulasi ini?',
    options: ['Tongkonan', 'Gadang', 'Joglo', 'Honai'],
    correctIndex: 0,
    explanation:
      'Tongkonan adalah rumah adat masyarakat Toraja yang menjadi pusat kehidupan sosial dan adat.'
  },
  {
    question: 'Manakah dari berikut ini yang termasuk dalam lima motif pada simulasi kain Sarita?',
    options: ["Pa'barre Allo", 'Mega Mendung', 'Parang Rusak', 'Kawung'],
    correctIndex: 0,
    explanation:
      "Pa'barre Allo, Pa'tedong, Pa'tangke Lumu', Pa'bulu Londong, dan Tau-Tau adalah lima motif yang dipelajari dalam simulasi ini."
  },
  {
    question: "Motif Pa'tedong pada ragam hias Toraja mengambil inspirasi bentuk visual dari bagian tubuh hewan apa?",
    options: [
      'Tanduk dan kepala kerbau',
      'Sayap burung elang',
      'Sisik ikan sungai',
      'Cangkang kura-kura'
    ],
    correctIndex: 0,
    explanation:
      "Tedong dalam bahasa Toraja berarti kerbau; motif Pa'tedong menampilkan garis lengkung yang menyerupai tanduk kerbau."
  },
  {
    question: "Motif Pa'barre Allo menampilkan bentuk visual yang menyerupai apa?",
    options: [
      'Matahari beserta pancaran sinarnya',
      'Gelombang ombak laut',
      'Daun pakis hutan',
      'Perahu layar'
    ],
    correctIndex: 0,
    explanation:
      "Pa'barre Allo menggambarkan bentuk lingkaran matahari dengan garis-garis sinar yang memancar."
  },
  {
    question: "Motif Pa'bulu Londong terinspirasi dari bentuk visual apa?",
    options: [
      'Bulu ayam jantan yang melengkung berlapis',
      'Bunga teratai mekar',
      'Ranting pohon bambu',
      'Awan berarak'
    ],
    correctIndex: 0,
    explanation:
      'Londong berarti ayam jantan; motif ini disusun dari lengkungan menyerupai bulu ayam jantan.'
  },
  {
    question: 'Apa tujuan utama tahap persiapan bahan sebelum menerapkan motif pada kain?',
    options: [
      'Memastikan media kain siap dan alat serta pewarna tertata rapi di meja kerja',
      'Langsung melipat kain untuk disimpan',
      'Menghapus seluruh garis tepi kain',
      'Mengganti kain dengan papan kayu'
    ],
    correctIndex: 0,
    explanation:
      'Penyiapan media kain, wadah, pewarna, dan alat aplikasi memudahkan proses penyusunan motif secara rapi.'
  },
  {
    question: 'Di mana kain Sarita hasil karya pemain dipajang pada tahap akhir permainan?',
    options: [
      'Bingkai Galeri di area Rumah Tongkonan',
      'Di atas atap pohon halaman',
      'Di luar gerbang desa',
      'Di bawah lantai workshop'
    ],
    correctIndex: 0,
    explanation:
      'Pada akhir simulasi, pemain membawa kain yang telah selesai ke Bingkai Galeri di area Rumah Tongkonan untuk dipajang.'
  },
  {
    question:
      'Bagaimana sikap yang tepat ketika mempelajari makna filosofis motif tradisional yang belum memiliki rujukan tertulis yang pasti?',
    options: [
      'Menyampaikannya secara hati-hati dan terbuka terhadap verifikasi sumber budaya',
      'Mengarang cerita baru tanpa dasar',
      'Menghapus nama asli motif daerah tersebut',
      'Menganggap semua motif memiliki arti yang sama'
    ],
    correctIndex: 0,
    explanation:
      'Dalam pelestarian budaya, informasi yang belum terverifikasi harus disampaikan secara jujur dan dapat disesuaikan dengan referensi terpercaya.'
  }
];