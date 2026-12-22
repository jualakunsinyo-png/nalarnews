/**
 * Script Auto-Publisher Berita Viral Indonesia (untuk GitHub Actions / Cron)
 * Mengambil RSS berita viral Indonesia, menyimpannya ke data/news.json
 * agar situs statis selalu punya berita terbaru otomatis setiap beberapa jam.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const SOURCES = [
  { name: 'Google News Viral ID', category: 'nasional', url: 'https://news.google.com/rss?hl=id&gl=ID&ceid=ID:id', fallbackImg: 'assets/images/img-freelance.jpg' },
  { name: 'CNN Indonesia', category: 'nasional', url: 'https://www.cnnindonesia.com/nasional/rss', fallbackImg: 'assets/images/img-npwp-online.jpg' },
  { name: 'detikcom', category: 'nasional', url: 'https://news.detik.com/berita/rss', fallbackImg: 'assets/images/img-keamanan-wa.jpg' },
  { name: 'Antara News Ekonomi', category: 'ekonomi', url: 'https://www.antaranews.com/rss/ekonomi.xml', fallbackImg: 'assets/images/img-umkm-kur.jpg' },
  { name: 'detikInet Teknologi', category: 'teknologi', url: 'https://inet.detik.com/rss', fallbackImg: 'assets/images/img-android-cepat.jpg' }
];

const stripHtml = (s) =>
  (s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

const extractTag = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1] : '';
};

async function main() {
  const allItems = [];
  for (const src of SOURCES) {
    try {
      const res = await fetch(src.url, { headers: { 'User-Agent': 'NalarNews-Bot/1.0' } });
      if (!res.ok) continue;
      const xml = await res.text();
      const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 6);
      for (const m of matches) {
        const block = m[1];
        const title = stripHtml(extractTag(block, 'title'));
        const url = stripHtml(extractTag(block, 'link'));
        const pubDate = stripHtml(extractTag(block, 'pubDate'));
        const desc = stripHtml(extractTag(block, 'description'));
        const enc = block.match(/<enclosure[^>]+url="([^"]+)"/i);
        const image = (enc && enc[1]) || src.fallbackImg;

        if (title && url) {
          allItems.push({
            title,
            summary: desc.slice(0, 220) + (desc.length > 220 ? '...' : ''),
            category: src.category,
            source: src.name,
            time: new Date(pubDate || Date.now()).toLocaleDateString('id-ID', {
              weekday: 'long', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
            }) + ' WIB',
            timestamp: new Date(pubDate).getTime() || Date.now(),
            image,
            url,
            isLocal: false
          });
        }
      }
    } catch (err) {
      console.error(`Gagal mengambil ${src.name}:`, err.message);
    }
  }

  allItems.sort((a, b) => b.timestamp - a.timestamp);
  const outDir = path.join(process.cwd(), 'data');
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, 'news.json'),
    JSON.stringify({ updatedAt: new Date().toISOString(), items: allItems.slice(0, 24) }, null, 2),
    'utf-8'
  );
  console.log(`Berhasil menyimpan ${Math.min(24, allItems.length)} berita ke data/news.json`);
}

main();
