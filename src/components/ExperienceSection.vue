<script setup>
import { ChevronDown, ArrowUpRight } from 'lucide-vue-next'
import { experiencesData } from '../data/portfolioData.js'

const props = defineProps({
  embedded: {
    type: Boolean,
    default: false
  }
})

const getNodeTone = (type) => {
  if (type === 'Prestasi') return 'node-amber'
  if (type === 'Volunteering') return 'node-emerald'
  return 'node-teal'
}
</script>

<template>
  <section id="pengalaman" :class="['section', 'experience-section', { 'is-embedded': props.embedded }]">
    <div class="container">
      <div class="section-header" data-reveal>
        <span v-if="!props.embedded" class="section-index">01</span>
        <component :is="props.embedded ? 'h2' : 'h1'" :class="['section-title', { 'embedded-title': props.embedded }]">
          Pengalaman, Organisasi & Prestasi
        </component>
        <p class="section-subtitle">
          Rekam jejak kegiatan sukarelawan internasional, organisasi kampus, dan kompetisi bidang TIK
        </p>
      </div>

      <div class="timeline-list" data-reveal>
        <article
          v-for="exp in experiencesData"
          :key="exp.id"
          class="timeline-entry"
        >
          <div class="timeline-meta">
            <span class="timeline-period mono">{{ exp.period }}</span>
            <span class="timeline-type mono">{{ exp.type }}</span>
          </div>

          <div class="timeline-rail-cell" aria-hidden="true">
            <span :class="['timeline-node', getNodeTone(exp.type)]"></span>
          </div>

          <div class="timeline-content">
            <div class="timeline-heading">
              <h2 class="timeline-role">{{ exp.role }}</h2>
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
              <ArrowUpRight class="ref-icon" :size="14" :stroke-width="1.5" aria-hidden="true" />
            </a>

            <details class="exp-details" :open="exp.id === 1">
              <summary class="exp-summary">
                <ChevronDown class="summary-chevron" :size="15" :stroke-width="1.5" aria-hidden="true" />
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
  background-color: transparent;
}

.experience-section.is-embedded {
  padding: 24px 0 36px;
}

.experience-section.is-embedded .section-header {
  margin-bottom: 24px;
}

.embedded-title {
  font-size: 24px;
}

.timeline-list {
  position: relative;
  display: flex;
  flex-direction: column;
}

.timeline-list::before {
  content: "";
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 6px;
  width: 2px;
  background: linear-gradient(
    180deg,
    var(--accent) 0%,
    color-mix(in srgb, var(--accent-cyan) 45%, var(--border-strong)) 55%,
    var(--border-hairline) 100%
  );
  border-radius: 999px;
}

@media (min-width: 768px) {
  .timeline-list::before {
    left: 204px;
  }
}

.timeline-entry {
  position: relative;
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  padding-left: 28px;
  padding-bottom: 28px;
  margin-bottom: 28px;
  border-bottom: 1px solid var(--border-hairline);
}

.timeline-entry:last-child {
  padding-bottom: 4px;
  margin-bottom: 0;
  border-bottom: none;
}

@media (min-width: 768px) {
  .timeline-entry {
    grid-template-columns: 180px 48px minmax(0, 1fr);
    gap: 0;
    padding-left: 0;
  }
}

.timeline-meta {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

@media (min-width: 768px) {
  .timeline-meta {
    flex-direction: column;
    align-items: flex-end;
    text-align: right;
    padding-top: 2px;
    padding-right: 4px;
    gap: 6px;
  }
}

.timeline-period {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.timeline-type {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.timeline-rail-cell {
  position: absolute;
  left: 0;
  top: 5px;
  display: flex;
  justify-content: center;
}

@media (min-width: 768px) {
  .timeline-rail-cell {
    position: relative;
    left: auto;
    top: 6px;
  }
}

.timeline-node {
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

.node-amber {
  background-color: var(--accent-amber);
  box-shadow: 0 0 14px var(--glow-amber);
}

.node-emerald {
  background-color: var(--accent-emerald);
  box-shadow: 0 0 14px var(--glow-emerald);
}

.timeline-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.timeline-heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.timeline-role {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.25;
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
  color: var(--accent-subtle-text);
}

.meta-sep {
  color: var(--text-muted);
}

.timeline-description {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.65;
  max-width: 72ch;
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

.ref-icon {
  transition: transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .reference-link:hover {
    color: var(--accent-hover);
  }

  .reference-link:hover .ref-icon {
    transform: translate(2px, -2px);
  }
}

/* Open Inline <details> Accordion */
.exp-details {
  border: none;
  background: transparent;
}

.exp-summary {
  list-style: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 4px 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  user-select: none;
  transition: color var(--dur-fast) var(--ease-out);
}

.exp-summary::-webkit-details-marker {
  display: none;
}

@media (hover: hover) and (pointer: fine) {
  .exp-summary:hover {
    color: var(--accent-subtle-text);
  }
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
  padding: 8px 0 6px 16px;
  margin-left: 6px;
  border-left: 2px solid color-mix(in srgb, var(--accent) 45%, transparent);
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
  max-width: 70ch;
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
  gap: 6px 12px;
  padding-top: 2px;
}

.tech-tag {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-muted);
}

.tech-tag::before {
  content: "#";
  color: var(--accent);
  opacity: 0.7;
  margin-right: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .reference-link:hover .ref-icon {
    transform: none;
  }
}
</style>
