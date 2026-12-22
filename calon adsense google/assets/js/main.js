/* NalarNews - Auto-Update Indonesian News Portal Script */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Dark / Light Theme Toggle
  const themeBtn = document.getElementById('themeToggle');
  if (localStorage.getItem('nd_theme') === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    if (themeBtn) themeBtn.textContent = 'Mode Terang';
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('nd_theme', 'light');
        themeBtn.textContent = 'Mode Gelap';
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('nd_theme', 'dark');
        themeBtn.textContent = 'Mode Terang';
      }
    });
  }

  // 2. Date & Copyright Year
  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const dateEl = document.getElementById('todayDate');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  // 3. Reading Progress Bar (Article Pages)
  const progressBar = document.getElementById('readingProgress');
  if (progressBar) {
    window.addEventListener('scroll', () => {
      const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight > 0) {
        progressBar.style.width = `${Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100))}%`;
      }
    }, { passive: true });
  }

  // 4. Live Auto-Update News Feed (Cloudflare Pages Function + Local Fallback)
  const feedContainer = document.getElementById('newsFeedList');
  const syncStatusText = document.getElementById('syncStatusText');
  const syncBtn = document.getElementById('syncNowBtn');
  const sourceFilter = document.getElementById('sourceFilter');
  const searchInput = document.getElementById('newsSearch');
  const catButtons = document.querySelectorAll('.cat-nav-btn');

  // Pre-loaded curated articles (work offline/locally & on first paint)
  const localArticles = [
    {
      title: 'Cara Daftar NPWP Online Terbaru Lewat Sistem Coretax DJP dan Syarat NIK',
      summary: 'Panduan lengkap pendaftaran NPWP pribadi secara daring dari HP atau laptop, dokumen yang perlu disiapkan, serta aktivasi akun wajib pajak.',
      category: 'ekonomi',
      source: 'NalarNews Ekonomi',
      time: 'Selasa, 22 Des 2026 17:10 WIB',
      image: 'assets/images/img-npwp-online.jpg',
      url: 'artikel/cara-daftar-npwp-online-coretax.html',
      isLocal: true
    },
    {
      title: 'Syarat dan Cara Mengajukan KUR UMKM Bunga Rendah agar Cepat Disetujui',
      summary: 'Ketahui syarat administrasi terbaru, perbedaan KUR Mikro dan Kecil, serta hal yang dinilai petugas survei bank sebelum pencairan dana.',
      category: 'ekonomi',
      source: 'NalarNews Finance',
      time: 'Selasa, 22 Des 2026 15:40 WIB',
      image: 'assets/images/img-umkm-kur.jpg',
      url: 'artikel/syarat-dan-cara-ajukan-kur-umkm.html',
      isLocal: true
    },
    {
      title: 'Cara Mengamankan WhatsApp dari Sadap dan Modus Penipuan File APK',
      summary: 'Langkah darurat mengecek perangkat tertaut, mengaktifkan verifikasi dua langkah, dan mengamankan rekening jika terlanjur klik file mencurigakan.',
      category: 'teknologi',
      source: 'NalarNews Inet',
      time: 'Selasa, 22 Des 2026 14:20 WIB',
      image: 'assets/images/img-keamanan-wa.jpg',
      url: 'artikel/cara-mengamankan-whatsapp-dari-sadap-apk.html',
      isLocal: true
    },
    {
      title: 'Cara Membuat CV ATS Friendly Gratis agar Lolos Screening HRD Perusahaan',
      summary: 'Aturan tata letak, kata kunci pencapaian kerja, dan kesalahan desain yang sering membuat lamaran kerja otomatis ditolak sistem ATS.',
      category: 'nasional',
      source: 'NalarNews Karier',
      time: 'Selasa, 22 Des 2026 12:55 WIB',
      image: 'assets/images/cover-karier.svg',
      url: 'artikel/cara-membuat-cv-ats-friendly-gratis.html',
      isLocal: true
    },
    {
      title: 'Cara Memulai Kerja Freelance Online untuk Pemula Hingga Dapat Klien Pertama',
      summary: 'Daftar bidang kerja lepas yang paling dicari, cara membuat portofolio awal, serta platform aman untuk menerima pembayaran.',
      category: 'ekonomi',
      source: 'NalarNews Karier',
      time: 'Selasa, 22 Des 2026 11:30 WIB',
      image: 'assets/images/img-freelance.jpg',
      url: 'artikel/cara-mendapat-penghasilan-freelance-online.html',
      isLocal: true
    },
    {
      title: 'Cara Cek Tagihan Listrik PLN Online dan Tips Menghemat Token Prabayar',
      summary: 'Panduan mengecek rincian pemakaian kWh secara resmi lewat aplikasi dan web, serta penyebab tagihan listrik rumah tangga membengkak.',
      category: 'nasional',
      source: 'NalarNews News',
      time: 'Selasa, 22 Des 2026 10:15 WIB',
      image: 'assets/images/cover-keuangan.svg',
      url: 'artikel/cara-cek-tagihan-listrik-pln-hemat-token.html',
      isLocal: true
    },
    {
      title: 'Cara Menghitung Uang Pesangon PHK, Penghargaan Masa Kerja, dan Hak Karyawan',
      summary: 'Penjelasan komponen pesangon, UPMK, dan uang penggantian hak beserta contoh simulasi perhitungan berdasarkan masa kerja.',
      category: 'nasional',
      source: 'NalarNews News',
      time: 'Selasa, 22 Des 2026 09:05 WIB',
      image: 'assets/images/img-pesangon-kerja.jpg',
      url: 'artikel/cara-menghitung-pesangon-phk-terbaru.html',
      isLocal: true
    },
    {
      title: '8 Cara Mempercepat HP Android yang Lemot Tanpa Menghapus Data Penting',
      summary: 'Solusi aman mengatasi ponsel lag dan memori penuh akibat cache menumpuk atau aplikasi berjalan di latar belakang.',
      category: 'teknologi',
      source: 'NalarNews Inet',
      time: 'Selasa, 22 Des 2026 08:10 WIB',
      image: 'assets/images/img-android-cepat.jpg',
      url: 'artikel/cara-mempercepat-hp-android-lemot.html',
      isLocal: true
    }
  ];

  let allNews = [...localArticles];
  let activeCategory = 'semua';
  let activeSource = 'semua';
  let searchQuery = '';

  const modal = document.getElementById('newsModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalMeta = document.getElementById('modalMeta');
  const modalBody = document.getElementById('modalBody');
  const modalSourceLink = document.getElementById('modalSourceLink');
  const closeModal = document.getElementById('closeModal');

  if (closeModal && modal) {
    closeModal.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

  const renderNews = () => {
    if (!feedContainer) return;
    const filtered = allNews.filter((item) => {
      const matchCat = activeCategory === 'semua' || (item.category || '').toLowerCase() === activeCategory;
      const matchSrc = activeSource === 'semua' || (item.source || '').toLowerCase().includes(activeSource);
      const text = `${item.title} ${item.summary} ${item.source}`.toLowerCase();
      const matchSearch = !searchQuery || text.includes(searchQuery);
      return matchCat && matchSrc && matchSearch;
    });

    if (filtered.length === 0) {
      feedContainer.innerHTML = '<div class="info-box"><strong>Berita tidak ditemukan</strong>Coba pilih kategori Semua Berita atau ubah kata kunci pencarian.</div>';
      return;
    }

    feedContainer.innerHTML = filtered.map((item, idx) => `
      <article class="news-list-item">
        <div class="news-thumb">
          <a href="${item.url}" ${item.isLocal ? '' : `data-modal-idx="${idx}" class="open-reader"`}>
            <img src="${item.image || 'assets/images/img-freelance.jpg'}" alt="${item.title.replace(/"/g, '&quot;')}" loading="lazy">
          </a>
        </div>
        <div class="news-content">
          <div>
            <span class="news-source-badge">${item.source}</span>
            <span class="news-time">${item.time}</span>
          </div>
          <h3>
            <a href="${item.url}" ${item.isLocal ? '' : `data-modal-idx="${idx}" class="open-reader"`}>${item.title}</a>
          </h3>
          <p>${item.summary}</p>
          <div class="news-actions">
            ${item.isLocal
              ? `<a href="${item.url}">Baca Selengkapnya &rarr;</a>`
              : `<a href="${item.url}" data-modal-idx="${idx}" class="open-reader">Ringkasan Cepat</a> &middot; <a href="${item.url}" target="_blank" rel="noopener noreferrer">Sumber Asli &nearr;</a>`
            }
          </div>
        </div>
      </article>
    `).join('');

    // Attach modal reader handlers for live RSS items
    feedContainer.querySelectorAll('.open-reader').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const item = filtered[parseInt(el.dataset.modalIdx, 10)];
        if (!item || !modal) return;
        modalTitle.textContent = item.title;
        modalMeta.textContent = `${item.source} • ${item.time}`;
        modalBody.textContent = item.summary;
        modalSourceLink.href = item.url;
        modal.classList.add('open');
      });
    });
  };

  // Fetch live RSS from Cloudflare Pages Function (/api/news) or static data/news.json
  const fetchLiveNews = async () => {
    if (syncStatusText) syncStatusText.textContent = 'Mengambil berita viral terbaru dari sumber Indonesia...';
    try {
      let res = await fetch('/api/news');
      if (!res.ok) {
        // Fallback to GitHub Actions generated data/news.json if running on static host
        res = await fetch('data/news.json');
      }
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          allNews = [...data.items, ...localArticles];
          if (syncStatusText) {
            syncStatusText.textContent = `Auto-Update Aktif • ${data.items.length} berita viral terbaru dimuat (${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB)`;
          }
          renderNews();
          return;
        }
      }
      throw new Error('Offline/Local mode');
    } catch {
      if (syncStatusText) {
        syncStatusText.textContent = 'Mode Lokal • Berita siap auto-sync otomatis saat di-deploy ke Cloudflare Pages';
      }
      renderNews();
    }
  };

  if (feedContainer) {
    renderNews();
    fetchLiveNews();
    // Auto-refresh every 10 minutes automatically
    setInterval(fetchLiveNews, 600000);
  }

  if (syncBtn) syncBtn.addEventListener('click', fetchLiveNews);

  catButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      catButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat || 'semua';
      renderNews();
    });
  });

  if (sourceFilter) {
    sourceFilter.addEventListener('change', (e) => {
      activeSource = e.target.value;
      renderNews();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderNews();
    });
  }

  document.querySelectorAll('.tag-chip[data-tag]').forEach((tag) => {
    tag.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = tag.dataset.tag;
        searchQuery = tag.dataset.tag.toLowerCase();
        renderNews();
        feedContainer.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // 5. Cookie Consent
  const cookieBanner = document.getElementById('cookieBanner');
  const acceptCookies = document.getElementById('acceptCookies');
  if (cookieBanner && acceptCookies) {
    if (!localStorage.getItem('nd_cookie_consent')) cookieBanner.style.display = 'flex';
    acceptCookies.addEventListener('click', () => {
      localStorage.setItem('nd_cookie_consent', 'accepted');
      cookieBanner.style.display = 'none';
    });
  }

  // 6. Contact & Newsletter Forms
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      formStatus.style.display = 'block';
      formStatus.textContent = 'Terima kasih! Pesan Anda telah dicatat. Tim redaksi akan membalas dalam 1-2 hari kerja.';
      contactForm.reset();
    });
  }

  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterStatus = document.getElementById('newsletterStatus');
  if (newsletterForm && newsletterStatus) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      newsletterStatus.style.display = 'block';
      newsletterStatus.textContent = 'Berhasil! Ringkasan berita viral harian akan dikirim ke email Anda.';
      newsletterForm.reset();
    });
  }
});
