<script setup>
import { educationData, testScoresData, languagesData } from '../data/portfolioData.js'

const props = defineProps({
  embedded: {
    type: Boolean,
    default: false
  }
})
</script>

<template>
  <section id="pendidikan" :class="['section', 'education-section', { 'is-embedded': props.embedded }]">
    <div class="container">
      <div class="section-header" data-reveal>
        <span v-if="!props.embedded" class="section-index">02</span>
        <h2 :class="['section-title', { 'embedded-title': props.embedded }]">Pendidikan, Skor Tes & Bahasa</h2>
        <p class="section-subtitle">
          Riwayat pendidikan formal, pemetaan kemampuan Bahasa Inggris, dan kemahiran bahasa
        </p>
      </div>

      <div class="edu-timeline" data-reveal>
        <article
          v-for="edu in educationData"
          :key="edu.id"
          class="edu-entry"
        >
          <div class="edu-meta">
            <span class="edu-period mono">{{ edu.period }}</span>
            <span class="edu-status mono">{{ edu.status }}</span>
          </div>

          <div class="edu-rail-cell" aria-hidden="true">
            <span :class="['edu-node', edu.id === 1 ? 'node-teal' : 'node-muted']"></span>
          </div>

          <div class="edu-content">
            <h3 class="edu-school">{{ edu.school }}</h3>
            <p class="edu-degree">{{ edu.degree }}</p>
            <p class="edu-description">{{ edu.description }}</p>
          </div>
        </article>
      </div>

      <div class="editorial-strip" data-reveal aria-label="Skor tes dan bahasa">
        <div
          v-for="test in testScoresData"
          :key="test.id"
          class="strip-cell"
        >
          <span class="strip-score mono">{{ test.score }}</span>
          <span class="strip-title">{{ test.name }}</span>
          <span class="strip-meta mono">{{ test.issuer }} · {{ test.date }}</span>
          <p class="strip-note">{{ test.note }}</p>
        </div>

        <div class="strip-cell strip-languages">
          <span class="strip-eyebrow mono">Bahasa</span>
          <div
            v-for="lang in languagesData"
            :key="lang.name"
            class="language-row"
          >
            <span class="language-name">{{ lang.name }}</span>
            <span class="language-level">{{ lang.level }}</span>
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

.education-section.is-embedded {
  background-color: transparent;
  padding: 32px 0 12px;
  border-bottom: none;
}

.education-section.is-embedded .section-header {
  margin-bottom: 24px;
}

.embedded-title {
  font-size: 24px;
}

/* Compact Vertical Glowing Timeline */
.edu-timeline {
  position: relative;
  display: flex;
  flex-direction: column;
  margin-bottom: 40px;
}

.edu-timeline::before {
  content: "";
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 6px;
  width: 2px;
  background: linear-gradient(
    180deg,
    var(--accent) 0%,
    var(--border-strong) 70%,
    var(--border-hairline) 100%
  );
  border-radius: 999px;
}

@media (min-width: 768px) {
  .edu-timeline::before {
    left: 204px;
  }
}

.edu-entry {
  position: relative;
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  padding-left: 28px;
  padding-bottom: 24px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--border-hairline);
}

.edu-entry:last-child {
  padding-bottom: 4px;
  margin-bottom: 0;
  border-bottom: none;
}

@media (min-width: 768px) {
  .edu-entry {
    grid-template-columns: 180px 48px minmax(0, 1fr);
    gap: 0;
    padding-left: 0;
  }
}

.edu-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

@media (min-width: 768px) {
  .edu-meta {
    flex-direction: column;
    align-items: flex-end;
    text-align: right;
    padding-top: 2px;
    padding-right: 4px;
    gap: 4px;
  }
}

.edu-period {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.edu-status {
  font-size: 11px;
  color: var(--accent-subtle-text);
}

.edu-rail-cell {
  position: absolute;
  left: 0;
  top: 5px;
  display: flex;
  justify-content: center;
}

@media (min-width: 768px) {
  .edu-rail-cell {
    position: relative;
    left: auto;
    top: 6px;
  }
}

.edu-node {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--bg-body);
  position: relative;
  z-index: 1;
}

.node-teal {
  background-color: var(--accent);
  box-shadow: 0 0 14px var(--glow-accent);
}

.node-muted {
  background-color: var(--border-strong);
}

.edu-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.edu-school {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 600;
  color: var(--text-primary);
}

.edu-degree {
  font-size: 14px;
  font-weight: 500;
  color: var(--accent-subtle-text);
}

.edu-description {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  max-width: 68ch;
  margin-top: 4px;
}

/* Horizontal Editorial Strip for Scores & Languages */
.editorial-strip {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  padding: 24px 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
}

@media (min-width: 768px) {
  .editorial-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
  }
}

.strip-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border-hairline);
}

.strip-cell:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

@media (min-width: 768px) {
  .strip-cell {
    padding: 0 24px;
    border-bottom: none;
    border-right: 1px solid var(--border-hairline);
  }

  .strip-cell:first-child {
    padding-left: 0;
  }

  .strip-cell:last-child {
    padding-right: 0;
    border-right: none;
  }
}

.strip-score {
  font-size: 28px;
  font-weight: 600;
  color: var(--accent-subtle-text);
  line-height: 1.15;
}

.strip-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.strip-meta {
  font-size: 12px;
  color: var(--text-muted);
}

.strip-note {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.5;
  margin-top: 4px;
}

.strip-languages {
  gap: 12px;
}

.strip-eyebrow {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.language-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.language-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.language-level {
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
