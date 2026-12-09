const QUESTION_BANK = [
  {
    type: 'Pilihan Ganda',
    question: 'Sebuah keluarga menyimpan kain Sarita antik sebagai pusaka. Dalam konteks sosial budaya yang dijelaskan pada materi, kain tersebut juga dapat berkaitan dengan apa?',
    options: ['Status sosial pemiliknya', 'Penanda musim tanam', 'Peralatan berburu', 'Tanda wilayah perdagangan'],
    answer: 'Status sosial pemiliknya',
    explanation: 'Marante (2018) mencatat kain Sarita antik memiliki kaitan dengan status sosial pemiliknya.'
  },
  {
    type: 'Identifikasi Motif',
    question: 'Perhatikan tekstur motif berikut. Motif apakah yang menggambarkan kerbau dan berkaitan dengan kekuatan, kemakmuran, serta kebangsawanan?',
    image: 'textures/motifs/pa-tedong.png',
    imageAlt: 'Tekstur motif Pa’tedong',
    options: ["Pa'tedong", "Pa'bulu Londong", "Pa'barre Allo", "Pa'tangke Lumu'"],
    answer: "Pa'tedong",
    explanation: 'Pa’tedong menggambarkan kerbau (tedong), yang dimanfaatkan untuk membajak, digunakan dalam Rambu Solo’, dan dahulu juga menjadi alat tukar.'
  },
  {
    type: 'Tebak Makna',
    question: 'Seseorang diharapkan mencari kebutuhan hidup dengan jujur di mana pun berada, seperti lumut yang dapat tumbuh di batu. Nilai tersebut terdapat pada motif apa?',
    options: ["Pa'tangke Lumu'", "Tau-Tau", "Pa'tedong", "Pa'barre Allo"],
    answer: "Pa'tangke Lumu'",
    explanation: 'Pa’tangke Lumu’ memuat harapan agar manusia mencari makanan dengan jujur serta keluarga hidup harmonis dan saling berhubungan.'
  },
  {
    type: 'Studi Kasus',
    question: 'Dalam pembahasan Rambu Solo’, sebuah keluarga ingin menampilkan simbol penghormatan kepada leluhur sekaligus representasi figur manusia. Motif yang paling sesuai adalah...',
    options: ["Tau-Tau", "Pa'tedong", "Pa'tangke Lumu'", "Pa'barre Allo"],
    answer: "Tau-Tau",
    explanation: 'Tau-Tau menggambarkan sosok manusia atau orang-orangan dan berkaitan dengan penghormatan kepada orang yang telah meninggal serta kepercayaan terhadap roh leluhur.'
  },
  {
    type: 'Identifikasi Motif',
    question: 'Nama motif apakah yang berasal dari kata “bulu” (bulu) dan “londong” (ayam jantan)?',
    image: 'textures/motifs/pa-bulu-londong.png',
    imageAlt: 'Tekstur motif Pa’bulu Londong',
    options: ["Pa'bulu Londong", "Pa'tedong", "Pa'barre Allo", "Tau-Tau"],
    answer: "Pa'bulu Londong",
    explanation: 'Pa’bulu Londong menggambarkan bulu ayam jantan dan mencerminkan nilai kepemimpinan, keberanian, kejujuran, serta tanggung jawab.'
  },
  {
    type: 'Tebak Makna',
    question: 'Seorang pemimpin diharapkan arif, bijaksana, dapat dipercaya, menyampaikan kebenaran, dan melindungi pihak yang lemah. Nilai ini paling sesuai dengan motif...',
    options: ["Pa'bulu Londong", "Pa'tangke Lumu'", "Pa'barre Allo", "Pa'tedong"],
    answer: "Pa'bulu Londong",
    explanation: 'Marante (2018) dan Sirande, Arrang, serta Tulaktondok (2024) mengaitkan Pa’bulu Londong dengan kepemimpinan bijaksana, keberanian membela kebenaran, dan perlindungan terhadap pihak lemah.'
  },
  {
    type: 'Identifikasi Motif',
    question: 'Tekstur yang menyerupai matahari bersinar terang dan melambangkan sumber kehidupan dikenal sebagai...',
    image: 'textures/motifs/pa-barre-allo.png',
    imageAlt: 'Tekstur motif Pa’barre Allo',
    options: ["Pa'barre Allo", "Tau-Tau", "Pa'tedong", "Pa'tangke Lumu'"],
    answer: "Pa'barre Allo",
    explanation: 'Pa’barre Allo menyerupai matahari. Dalam uraian dokumen, sumber kehidupan dipercaya berasal dari Puang Matua.'
  },
  {
    type: 'Pilihan Ganda',
    question: 'Apa hubungan kain Sarita dengan kehidupan adat masyarakat Toraja menurut materi Arsip Budaya?',
    options: [
      'Digunakan dalam kegiatan ritual yang berkaitan dengan kehidupan maupun kematian',
      'Hanya digunakan sebagai pakaian kerja sehari-hari',
      'Khusus menjadi perlengkapan kegiatan perdagangan',
      'Hanya dipakai sebagai alas rumah Tongkonan'
    ],
    answer: 'Digunakan dalam kegiatan ritual yang berkaitan dengan kehidupan maupun kematian',
    explanation: 'Materi menjelaskan Sarita sebagai tekstil ritual yang digunakan dalam upacara terkait kehidupan dan kematian.'
  },
  {
    type: 'Studi Kasus',
    question: 'Dalam sebuah keluarga, anggota keluarga diharapkan menjaga keharmonisan dan tetap saling terhubung. Motif yang memuat harapan tersebut adalah...',
    options: ["Pa'tangke Lumu'", "Pa'barre Allo", "Tau-Tau", "Pa'bulu Londong"],
    answer: "Pa'tangke Lumu'",
    explanation: 'Selain menggambarkan cara memenuhi kebutuhan dengan jujur, Pa’tangke Lumu’ mengandung harapan keharmonisan dan hubungan yang baik dalam keluarga.'
  },
  {
    type: 'Pilihan Ganda',
    question: 'Tongkonan tidak hanya berfungsi sebagai tempat tinggal. Berdasarkan materi, apa peran penting Tongkonan bagi masyarakat Toraja?',
    options: [
      'Pusat kehidupan sosial, kekerabatan, dan upacara adat',
      'Tempat khusus menyimpan hasil pertanian',
      'Bangunan yang hanya digunakan untuk berdagang',
      'Tempat tinggal sementara saat bepergian'
    ],
    answer: 'Pusat kehidupan sosial, kekerabatan, dan upacara adat',
    explanation: 'Tongkonan merupakan rumah adat sekaligus pusat kehidupan sosial, kekerabatan, dan upacara adat masyarakat Toraja.'
  }
];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export class QuizPanelUI {
  constructor(rootElement, callbacks = {}) {
    this.root = rootElement || document.body;
    this.callbacks = callbacks;
    this.isOpen = false;
    this.viewMode = 'quiz';
    this.currentIndex = 0;
    this.score = 0;
    this.bestScore = 0;
    this.completed = false;
    this.questions = [];
    this.answers = [];
    this.answered = false;

    this.overlay = document.createElement('div');
    this.overlay.id = 'sarita-quiz-overlay';
    this.overlay.className = 'overlay hidden';
    Object.assign(this.overlay.style, { display: 'none', zIndex: '45' });

    this.card = document.createElement('div');
    this.card.className = 'wood-card sarita-quiz-card';
    Object.assign(this.card.style, {
      width: 'min(850px, 94vw)', maxHeight: '88vh', overflowY: 'auto',
      padding: 'clamp(16px, 3vw, 28px)', color: '#f6ead7'
    });
    this.overlay.appendChild(this.card);
    this.root.appendChild(this.overlay);
    this.hide();
  }

  resolveAssetUrl(path) {
    const base = import.meta.env?.BASE_URL || './';
    return `${base.endsWith('/') ? base : `${base}/`}${String(path || '').replace(/^\/+/, '')}`;
  }

  openStudyRoom() {
    this.startQuizFlow();
  }

  start(mode = 'quiz') {
    this.startQuizFlow();
  }

  startQuizFlow() {
    this.questions = shuffle(QUESTION_BANK).map((question) => {
      const options = shuffle(question.options);
      return { ...question, options, answerIndex: options.indexOf(question.answer) };
    });
    this.currentIndex = 0;
    this.score = 0;
    this.answers = [];
    this.answered = false;
    this.viewMode = 'quiz';
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
    this.overlay.style.display = 'flex';
    this.callbacks.onStateChange?.(true);
    this.renderQuestionView();
  }

  hide() {
    const wasOpen = this.isOpen;
    this.isOpen = false;
    this.overlay.classList.add('hidden');
    this.overlay.style.display = 'none';
    if (wasOpen) this.callbacks.onStateChange?.(false);
  }

  close() { this.hide(); }

  renderQuestionView() {
    const total = this.questions.length;
    const item = this.questions[this.currentIndex];
    const progress = ((this.currentIndex + (this.answered ? 1 : 0)) / total) * 100;
    const imageHTML = item.image
      ? `<img src="${this.resolveAssetUrl(item.image)}" alt="${item.imageAlt || 'Ilustrasi motif'}" style="display:block; width:min(190px,55vw); max-height:190px; object-fit:contain; margin:0 auto 16px; padding:8px; background:#fff5df; border:2px solid #c99b55; border-radius:10px;">`
      : '';
    this.card.innerHTML = `
      <header style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:14px;">
        <span style="padding:6px 12px; border-radius:999px; background:#652b22; border:1px solid #c99b55; color:#ffda8b; font-size:.78rem; font-weight:800; letter-spacing:.04em;">EVALUASI PEMAHAMAN KAIN SARITA</span>
        <button id="btn-quiz-exit" class="btn-wood ghost" type="button">Tutup</button>
      </header>
      <div style="display:flex; justify-content:space-between; color:#e9c98d; font-weight:700; font-size:.88rem; margin-bottom:8px;">
        <span>Soal ${this.currentIndex + 1} / ${total} · ${item.type}</span><span>Benar: ${this.score}</span>
      </div>
      <div style="height:9px; background:#392319; border-radius:99px; overflow:hidden; margin-bottom:20px;">
        <div class="sarita-quiz-progress" style="height:100%; width:${progress}%; background:linear-gradient(90deg,#9d342b,#e4b45e); transition:width .2s;"></div>
      </div>
      ${imageHTML}
      <h2 style="font-size:clamp(1.05rem,2.5vw,1.35rem); color:#fff1d4; line-height:1.5; margin:0 0 18px;">${item.question}</h2>
      <div id="quiz-options" style="display:grid; gap:10px;">
        ${item.options.map((option, index) => `<button type="button" class="btn-wood quiz-option-btn" data-idx="${index}" style="width:100%; text-align:left; white-space:normal; line-height:1.45; padding:13px 15px; border:1px solid #8e6840;">${String.fromCharCode(65 + index)}. ${option}</button>`).join('')}
      </div>
      <div id="quiz-feedback" aria-live="polite" style="margin-top:14px;"></div>
      <div style="display:flex; justify-content:flex-end; margin-top:16px;">
        <button id="btn-quiz-next" class="btn-wood primary" type="button" disabled style="opacity:.5;">${this.currentIndex === total - 1 ? 'Lihat Hasil' : 'Lanjut ke Soal Berikutnya'}</button>
      </div>
    `;
    this.card.querySelector('#btn-quiz-exit')?.addEventListener('click', () => this.hide());
    this.card.querySelectorAll('.quiz-option-btn').forEach((button) => {
      button.addEventListener('click', () => this.handleAnswer(Number(button.dataset.idx), button));
    });
    this.card.querySelector('#btn-quiz-next')?.addEventListener('click', () => {
      if (!this.answered) return;
      if (this.currentIndex + 1 < total) {
        this.currentIndex += 1;
        this.answered = false;
        this.renderQuestionView();
      } else this.renderResultView();
    });
  }

  handleAnswer(chosenIndex) {
    if (this.answered) return;
    this.answered = true;
    const item = this.questions[this.currentIndex];
    const correct = chosenIndex === item.answerIndex;
    if (correct) this.score += 1;
    this.answers.push({ question: item.question, selected: item.options[chosenIndex], correctAnswer: item.answer, correct });
    this.card.querySelectorAll('.quiz-option-btn').forEach((button) => {
      const index = Number(button.dataset.idx);
      button.disabled = true;
      button.style.opacity = index === item.answerIndex || index === chosenIndex ? '1' : '.58';
      if (index === item.answerIndex) {
        button.style.background = 'rgba(37,112,65,.85)';
        button.style.borderColor = '#8bd49b';
      } else if (index === chosenIndex) {
        button.style.background = 'rgba(145,42,38,.9)';
        button.style.borderColor = '#ef9b8d';
      }
    });
    const feedback = this.card.querySelector('#quiz-feedback');
    feedback.innerHTML = `
      <div style="padding:13px 15px; border-radius:10px; border:1px solid ${correct ? '#78bd85' : '#d98579'}; background:${correct ? 'rgba(37,112,65,.2)' : 'rgba(145,42,38,.2)'};">
        <strong style="color:${correct ? '#9ee0a9' : '#ffb0a2'};">${correct ? 'Jawaban benar!' : 'Jawaban belum tepat.'}</strong>
        <p style="margin:6px 0 0; line-height:1.5; color:#f4e7d2;">${item.explanation}</p>
      </div>`;
    const next = this.card.querySelector('#btn-quiz-next');
    next.disabled = false;
    next.style.opacity = '1';
    const progressBar = this.card.querySelector('.sarita-quiz-progress');
    if (progressBar) progressBar.style.width = `${((this.currentIndex + 1) / this.questions.length) * 100}%`;
  }

  renderResultView() {
    this.viewMode = 'result';
    const total = this.questions.length;
    const percentage = Math.round((this.score / total) * 100);
    this.completed = true;
    this.bestScore = Math.max(this.bestScore, this.score);
    const result = { score: this.score, wrong: total - this.score, total, percentage, passed: percentage >= 60 };
    this.callbacks.onQuizCompleted?.(result);
    this.card.innerHTML = `
      <div style="text-align:center; padding:12px 4px;">
        <span style="display:inline-block; padding:6px 14px; border-radius:99px; background:#652b22; border:1px solid #c99b55; color:#ffdc9a; font-weight:800; font-size:.78rem;">EVALUASI SELESAI</span>
        <h2 style="color:#ffe6b8; font-size:1.5rem; margin:16px 0 8px;">Hasil Evaluasi Kain Sarita</h2>
        <div style="font-size:clamp(2.4rem,7vw,4rem); color:#f0c574; font-weight:900; line-height:1.2;">${percentage}<span style="font-size:1.2rem;">/100</span></div>
        <p style="color:#eadcc8; margin:10px 0 18px;">${this.score} jawaban benar · ${total - this.score} jawaban salah · ${percentage}% pemahaman</p>
        <p style="max-width:600px; margin:0 auto 22px; line-height:1.6; color:#f4e7d2;">${percentage >= 80 ? 'Sangat baik! Pemahamanmu tentang budaya dan ragam hias Sarita sudah kuat.' : percentage >= 60 ? 'Bagus! Kamu telah memahami sebagian besar materi. Terus tingkatkan pemahamanmu.' : 'Kamu telah menyelesaikan evaluasi. Kamu dapat mengulang kuis setelah mempelajari kembali Arsip Budaya dan Display Motif.'}</p>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
          <button id="btn-retry-quiz" class="btn-wood ghost" type="button">Ulangi Kuis</button>
          <button id="btn-finish-study-room" class="btn-wood primary" type="button">Lanjut ke Ruang Produksi →</button>
        </div>
      </div>`;
    this.card.querySelector('#btn-retry-quiz')?.addEventListener('click', () => this.startQuizFlow());
    this.card.querySelector('#btn-finish-study-room')?.addEventListener('click', () => this.hide());
  }
}

export default QuizPanelUI;
