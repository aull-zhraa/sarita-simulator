import { INTRODUCTION_CONTENT, SARITA_MOTIFS } from '../config/motifData.js';

const SARITA_QUIZ_QUESTIONS = [
  {
    question: 'Berasal dari daerah manakah tradisi kain Sarita dan rumah adat Tongkonan?',
    options: [
      'A. Tana Toraja & Toraja Utara, Sulawesi Selatan',
      'B. Minangkabau, Sumatera Barat',
      'C. Dayak Kenyah, Kalimantan Timur',
      'D. Sasak, Lombok'
    ],
    answerIndex: 0
  },
  {
    question: 'Apa bentuk fisik khas dari kain tradisional Sarita?',
    options: [
      'A. Kain berbentuk lingkaran berdiameter dua meter',
      'B. Kain tenun memanjang dan ramping yang dihiasi ragam hias tradisional',
      'C. Selendang segitiga berbahan sutra tipis',
      'D. Sarung kotak-kotak pendek tanpa motif'
    ],
    answerIndex: 1
  },
  {
    question: 'Motif Pa’tedong pada kain Sarita terinspirasi dari hewan yang sangat dimuliakan masyarakat Toraja, yaitu...',
    options: [
      'A. Ayam jantan',
      'B. Burung enggang',
      'C. Kerbau (Tedong)',
      'D. Rusa timor'
    ],
    answerIndex: 2
  },
  {
    question: 'Motif kain Sarita yang melambangkan pencerahan, kebesaran Tuhan, dan sumber kehidupan dengan bentuk pancaran sinar matahari adalah...',
    options: [
      'A. Pa’barre Allo',
      'B. Pa’tangke Lumu’',
      'C. Tau-Tau',
      'D. Pa’bulu Londong'
    ],
    answerIndex: 0
  },
  {
    question: 'Apa makna utama dari motif Tau-Tau dalam tradisi budaya Toraja?',
    options: [
      'A. Lambang kesuburan tanaman lumut di hutan',
      'B. Representasi figur leluhur serta penghormatan terhadap silsilah keluarga',
      'C. Simbol keberanian ayam jantan di arena',
      'D. Penanda musim panen padi'
    ],
    answerIndex: 1
  },
  {
    question: 'Motif Pa’tangke Lumu’ terinspirasi dari tanaman lumut yang menempel pada batang kayu dan melambangkan...',
    options: [
      'A. Kemakmuran, ketekunan, dan kehidupan yang terus bertumbuh',
      'B. Kecepatan dan ketangkasan berburu',
      'C. Kekuasaan raja di atas segalanya',
      'D. Kesedihan yang berlarut-larut'
    ],
    answerIndex: 0
  },
  {
    question: 'Motif yang mengambil bentuk bulu ekor ayam jantan serta melambangkan keberanian, kepemimpinan, dan ketegasan adalah...',
    options: [
      'A. Pa’tedong',
      'B. Pa’barre Allo',
      'C. Pa’bulu Londong',
      'D. Pa’tangke Lumu’'
    ],
    answerIndex: 2
  },
  {
    question: 'Dalam tradisi Toraja, kain Sarita umumnya digunakan dan ditampilkan pada momen...',
    options: [
      'A. Pakaian kerja sehari-hari di sawah',
      'B. Upacara adat seperti Rambu Solo’ maupun Rambu Tuka’ serta hiasan ritual Tongkonan',
      'C. Seragam olahraga modern',
      'D. Alas penjemur hasil panen kopi'
    ],
    answerIndex: 1
  },
  {
    question: 'Warna-warna utama yang dominan pada pewarnaan alami kain tradisional Sarita adalah...',
    options: [
      'A. Merah bata/tua, hitam, putih, dan kuning oker',
      'B. Biru neon, ungu muda, dan merah muda',
      'C. Hijau stabilo dan abu-abu metalik',
      'D. Biru laut dan perak'
    ],
    answerIndex: 0
  },
  {
    question: 'Mengapa permukaan kain dasar perlu diratakan dan disiapkan terlebih dahulu sebelum diberi motif Sarita?',
    options: [
      'A. Agar kain menjadi kaku seperti papan kayu',
      'B. Supaya serat benang rapat dan pigmen pewarna dapat menempel rapi mengikuti pola motif',
      'C. Agar ukuran kain menyusut setengahnya',
      'D. Supaya warna kain berubah menjadi hitam seluruhnya'
    ],
    answerIndex: 1
  }
];

export class QuizPanelUI {
  constructor(rootElement, callbacks = {}) {
    this.root = rootElement || document.body;
    this.callbacks = callbacks;
    this.isOpen = false;
    this.viewMode = 'material'; // 'material' | 'quiz' | 'result'
    this.currentIndex = 0;
    this.score = 0;
    this.bestScore = 0;
    this.completed = false;

    this.overlay = document.createElement('div');
    this.overlay.id = 'sarita-quiz-overlay';
    this.overlay.className = 'overlay hidden';
    Object.assign(this.overlay.style, {
      display: 'none',
      zIndex: '45'
    });

    this.card = document.createElement('div');
    this.card.className = 'wood-card';
    Object.assign(this.card.style, {
      width: 'min(820px, 94vw)',
      maxHeight: '88vh',
      overflowY: 'auto',
      padding: '24px 28px'
    });

    this.overlay.appendChild(this.card);
    this.root.appendChild(this.overlay);

    // Pastikan selalu tertutup saat game pertama kali dimuat
    this.hide();
  }

  /**
   * Membuka panel belajar di Ruang Materi & Kuis (default menampilkan Materi dulu,
   * lalu pemain bisa menekan tombol "Mulai Kuis Evaluasi").
   */
  openStudyRoom(initialTab = 'material') {
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
    this.overlay.style.display = 'flex';
    this.callbacks.onStateChange?.(true);

    if (initialTab === 'quiz') {
      this.startQuizFlow();
    } else {
      this.renderMaterialView();
    }
  }

  // Alias kompatibilitas jika dipanggil sebagai start()
  start(mode = 'material') {
    this.openStudyRoom(mode);
  }

  startQuizFlow() {
    this.viewMode = 'quiz';
    this.currentIndex = 0;
    this.score = 0;
    this.renderQuestionView();
  }

  hide() {
    const wasOpen = this.isOpen;
    this.isOpen = false;
    this.overlay.classList.add('hidden');
    this.overlay.style.display = 'none';
    if (wasOpen) {
      this.callbacks.onStateChange?.(false);
    }
  }

  close() {
    this.hide();
  }

  renderMaterialView() {
    this.viewMode = 'material';
    const { torajaCulture, saritaCloth } = INTRODUCTION_CONTENT;

    const motifsHTML = SARITA_MOTIFS.map(
      (m) => `
      <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(212,163,89,0.28); border-radius:10px; padding:12px 14px;">
        <div style="font-size:0.72rem; color:#d4a359; font-weight:700; text-transform:uppercase; margin-bottom:3px;">${m.category}</div>
        <div style="font-size:0.96rem; font-weight:700; color:#ffe6b8; margin-bottom:5px;">${m.name}</div>
        <div style="font-size:0.82rem; color:#e6dccb; line-height:1.45; margin-bottom:4px;">${m.visualDescription}</div>
        <div style="font-size:0.79rem; color:#cbbba6; line-height:1.4;">${m.culturalMeaning}</div>
      </div>
    `
    ).join('');

    this.card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:14px; flex-wrap:wrap;">
        <span style="display:inline-block; padding:4px 12px; border-radius:999px; background:rgba(143,36,36,0.35); border:1px solid rgba(212,163,89,0.45); font-size:0.75rem; font-weight:700; color:#ffd166;">
          RUANG MATERI & KUIS • BUDAYA KAIN SARITA TORAJA
        </span>
        <button id="btn-study-close-top" class="btn-wood ghost" style="padding:6px 14px; font-size:0.82rem;">
          ✕ Tutup & Kembali Jelajah
        </button>
      </div>

      <h2 style="font-size:1.35rem; color:#ffe6b8; margin-bottom:10px;">
        Mengenal Sejarah & Filosofi Ragam Hias Kain Sarita
      </h2>

      <div style="background:rgba(20,12,7,0.55); border:1px solid rgba(212,163,89,0.22); border-radius:10px; padding:14px 16px; margin-bottom:14px;">
        <h3 style="font-size:0.98rem; color:#d4a359; margin-bottom:6px;">${torajaCulture.title}</h3>
        ${torajaCulture.paragraphs.map((p) => `<p style="font-size:0.86rem; color:#efe6d8; line-height:1.55; margin-bottom:8px;">${p}</p>`).join('')}
        <h3 style="font-size:0.98rem; color:#d4a359; margin:12px 0 6px;">${saritaCloth.title}</h3>
        ${saritaCloth.paragraphs.map((p) => `<p style="font-size:0.86rem; color:#efe6d8; line-height:1.55; margin-bottom:6px;">${p}</p>`).join('')}
      </div>

      <h3 style="font-size:1rem; color:#ffe6b8; margin-bottom:10px;">
        Lima Motif Tradisional Utama Kain Sarita
      </h3>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:10px; margin-bottom:18px;">
        ${motifsHTML}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; border-top:1px solid rgba(212,163,89,0.25); padding-top:14px;">
        <span style="font-size:0.82rem; color:#cbbba6;">
          ${this.completed ? `Status Kuis: Selesai (Skor Terbaik: ${this.bestScore}/${SARITA_QUIZ_QUESTIONS.length})` : 'Sudah membaca materi? Uji pemahamanmu lewat 10 soal singkat.'}
        </span>
        <div style="display:flex; gap:10px;">
          <button id="btn-study-close" class="btn-wood ghost">Kembali Eksplorasi</button>
          <button id="btn-start-quiz-eval" class="btn-wood primary">Mulai Kuis Evaluasi →</button>
        </div>
      </div>
    `;

    this.card.querySelector('#btn-study-close-top')?.addEventListener('click', () => this.hide());
    this.card.querySelector('#btn-study-close')?.addEventListener('click', () => this.hide());
    this.card.querySelector('#btn-start-quiz-eval')?.addEventListener('click', () => this.startQuizFlow());
  }

  renderQuestionView() {
    const total = SARITA_QUIZ_QUESTIONS.length;
    const item = SARITA_QUIZ_QUESTIONS[this.currentIndex];

    const optionsHTML = item.options
      .map(
        (opt, idx) => `
        <button
          class="btn-wood quiz-option-btn"
          data-idx="${idx}"
          style="width:100%; text-align:left; padding:12px 16px; margin-bottom:10px; font-size:0.92rem; line-height:1.4;"
        >
          ${opt}
        </button>
      `
      )
      .join('');

    this.card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <span style="display:inline-block; padding:4px 12px; border-radius:999px; background:rgba(143,36,36,0.35); border:1px solid rgba(212,163,89,0.45); font-size:0.75rem; font-weight:700; color:#ffd166;">
          EVALUASI PEMAHAMAN • SOAL ${this.currentIndex + 1} DARI ${total}
        </span>
        <span style="font-size:0.88rem; font-weight:700; color:#ffe6b8;">
          Benar: ${this.score}
        </span>
      </div>

      <h3 style="font-size:1.15rem; color:#fff6e8; line-height:1.5; margin-bottom:18px;">
        ${item.question}
      </h3>

      <div>${optionsHTML}</div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; padding-top:12px; border-top:1px solid rgba(212,163,89,0.2);">
        <button id="btn-quiz-back-material" class="btn-wood ghost" style="padding:8px 14px; font-size:0.84rem;">
          ← Kembali ke Materi
        </button>
        <button id="btn-quiz-exit" class="btn-wood ghost" style="padding:8px 14px; font-size:0.84rem;">
          Tutup Panel
        </button>
      </div>
    `;

    this.card.querySelector('#btn-quiz-back-material')?.addEventListener('click', () => {
      this.renderMaterialView();
    });

    this.card.querySelector('#btn-quiz-exit')?.addEventListener('click', () => {
      this.hide();
    });

    this.card.querySelectorAll('.quiz-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.getAttribute('data-idx'));
        this.handleAnswer(chosen, btn);
      });
    });
  }

  handleAnswer(chosenIndex, clickedBtn) {
    const item = SARITA_QUIZ_QUESTIONS[this.currentIndex];
    const allBtns = this.card.querySelectorAll('.quiz-option-btn');
    allBtns.forEach((b) => {
      b.disabled = true;
    });

    if (chosenIndex === item.answerIndex) {
      this.score += 1;
      clickedBtn.style.background = 'rgba(46, 125, 50, 0.72)';
      clickedBtn.style.borderColor = '#81c784';
    } else {
      clickedBtn.style.background = 'rgba(183, 28, 28, 0.72)';
      clickedBtn.style.borderColor = '#e57373';
      const rightBtn = allBtns[item.answerIndex];
      if (rightBtn) {
        rightBtn.style.background = 'rgba(46, 125, 50, 0.55)';
        rightBtn.style.borderColor = '#81c784';
      }
    }

    window.setTimeout(() => {
      if (this.currentIndex + 1 < SARITA_QUIZ_QUESTIONS.length) {
        this.currentIndex += 1;
        this.renderQuestionView();
      } else {
        this.renderResultView();
      }
    }, 650);
  }

  renderResultView() {
    this.viewMode = 'result';
    const total = SARITA_QUIZ_QUESTIONS.length;
    const percentage = Math.round((this.score / total) * 100);
    this.completed = true;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }

    const resultPayload = {
      score: this.score,
      total,
      percentage,
      passed: percentage >= 60
    };

    this.callbacks.onQuizCompleted?.(resultPayload);

    this.card.innerHTML = `
      <div style="text-align:center; padding:12px 6px;">
        <span style="display:inline-block; padding:4px 14px; border-radius:999px; background:rgba(76,175,80,0.22); border:1px solid rgba(129,199,132,0.5); font-size:0.78rem; font-weight:700; color:#a5d6a7; margin-bottom:12px;">
          EVALUASI PEMAHAMAN SELESAI
        </span>
        <h2 style="font-size:1.5rem; color:#ffe6b8; margin-bottom:8px;">
          Skor Pemahaman Budaya: ${this.score} / ${total} (${percentage}%)
        </h2>
        <p style="font-size:0.92rem; color:#e6dccb; max-width:560px; margin:0 auto 20px; line-height:1.55;">
          ${
            percentage >= 70
              ? 'Luar biasa! Kamu telah memahami sejarah budaya Toraja serta makna filosofis lima motif kain Sarita. Sekarang kamu siap melanjutkan praktik menenun di Ruang Proses Menenun atau melihat koleksi di Rumah Tongkonan.'
              : 'Bagus! Kamu telah menyelesaikan evaluasi pemahaman. Kamu dapat membaca ulang ringkasan materi atau langsung mempraktikkan pembuatan kain Sarita di Ruang Proses Menenun.'
          }
        </p>

        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
          <button id="btn-retry-quiz" class="btn-wood ghost">Ulangi Kuis</button>
          <button id="btn-back-to-study-mat" class="btn-wood ghost">Lihat Materi</button>
          <button id="btn-finish-study-room" class="btn-wood primary">Lanjut Eksplorasi Lingkungan →</button>
        </div>
      </div>
    `;

    this.card.querySelector('#btn-retry-quiz')?.addEventListener('click', () => this.startQuizFlow());
    this.card.querySelector('#btn-back-to-study-mat')?.addEventListener('click', () => this.renderMaterialView());
    this.card.querySelector('#btn-finish-study-room')?.addEventListener('click', () => {
      this.hide();
    });
  }
}

export default QuizPanelUI;