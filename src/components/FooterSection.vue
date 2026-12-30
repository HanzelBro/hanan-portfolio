<script setup>
import { ArrowUp } from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'

const scrollToTop = () => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({
    top: 0,
    behavior: prefersReduced ? 'auto' : 'smooth'
  })
}
</script>

<template>
  <footer class="site-footer" role="contentinfo">
    <div class="container footer-container">
      <div class="footer-top">
        <div class="footer-brand">
          <span class="brand-monogram-small" aria-hidden="true">HA</span>
          <span class="footer-brand-title">{{ profileData.name }}</span>
        </div>

        <nav class="footer-nav" aria-label="Navigasi Footer">
          <a href="#tentang" class="footer-link">Tentang</a>
          <a href="#pengalaman" class="footer-link">Pengalaman</a>
          <a href="#proyek" class="footer-link">Proyek</a>
          <a href="#pendidikan" class="footer-link">Pendidikan</a>
          <a href="#keahlian" class="footer-link">Keahlian</a>
          <a href="#kontak" class="footer-link">Kontak</a>
        </nav>

        <button
          type="button"
          class="back-to-top-btn"
          aria-label="Kembali ke atas halaman"
          @click="scrollToTop"
        >
          <ArrowUp :size="16" :stroke-width="1.5" aria-hidden="true" />
          <span>Ke atas</span>
        </button>
      </div>

      <div class="footer-bottom">
        <p class="footer-meta">
          © {{ new Date().getFullYear() }} {{ profileData.name }} · Dibangun dengan Vue 3 dan Vite
        </p>
        <p class="footer-meta">
          {{ profileData.location }}
        </p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  background-color: var(--bg-surface);
  border-top: 1px solid var(--border-hairline);
  padding: 40px 0 32px;
  margin-top: auto;
}

.footer-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.footer-top {
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
}

@media (min-width: 768px) {
  .footer-top {
    flex-direction: row;
  }
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-monogram-small {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-strong);
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  border-radius: var(--radius-sm);
}

.footer-brand-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.footer-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  justify-content: center;
}

.footer-link {
  font-size: 14px;
  color: var(--text-secondary);
  transition: color var(--dur-fast) var(--ease-out);
}

.footer-link:hover {
  color: var(--text-primary);
}

.back-to-top-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 0 12px;
  min-height: 40px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.back-to-top-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.back-to-top-btn:active {
  transform: scale(0.98);
}

.footer-bottom {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  text-align: center;
  border-top: 1px solid var(--border-hairline);
  padding-top: 20px;
}

@media (min-width: 768px) {
  .footer-bottom {
    flex-direction: row;
    justify-content: space-between;
    text-align: left;
  }
}

.footer-meta {
  font-size: 13px;
  color: var(--text-muted);
}
</style>
