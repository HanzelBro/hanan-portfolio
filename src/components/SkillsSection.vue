<script setup>
import { ref, computed } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { skillsData } from '../data/portfolioData.js'

const props = defineProps({
  embedded: {
    type: Boolean,
    default: false
  }
})

const activeCategoryIndex = ref(0)
const selectedSkillName = ref(skillsData[0]?.items[0]?.name || null)

const activeCategory = computed(() => skillsData[activeCategoryIndex.value] || skillsData[0])

const selectCategory = (idx) => {
  activeCategoryIndex.value = idx
  selectedSkillName.value = skillsData[idx]?.items[0]?.name || null
}

const toggleSkill = (name) => {
  selectedSkillName.value = selectedSkillName.value === name ? null : name
}
</script>

<template>
  <section id="keahlian" :class="['section', 'skills-section', { 'is-embedded': props.embedded }]">
    <div class="container">
      <div class="section-header" data-reveal>
        <span v-if="!props.embedded" class="section-index">02</span>
        <h2 :class="['section-title', { 'embedded-title': props.embedded }]">Keahlian & Minat Teknis</h2>
        <p class="section-subtitle">
          Teknologi, platform cloud, dan bidang rekayasa yang saya pelajari serta terapkan
        </p>
      </div>

      <div class="skill-tabs" role="tablist" aria-label="Kategori keahlian" data-reveal>
        <button
          v-for="(cat, idx) in skillsData"
          :key="cat.category"
          type="button"
          role="tab"
          :aria-selected="activeCategoryIndex === idx"
          :class="['skill-tab-btn', { active: activeCategoryIndex === idx }]"
          @click="selectCategory(idx)"
        >
          <span>{{ cat.category }}</span>
          <span class="tab-count mono">{{ cat.items.length }}</span>
        </button>
      </div>

      <p class="category-desc" data-reveal>{{ activeCategory.description }}</p>

      <div class="skill-matrix" data-reveal>
        <div
          v-for="skill in activeCategory.items"
          :key="skill.name"
          :class="['skill-row-wrap', { 'is-open': selectedSkillName === skill.name }]"
        >
          <button
            type="button"
            class="skill-row"
            :aria-expanded="selectedSkillName === skill.name"
            @click="toggleSkill(skill.name)"
          >
            <div class="skill-left">
              <span :class="['skill-dot', { highlight: skill.highlight }]" aria-hidden="true"></span>
              <span class="skill-name">{{ skill.name }}</span>
            </div>

            <div class="skill-right">
              <span class="tier-bars" aria-hidden="true">
                <span class="bar lit"></span>
                <span class="bar lit"></span>
                <span :class="['bar', { lit: skill.highlight }]"></span>
              </span>
              <span class="skill-level mono">{{ skill.level }}</span>
              <ChevronDown class="row-chevron" :size="15" :stroke-width="1.5" aria-hidden="true" />
            </div>
          </button>

          <Transition name="fade-slide">
            <div
              v-if="selectedSkillName === skill.name"
              class="skill-detail-inline"
              role="region"
              :aria-label="'Detail ' + skill.name"
            >
              <p class="skill-detail-text">{{ skill.detail }}</p>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.skills-section {
  background-color: var(--bg-section-tint);
}

.skills-section.is-embedded {
  background-color: transparent;
  padding: 24px 0 12px;
  border-bottom: none;
}

.skills-section.is-embedded .section-header {
  margin-bottom: 20px;
}

.embedded-title {
  font-size: 24px;
}

.skill-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  border-bottom: 1px solid var(--border-hairline);
  margin-bottom: 16px;
}

.skill-tab-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 10px 14px 12px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  transition: color var(--dur-fast) var(--ease-out);
}

.skill-tab-btn::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background-color: var(--accent);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--dur-med) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .skill-tab-btn:hover {
    color: var(--text-primary);
  }
}

.skill-tab-btn.active {
  color: var(--text-primary);
}

.skill-tab-btn.active::after {
  transform: scaleX(1);
}

.tab-count {
  font-size: 11px;
  color: var(--text-muted);
}

.skill-tab-btn.active .tab-count {
  color: var(--accent-subtle-text);
}

.category-desc {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 16px;
  max-width: 68ch;
}

.skill-matrix {
  border-top: 1px solid var(--border-hairline);
}

.skill-row-wrap {
  border-bottom: 1px solid var(--border-hairline);
  transition: background-color var(--dur-fast) var(--ease-out);
}

.skill-row-wrap.is-open {
  background-color: color-mix(in srgb, var(--accent) 5%, transparent);
}

@media (hover: hover) and (pointer: fine) {
  .skill-row-wrap:hover {
    background-color: color-mix(in srgb, var(--accent) 5%, transparent);
  }
}

.skill-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px 12px;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-family: inherit;
  text-align: left;
}

@media (min-width: 640px) {
  .skill-row {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 14px;
  }
}

.skill-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.skill-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--border-strong);
  flex-shrink: 0;
}

.skill-dot.highlight {
  background-color: var(--accent);
  box-shadow: 0 0 10px var(--glow-accent);
}

.skill-name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.skill-right {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-left: 20px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .skill-right {
    padding-left: 0;
  }
}

.tier-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 3px;
  height: 12px;
}

.bar {
  width: 4px;
  border-radius: 1px;
  background-color: var(--border-strong);
}

.bar:nth-child(1) { height: 5px; }
.bar:nth-child(2) { height: 8px; }
.bar:nth-child(3) { height: 12px; }

.bar.lit {
  background-color: var(--accent);
}

.skill-level {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}

.skill-row-wrap.is-open .skill-level {
  color: var(--accent-subtle-text);
}

.row-chevron {
  color: var(--text-muted);
  transition: transform var(--dur-med) var(--ease-out);
}

.skill-row-wrap.is-open .row-chevron {
  transform: rotate(180deg);
  color: var(--accent-subtle-text);
}

.skill-detail-inline {
  margin: 0 14px 16px 32px;
  padding: 2px 0 2px 14px;
  border-left: 2px solid var(--accent);
}

.skill-detail-text {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  max-width: 68ch;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .fade-slide-enter-from,
  .fade-slide-leave-to {
    transform: none;
  }
}
</style>
