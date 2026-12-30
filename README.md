# Hanan Alghazali Portfolio

Situs portofolio pribadi Hanan Alghazali, mahasiswa Manajemen Informatika di Politeknik Negeri Sambas. Dibangun dengan Vue 3, Vite, dan server Node.js ringan (tanpa dependency tambahan) sehingga konten bisa diedit langsung dari `#/admin` baik secara lokal maupun di VPS.

## Teknologi

- Vue 3 (`^3.5.13`)
- Vite (`^6.0.7`)
- `@vueuse/core` (`^15.1.0`)
- GSAP (`^3.15.1`)
- `lucide-vue-next` (`^1.0.0`)
- Node.js built-in `http`, `fs`, `crypto` (`server.mjs` + `server/*`)

## Menjalankan secara lokal

1. Salin `.env.example` menjadi `.env`, lalu isi `ADMIN_PASSWORD`:

```env
ADMIN_PASSWORD=password-anda
```

2. Jalankan:

```bash
npm install
npm run dev
```

Server lokal berjalan di `http://localhost:3000`. Endpoint `/api/*` dan `/uploads/*` otomatis aktif lewat middleware Vite. Buka `http://localhost:3000/#/admin` untuk mengedit konten.

Untuk menguji dengan runtime serverless Vercel di lokal:

```bash
npm run dev:vercel
```

`vercel dev` menjalankan route `api/*` dan rewrite `/uploads/:file` dari `vercel.json` (data tersimpan di `data/` lokal, atau ke Vercel Blob jika `BLOB_READ_WRITE_TOKEN` diset).

## Skrip lain

```bash
npm run dev:vercel  # Menjalankan lokal lewat Vercel CLI (`vercel dev`)
npm run build       # Build produksi ke folder dist/
npm start           # Menjalankan server produksi (server.mjs) untuk VPS
npm run preview     # Pratinjau static hasil build tanpa API server
npm test            # Menjalankan self-check portofolio, antislop, storage, Blob, dan E2E HTTP admin
```

## Struktur folder

```text
api/               Vercel Functions wrapper (/api/portfolio, /api/admin/*, /api/uploads)
server.mjs         Server HTTP produksi untuk VPS (serve dist/, inject data awal, API editor, uploads)
server/            Modul backend bersama: env.js, auth.js, storage.js (disk + Vercel Blob), handler.js
vercel.json        Rewrite /uploads/:file ke /api/uploads untuk Vercel
data/              Data runtime lokal/VPS (gitignored): portfolio.json, uploads/, backups/, .session-secret
public/images/     Gambar bawaan avatar dan pratinjau proyek
scripts/           Skrip pengujian mandiri (test-portfolio.js, test-admin.js)
src/admin/         Halaman editor konten #/admin (lazy-loaded)
src/assets/        Stylesheet global
src/components/    Komponen antarmuka per bagian halaman
src/data/          Data default (portfolioData.json), wrapper reaktif, dan validator
Dockerfile         Multi-stage container image untuk deploy VPS dengan volume /app/data
index.html         Entry HTML dan konfigurasi font
vite.config.js     Konfigurasi Vite + middleware API untuk dev
```

## Editor Web (`#/admin`)

- Akses langsung lewat `#/admin` (tersembunyi dari navigasi publik dan diberi meta `noindex, nofollow`).
- Edit profil, proyek, pengalaman, pendidikan, sertifikasi, skor tes, bahasa, keahlian, dan marquee stack.
- Unggah gambar langsung dari browser (otomatis dikompresi maks 1600px, WebP/JPEG ≤ 900 KB) ke `data/uploads/`.
- Gunakan **Pratinjau Live** untuk melihat hasil pada tampilan asli sebelum menyimpan.
- Klik **Simpan & Tayangkan** untuk menulis langsung ke `data/portfolio.json` secara atomik (langsung live tanpa rebuild/redeploy) sekaligus menyimpan backup otomatis (maks 15 versi terakhir).
- Klik **Undo Simpan** untuk memulihkan versi sebelumnya dari backup.

Environment variable (lihat `.env.example`):

- Wajib: `ADMIN_PASSWORD` (atau `ADMIN_PASSWORD_HASH` format `scrypt:<saltHex>:<hashHex>` untuk produksi)
- Opsional: `SESSION_SECRET` (otomatis dibuat di `data/.session-secret` jika kosong), `PORT` (`3000`), `HOST` (`0.0.0.0`), `DATA_DIR` (`./data`)

## Deploy ke Vercel

1. Set Environment Variable `ADMIN_PASSWORD` (atau `ADMIN_PASSWORD_HASH`) di **Project Settings > Environment Variables**.
2. Buat dan hubungkan **Vercel Blob** store di proyek Vercel (otomatis mengisi `BLOB_READ_WRITE_TOKEN`). Opsional: set `BLOB_ACCESS=private` bila store dibuat private (default `public`).
3. Deploy lewat Git push atau `vercel --prod`. Endpoint `/api/*` dan `/uploads/:file` otomatis memakai `@vercel/blob` untuk menyimpan `portfolio/portfolio.json`, gambar upload, dan backup.
   Tanpa `BLOB_READ_WRITE_TOKEN`, situs publik tetap tampil dengan data default (`src/data/portfolioData.json`) dan `#/admin` masuk mode read-only (status HTTP `503` saat simpan).

## Deploy ke VPS

### Opsi A: Node.js + PM2 (atau systemd)

```bash
npm ci
npm run build
# Pastikan file .env sudah berisi ADMIN_PASSWORD (atau ADMIN_PASSWORD_HASH)
pm2 start server.mjs --name portfolio
pm2 save
```

Arahkan reverse proxy (Nginx / Caddy) ke `http://127.0.0.1:3000` dengan HTTPS agar cookie sesi otomatis bertanda `Secure`. Pastikan folder `data/` tidak dihapus saat update kode (`git pull && npm ci && npm run build && pm2 restart portfolio`).

### Opsi B: Docker

```bash
docker build -t hanan-portfolio .
docker run -d --name portfolio --restart unless-stopped \
  -p 3000:3000 \
  -e ADMIN_PASSWORD="password-kuat-anda" \
  -v "$(pwd)/data:/app/data" \
  hanan-portfolio
```

## Catatan

- Data awal default berasal dari `src/data/portfolioData.json`. Begitu pertama kali menyimpan lewat `#/admin`, sumber data aktif beralih ke `data/portfolio.json`.
- `server.mjs` menyuntikkan data terbaru ke `index.html` (`window.__PORTFOLIO_DATA__`) agar halaman tampil instan tanpa flicker.
