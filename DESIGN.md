# DESIGN DIRECTION (unslop compliant)

## 1. Direction
- **Product**: Portofolio personal Hanan Alghazali, mahasiswa Manajemen Informatika Politeknik Negeri Sambas dan Fullstack Developer yang membangun tools desktop ringan, integrasi AI, dan infrastruktur cloud/Linux.
- **Character**: ringkas, teknis, terukur.
- **World**: Ruang kerja rekayasa perangkat lunak dan dokumentasi sistem.
- **Moments**:
  1. Kartu Build Dossier di sisi kanan Hero berisi spesifikasi nyata (`11` cloud badges, `820` TOEIC, `Juara 1` KMIPN VIII, dan ringkasan `Antigravity Pet`).
  2. Showcase proyek unggulan (`Antigravity Pet`) dalam grid asimetris 2 kolom dengan panel spesifikasi monospace.
- **Signature**: Indeks section & metrik teknis dalam monospace tabular (`IBM Plex Mono`) serta keycap pintasan keyboard (`/` fokus pencarian proyek, `Esc` tutup modal dan menu mobile).

## 2. Palette & Depth
- **Neutral Ramp (Ink via `light-dark()`)**:
  - Light: Body `#f5f7fa`, Surface `#ffffff`, Card `#ffffff`, Raised `#eceff4`, Text Primary `#111827`, Text Secondary `#4b5565`, Text Muted `#647082`.
  - Dark: Body `#0b0d14`, Surface `#0e1118`, Card `#11141c`, Raised `#1a1e28`, Text Primary `#eef0f5`, Text Secondary `#a3a9b8`, Text Muted `#858d9f`.
  - Borders: Hairline `8%`, strong `16%` dari warna teks utama.
- **Accent**: Teal (`#0f766e` Light, `#14b8a6` Dark) dipakai selektif pada aksi utama, status aktif, dan indikator tautan.
- **Theme Persistence**: `<meta name="color-scheme" content="light dark">` + skrip pencegahan FOUC di `index.html` + toggle dua-state (`system` / override) di `src/App.vue` dengan sinkronisasi lintas tab.
- **Depth**: Light mode memakai bayangan netral halus; dark mode mengandalkan surface step, hairline, dan highlight atas `inset 0 1px 0 rgba(255, 255, 255, 0.06)`.

## 3. Typography & Icons
- **Sans**: `IBM Plex Sans` (weight 400, 500, 600). Heading dibatasi weight 500; hierarki dibentuk dari ukuran dan kontras warna.
- **Mono**: `IBM Plex Mono` (weight 400, 500) dengan `tabular-nums` untuk indeks section, periode, skor tes, metrik, dan keycap.
- **Icons**: `lucide-vue-next` seragam dengan `stroke-width="1.5"` dan warna mengikuti peran teks.

## 4. Libraries & Native Web APIs
- **`lucide-vue-next`**: Seluruh ikon antarmuka terstandarisasi.
- **`@vueuse/core`**: `usePreferredDark`, `useClipboard`, `useEventListener`, `onKeyStroke`.
- **Native `<dialog>` (`ProjectModal.vue`)**: Top-layer modal, focus containment & return otomatis, `overscroll-behavior: contain`, animasi `@starting-style` + `transition-behavior: allow-discrete` + fallback exit/light-dismiss.
- **Native `<details>` (`ExperienceSection.vue`)**: Akordeon semantik dengan animasi `::details-content` dan `interpolate-size: allow-keywords`.
- **Scroll-spy (`App.vue`)**: `IntersectionObserver` untuk menandai tautan navigasi aktif.

## 5. Motion & Spacing
- **Spacing**: Grid 4px (`4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96`).
- **Radii**: Keycap `4px`, badge `6px`, kontrol/input `8px`, kartu `12px`, panel/dossier/modal `16px`.
- **Motion**: Satu kurva `cubic-bezier(0.22, 1, 0.36, 1)`, tanpa `transition: all`, tanpa animasi looping/parallax/3D tilt/shimmer. Mendukung `prefers-reduced-motion`.
