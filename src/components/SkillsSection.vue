<script setup>
import { ref } from 'vue'
import { skillsData } from '../data/portfolioData.js'

const selectedSkill = ref(null)

const selectSkill = (skill) => {
  if (selectedSkill.value?.name === skill.name) {
    selectedSkill.value = null
  } else {
    selectedSkill.value = skill
  }
}
</script>

<template>
  <section id="keahlian" class="section skills-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <span class="section-index">04</span>
        <h2 class="section-title">Keahlian & Minat Teknis</h2>
        <p class="section-subtitle">
          Teknologi, platform cloud, dan bidang rekayasa yang saya pelajari serta terapkan
        </p>
      </div>

      <div class="skills-grid" data-reveal>
        <div
          v-for="category in skillsData"
          :key="category.category"
          class="skill-card"
        >
          <div class="skill-card-header">
            <h3 class="skill-category-title">{{ category.category }}</h3>
            <p class="skill-category-desc">{{ category.description }}</p>
          </div>

          <div class="skill-items-list">
            <button
              v-for="skill in category.items"
              :key="skill.name"
              type="button"
              :class="['skill-pill-btn', { 'is-active': selectedSkill?.name === skill.name }]"
              :aria-pressed="selectedSkill?.name === skill.name"
              @click="selectSkill(skill)"
            >
              <span class="skill-name">{{ skill.name }}</span>
              <span class="skill-level-tag mono">{{ skill.level }}</span>
            </button>
          </div>
        </div>
      </div>

      <Transition name="fade-slide">
        <div v-if="selectedSkill" class="skill-inspect-banner" role="region" aria-label="Detail keahlian terpilih">
          <div class="inspect-header">
            <span class="badge badge-accent">Terpilih</span>
            <h4 class="inspect-title">{{ selectedSkill.name }}</h4>
          </div>
          <p class="inspect-desc">
            Tingkat: {{ selectedSkill.level }}. {{ selectedSkill.detail }}
          </p>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            @click="selectedSkill = null"
          >
            Tutup info
          </button>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.skills-section {
  background-color: transparent;
}

.skills-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-bottom: 24px;
}

@media (min-width: 900px) {
  .skills-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.skill-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 24px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
  display: flex;
  flex-direction: column;
}

.skill-card-header {
  margin-bottom: 16px;
}

.skill-category-title {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 6px;
  color: var(--text-primary);
}

.skill-category-desc {
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.5;
}

.skill-items-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skill-pill-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 12px;
  min-height: 44px;
  background-color: var(--bg-body);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  text-align: left;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.skill-pill-btn:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-raised);
}

.skill-pill-btn.is-active {
  background-color: var(--accent-subtle);
  border-color: var(--accent);
  color: var(--accent-subtle-text);
}

.skill-name {
  font-weight: 500;
}

.skill-level-tag {
  font-size: 12px;
  font-weight: 400;
  color: var(--text-muted);
  white-space: nowrap;
}

.skill-pill-btn.is-active .skill-level-tag {
  color: var(--accent-subtle-text);
}

.skill-inspect-banner {
  background-color: var(--bg-card);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
}

@media (min-width: 768px) {
  .skill-inspect-banner {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.inspect-header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.inspect-title {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.inspect-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.5;
  flex-grow: 1;
  padding: 0;
}

@media (min-width: 768px) {
  .inspect-desc {
    padding: 0 16px;
  }
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity var(--dur-med) var(--ease-out),
    transform var(--dur-med) var(--ease-out);
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .fade-slide-enter-from,
  .fade-slide-leave-to {
    transform: none;
  }
}
</style>
