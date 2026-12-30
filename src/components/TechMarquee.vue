<script setup>
import { ref } from 'vue'
import { ArrowUpRight, X } from 'lucide-vue-next'
import { marqueeStack } from '../data/portfolioData.js'
import { usePet } from '../composables/usePet.js'

const emit = defineEmits(['navigate'])

const { reactToStack } = usePet()

const selectedItem = ref(null)
const selectedNote = ref('')

const STACK_TARGETS = {
  'Google Cloud': { label: 'Lihat sertifikasi cloud', page: 'rekam-jejak', tab: 'sertifikasi' },
  'BigQuery': { label: 'Lihat sertifikasi cloud', page: 'rekam-jejak', tab: 'sertifikasi' },
  'Cloud Run': { label: 'Lihat sertifikasi cloud', page: 'rekam-jejak', tab: 'sertifikasi' },
  'CI/CD Pipelines': { label: 'Lihat sertifikasi cloud', page: 'rekam-jejak', tab: 'sertifikasi' },
  'Gemini AI': { label: 'Lihat sertifikasi AI', page: 'rekam-jejak', tab: 'sertifikasi' },
  'Arduino & IoT': { label: 'Buka proyek SafeRail', page: 'proyek', projectQuery: 'SafeRail' },
  'Win32 / GDI+': { label: 'Buka proyek Antigravity Pet', page: 'proyek', projectQuery: 'Antigravity' },
  'Node.js': { label: 'Buka proyek Antigravity Pet', page: 'proyek', projectQuery: 'Antigravity' },
  'JavaScript': { label: 'Lihat semua proyek', page: 'proyek' },
  'Vue.js': { label: 'Lihat peta keahlian', page: 'rekam-jejak', tab: 'keahlian' },
  'Linux Server': { label: 'Lihat peta keahlian', page: 'rekam-jejak', tab: 'keahlian' },
  'Git & GitHub': { label: 'Lihat peta keahlian', page: 'rekam-jejak', tab: 'keahlian' }
}

const selectStack = (item) => {
  if (selectedItem.value?.name === item.name) {
    selectedItem.value = null
    selectedNote.value = ''
    return
  }
  selectedItem.value = item
  selectedNote.value = reactToStack(item)
}

const jumpToTarget = (item) => {
  const target = STACK_TARGETS[item.name]
  if (!target) return
  emit('navigate', target.page, {
    tab: target.tab,
    projectQuery: target.projectQuery
  })
}
</script>

<template>
  <section class="marquee-band" aria-label="Teknologi dan platform utama">
    <div class="marquee-viewport">
      <div class="marquee-track">
        <div
          v-for="group in 2"
          :key="'group-' + group"
          class="marquee-group"
          :aria-hidden="group === 2 ? 'true' : undefined"
        >
          <button
            v-for="item in marqueeStack"
            :key="'g' + group + '-' + item.name"
            type="button"
            :tabindex="group === 2 ? -1 : undefined"
            :class="['marquee-chip', { active: selectedItem?.name === item.name }]"
            :aria-pressed="group === 1 ? selectedItem?.name === item.name : undefined"
            @click="selectStack(item)"
          >
            <span class="chip-name">{{ item.name }}</span>
            <span class="chip-tag mono">{{ item.tag }}</span>
          </button>
        </div>
      </div>
    </div>

    <Transition name="stack-note">
      <div v-if="selectedItem" class="container stack-context-wrap">
        <div class="stack-context-bar" role="status" aria-live="polite">
          <div class="stack-context-copy">
            <span class="context-name mono">{{ selectedItem.name }}</span>
            <span class="context-desc">{{ selectedNote }}</span>
          </div>
          <div class="stack-context-actions">
            <button
              v-if="STACK_TARGETS[selectedItem.name]"
              type="button"
              class="context-jump-btn"
              @click="jumpToTarget(selectedItem)"
            >
              <span>{{ STACK_TARGETS[selectedItem.name].label }}</span>
              <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="context-close-btn"
              aria-label="Tutup keterangan stack"
              @click="selectedItem = null"
            >
              <X :size="14" :stroke-width="1.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.marquee-band {
  position: relative;
  padding: 16px 0;
  border-bottom: 1px solid var(--border-hairline);
  background-color: var(--bg-surface);
  overflow: hidden;
}

.marquee-viewport {
  width: 100%;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%);
}

.marquee-track {
  display: flex;
  width: max-content;
  animation: marquee-scroll 40s linear infinite;
  will-change: transform;
}

.marquee-band:focus-within .marquee-track {
  animation-play-state: paused;
}

@media (hover: hover) and (pointer: fine) {
  .marquee-band:hover .marquee-track {
    animation-play-state: paused;
  }
}

.marquee-group {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 8px;
  flex-shrink: 0;
}

.marquee-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  white-space: nowrap;
  font-family: inherit;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.marquee-chip:active {
  transform: scale(0.97);
}

@media (hover: hover) and (pointer: fine) {
  .marquee-chip:hover {
    border-color: var(--border-strong);
    background-color: var(--bg-raised);
  }
}

.marquee-chip.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
}

.chip-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.marquee-chip.active .chip-name {
  color: var(--accent-subtle-text);
}

.chip-tag {
  font-size: 11px;
  color: var(--text-muted);
}

.stack-context-wrap {
  margin-top: 12px;
}

.stack-context-bar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
}

@media (min-width: 720px) {
  .stack-context-bar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.stack-context-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  font-size: 13px;
}

.context-name {
  font-weight: 500;
  color: var(--accent-subtle-text);
}

.context-desc {
  color: var(--text-secondary);
}

.stack-context-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.context-jump-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  background-color: var(--accent-subtle);
  color: var(--accent-subtle-text);
  transition: background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .context-jump-btn:hover {
    background-color: color-mix(in srgb, var(--accent) 22%, transparent);
  }
}

.context-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: transparent;
  color: var(--text-muted);
  transition: color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .context-close-btn:hover {
    color: var(--text-primary);
  }
}

.stack-note-enter-active,
.stack-note-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.stack-note-enter-from,
.stack-note-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes marquee-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-track {
    animation: none;
    flex-wrap: wrap;
    width: 100%;
    justify-content: center;
    padding: 0 16px;
    gap: 8px;
  }

  .marquee-group[aria-hidden="true"] {
    display: none;
  }

  .marquee-group {
    flex-wrap: wrap;
    justify-content: center;
    padding-right: 0;
  }

  .stack-note-enter-from,
  .stack-note-leave-to {
    transform: none;
  }
}
</style>
