# Hanan Alghazali Portfolio

Situs portofolio pribadi Hanan Alghazali, mahasiswa Manajemen Informatika di Politeknik Negeri Sambas. Dibangun dengan Vue 3 dan Vite untuk menampilkan proyek, pengalaman organisasi dan kompetisi, sertifikasi, serta formulir kontak.

## Teknologi

- Vue 3 (`^3.5.13`)
- Vite (`^6.0.7`)
- `@vueuse/core` (`^15.1.0`)
- GSAP (`^3.15.1`)
- `lucide-vue-next` (`^1.0.0`)

## Menjalankan secara lokal

Pastikan Node.js dan npm sudah terpasang.

```bash
npm install
npm run dev
```

Server lokal berjalan di `http://localhost:3000`.

## Skrip lain

```bash
npm run build    # Build produksi ke folder dist/
npm run preview  # Pratinjau hasil build secara lokal
npm test         # Menjalankan self-check data, filter, validasi form, dan scan konten src/
```

## Struktur folder

```text
public/images/     Gambar avatar dan pratinjau proyek
scripts/           Skrip pengujian mandiri (test-portfolio.js)
src/assets/        Stylesheet global
src/components/    Komponen antarmuka per bagian halaman
src/data/          Data profil, pengalaman, proyek, pendidikan, sertifikasi, dan keahlian
DESIGN.md          Catatan arah desain dan token visual
index.html         Entry HTML dan konfigurasi font
vite.config.js     Konfigurasi Vite
```

## Catatan

- Semua data portofolio terpusat di `src/data/portfolioData.js`.
- `npm test` memverifikasi keberadaan aset gambar lokal, logika filter/pencarian, validasi form kontak, serta memblokir pola placeholder atau data pribadi yang tidak boleh tampil di `src/`.
