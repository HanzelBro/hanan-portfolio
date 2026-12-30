<script setup>
import { ChevronDown, ArrowUpRight } from 'lucide-vue-next'
import { experiencesData } from '../data/portfolioData.js'
</script>

<template>
  <section id="pengalaman" class="section experience-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <span class="section-index">01</span>
        <h2 class="section-title">Pengalaman, Organisasi & Prestasi</h2>
        <p class="section-subtitle">
          Rekam jejak kegiatan sukarelawan internasional, organisasi kampus, dan kompetisi bidang TIK
        </p>
      </div>

      <div class="timeline-container" data-reveal>
        <article
          v-for="exp in experiencesData"
          :key="exp.id"
          class="timeline-card"
        >
          <div class="timeline-meta">
            <span class="timeline-period mono">{{ exp.period }}</span>
            <span class="badge">{{ exp.type }}</span>
          </div>

          <div class="timeline-content">
            <div class="timeline-heading">
              <h3 class="timeline-role">{{ exp.role }}</h3>
              <p class="timeline-company-row">
                <span class="timeline-company">{{ exp.company }}</span>
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="timeline-location">{{ exp.location }}</span>
              </p>
            </div>

            <p class="timeline-description">{{ exp.description }}</p>

            <a
              v-if="exp.referenceUrl"
              :href="exp.referenceUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="reference-link"
            >
              <span>{{ exp.referenceLabel || 'Lihat referensi' }}</span>
              <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
            </a>

            <details class="exp-details" :open="exp.id === 1">
              <summary class="exp-summary">
                <ChevronDown class="summary-chevron" :size="16" :stroke-width="1.5" aria-hidden="true" />
                <span>Rincian kegiatan & capaian</span>
              </summary>
              <div class="exp-details-body">
                <ul class="achievements-list">
                  <li v-for="(ach, idx) in exp.achievements" :key="idx" class="achievement-item">
                    <span class="bullet-dot" aria-hidden="true"></span>
                    <span>{{ ach }}</span>
                  </li>
                </ul>
              </div>
            </details>

            <div class="timeline-tech-stack">
              <span v-for="tech in exp.techStack" :key="tech" class="tech-tag">
                {{ tech }}
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.experience-section {
  background-color: var(--bg-section-tint);
}

.timeline-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.timeline-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  transition: border-color var(--dur-fast) var(--ease-out);
}

@media (min-width: 768px) {
  .timeline-card {
    grid-template-columns: 200px 1fr;
    gap: 32px;
  }
}

.timeline-card:hover {
  border-color: var(--border-strong);
}

.timeline-meta {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

@media (min-width: 768px) {
  .timeline-meta {
    flex-direction: column;
    align-items: flex-start;
    border-right: 1px solid var(--border-hairline);
    padding-right: 20px;
    gap: 12px;
  }
}

.timeline-period {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.timeline-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.timeline-heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.timeline-role {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
}

.timeline-company-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-muted);
}

.timeline-company {
  color: var(--text-secondary);
}

.meta-sep {
  color: var(--text-muted);
}

.timeline-description {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.reference-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 500;
  color: var(--accent);
  width: fit-content;
}

.reference-link:hover {
  color: var(--accent-hover);
}

/* Native <details> Accordion */
.exp-details {
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background-color: var(--bg-body);
}

.exp-summary {
  list-style: none;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  user-select: none;
  transition: color var(--dur-fast) var(--ease-out);
}

.exp-summary::-webkit-details-marker {
  display: none;
}

.exp-summary:hover {
  color: var(--accent);
}

.summary-chevron {
  color: var(--text-muted);
  flex-shrink: 0;
  rotate: -90deg;
  transition: rotate var(--dur-med) var(--ease-out);
}

.exp-details[open] > .exp-summary .summary-chevron {
  rotate: 0deg;
}

.exp-details-body {
  padding: 12px 16px 16px;
  border-top: 1px solid var(--border-hairline);
}

.achievements-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.achievement-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.55;
}

.bullet-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background-color: var(--accent);
  margin-top: 8px;
  flex-shrink: 0;
}

.timeline-tech-stack {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 4px;
}

.tech-tag {
  font-size: 12px;
  padding: 4px 8px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
}
</style>
