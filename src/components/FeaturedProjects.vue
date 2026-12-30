<script setup>
import { ArrowUpRight, Code2 } from 'lucide-vue-next'
import { projectsData } from '../data/portfolioData.js'
import InteractiveCard from './InteractiveCard.vue'

const emit = defineEmits(['open-project', 'navigate'])

const featuredProjects = projectsData.filter((p) => p.featured)
</script>

<template>
  <section id="unggulan" class="section featured-section">
    <div class="container">
      <div class="section-header featured-header" data-reveal>
        <div>
          <span class="section-index">01</span>
          <h2 class="section-title">Proyek Unggulan</h2>
          <p class="section-subtitle">
            Dua karya pilihan yang paling merepresentasikan fokus pengembangan saya
          </p>
        </div>

        <a
          href="#/proyek"
          class="view-all-link"
          @click.prevent="emit('navigate', 'proyek')"
        >
          <span>Lihat semua {{ projectsData.length }} proyek</span>
          <ArrowUpRight class="view-all-icon" :size="15" :stroke-width="1.5" aria-hidden="true" />
        </a>
      </div>

      <div class="featured-grid">
        <InteractiveCard
          v-for="project in featuredProjects"
          :key="project.id"
          tag="article"
          class="project-card"
          :max-tilt="4"
          data-reveal
        >
          <button
            type="button"
            class="project-media-btn"
            :aria-label="'Buka detail ' + project.title"
            @click="emit('open-project', project)"
          >
            <img
              :src="project.image"
              :alt="project.imageAlt"
              class="project-media-img"
              loading="lazy"
            />
            <div class="media-overlay" aria-hidden="true"></div>
            <div class="media-badges">
              <span class="badge media-badge-cat">{{ project.categoryLabel }}</span>
              <span class="badge media-badge-featured">Unggulan</span>
            </div>
          </button>

          <div class="project-content">
            <h3 class="project-card-title">{{ project.title }}</h3>
            <p class="project-summary">{{ project.summary }}</p>

            <div class="project-footer">
              <span class="metrics-value mono">{{ project.metrics }}</span>

              <div class="project-actions">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click="emit('open-project', project)"
                >
                  Lihat Detail
                </button>
                <a
                  v-if="project.githubUrl"
                  :href="project.githubUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="icon-link-btn"
                  :aria-label="'Kode sumber ' + project.title + ' di GitHub (buka di tab baru)'"
                  title="Repositori GitHub"
                >
                  <Code2 :size="16" :stroke-width="1.5" aria-hidden="true" />
                </a>
                <a
                  v-else-if="project.referenceUrl"
                  :href="project.referenceUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="icon-link-btn"
                  :aria-label="(project.referenceLabel || 'Referensi ' + project.title) + ' (buka di tab baru)'"
                  :title="project.referenceLabel || 'Lihat referensi'"
                >
                  <ArrowUpRight :size="16" :stroke-width="1.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </InteractiveCard>
      </div>
    </div>
  </section>
</template>

<style scoped>
.featured-section {
  background-color: transparent;
}

.featured-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

@media (min-width: 768px) {
  .featured-header {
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

.featured-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}

@media (min-width: 768px) {
  .featured-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.project-card {
  background-color: color-mix(in srgb, var(--bg-card) 92%, transparent);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
  display: flex;
  flex-direction: column;
}

.project-media-btn {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: none;
  padding: 0;
  background-color: var(--bg-raised);
  overflow: hidden;
  text-align: left;
}

.project-media-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 520ms var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .project-card:hover .project-media-img {
    transform: scale(1.05);
  }
}

.media-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(7, 10, 18, 0.08) 0%, rgba(7, 10, 18, 0.58) 100%);
  pointer-events: none;
}

.media-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  z-index: 1;
}

.media-badge-cat {
  background-color: rgba(7, 10, 18, 0.72);
  border-color: rgba(255, 255, 255, 0.16);
  color: #5eead4;
  backdrop-filter: blur(8px);
}

.media-badge-featured {
  background-color: rgba(245, 158, 11, 0.18);
  border-color: rgba(245, 158, 11, 0.45);
  color: #fcd34d;
  backdrop-filter: blur(8px);
}

.project-content {
  position: relative;
  z-index: 3;
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex-grow: 1;
}

.project-card-title {
  font-size: 19px;
  font-weight: 600;
  color: var(--text-primary);
}

.project-summary {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.project-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (min-width: 520px) {
  .project-footer {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.metrics-value {
  font-size: 12px;
  color: var(--accent-subtle-text);
  line-height: 1.4;
}

.project-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.icon-link-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.icon-link-btn:active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .icon-link-btn:hover {
    border-color: var(--accent);
    color: var(--accent-subtle-text);
  }
}

@media (prefers-reduced-motion: reduce) {
  .project-card:hover .project-media-img,
  .view-all-link:hover .view-all-icon {
    transform: none;
  }
}
</style>
