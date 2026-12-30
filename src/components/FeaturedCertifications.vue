<script setup>
import { computed } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'
import { certificationsData } from '../data/portfolioData.js'

const emit = defineEmits(['navigate'])

const FLAGSHIP_IDS = [1, 2, 3, 6]

const featuredCerts = computed(() => {
  return FLAGSHIP_IDS.map((id) => certificationsData.find((c) => c.id === id)).filter(Boolean)
})
</script>

<template>
  <section id="kredensial-unggulan" class="section featured-certs-section">
    <div class="container">
      <div class="section-header certs-header" data-reveal>
        <div>
          <h2 class="section-title">Sorotan Kredensial</h2>
          <p class="section-subtitle">
            Empat sertifikat dan penghargaan utama yang terverifikasi langsung
          </p>
        </div>

        <a
          href="#/rekam-jejak?tab=sertifikasi"
          class="view-all-link"
          @click.prevent="emit('navigate', 'rekam-jejak', { tab: 'sertifikasi' })"
        >
          <span>Lihat semua {{ certificationsData.length }} sertifikat</span>
          <ArrowUpRight class="view-all-icon" :size="15" :stroke-width="1.5" aria-hidden="true" />
        </a>
      </div>

      <ol class="cert-editorial-list" data-reveal>
        <li
          v-for="(cert, idx) in featuredCerts"
          :key="cert.id"
          class="cert-editorial-row"
        >
          <span class="cert-index mono" aria-hidden="true">
            {{ String(idx + 1).padStart(2, '0') }}
          </span>

          <div class="cert-info">
            <h3 class="cert-name">{{ cert.name }}</h3>
            <p class="cert-meta">
              <span>{{ cert.issuer }}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span class="mono cert-date">{{ cert.date }}</span>
            </p>
          </div>

          <a
            :href="cert.url"
            target="_blank"
            rel="noopener noreferrer"
            class="cert-verify-link"
            :aria-label="'Verifikasi ' + cert.name + ' (buka di tab baru)'"
          >
            <span>Verifikasi</span>
            <ArrowUpRight class="cert-verify-icon" :size="14" :stroke-width="1.5" aria-hidden="true" />
          </a>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.featured-certs-section {
  background-color: transparent;
}

.certs-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

@media (min-width: 768px) {
  .certs-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.view-all-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--accent-subtle-text);
  white-space: nowrap;
  padding: 6px 0;
  transition: color var(--dur-fast) var(--ease-out);
}

.view-all-icon {
  transition: transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .view-all-link:hover {
    color: var(--accent-hover);
  }

  .view-all-link:hover .view-all-icon {
    transform: translate(2px, -2px);
  }
}

.cert-editorial-list {
  list-style: none;
  border-top: 1px solid var(--border-hairline);
}

.cert-editorial-row {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 10px 14px;
  align-items: start;
  padding: 18px 0;
  border-bottom: 1px solid var(--border-hairline);
}

@media (min-width: 700px) {
  .cert-editorial-row {
    grid-template-columns: 44px minmax(0, 1fr) auto;
    align-items: center;
    gap: 16px;
    padding: 20px 0;
  }
}

.cert-index {
  font-size: 12px;
  color: var(--accent-subtle-text);
  padding-top: 3px;
}

@media (min-width: 700px) {
  .cert-index {
    padding-top: 0;
  }
}

.cert-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cert-name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.4;
}

.cert-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  font-size: 13px;
  color: var(--text-muted);
}

.cert-date {
  font-size: 12px;
}

.cert-verify-link {
  grid-column: 2;
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  padding: 4px 0;
  transition: color var(--dur-fast) var(--ease-out);
}

@media (min-width: 700px) {
  .cert-verify-link {
    grid-column: 3;
    justify-self: end;
    white-space: nowrap;
  }
}

.cert-verify-icon {
  transition: transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .cert-verify-link:hover {
    color: var(--accent-subtle-text);
  }

  .cert-verify-link:hover .cert-verify-icon {
    transform: translate(2px, -2px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .view-all-link:hover .view-all-icon,
  .cert-verify-link:hover .cert-verify-icon {
    transform: none;
  }
}
</style>
