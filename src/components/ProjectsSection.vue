<script setup>
import { ref, computed, watch } from 'vue'
import {
  FolderGit2,
  Code2,
  ArrowUpRight
} from 'lucide-vue-next'
import { projectsData, projectCategories } from '../data/portfolioData.js'

const props = defineProps({
  initialCategory: {
    type: String,
    default: 'all'
  }
})

const emit = defineEmits(['open-project', 'open-lab'])

const activeCategory = ref(props.initialCategory || 'all')

watch(
  () => props.initialCategory,
  (val) => {
    activeCategory.value = val || 'all'
  }
)

const filteredProjects = computed(() => {
  return projectsData.filter(
    (project) => activeCategory.value === 'all' || project.category === activeCategory.value
  )
})

const resetFilters = () => {
  activeCategory.value = 'all'
}

const openProjectModal = (project) => {
  emit('open-project', project)
}
</script>

<template>
  <section id="proyek" class="section projects-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <h1 class="section-title">Proyek & Karya Pilihan</h1>
        <p class="section-subtitle">
          Perangkat lunak open source, karya kompetisi nasional, dan kolaborasi teknologi lengkap dengan preview visualnya
        </p>
      </div>

      <div class="projects-controls" data-reveal>
        <div class="category-tabs" role="tablist" aria-label="Kategori proyek">
          <button
            v-for="cat in projectCategories"
            :key="cat.id"
            type="button"
            role="tab"
            :aria-selected="activeCategory === cat.id"
            :class="['tab-btn', { active: activeCategory === cat.id }]"
            @click="activeCategory = cat.id"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <div class="results-info">
        <span class="results-text mono">
          Menampilkan {{ filteredProjects.length }} dari {{ projectsData.length }} proyek
        </span>
      </div>

      <div v-if="filteredProjects.length > 0" class="projects-list">
        <article
          v-for="project in filteredProjects"
          :key="project.id"
          class="project-split-row"
          data-reveal
        >
          <button
            type="button"
            class="project-media-btn"
            :aria-label="'Buka detail ' + project.title"
            @click="openProjectModal(project)"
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
              <template v-if="project.featured">
                <span class="meta-sep" aria-hidden="true">·</span>
                <span class="meta-featured mono">Unggulan</span>
              </template>
            </div>
            <h3 class="project-row-title">{{ project.title }}</h3>
            <p class="project-summary">{{ project.summary }}</p>

            <div class="project-tags">
              <span v-for="tag in project.techStack" :key="tag" class="tag-pill">
                {{ tag }}
              </span>
            </div>

            <div class="project-footer">
              <div class="project-metrics-box">
                <span class="metrics-label">Capaian</span>
                <span class="metrics-value mono">{{ project.metrics }}</span>
              </div>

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
                  v-else-if="project.id === 3"
                  type="button"
                  class="btn btn-outline btn-sm"
                  @click="emit('open-lab', 'saferail')"
                >
                  Coba Simulasi
                </button>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  @click="openProjectModal(project)"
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

      <div v-else class="empty-state-card">
        <div class="empty-icon-box" aria-hidden="true">
          <FolderGit2 :size="24" :stroke-width="1.5" />
        </div>
        <h3 class="empty-title">Tidak ada proyek yang cocok</h3>
        <p class="empty-desc">
          Tidak ditemukan proyek pada kategori aktif
        </p>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          @click="resetFilters"
        >
          Reset filter
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.projects-section {
  background-color: transparent;
}

.projects-controls {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 16px;
}

@media (min-width: 860px) {
  .projects-controls {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tab-btn {
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 0 16px;
  min-height: 40px;
  border-radius: var(--radius-md);
  background-color: color-mix(in srgb, var(--bg-card) 72%, transparent);
  border: 1px solid var(--border-hairline);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .tab-btn:hover {
    background-color: var(--bg-raised);
    color: var(--text-primary);
  }
}

.tab-btn.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 48%, transparent);
  color: var(--accent-subtle-text);
  box-shadow: var(--surface-highlight);
}

.results-info {
  margin-bottom: 20px;
}

.results-text {
  font-size: 12px;
  color: var(--text-muted);
}

/* Projects Editorial Split Rows */
.projects-list {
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

@media (min-width: 820px) {
  .project-split-row {
    grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
    gap: 28px;
    align-items: center;
    padding: 32px 0;
  }
}

.project-media-btn {
  position: relative;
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

.project-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.project-row-title {
  font-size: clamp(19px, 2.2vw, 22px);
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.project-summary {
  font-size: 14.5px;
  color: var(--text-secondary);
  line-height: 1.65;
  max-width: 64ch;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 2px;
}

.tag-pill {
  font-size: 12px;
  padding: 3px 8px;
  background-color: transparent;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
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

.project-metrics-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.metrics-label {
  font-size: 11px;
  color: var(--text-muted);
}

.metrics-value {
  font-size: 12px;
  color: var(--accent-subtle-text);
  line-height: 1.4;
}

.project-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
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
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .icon-link-btn:hover {
    border-color: var(--accent);
    color: var(--accent-subtle-text);
  }
}

/* Empty State */
.empty-state-card {
  padding: 48px 24px;
  background-color: color-mix(in srgb, var(--bg-surface) 85%, transparent);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-lg);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 480px;
  margin: 16px auto 0;
}

.empty-icon-box {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  background-color: var(--bg-raised);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.empty-title {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
}

.empty-desc {
  font-size: 14px;
  color: var(--text-secondary);
  max-width: 360px;
}

@media (prefers-reduced-motion: reduce) {
  .project-split-row:hover .project-media-img {
    transform: none;
  }
}
</style>
