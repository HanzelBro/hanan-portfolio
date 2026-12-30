<script setup>
import { ref, computed } from 'vue'
import { useEventListener } from '@vueuse/core'
import { Search, X, Code2, ArrowUpRight } from 'lucide-vue-next'
import { projectsData, projectCategories } from '../data/portfolioData.js'
import InteractiveCard from './InteractiveCard.vue'
import ProjectModal from './ProjectModal.vue'

const activeCategory = ref('all')
const searchQuery = ref('')
const selectedProject = ref(null)
const searchInputRef = ref(null)

const filteredProjects = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()
  return projectsData.filter((project) => {
    const matchesCategory = activeCategory.value === 'all' || project.category === activeCategory.value
    const matchesSearch =
      query === '' ||
      project.title.toLowerCase().includes(query) ||
      project.summary.toLowerCase().includes(query) ||
      project.techStack.some((t) => t.toLowerCase().includes(query))
    return matchesCategory && matchesSearch
  })
})

useEventListener(window, 'keydown', (event) => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
  const target = document.activeElement
  const tag = target?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
    return
  }
  event.preventDefault()
  searchInputRef.value?.focus()
})

const resetFilters = () => {
  activeCategory.value = 'all'
  searchQuery.value = ''
}

const openProjectModal = (project) => {
  selectedProject.value = project
}

const openProjectById = (id) => {
  const found = projectsData.find((p) => p.id === id)
  if (found) {
    selectedProject.value = found
  }
}

const closeProjectModal = () => {
  selectedProject.value = null
}

defineExpose({ openProjectById })
</script>

<template>
  <section id="proyek" class="section projects-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <span class="section-index">02</span>
        <h2 class="section-title">Proyek & Karya Pilihan</h2>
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

        <div class="search-box">
          <label for="project-search-input" class="sr-only">Cari proyek atau teknologi</label>
          <div class="search-input-wrapper">
            <Search class="search-icon" :size="16" :stroke-width="1.5" aria-hidden="true" />
            <input
              id="project-search-input"
              ref="searchInputRef"
              v-model="searchQuery"
              type="text"
              class="search-input"
              placeholder="Cari proyek atau stack"
              autocomplete="off"
            />
            <kbd v-if="!searchQuery" class="kbd search-kbd" aria-hidden="true">/</kbd>
            <button
              v-else
              type="button"
              class="clear-search-btn"
              aria-label="Bersihkan pencarian"
              @click="searchQuery = ''"
            >
              <X :size="16" :stroke-width="1.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div class="results-info">
        <span class="results-text mono">
          Menampilkan {{ filteredProjects.length }} dari {{ projectsData.length }} proyek
        </span>
      </div>

      <div v-if="filteredProjects.length > 0" class="projects-grid">
        <InteractiveCard
          v-for="project in filteredProjects"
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
            @click="openProjectModal(project)"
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
              <span v-if="project.featured" class="badge media-badge-featured">Unggulan</span>
            </div>
          </button>

          <div class="project-content">
            <h3 class="project-card-title">{{ project.title }}</h3>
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

      <div v-else class="empty-state-card">
        <div class="empty-icon-box" aria-hidden="true">
          <Search :size="24" :stroke-width="1.5" />
        </div>
        <h3 class="empty-title">Tidak ada proyek yang cocok</h3>
        <p class="empty-desc">
          Tidak ditemukan proyek untuk kata kunci "{{ searchQuery }}" pada kategori aktif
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

    <ProjectModal
      :project="selectedProject"
      @close="closeProjectModal"
    />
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

.tab-btn:hover {
  background-color: var(--bg-raised);
  color: var(--text-primary);
}

.tab-btn.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 48%, transparent);
  color: var(--accent-subtle-text);
  box-shadow: var(--surface-highlight);
}

.search-box {
  width: 100%;
  max-width: 340px;
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  font-family: inherit;
  font-size: 14px;
  padding: 0 40px 0 36px;
  min-height: 40px;
  background-color: color-mix(in srgb, var(--bg-card) 82%, transparent);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.search-input:focus {
  outline: none;
  border-color: var(--border-focus);
}

.search-kbd {
  position: absolute;
  right: 8px;
  pointer-events: none;
}

.clear-search-btn {
  position: absolute;
  right: 4px;
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  transition: color var(--dur-fast) var(--ease-out);
}

.clear-search-btn:hover {
  color: var(--text-primary);
}

.results-info {
  margin-bottom: 20px;
}

.results-text {
  font-size: 12px;
  color: var(--text-muted);
}

/* Projects Grid */
.projects-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}

@media (min-width: 768px) {
  .projects-grid {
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

.project-card:hover .project-media-img {
  transform: scale(1.05);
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
  padding: 20px 22px 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-grow: 1;
}

.project-card-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
}

.project-summary {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-pill {
  font-size: 12px;
  padding: 4px 8px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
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
    color var(--dur-fast) var(--ease-out);
}

.icon-link-btn:hover {
  border-color: var(--accent);
  color: var(--accent-subtle-text);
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
  .project-card:hover .project-media-img {
    transform: none;
  }
}
</style>
