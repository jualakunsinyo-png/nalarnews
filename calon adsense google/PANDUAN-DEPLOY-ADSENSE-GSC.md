# Panduan Deploy NalarNews (Portal Berita Auto-Update) ke Cloudflare Pages, GSC & AdSense

Website **NalarNews** ini dirancang menyerupai portal berita modern Indonesia dengan **2 mekanisme Auto-Update Berita Viral**:
1. **Cloudflare Pages Function (`functions/api/news.js`)**: Mengambil berita *real-time* otomatis dari RSS Google News Viral ID, CNN Indonesia, detikcom, dan Antara News setiap kali situs dibuka (di-cache 10 menit di server Cloudflare tanpa biaya).
2. **GitHub Actions Auto-Cron (`.github/workflows/auto-news.yml` + `scripts/fetch-news.mjs`)**: Opsional jika Anda menghubungkan folder ini ke GitHub — berjalan otomatis setiap 6 jam untuk memperbarui `data/news.json`.

---

## 1. Rekomendasi Nama Domain
- `nalarnews.com` / `nalarnews.id`
- `kilasnalar.com` / `kilasberita.id`
- `cakrawalanews.id`

---

## 2. Ganti Placeholder Domain Sebelum Upload
Lakukan **Find & Replace** di seluruh folder proyek:
- Cari: `DOMAIN-ANDA.com`
- Ganti dengan: domain asli Anda (misalnya `nalarnews.com`, **tanpa** `https://`).

---

## 3. Cara Pasang di Cloudflare Pages (Agar Auto-Update `/api/news` Aktif)
1. Login ke [dash.cloudflare.com](https://dash.cloudflare.com/).
2. Buka **Workers & Pages** &rarr; **Create** &rarr; tab **Pages**.
3. Pilih **Direct Upload** (atau hubungkan ke **GitHub** agar GitHub Actions bisa auto-update `data/news.json` setiap 6 jam).
4. Upload seluruh isi folder proyek ini (pastikan folder `functions/` ikut terupload agar endpoint `/api/news` aktif otomatis).
5. Klik **Deploy site**, lalu masuk ke **Custom domains** untuk memasang domain Anda.

---

## 4. Agar Cepat Terindex di Google Search Console (GSC)
1. Buka [Google Search Console](https://search.google.com/search-console/) &rarr; **Add property** &rarr; pilih **Domain**.
2. Verifikasi DNS TXT otomatis melalui Cloudflare.
3. Masuk ke menu **Sitemaps**, ketik `sitemap.xml` &rarr; klik **Submit**.
4. Gunakan **URL Inspection** untuk meminta pengindeksan beranda dan artikel utama.

---

## 5. Persiapan & Tips Lolos Google AdSense
1. Pastikan file [ads.txt](ads.txt) sudah diisi Publisher ID Anda (`pub-...`) dan kode script AdSense sudah diaktifkan di `<head>` pada `index.html`.
2. **Catatan Penting Kebijakan AdSense:** Google AdSense melarang situs yang isinya 100% hasil *copy-paste* mentah (*scraped content*). Karena itu, tetap pertahankan artikel **editorial orisinal** di folder `artikel/` (dan tambahkan artikel baru secara rutin), sementara berita RSS eksternal tampil sebagai ringkasan kurasi dengan tautan sumber resmi.
