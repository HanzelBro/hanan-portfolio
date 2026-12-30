<script setup>
import { ref, computed } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'
import {
  profileData,
  certificationCategories,
  certificationsData
} from '../data/portfolioData.js'

const props = defineProps({
  embedded: {
    type: Boolean,
    default: false
  }
})

const activeCertCategory = ref('featured')

const filteredCertifications = computed(() => {
  if (activeCertCategory.value === 'featured') {
    return certificationsData.filter((cert) => cert.highlight)
  }
  return certificationsData.filter((cert) => cert.category === activeCertCategory.value)
})

const getCategoryCount = (categoryId) => {
  if (categoryId === 'featured') {
    return certificationsData.filter((cert) => cert.highlight).length
  }
  return certificationsData.filter((cert) => cert.category === categoryId).length
}
</script>

<template>
  <section id="sertifikasi" :class="['section', 'certifications-section', { 'is-embedded': props.embedded }]">
    <div class="container">
      <div class="section-header" data-reveal>
        <span v-if="!props.embedded" class="section-index">01</span>
        <div class="certs-heading-row">
          <div>
            <component :is="props.embedded ? 'h2' : 'h1'" :class="['section-title', { 'embedded-title': props.embedded }]">
              Sertifikasi, Penghargaan & Badges
            </component>
            <p class="section-subtitle">
              Menampilkan {{ filteredCertifications.length }} dari {{ certificationsData.length }} sertifikat dan skill badge terverifikasi
            </p>
          </div>
          <a
            :href="profileData.credly"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-outline btn-sm"
            aria-label="Lihat semua badge di profil Credly Hanan Alghazali (buka di tab baru)"
          >
            <span>Profil Credly</span>
            <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div class="certs-tabs" role="tablist" aria-label="Kategori sertifikasi" data-reveal>
        <button
          v-for="cat in certificationCategories"
          :key="cat.id"
          type="button"
          role="tab"
          :aria-selected="activeCertCategory === cat.id"
          :class="['tab-btn', { active: activeCertCategory === cat.id }]"
          @click="activeCertCategory = cat.id"
        >
          <span>{{ cat.label }}</span>
          <span class="tab-count mono">{{ getCategoryCount(cat.id) }}</span>
        </button>
      </div>

      <p v-if="activeCertCategory === 'other'" class="certs-category-note">
        Sertifikat kegiatan organisasi, akademik, dan pengembangan diri di luar bidang IT
      </p>

      <TransitionGroup name="cert-list" tag="div" class="cert-ledger" data-reveal>
        <article
          v-for="cert in filteredCertifications"
          :key="cert.id"
          class="ledger-row"
        >
          <div class="ledger-primary">
            <h2 class="ledger-name">{{ cert.name }}</h2>
            <span class="ledger-issuer">{{ cert.issuer }}</span>
          </div>

          <div class="ledger-meta">
            <span v-if="cert.credentialId" class="ledger-id mono">ID: {{ cert.credentialId }}</span>
            <span v-else class="ledger-id">{{ cert.sourceLabel || 'Dokumen terverifikasi' }}</span>
            <span class="ledger-date mono">{{ cert.date }}</span>
          </div>

          <div class="ledger-action">
            <a
              :href="cert.url"
              target="_blank"
              rel="noopener noreferrer"
              class="verify-link"
              :aria-label="'Verifikasi ' + cert.name + ' (buka di tab baru)'"
            >
              <span>Verifikasi</span>
              <ArrowUpRight class="verify-icon" :size="14" :stroke-width="1.5" aria-hidden="true" />
            </a>
          </div>
        </article>
      </TransitionGroup>
    </div>
  </section>
</template>

<style scoped>
.certifications-section {
  background-color: transparent;
}

.certifications-section.is-embedded {
  padding: 24px 0 12px;
  border-bottom: none;
}

.certifications-section.is-embedded .section-header {
  margin-bottom: 24px;
}

.embedded-title {
  font-size: 24px;
}

.certs-heading-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
}

@media (min-width: 768px) {
  .certs-heading-row {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.certs-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 0 14px;
  min-height: 40px;
  border-radius: var(--radius-md);
  background-color: transparent;
  border: 1px solid var(--border-hairline);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .tab-btn:hover {
    background-color: color-mix(in srgb, var(--bg-raised) 65%, transparent);
    color: var(--text-primary);
  }
}

.tab-btn.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 48%, transparent);
  color: var(--accent-subtle-text);
}

.tab-count {
  font-size: 12px;
  color: var(--text-muted);
}

.tab-btn.active .tab-count {
  color: var(--accent-subtle-text);
}

.certs-category-note {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

.cert-ledger {
  position: relative;
  border-top: 1px solid var(--border-hairline);
}

.ledger-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 12px;
  border-bottom: 1px solid var(--border-hairline);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    box-shadow var(--dur-fast) var(--ease-out);
}

@media (min-width: 820px) {
  .ledger-row {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr) auto;
    align-items: center;
    gap: 16px;
    padding: 16px 14px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .ledger-row:hover {
    background-color: color-mix(in srgb, var(--accent) 7%, transparent);
    box-shadow: inset 2px 0 0 var(--accent);
  }
}

.ledger-primary {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.ledger-name {
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--text-primary);
}

.ledger-issuer {
  font-size: 13px;
  color: var(--accent-subtle-text);
}

.ledger-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ledger-id {
  font-size: 12px;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.ledger-date {
  font-size: 12px;
  color: var(--text-secondary);
}

.ledger-action {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.verify-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 500;
  color: var(--accent);
  white-space: nowrap;
  padding: 6px 0;
  transition: color var(--dur-fast) var(--ease-out);
}

.verify-icon {
  transition: transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .verify-link:hover {
    color: var(--accent-hover);
  }

  .ledger-row:hover .verify-icon {
    transform: translate(2px, -2px);
  }
}

/* TransitionGroup */
.cert-list-enter-active,
.cert-list-leave-active {
  transition:
    opacity var(--dur-med) var(--ease-out),
    transform var(--dur-med) var(--ease-out);
}

.cert-list-enter-from,
.cert-list-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .cert-list-enter-from,
  .cert-list-leave-to,
  .ledger-row:hover .verify-icon {
    transform: none;
  }
}
</style>
