import './saritaHistoryBook.css';

const HISTORY_PAGES = [
  {
    chapter: '01',
    title: 'Pengenalan Kain Sarita',
    subtitle: 'Warisan tekstil ritual masyarakat Toraja',
    image: 'textures/motifs/BuktiSejarah.png',
    imageAlt: 'Dokumentasi sejarah kain Sarita',
    imageCaption: [
      'Sumber: Kotilainen, E.-M. (2020). “Ketika Tulang Belulang Tertinggal”: Kajian Budaya Material Sulawesi Tengah (Bab 5, hlm. 84). LOBO: Annals of Sulawesi Research, 4(S1).',
      'Kain Sarita atau tiruannya sering dipakai oleh laki-laki dan perempuan sebagai pakaian pesta. Kulawi, sekitar tahun 1920. Foto oleh Rosenlund. SK, VKK 400: 15.'
    ],
    paragraphs: [
      'Kain Sarita merupakan tekstil tradisional yang memiliki nilai sakral bagi masyarakat Toraja, Sulawesi Selatan. Kain ini berbentuk panjang dan sempit menyerupai pita atau panji, serta digunakan dalam berbagai kegiatan ritual yang berkaitan dengan kehidupan maupun kematian.',
      'Sarita bukan sekadar kain biasa, tetapi juga merupakan benda pusaka keluarga yang memiliki hubungan dengan kepercayaan leluhur dan identitas masyarakat Toraja. “Used in both life and death ceremonies” yang artinya, Sarita digunakan dalam upacara yang berkaitan dengan kehidupan maupun kematian (Donzelli, 2020, hlm. 170).',
      'Menurut Donzelli (2020), Sarita termasuk salah satu tekstil sakral yang paling dihormati di dataran tinggi Sulawesi.'
    ],
    fact: 'Sarita dikenal sebagai salah satu tekstil ritual penting masyarakat Toraja.'
  },

  {
    chapter: '02',
    title: 'Sejarah Kain Sarita',
    subtitle: 'Perjalanan tekstil dalam tradisi Toraja',
    image: 'textures/motifs/saritaMuseum.png',
    imageAlt: 'Ilustrasi motif Pa’barre Allo',
    imageCaption: 'Sumber: The Metropolitan Museum of Art, koleksi 2009.501.6. Dokumentasi kain Sarita Toraja dari abad ke-19 hingga awal abad ke-20',
    paragraphs: [
      'Kain ini diwariskan sebagai benda pusaka kelompok keluarga dan memiliki kedudukan khusus dalam kehidupan adat. Berdasarkan penelitian Donzelli (2020), asal-usul historis tekstil sakral Toraja masih belum sepenuhnya diketahui. Sebagian kain dibuat secara lokal, sedangkan sebagian lainnya berasal dari perdagangan tekstil luar negeri, termasuk India dan Belanda. Namun, bukti koleksi museum menunjukkan bahwa kain Sarita telah ada setidaknya sejak abad ke-19.',
      'Dalam kepercayaan masyarakat Toraja, kain Sarita dan maa’ diyakini berasal dari dunia atas atau surga dan dibawa ke bumi oleh leluhur yang turun dari langit, yang dikenal dengan istilah to manurung (Donzelli, 2020).',
      'The Metropolitan Museum of Art mencatat kain Sarita dengan informasi berikut:',
      '1. Nomor koleksi: 2009.501.6.',
      '2. Asal: Toraja, Sulawesi, Indonesia.',
      '3. Periode: Abad ke-19 hingga awal abad ke-20.',
      '4. Bahan: Kapas.',
      '5. Ukuran: 487,7 × 26 cm.'
    ],
    fact: 'Koleksi Sarita dari abad ke-19 hingga awal abad ke-20 tersimpan di The Metropolitan Museum of Art.'
  },

  {
    chapter: '03',
    title: 'Ciri-Ciri Kain Sarita',
    subtitle: 'Bentuk, warna, teknik pembuatan, dan ragam hias',
    image: 'textures/motifs/ciriCiriKainSarita.png',
    imageAlt: 'Ilustrasi motif Pa’tedong',
    imageCaption: 'Sumber: Los Angeles County Museum of Art. (n.d.). Ceremonial Textile (Sarita), early 20th century (Accession No. M.77.91.1). LACMA Collections. https://collections.lacma.org/object/30911.',
    paragraphs: [
      '1. BENTUK DAN UKURAN — Kain Sarita memiliki bentuk panjang dan sempit, menyerupai selendang atau kain panjang. Bentuk ini menjadi salah satu ciri pembeda Sarita dari kain sakral Toraja lainnya, yaitu Maa’. Menurut Donzelli (2020), kain Maa’ memiliki bentuk yang lebih lebar dan pendek dibandingkan Sarita.',
      'Sebagai contoh, koleksi Sarita di The Metropolitan Museum of Art memiliki ukuran panjang 487,7 cm dan lebar 26 cm. Sumber: Donzelli (2020); The Metropolitan Museum of Art, “Ceremonial Textile (Sarita)”.',
      '2. WARNA KAIN — Kain Sarita umumnya memiliki warna cokelat atau biru tua yang dipadukan dengan warna putih. Warna biru tua dapat dihasilkan menggunakan pewarna indigo, sedangkan warna cokelat pada beberapa kain diperoleh melalui pewarna berbahan dasar lumpur. Perbedaan warna tersebut berkaitan dengan teknik pewarnaan dan bahan yang digunakan dalam pembuatan kain.',
      'Sumber: Donzelli (2020); The Metropolitan Museum of Art, “Sarita (Ceremonial Textile)”.',
      '3. TEKNIK PEMBUATAN — Kain Sarita umumnya dibuat dengan teknik wax-resist, yaitu teknik pewarnaan yang menggunakan bahan perintang seperti lilin lebah (beeswax) dan terkadang lumpur. Bahan tersebut digunakan untuk menahan pewarna agar tidak meresap ke bagian tertentu pada kain. Setelah proses pewarnaan, bagian yang terlindungi akan membentuk pola dengan warna berbeda dari bagian lainnya.',
      'Teknik ini merupakan adaptasi lokal dari metode pewarnaan batik. Selain menggunakan teknik perintang warna, terdapat pula kain Sarita yang dibuat dengan cara melukiskan motif secara langsung pada permukaan kain. Sumber: Donzelli (2020); The Metropolitan Museum of Art, “Sarita (Ceremonial Textile)”.',
      '4. MOTIF GEOMETRIS DAN FIGURATIF — Kain Sarita memiliki perpaduan motif geometris dan figuratif. Motif geometris berupa pola yang tersusun dari bentuk-bentuk seperti garis, lingkaran, dan bentuk berulang. Sementara itu, motif figuratif menggambarkan objek yang dapat dikenali, seperti tumbuhan, manusia, hewan, dan kehidupan masyarakat.',
      'Menurut Donzelli (2020), motif-motif tersebut dipahami secara lokal sebagai gambaran yang berhubungan dengan dunia alam dan budaya. Koleksi The Metropolitan Museum of Art juga memperlihatkan contoh motif berupa tumbuhan, kerbau, manusia, rumah Toraja, lingkaran konsentris, dan bentuk spiral. Sumber: Donzelli (2020); The Metropolitan Museum of Art, “Sarita (Ceremonial Textile)”.'
    ],
    fact: 'Ciri kain Sarita dapat dikenali melalui bentuknya yang panjang dan sempit, warna khas, teknik pewarnaan, serta perpaduan motif geometris dan figuratif.'
  },

  {
    chapter: '04',
    title: 'Perbedaan Kain Sarita dan Paruki',
    subtitle: 'Teknik pembuatan, karakteristik, dan fungsi adat',
    image: 'textures/motifs/parukiDanSarita.png',
    imageAlt: 'Ilustrasi ragam hias tekstil Toraja',
    imageCaption: 'Ilustrasi ragam hias tradisional Toraja',
    paragraphs: [
      'Kain Paruki’ dan Sarita merupakan dua tekstil tradisional Toraja yang memiliki perbedaan dalam teknik pembuatan, karakteristik, serta fungsi adat. Perbandingan keduanya dibahas dalam penelitian Rince Tumba Marante (2018), Fungsi dan Makna Simbolik Motif Kain Tenun Tradisional Toraja, Universitas Negeri Makassar.',
      '1. KAIN PARUKI’ — Paruki’ merupakan kain tenun tradisional Toraja yang dikenal melalui teknik penenunan terbalik. Saat proses menenun berlangsung, motif yang sedang dibuat terlihat pada bagian belakang kain. Marante (2018) menjelaskan bahwa teknik ini cukup rumit karena penenun harus mengerjakan motif dari sisi belakang kain.',
      'Pembuatan Paruki’ masih menggunakan alat tradisional dan dapat membutuhkan waktu berbulan-bulan. Motif serta warnanya menggambarkan kehidupan masyarakat Toraja dan mengambil inspirasi dari ragam hias Tongkonan (Pratiwi, Aisyah, dan Abu, 2018).',
      '2. KAIN SARITA — Berbeda dari Paruki’ yang dikenal melalui teknik tenunnya, Sarita dikenal sebagai tekstil sakral yang memiliki fungsi penting dalam upacara adat Toraja. Menurut Marante (2018), kain ini dikenakan oleh pemuka adat (Parengnge’) dan pemuka agama (patutungan bia’ dan tominaa).',
      'Dalam upacara adat, Sarita dapat digantung pada rumah Tongkonan, dilingkarkan pada kerbau, serta digunakan sebagai hiasan dalam prosesi ritual. Motifnya antara lain menggambarkan kerbau, ayam, babi, matahari, dan Tau-tau yang berkaitan dengan nilai sosial serta budaya masyarakat Toraja (Marante, 2018).',
      'Menurut Donzelli (2020), Sarita berbentuk panjang dan sempit, umumnya memadukan warna cokelat atau biru tua dengan putih. Secara historis, kain ini dibuat menggunakan teknik wax-resist, yaitu teknik pewarnaan dengan bahan perintang seperti lilin lebah dan terkadang lumpur.',
      'KESIMPULAN — Perbedaan utama keduanya terletak pada hal yang ditonjolkan: Paruki’ dikenal karena teknik tenun terbaliknya yang rumit, sedangkan Sarita dikenal sebagai kain sakral dengan bentuk, motif, teknik pewarnaan, dan fungsi ritual tertentu dalam adat Toraja.'
    ],
    fact: 'Paruki’ dikenal karena teknik tenun terbalik, sedangkan Sarita memiliki kedudukan sakral dalam upacara adat Toraja.'
  },

  {
    chapter: '05',
    title: 'Sarita pada Kegiatan Rambu Solo’ dan Rambu Tuka’',
    subtitle: 'Penggunaan kain Sarita dalam upacara adat kematian dan kehidupan',
    image: 'textures/motifs/rambuSoloTuka.png',
    imageAlt: 'Ilustrasi ragam hias tradisional Toraja',
    imageCaption: 'Sumber: Marimbunna, A. (t.t.). *Sarita, Tekstil Kuno dalam Ritus Budaya Toraja*. Toraja.info. https://toraja.info/lifestyle/fashion/sarita-tekstil-kuno-dalam-ritus-budaya-toraja/',
    paragraphs: [
      'Rambu Solo’ dan Rambu Tuka’ merupakan dua kelompok upacara adat penting dalam kehidupan masyarakat Toraja. Rambu Solo’ berkaitan dengan penghormatan kepada orang yang meninggal, sedangkan Rambu Tuka’ berkaitan dengan kehidupan, sukacita, dan ungkapan syukur. Kain Sarita memiliki fungsi dalam kedua konteks upacara tersebut, meskipun penggunaan dan maknanya dapat berbeda sesuai jenis kegiatan adat dan tradisi keluarga.',

      'Berdasarkan penelitian Rince Tumba Marante (2018), dalam wawancara pada 17 April 2018, NP (91 tahun) menjelaskan: “Kain Sarita dipake ke ma’pesta, dipalingkaran tedong, sia dipandung tomate, dipassambuan tedong ballian sia osok na banua langgan.” Artinya, kain Sarita digunakan dalam pesta, dilingkarkan pada kerbau, dipasang di ujung lakkean (pondok tempat orang meninggal), dibalut pada kerbau balian, serta dipasang pada tiang rumah Tongkonan.',

      'Dalam kegiatan Rambu Solo’, Sarita digunakan sebagai bagian dari perlengkapan upacara, antara lain dipasang di sekitar lakkean, dilingkarkan pada kerbau, dan menjadi hiasan dalam prosesi adat. Menurut keterangan yang dibahas Marante (2018), kain Sarita secara khusus dapat terlihat dan diwajibkan dipasang apabila orang yang meninggal berasal dari keturunan bangsawan. Kehadirannya juga berkaitan dengan kegiatan adat tertentu, sehingga penggunaannya dapat menunjukkan kedudukan sosial keluarga yang mengadakan upacara.',

      'Dalam kegiatan Rambu Tuka’, kain Sarita juga digunakan, salah satunya pada upacara syukuran atau pemugaran rumah Tongkonan yang dikenal sebagai Mangrara Banua. Dengan demikian, penggunaan Sarita tidak terbatas pada upacara kematian, tetapi juga hadir dalam kegiatan adat yang berkaitan dengan kehidupan dan rumah adat.',

      'Selain sebagai perlengkapan upacara, kain Sarita memiliki makna simbolis. Marante (2018) menjelaskan bahwa motif Sarita dipercaya berfungsi sebagai penolak roh jahat dan menjadi penghubung antara manusia dengan nenek moyangnya. Oleh karena itu, Sarita bukan hanya hiasan, melainkan tekstil sakral yang berkaitan dengan kepercayaan, penghormatan kepada leluhur, dan status sosial dalam masyarakat Toraja.',

      'Sumber: Marante, R. T. (2018). Fungsi dan Makna Simbolik Motif Kain Tenun Tradisional Toraja. Universitas Negeri Makassar. Keterangan wawancara NP (91 tahun), 17 April 2018.'
    ],
    fact: 'Kain Sarita digunakan dalam kegiatan Rambu Solo’ maupun Rambu Tuka’, termasuk pada upacara Mangrara Banua.'
  }
];

export class SaritaHistoryBookUI {
  constructor(parentElement = document.body, callbacks = {}) {
    this.parentElement = parentElement;
    this.callbacks = callbacks;
    this.currentPage = 0;
    this.isOpen = false;
    this.isAnimating = false;

    this.overlay = document.createElement('div');
    this.overlay.className = 'sarita-book-overlay hidden';
    this.overlay.id = 'sarita-history-book';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', 'Buku Informasi Kain Sarita');

    this.overlay.innerHTML = `
      <div class="sarita-book-shell">
        <div class="sarita-book-topbar">
          <div class="sarita-book-brand">
            <span class="sarita-book-brand-icon">✦</span>
            <div>
              <strong>ARSIP BUDAYA TORAJA</strong>
              <small>Ensiklopedia Kain Sarita</small>
            </div>
          </div>

          <button class="sarita-book-close" id="sarita-book-close" type="button">
            ✕ Tutup Buku
          </button>
        </div>

        <div class="sarita-book-stage">
          <div class="sarita-book">
            <div class="sarita-book-spine"></div>

            <section class="sarita-book-page sarita-book-left">
              <div class="sarita-page-inner">
                <div class="sarita-page-kicker">DOKUMENTASI BUDAYA</div>

                <div class="sarita-page-image-frame">
                  <img id="sarita-page-image" alt="" />
                  <div id="sarita-page-image-fallback" class="sarita-page-image-fallback hidden">
                    <span>✦</span>
                    <small>Dokumentasi Kain Sarita</small>
                  </div>
                </div>

                <div id="sarita-page-caption" class="sarita-page-caption"></div>
                <div class="sarita-page-decoration"></div>
                <span class="sarita-page-number" id="sarita-left-number">01</span>
              </div>
            </section>

            <section class="sarita-book-page sarita-book-right">
              <div class="sarita-page-inner">
                <div class="sarita-page-kicker" id="sarita-page-chapter">
                  BAB 01 • KAIN SARITA
                </div>

                <h2 id="sarita-page-title"></h2>
                <p id="sarita-page-subtitle" class="sarita-page-subtitle"></p>

                <div class="sarita-page-divider">
                  <span>✦</span>
                </div>

                <div id="sarita-page-content" class="sarita-page-content"></div>

                <div class="sarita-page-fact">
                  <span>TAHUKAH KAMU?</span>
                  <p id="sarita-page-fact"></p>
                </div>

                <span class="sarita-page-number" id="sarita-right-number">01</span>
              </div>
            </section>

            <div class="sarita-page-flip" id="sarita-page-flip">
              <div class="sarita-page-flip-front"></div>
              <div class="sarita-page-flip-back"></div>
            </div>
          </div>
        </div>

        <div class="sarita-book-controls">
          <button id="sarita-book-prev" class="sarita-book-nav" type="button">
            <span>←</span> Sebelumnya
          </button>

          <div class="sarita-book-progress">
            <div class="sarita-book-progress-label">
              <span id="sarita-book-page-label">HALAMAN 1 DARI 5</span>
              <span id="sarita-book-percent">20%</span>
            </div>

            <div class="sarita-book-progress-track">
              <div id="sarita-book-progress-fill"></div>
            </div>

            <div class="sarita-book-dots" id="sarita-book-dots"></div>
          </div>

          <button id="sarita-book-next" class="sarita-book-nav primary" type="button">
            Berikutnya <span>→</span>
          </button>
        </div>

        <p class="sarita-book-hint">
          Gunakan tombol navigasi atau tombol panah keyboard untuk membalik halaman
        </p>
      </div>
    `;

    this.parentElement.appendChild(this.overlay);

    this.image = this.overlay.querySelector('#sarita-page-image');
    this.imageFallback = this.overlay.querySelector('#sarita-page-image-fallback');
    this.caption = this.overlay.querySelector('#sarita-page-caption');
    this.chapter = this.overlay.querySelector('#sarita-page-chapter');
    this.title = this.overlay.querySelector('#sarita-page-title');
    this.subtitle = this.overlay.querySelector('#sarita-page-subtitle');
    this.content = this.overlay.querySelector('#sarita-page-content');
    this.fact = this.overlay.querySelector('#sarita-page-fact');

    this.flip = this.overlay.querySelector('#sarita-page-flip');
    this.flipFront = this.flip.querySelector('.sarita-page-flip-front');
    this.flipBack = this.flip.querySelector('.sarita-page-flip-back');

    this.prevButton = this.overlay.querySelector('#sarita-book-prev');
    this.nextButton = this.overlay.querySelector('#sarita-book-next');
    this.closeButton = this.overlay.querySelector('#sarita-book-close');

    this.handlePrev = () => this.previousPage();
    this.handleNext = () => this.nextPage();
    this.handleClose = () => this.close();

    this.handleKeyDown = (event) => {
      if (!this.isOpen) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.nextPage();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.previousPage();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
      }
    };

    this.handleImageError = () => {
      this.image.classList.add('hidden');
      this.imageFallback.classList.remove('hidden');
    };

    this.prevButton.addEventListener('click', this.handlePrev);
    this.nextButton.addEventListener('click', this.handleNext);
    this.closeButton.addEventListener('click', this.handleClose);
    this.image.addEventListener('error', this.handleImageError);
    window.addEventListener('keydown', this.handleKeyDown);

    this.renderDots();
    this.renderPage();
  }

  resolveAssetUrl(path) {
    const base = import.meta.env?.BASE_URL || './';
    return base.replace(/\/?$/, '/') + String(path).replace(/^\/+/, '');
  }

  normalizeCaption(caption) {
    if (Array.isArray(caption)) {
      return caption.filter(Boolean).map(String);
    }

    return caption ? [String(caption)] : [];
  }

  renderCaption(element, caption) {
    element.replaceChildren();

    this.normalizeCaption(caption).forEach((line) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      element.appendChild(paragraph);
    });
  }

  escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[character]);
  }

  renderDots() {
    const container = this.overlay.querySelector('#sarita-book-dots');
    container.innerHTML = '';

    HISTORY_PAGES.forEach((page, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'sarita-book-dot';
      dot.setAttribute('aria-label', 'Buka halaman ' + (index + 1));
      dot.addEventListener('click', () => this.goToPage(index));
      container.appendChild(dot);
    });
  }

  renderPage() {
    const page = HISTORY_PAGES[this.currentPage];
    if (!page) return;

    this.chapter.textContent = 'BAB ' + page.chapter + ' • KAIN SARITA';
    this.title.textContent = page.title;
    this.subtitle.textContent = page.subtitle;

    this.renderCaption(this.caption, page.imageCaption);

    this.fact.textContent = page.fact;

    this.content.replaceChildren();

    page.paragraphs.forEach((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      this.content.appendChild(p);
    });

    this.imageFallback.classList.add('hidden');
    this.image.classList.remove('hidden');
    this.image.alt = page.imageAlt;
    this.image.src = this.resolveAssetUrl(page.image);

    const pageNumber = String(this.currentPage + 1).padStart(2, '0');

    this.overlay.querySelector('#sarita-left-number').textContent = pageNumber;
    this.overlay.querySelector('#sarita-right-number').textContent = pageNumber;

    const progress = Math.round(
      ((this.currentPage + 1) / HISTORY_PAGES.length) * 100
    );

    this.overlay.querySelector('#sarita-book-page-label').textContent =
      'HALAMAN ' + (this.currentPage + 1) + ' DARI ' + HISTORY_PAGES.length;

    this.overlay.querySelector('#sarita-book-percent').textContent = progress + '%';

    this.overlay.querySelector('#sarita-book-progress-fill').style.width =
      progress + '%';

    this.prevButton.disabled = this.currentPage === 0;

    this.nextButton.innerHTML =
      this.currentPage === HISTORY_PAGES.length - 1
        ? 'Selesai <span>✓</span>'
        : 'Berikutnya <span>→</span>';

    this.overlay.querySelectorAll('.sarita-book-dot').forEach((dot, index) => {
      dot.classList.toggle('active', index === this.currentPage);
    });
  }

  goToPage(index) {
    if (!this.isOpen || this.isAnimating) return;

    if (
      index < 0 ||
      index >= HISTORY_PAGES.length ||
      index === this.currentPage
    ) {
      return;
    }

    const direction = index > this.currentPage ? 'next' : 'prev';
    this.animateFlip(direction, index);
  }

  nextPage() {
    if (!this.isOpen || this.isAnimating) return;

    if (this.currentPage >= HISTORY_PAGES.length - 1) {
      this.close();
      return;
    }

    this.animateFlip('next', this.currentPage + 1);
  }

  previousPage() {
    if (!this.isOpen || this.isAnimating || this.currentPage <= 0) return;

    this.animateFlip('prev', this.currentPage - 1);
  }

  makeImageFace(page) {
    const captionHTML = this.normalizeCaption(page.imageCaption)
      .map((line) => '<p>' + this.escapeHTML(line) + '</p>')
      .join('');

    return `
      <div class="sarita-flip-paper-inner sarita-flip-image">
        <div class="sarita-page-kicker">DOKUMENTASI BUDAYA</div>

        <div class="sarita-flip-image-frame">
          <img
            src="${this.escapeHTML(this.resolveAssetUrl(page.image))}"
            alt="${this.escapeHTML(page.imageAlt)}"
          >
        </div>

        <div class="sarita-flip-caption">
          ${captionHTML}
        </div>
      </div>
    `;
  }

  makeTextFace(page) {
    const paragraphsHTML = page.paragraphs
      .map((paragraph) => '<p>' + this.escapeHTML(paragraph) + '</p>')
      .join('');

    return `
      <div class="sarita-flip-paper-inner sarita-flip-text">
        <div class="sarita-page-kicker">
          BAB ${this.escapeHTML(page.chapter)} • KAIN SARITA
        </div>

        <h2>${this.escapeHTML(page.title)}</h2>

        <p class="sarita-flip-subtitle">
          ${this.escapeHTML(page.subtitle)}
        </p>

        <div class="sarita-flip-paragraphs">
          ${paragraphsHTML}
        </div>
      </div>
    `;
  }

  animateFlip(direction, nextIndex) {
    if (this.isAnimating) return;

    this.isAnimating = true;

    const currentPage = HISTORY_PAGES[this.currentPage];
    const targetPage = HISTORY_PAGES[nextIndex];

    this.flip.classList.remove('turn-next', 'turn-prev');

    if (direction === 'next') {
      this.flip.style.left = '50%';
      this.flip.style.right = 'auto';
      this.flip.style.transformOrigin = 'left center';

      this.flipFront.innerHTML = this.makeTextFace(currentPage);
      this.flipBack.innerHTML = this.makeImageFace(targetPage);

      this.flip.classList.add('turn-next');
    } else {
      this.flip.style.left = '0';
      this.flip.style.right = 'auto';
      this.flip.style.transformOrigin = 'right center';

      this.flipFront.innerHTML = this.makeImageFace(currentPage);
      this.flipBack.innerHTML = this.makeTextFace(targetPage);

      this.flip.classList.add('turn-prev');
    }

    void this.flip.offsetWidth;

    window.setTimeout(() => {
      this.currentPage = nextIndex;
      this.renderPage();

      this.flip.classList.remove('turn-next', 'turn-prev');
      this.flipFront.replaceChildren();
      this.flipBack.replaceChildren();

      this.isAnimating = false;
    }, 850);
  }

  open() {
    this.currentPage = 0;
    this.isOpen = true;
    this.isAnimating = false;

    this.flip.classList.remove('turn-next', 'turn-prev');

    this.renderPage();

    this.overlay.classList.remove('hidden');

    requestAnimationFrame(() => {
      this.overlay.classList.add('visible');
    });

    this.callbacks.onStateChange?.(true);
  }

  close() {
    if (!this.isOpen) return;

    this.isOpen = false;
    this.overlay.classList.remove('visible');
    this.overlay.classList.add('hidden');

    this.callbacks.onStateChange?.(false);
  }

  hide() {
    this.close();
  }

  dispose() {
    this.prevButton.removeEventListener('click', this.handlePrev);
    this.nextButton.removeEventListener('click', this.handleNext);
    this.closeButton.removeEventListener('click', this.handleClose);
    this.image.removeEventListener('error', this.handleImageError);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.overlay.remove();
  }
}

export default SaritaHistoryBookUI;