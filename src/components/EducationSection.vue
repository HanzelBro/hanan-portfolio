<script setup>
import { ref, computed } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'
import {
  profileData,
  educationData,
  certificationCategories,
  certificationsData,
  testScoresData,
  languagesData
} from '../data/portfolioData.js'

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
  <section id="pendidikan" class="section education-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <span class="section-index">03</span>
        <h2 class="section-title">Pendidikan & Sertifikasi</h2>
        <p class="section-subtitle">
          Riwayat pendidikan formal, sertifikasi Cloud & AI, penghargaan kompetisi, kegiatan pendukung, dan skor tes Bahasa Inggris
        </p>
      </div>

      <div class="subsection-block" data-reveal>
        <h3 class="subsection-title">Pendidikan formal</h3>
        <div class="education-grid">
          <article
            v-for="edu in educationData"
            :key="edu.id"
            class="edu-card"
          >
            <div class="edu-card-top">
              <span class="edu-period mono">{{ edu.period }}</span>
              <span class="badge badge-accent">{{ edu.status }}</span>
            </div>
            <h4 class="edu-school">{{ edu.school }}</h4>
            <p class="edu-degree">{{ edu.degree }}</p>
            <p class="edu-description">{{ edu.description }}</p>
          </article>
        </div>
      </div>

      <div class="subsection-block" data-reveal>
        <div class="certs-header">
          <div>
            <h3 class="subsection-title">Sertifikasi, Penghargaan & Badges</h3>
            <p class="certs-count mono">
              Menampilkan {{ filteredCertifications.length }} dari {{ certificationsData.length }} sertifikat dan badge terverifikasi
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

        <div class="certs-tabs" role="tablist" aria-label="Kategori sertifikasi">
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

        <TransitionGroup name="cert-list" tag="div" class="certs-grid">
          <article
            v-for="cert in filteredCertifications"
            :key="cert.id"
            class="cert-card"
          >
            <div class="cert-card-meta">
              <span class="cert-issuer">{{ cert.issuer }}</span>
              <span class="cert-date mono">{{ cert.date }}</span>
            </div>
            <h4 class="cert-name">{{ cert.name }}</h4>
            <div class="cert-card-footer">
              <span v-if="cert.credentialId" class="cert-id mono">ID: {{ cert.credentialId }}</span>
              <span v-else class="cert-id">{{ cert.sourceLabel || 'Dokumen terverifikasi' }}</span>
              <a
                :href="cert.url"
                target="_blank"
                rel="noopener noreferrer"
                class="cert-link"
                :aria-label="'Verifikasi ' + cert.name + ' (buka di tab baru)'"
              >
                <span>Verifikasi</span>
                <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
              </a>
            </div>
          </article>
        </TransitionGroup>
      </div>

      <div class="meta-two-col" data-reveal>
        <div class="meta-card">
          <h3 class="subsection-title">Skor tes</h3>
          <div class="scores-list">
            <div v-for="test in testScoresData" :key="test.id" class="score-item">
              <div class="score-main">
                <span class="score-name">{{ test.name }}</span>
                <span class="score-value mono">{{ test.score }}</span>
              </div>
              <div class="score-sub">
                <span>{{ test.issuer }}</span>
                <span aria-hidden="true">·</span>
                <span class="mono">{{ test.date }}</span>
              </div>
              <p class="score-note">{{ test.note }}</p>
            </div>
          </div>
        </div>

        <div class="meta-card">
          <h3 class="subsection-title">Bahasa</h3>
          <div class="languages-list">
            <div v-for="lang in languagesData" :key="lang.name" class="language-item">
              <span class="language-name">{{ lang.name }}</span>
              <span class="language-level">{{ lang.level }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.education-section {
  background-color: var(--bg-section-tint);
}

.subsection-block {
  margin-bottom: 40px;
}

.subsection-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 16px;
}

/* Education Cards */
.education-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 768px) {
  .education-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.edu-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color var(--dur-fast) var(--ease-out);
}

.edu-card:hover {
  border-color: var(--border-strong);
}

.edu-card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.edu-period {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.edu-school {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
}

.edu-degree {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
}

.edu-description {
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.55;
}

/* Certifications */
.certs-header {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

@media (min-width: 768px) {
  .certs-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.certs-header .subsection-title {
  margin-bottom: 4px;
}

.certs-count {
  font-size: 12px;
  color: var(--text-muted);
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
  padding: 0 16px;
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

.tab-btn:hover {
  background-color: var(--bg-raised);
  color: var(--text-primary);
}

.tab-btn.active {
  background-color: var(--bg-raised);
  border-color: var(--border-strong);
  color: var(--text-primary);
  box-shadow: var(--surface-highlight);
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
  margin-bottom: 16px;
}

.certs-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 768px) {
  .certs-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.cert-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color var(--dur-fast) var(--ease-out);
}

.cert-card:hover {
  border-color: var(--border-strong);
}

.cert-card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.cert-issuer {
  font-weight: 500;
  color: var(--accent-subtle-text);
}

.cert-date {
  color: var(--text-muted);
  white-space: nowrap;
}

.cert-name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.4;
  flex-grow: 1;
}

.cert-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-hairline);
  margin-top: 4px;
}

.cert-id {
  font-size: 12px;
  color: var(--text-muted);
  min-width: 0;
  overflow-wrap: anywhere;
}

.cert-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 500;
  color: var(--accent);
  white-space: nowrap;
  flex-shrink: 0;
}

.cert-link:hover {
  color: var(--accent-hover);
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
  .cert-list-leave-to {
    transform: none;
  }
}

/* Test Scores & Languages */
.meta-two-col {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 768px) {
  .meta-two-col {
    grid-template-columns: 1.2fr 0.8fr;
  }
}

.meta-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
}

.scores-list,
.languages-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.score-item {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-hairline);
}

.score-item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.score-main {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.score-name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.score-value {
  font-size: 20px;
  font-weight: 500;
  color: var(--text-primary);
}

.score-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 4px;
}

.score-note {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 6px;
  line-height: 1.5;
}

.language-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
}

.language-name {
  font-weight: 500;
  color: var(--text-primary);
  font-size: 14px;
}

.language-level {
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
