/**
 * NalarNews AGC (Auto-Generated Content) Engine
 * 1. Mengambil berita viral terbaru dari RSS detikcom, CNN Indonesia, Antara News, & Google News ID.
 * 2. Mengekstrak gambar asli berita (atau fallback gambar kategori jika tidak ada).
 * 3. Merangkum / menulis ulang artikel (otomatis pakai Gemini API jika GEMINI_API_KEY tersedia di GitHub Secrets).
 * 4. Menyimpan feed ke data/news.json & membuat halaman artikel statis di artikel/agc-*.html + update sitemap.xml.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const SOURCES = [
  { name: 'Google News Viral ID', category: 'nasional', url: 'https://news.google.com/rss?hl=id&gl=ID&ceid=ID:id', fallbackImg: 'assets/images/img-freelance.jpg' },
  { name: 'detikNews', category: 'nasional', url: 'https://news.detik.com/berita/rss', fallbackImg: 'assets/images/img-npwp-online.jpg' },
  { name: 'CNN Indonesia', category: 'nasional', url: 'https://www.cnnindonesia.com/nasional/rss', fallbackImg: 'assets/images/img-keamanan-wa.jpg' },
  { name: 'detikFinance', category: 'ekonomi', url: 'https://finance.detik.com/rss', fallbackImg: 'assets/images/img-umkm-kur.jpg' },
  { name: 'Antara Ekonomi', category: 'ekonomi', url: 'https://www.antaranews.com/rss/ekonomi.xml', fallbackImg: 'assets/images/img-pesangon-kerja.jpg' },
  { name: 'detikInet', category: 'teknologi', url: 'https://inet.detik.com/rss', fallbackImg: 'assets/images/img-android-cepat.jpg' },
  { name: 'detikSport', category: 'olahraga', url: 'https://sport.detik.com/rss', fallbackImg: 'assets/images/cover-produktivitas.svg' },
  { name: 'detikOto', category: 'otomotif', url: 'https://oto.detik.com/rss', fallbackImg: 'assets/images/cover-teknologi.svg' },
  { name: 'detikHot', category: 'hiburan', url: 'https://hot.detik.com/rss', fallbackImg: 'assets/images/cover-karier.svg' }
];

const stripHtml = (s) =>
  (s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const extractTag = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1] : '';
};

const extractImage = (block, fallbackImg) => {
  const patterns = [
    /<enclosure[^>]+url="([^"]+)"/i,
    /<media:content[^>]+url="([^"]+)"/i,
    /<media:thumbnail[^>]+url="([^"]+)"/i,
    /<img[^>]+src="([^"]+)"/i
  ];
  for (const p of patterns) {
    const m = block.match(p);
    if (m && m[1] && m[1].startsWith('http')) return m[1];
  }
  return fallbackImg;
};

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 65);

async function rewriteWithGemini(title, summary, source) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const prompt = `Tulis ulang berita berikut menjadi artikel berita bahasa Indonesia yang informatif, netral, dan terstruktur (3-4 paragraf singkat, gaya media online Indonesia). Jangan mengarang fakta di luar informasi ini.\nJudul: ${title}\nRingkasan: ${summary}\nSumber: ${source}`;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch {
    return null;
  }
}

function buildAgcHtml(item, rewrittenBody) {
  const bodyParagraphs = (rewrittenBody || `${item.summary}\n\nPerkembangan informasi ini menjadi perhatian publik di Indonesia. Pembaca disarankan memantau pembaruan resmi melalui kanal media terverifikasi.\n\nLaporan ringkas ini dikurasi secara otomatis dari ${item.source} untuk memudahkan pembaca mengikuti isu terkini secara cepat.`)
    .split(/\n+/)
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/</g, '&lt;')}</p>`)
    .join('\n        ');

  const safeImg = item.image.startsWith('http') ? item.image : `../${item.image}`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${item.title.replace(/</g, '&lt;')} — NalarNews</title>
  <meta name="description" content="${item.summary.replace(/"/g, '&quot;')}">
  <meta name="robots" content="index, follow">
  <link rel="icon" type="image/svg+xml" href="../assets/images/favicon.svg">
  <link rel="stylesheet" href="../assets/css/style.css">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": ${JSON.stringify(item.title)},
    "datePublished": "${new Date(item.timestamp).toISOString()}",
    "author": { "@type": "Organization", "name": "Redaksi NalarNews" },
    "publisher": { "@type": "Organization", "name": "NalarNews" },
    "inLanguage": "id-ID"
  }
  </script>
</head>
<body>
  <div class="reading-progress" id="readingProgress"></div>
  <header class="site-header">
    <div class="container header-top">
      <a href="../index.html" class="brand-logo">
        <img src="../assets/images/favicon.svg" alt="Logo NalarNews" width="34" height="34">
        <span>Nalar<span class="brand-dot">News</span></span>
      </a>
      <div class="header-btns">
        <button type="button" class="btn-outline" id="themeToggle">Mode Gelap</button>
        <a href="../index.html" class="btn-outline">Beranda</a>
      </div>
    </div>
  </header>

  <main class="container content-layout">
    <article class="article-main">
      <div class="breadcrumb"><a href="../index.html">Beranda</a> &rsaquo; ${item.category.toUpperCase()} &rsaquo; Berita Terkini</div>
      <header class="article-header">
        <h1>${item.title.replace(/</g, '&lt;')}</h1>
        <div class="article-byline">
          <span>Sumber Kurasi: <strong>${item.source}</strong></span>
          <span>&bull; ${item.time}</span>
        </div>
      </header>

      <img src="${safeImg}" alt="${item.title.replace(/"/g, '&quot;')}" class="article-hero-img" onerror="this.onerror=null;this.src='../assets/images/img-freelance.jpg';">

      <div class="article-content">
        ${bodyParagraphs}
        <div class="info-box">
          <strong>Sumber Berita Asli</strong>
          Artikel ini merupakan rangkuman kurasi otomatis dari <strong>${item.source}</strong>.
          <br><a href="${item.sourceUrl}" target="_blank" rel="noopener noreferrer">Baca berita selengkapnya di ${item.source} &nearr;</a>
        </div>
      </div>
    </article>

    <aside class="sidebar">
      <div class="sidebar-widget">
        <h3>Berita Lainnya</h3>
        <ul class="sidebar-list">
          <li><a href="../index.html">&larr; Kembali ke Beranda Berita</a></li>
          <li><a href="cara-daftar-npwp-online-coretax.html">Cara Daftar NPWP Online Coretax DJP</a></li>
          <li><a href="syarat-dan-cara-ajukan-kur-umkm.html">Syarat dan Cara Mengajukan KUR UMKM</a></li>
          <li><a href="cara-mengamankan-whatsapp-dari-sadap-apk.html">Cara Mengamankan WhatsApp dari Sadap APK</a></li>
        </ul>
      </div>
    </aside>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-bottom">
        <span>Copyright &copy; <span id="currentYear">2026</span> NalarNews.</span>
        <span><a href="../kebijakan-privasi.html">Privacy Policy</a> &middot; <a href="../disclaimer.html">Disclaimer</a></span>
      </div>
    </div>
  </footer>
  <script src="../assets/js/main.js" defer></script>
</body>
</html>`;
}

async function main() {
  const allItems = [];
  for (const src of SOURCES) {
    try {
      const res = await fetch(src.url, { headers: { 'User-Agent': 'NalarNews-AGC/2.0' } });
      if (!res.ok) continue;
      const xml = await res.text();
      const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 4);
      for (const m of matches) {
        const block = m[1];
        const title = stripHtml(extractTag(block, 'title'));
        const sourceUrl = stripHtml(extractTag(block, 'link'));
        const pubDate = stripHtml(extractTag(block, 'pubDate'));
        const desc = stripHtml(extractTag(block, 'description'));
        const image = extractImage(block, src.fallbackImg);

        if (title && sourceUrl) {
          const slug = `agc-${slugify(title)}.html`;
          allItems.push({
            title,
            summary: desc ? (desc.slice(0, 220) + (desc.length > 220 ? '...' : '')) : `Simak rangkuman informasi terkini mengenai ${title} yang dihimpun dari ${src.name}.`,
            category: src.category,
            source: src.name,
            time: new Date(pubDate || Date.now()).toLocaleDateString('id-ID', {
              weekday: 'long', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta'
            }) + ' WIB',
            timestamp: new Date(pubDate).getTime() || Date.now(),
            image,
            fallbackImg: src.fallbackImg,
            url: `artikel/${slug}`,
            sourceUrl,
            isLocal: true
          });
        }
      }
    } catch (err) {
      console.error(`Gagal mengambil ${src.name}:`, err.message);
    }
  }

  // Deduplicate & sort newest
  const seen = new Set();
  const uniqueItems = allItems
    .sort((a, b) => b.timestamp - a.timestamp)
    .filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    })
    .slice(0, 18);

  // Generate static AGC HTML pages (up to 12 newest)
  const artikelDir = path.join(process.cwd(), 'artikel');
  await fs.mkdir(artikelDir, { recursive: true });
  for (const item of uniqueItems.slice(0, 12)) {
    const rewritten = await rewriteWithGemini(item.title, item.summary, item.source);
    const html = buildAgcHtml(item, rewritten);
    await fs.writeFile(path.join(process.cwd(), item.url), html, 'utf-8');
  }

  const outDir = path.join(process.cwd(), 'data');
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, 'news.json'),
    JSON.stringify({ updatedAt: new Date().toISOString(), count: uniqueItems.length, items: uniqueItems }, null, 2),
    'utf-8'
  );
  console.log(`AGC selesai: ${uniqueItems.length} berita di data/news.json & ${Math.min(12, uniqueItems.length)} halaman HTML dibuat.`);
}

main();
