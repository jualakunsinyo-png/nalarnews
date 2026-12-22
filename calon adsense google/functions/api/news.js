/**
 * Cloudflare Pages Function: /api/news
 * Mengambil berita viral terkini secara real-time dari berbagai RSS media Indonesia.
 */
const RSS_SOURCES = [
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

function stripHtml(html) {
  return (html || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1] : '';
}

function extractImage(itemXml, fallbackImg) {
  const patterns = [
    /<enclosure[^>]+url="([^"]+)"/i,
    /<media:content[^>]+url="([^"]+)"/i,
    /<media:thumbnail[^>]+url="([^"]+)"/i,
    /<img[^>]+src="([^"]+)"/i
  ];
  for (const p of patterns) {
    const m = itemXml.match(p);
    if (m && m[1] && m[1].startsWith('http')) return m[1];
  }
  return fallbackImg;
}

function formatWIB(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Terkini';
  return d.toLocaleDateString('id-ID', {
    weekday: 'long', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta'
  }) + ' WIB';
}

export async function onRequestGet() {
  const results = await Promise.allSettled(
    RSS_SOURCES.map(async (src) => {
      const res = await fetch(src.url, {
        headers: { 'User-Agent': 'NalarNews-Aggregator/2.0' },
        cf: { cacheTtl: 600, cacheEverything: true }
      });
      if (!res.ok) return [];
      const xml = await res.text();
      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 4);

      return items.map((match) => {
        const block = match[1];
        const title = stripHtml(extractTag(block, 'title'));
        const url = stripHtml(extractTag(block, 'link'));
        const pubDate = stripHtml(extractTag(block, 'pubDate'));
        const desc = stripHtml(extractTag(block, 'description'));
        const image = extractImage(block, src.fallbackImg);

        return {
          title,
          summary: desc ? (desc.slice(0, 220) + (desc.length > 220 ? '...' : '')) : `Rangkuman berita terkini mengenai ${title} dari ${src.name}.`,
          category: src.category,
          source: src.name,
          time: formatWIB(pubDate),
          timestamp: new Date(pubDate).getTime() || Date.now(),
          image,
          fallbackImg: src.fallbackImg,
          url,
          isLocal: false
        };
      });
    })
  );

  const merged = results
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((item) => item.title && item.url)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 30);

  return new Response(
    JSON.stringify({ updatedAt: new Date().toISOString(), count: merged.length, items: merged }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, s-maxage=600, max-age=300'
      }
    }
  );
}
