<script setup>
import { ArrowUpRight, Code2 } from 'lucide-vue-next'
import { projectsData } from '../data/portfolioData.js'
import { usePet } from '../composables/usePet.js'

const emit = defineEmits(['open-project', 'navigate', 'open-lab'])

const { PET_CHARACTERS, character, styleMode, setCharacter, toggleStyleMode } = usePet()

const featuredProjects = projectsData.filter((p) => p.featured)
</script>

<template>
  <section id="unggulan" class="section featured-section">
    <div class="container">
      <div class="section-header featured-header" data-reveal>
        <div>
          <h2 class="section-title">Proyek Unggulan</h2>
          <p class="section-subtitle">
            Tiga karya pilihan termasuk proyek yang sedang berjalan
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

      <div class="featured-list">
        <article
          v-for="project in featuredProjects"
          :key="project.id"
          class="project-split-row"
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
          </button>

          <div class="project-content">
            <div class="project-meta-line">
              <span class="meta-category mono">{{ project.categoryLabel }}</span>
              <template v-if="project.status">
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="meta-status mono">{{ project.status }}</span>
              </template>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span class="meta-featured mono">Unggulan</span>
            </div>

            <h3 class="project-row-title">{{ project.title }}</h3>
            <p class="project-summary">{{ project.summary }}</p>

            <div v-if="project.id === 1" class="inline-pet-bar" aria-label="Coba karakter Antigravity Pet">
              <span class="inline-pet-label mono">Coba:</span>
              <button
                v-for="ch in PET_CHARACTERS"
                :key="ch.id"
                type="button"
                :class="['inline-pet-btn', { active: character === ch.id }]"
                :aria-pressed="character === ch.id"
                @click="setCharacter(ch.id)"
              >
                {{ ch.short }}
              </button>
              <button
                type="button"
                class="inline-pet-btn mono"
                :aria-pressed="styleMode === 'pixel'"
                @click="toggleStyleMode"
              >
                {{ styleMode === 'pixel' ? '8-bit' : 'Vector' }}
              </button>
            </div>

            <div class="project-footer">
              <span class="metrics-value mono">{{ project.metrics }}</span>

              <div class="project-actions">
                <button
                  v-if="project.id === 2"
                  type="button"
                  class="btn btn-outline btn-sm"
                  @click="emit('open-lab', 'spirutwin')"
                >
                  Coba Simulasi
                </button>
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
                  v-else-if="project.demoUrl"
                  :href="project.demoUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="icon-link-btn"
                  :aria-label="(project.demoLabel || 'Buka ' + project.title) + ' (buka di tab baru)'"
                  :title="project.demoLabel || 'Buka Live Demo'"
                >
                  <ArrowUpRight :size="16" :stroke-width="1.5" aria-hidden="true" />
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
        </article>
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
  gap: 12px;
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

.featured-list {
  display: flex;
  flex-direction: column;
}

.project-split-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
  padding: 28px 0;
  border-bottom: 1px solid var(--border-hairline);
}

.project-split-row:first-child {
  border-top: 1px solid var(--border-hairline);
}

@media (min-width: 768px) {
  .project-split-row {
    grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr);
    gap: 28px;
    align-items: center;
    padding: 32px 0;
  }
}

.project-media-btn {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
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
  transition: transform 420ms var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .project-split-row:hover .project-media-img {
    transform: scale(1.03);
  }
}

.project-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.project-meta-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.meta-category {
  color: var(--accent-subtle-text);
}

.meta-status {
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  background-color: var(--success-bg);
  color: var(--success);
  font-size: 11px;
}

.meta-featured {
  color: var(--accent-amber);
}

.project-row-title {
  font-size: clamp(19px, 2.2vw, 22px);
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.3;
}

.project-summary {
  font-size: 14.5px;
  color: var(--text-secondary);
  line-height: 1.65;
  max-width: 62ch;
}

.inline-pet-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-top: 2px;
}

.inline-pet-label {
  font-size: 11px;
  color: var(--text-muted);
  margin-right: 2px;
}

.inline-pet-btn {
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  height: 28px;
  padding: 0 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: transparent;
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .inline-pet-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.inline-pet-btn.active,
.inline-pet-btn[aria-pressed="true"] {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.project-footer {
  padding-top: 10px;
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
  color: var(--text-muted);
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
  width: 38px;
  height: 38px;
  background-color: transparent;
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
  .project-split-row:hover .project-media-img,
  .view-all-link:hover .view-all-icon {
    transform: none;
  }
}
</style>
