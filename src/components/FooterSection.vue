<script setup>
import { useClipboard } from '@vueuse/core'
import { ArrowUp, ArrowUpRight, Copy, Check, Mail } from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'
import { PAGES } from '../composables/useRouter.js'

const props = defineProps({
  currentPage: {
    type: String,
    default: 'beranda'
  }
})

const emit = defineEmits(['navigate', 'open-contact'])

const { copy, copied } = useClipboard({
  source: () => profileData.email,
  copiedDuring: 2000
})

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
          <a
            v-for="link in PAGES"
            :key="'foot-' + link.id"
            :href="link.hash"
            :class="['footer-link', { active: props.currentPage === link.id }]"
            :aria-current="props.currentPage === link.id ? 'page' : undefined"
            @click.prevent="emit('navigate', link.id)"
          >
            {{ link.label }}
          </a>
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

      <div class="footer-quick-contact" aria-label="Tautan kontak cepat">
        <a
          :href="profileData.linkedin"
          target="_blank"
          rel="noopener noreferrer"
          class="footer-contact-link"
        >
          <span>LinkedIn</span>
          <ArrowUpRight :size="13" :stroke-width="1.5" aria-hidden="true" />
        </a>
        <a
          :href="profileData.github"
          target="_blank"
          rel="noopener noreferrer"
          class="footer-contact-link"
        >
          <span>GitHub</span>
          <ArrowUpRight :size="13" :stroke-width="1.5" aria-hidden="true" />
        </a>
        <button
          type="button"
          class="footer-contact-link footer-contact-btn"
          :aria-label="copied ? 'Email tersalin' : 'Salin alamat email'"
          @click="copy()"
        >
          <Check v-if="copied" :size="13" :stroke-width="1.5" aria-hidden="true" />
          <Copy v-else :size="13" :stroke-width="1.5" aria-hidden="true" />
          <span>{{ copied ? 'Email tersalin' : 'Salin Email' }}</span>
        </button>
        <button
          type="button"
          class="footer-contact-link footer-contact-btn footer-contact-accent"
          aria-haspopup="dialog"
          @click="emit('open-contact')"
        >
          <Mail :size="13" :stroke-width="1.5" aria-hidden="true" />
          <span>Kirim Pesan</span>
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
  padding: 36px 0 calc(96px + env(safe-area-inset-bottom, 0px));
  margin-top: auto;
}

@media (min-width: 768px) {
  .site-footer {
    padding: 40px 0 32px;
  }
}

.footer-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.footer-top {
  display: flex;
  flex-direction: row;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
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
  display: none;
  flex-wrap: wrap;
  gap: 22px;
  justify-content: center;
}

@media (min-width: 768px) {
  .footer-nav {
    display: flex;
  }
}

.footer-link {
  font-size: 14px;
  color: var(--text-secondary);
  transition: color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .footer-link:hover {
    color: var(--text-primary);
  }
}

.footer-link.active {
  color: var(--text-primary);
  font-weight: 500;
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

@media (hover: hover) and (pointer: fine) {
  .back-to-top-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.back-to-top-btn:active {
  transform: scale(0.98);
}

.footer-quick-contact {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px 20px;
  padding-top: 16px;
  border-top: 1px solid var(--border-hairline);
}

@media (min-width: 768px) {
  .footer-quick-contact {
    justify-content: flex-start;
  }
}

.footer-contact-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--text-secondary);
  min-height: 36px;
  transition: color var(--dur-fast) var(--ease-out);
}

.footer-contact-btn {
  background: transparent;
  border: none;
  padding: 0;
  font-family: inherit;
}

.footer-contact-accent {
  color: var(--accent-subtle-text);
  font-weight: 500;
}

@media (hover: hover) and (pointer: fine) {
  .footer-contact-link:hover {
    color: var(--text-primary);
  }

  .footer-contact-accent:hover {
    color: var(--accent-hover);
  }
}

.footer-bottom {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  text-align: center;
  border-top: 1px solid var(--border-hairline);
  padding-top: 16px;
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
