<script setup>
import { computed } from 'vue'
import { Printer } from 'lucide-vue-next'
import { TRACK_TABS } from '../composables/useRouter.js'
import { useSound } from '../composables/useSound.js'
import { certificationsData, skillsData } from '../data/portfolioData.js'
import ExperienceSection from './ExperienceSection.vue'
import EducationSection from './EducationSection.vue'
import CertificationsSection from './CertificationsSection.vue'
import SkillsSection from './SkillsSection.vue'

const props = defineProps({
  activeTab: {
    type: String,
    default: 'pengalaman'
  }
})

const emit = defineEmits(['change-tab'])

const { playClick } = useSound()

const handlePrintCv = () => {
  playClick()
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print()
  }
}

const totalSkills = computed(() =>
  skillsData.reduce((sum, cat) => sum + cat.items.length, 0)
)

const getTabCount = (tabId) => {
  if (tabId === 'sertifikasi') return certificationsData.length
  if (tabId === 'keahlian') return totalSkills.value
  return null
}
</script>

<template>
  <section id="rekam-jejak" class="track-page">
    <div class="container track-header-wrap">
      <div class="section-header track-header" data-reveal>
        <div>
          <h1 class="section-title">Rekam Jejak & Kredensial</h1>
          <p class="section-subtitle">
            Pengalaman, pendidikan, {{ certificationsData.length }} sertifikasi terverifikasi, dan peta keahlian teknis
          </p>
        </div>

        <button
          type="button"
          class="btn btn-secondary btn-sm track-cv-btn"
          @click="handlePrintCv"
        >
          <Printer :size="15" :stroke-width="1.5" aria-hidden="true" />
          <span>Cetak CV (PDF)</span>
        </button>
      </div>

      <div class="track-tablist" role="tablist" aria-label="Bagian rekam jejak" data-reveal>
        <button
          v-for="tab in TRACK_TABS"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="props.activeTab === tab.id"
          :class="['track-tab', { active: props.activeTab === tab.id }]"
          @click="emit('change-tab', tab.id)"
        >
          <span class="track-tab-label">{{ tab.label }}</span>
          <span v-if="getTabCount(tab.id) !== null" class="track-tab-count mono">
            {{ getTabCount(tab.id) }}
          </span>
        </button>
      </div>
    </div>

    <Transition name="page-fade" mode="out-in">
      <div :key="props.activeTab" class="track-panel" role="tabpanel">
        <template v-if="props.activeTab === 'pengalaman'">
          <ExperienceSection embedded />
          <EducationSection embedded />
        </template>

        <template v-else-if="props.activeTab === 'sertifikasi'">
          <CertificationsSection embedded />
        </template>

        <template v-else-if="props.activeTab === 'keahlian'">
          <SkillsSection embedded />
        </template>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.track-page {
  padding-top: 40px;
  padding-bottom: 24px;
}

@media (min-width: 768px) {
  .track-page {
    padding-top: 56px;
    padding-bottom: 36px;
  }
}

.track-header-wrap {
  margin-bottom: 8px;
}

.track-header {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

@media (min-width: 768px) {
  .track-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
  }
}

.track-cv-btn {
  flex-shrink: 0;
}

.track-tablist {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border-hairline);
}

.track-tablist::-webkit-scrollbar {
  display: none;
}

.track-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  flex-shrink: 0;
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition: color var(--dur-fast) var(--ease-out);
}

.track-tab::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -5px;
  height: 2px;
  background-color: var(--accent);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--dur-med) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .track-tab:hover {
    color: var(--text-primary);
  }
}

.track-tab.active {
  color: var(--text-primary);
}

.track-tab.active::after {
  transform: scaleX(1);
}

.track-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  background-color: var(--bg-raised);
  color: var(--text-muted);
}

.track-tab.active .track-tab-count {
  background-color: var(--accent-subtle);
  color: var(--accent-subtle-text);
}

.track-panel {
  min-height: 240px;
}
</style>
