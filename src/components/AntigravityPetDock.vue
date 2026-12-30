<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Minus, Bot, SlidersHorizontal, X } from 'lucide-vue-next'
import { usePet } from '../composables/usePet.js'
import AntigravityPetCanvas from './AntigravityPetCanvas.vue'

const {
  PET_CHARACTERS,
  PET_ACCESSORIES,
  character,
  styleMode,
  accessory,
  mood,
  bubble,
  dockMinimized,
  jumpSignal,
  bubbleTick,
  petMe,
  cycleCharacter,
  cycleAccessory,
  toggleStyleMode,
  toggleDockMinimized
} = usePet()

const isDesktop = ref(true)
const mobileControlsOpen = ref(false)
const mobileBubbleVisible = ref(false)

let mq = null
let bubbleTimer = null

const syncMedia = (event) => {
  isDesktop.value = Boolean(event.matches)
}

onMounted(() => {
  if (typeof window.matchMedia === 'function') {
    mq = window.matchMedia('(min-width: 768px)')
    isDesktop.value = mq.matches
    mq.addEventListener?.('change', syncMedia)
  }
})

onUnmounted(() => {
  if (mq) mq.removeEventListener?.('change', syncMedia)
  if (bubbleTimer) clearTimeout(bubbleTimer)
})

watch(bubbleTick, () => {
  if (isDesktop.value || dockMinimized.value) return
  mobileBubbleVisible.value = true
  if (bubbleTimer) clearTimeout(bubbleTimer)
  bubbleTimer = setTimeout(() => {
    mobileBubbleVisible.value = false
    bubbleTimer = null
  }, 3600)
})

watch(isDesktop, (desktop) => {
  if (desktop) {
    mobileControlsOpen.value = false
    mobileBubbleVisible.value = false
  }
})

const activeCharMeta = computed(
  () => PET_CHARACTERS.find((c) => c.id === character.value) || PET_CHARACTERS[0]
)

const activeAccessoryMeta = computed(
  () => PET_ACCESSORIES.find((a) => a.id === accessory.value) || PET_ACCESSORIES[0]
)

const showBubble = computed(
  () =>
    !dockMinimized.value &&
    Boolean(bubble.value) &&
    (isDesktop.value || mobileBubbleVisible.value || mobileControlsOpen.value)
)

const showControls = computed(() => isDesktop.value || mobileControlsOpen.value)
const canvasSize = computed(() => (isDesktop.value ? 56 : 46))

const toggleMobileControls = () => {
  mobileControlsOpen.value = !mobileControlsOpen.value
}

const dismissMobileBubble = () => {
  if (!isDesktop.value) mobileBubbleVisible.value = false
}

const handleMinimize = () => {
  mobileControlsOpen.value = false
  mobileBubbleVisible.value = false
  toggleDockMinimized()
}
</script>

<template>
  <aside class="pet-corner-dock" aria-label="Pendamping Antigravity Pet">
    <Transition name="bubble-pop">
      <div
        v-if="showBubble"
        class="pet-smart-bubble"
        role="status"
        aria-live="polite"
        @click="dismissMobileBubble"
      >
        <span class="bubble-text">{{ bubble }}</span>
      </div>
    </Transition>

    <div
      v-if="!dockMinimized"
      :class="['pet-dock-card', { 'is-mobile-compact': !isDesktop && !mobileControlsOpen }]"
    >
      <AntigravityPetCanvas
        :character="character"
        :style-mode="styleMode"
        :accessory="accessory"
        :mood="mood"
        :jump-signal="jumpSignal"
        :size="canvasSize"
        @pet="petMe"
      />

      <button
        v-if="!isDesktop"
        type="button"
        class="pet-mobile-toggle"
        :aria-expanded="mobileControlsOpen"
        :aria-label="mobileControlsOpen ? 'Tutup kontrol pet' : 'Buka kontrol pet'"
        @click="toggleMobileControls"
      >
        <X v-if="mobileControlsOpen" :size="14" :stroke-width="1.75" aria-hidden="true" />
        <SlidersHorizontal v-else :size="14" :stroke-width="1.6" aria-hidden="true" />
      </button>

      <div v-if="showControls" class="pet-dock-controls">
        <div class="pet-dock-top">
          <span class="pet-dock-title">{{ activeCharMeta.label }}</span>
          <button
            type="button"
            class="pet-min-btn"
            aria-label="Sembunyikan pendamping Antigravity Pet"
            title="Sembunyikan"
            @click="handleMinimize"
          >
            <Minus :size="14" :stroke-width="1.5" aria-hidden="true" />
          </button>
        </div>

        <div class="pet-dock-actions">
          <button
            type="button"
            class="pet-mini-btn mono"
            aria-label="Ganti karakter Antigravity Pet"
            @click="cycleCharacter"
          >
            Ganti
          </button>
          <button
            type="button"
            class="pet-mini-btn mono"
            :aria-pressed="styleMode === 'pixel'"
            aria-label="Ganti gaya Vector atau 8-bit"
            @click="toggleStyleMode"
          >
            {{ styleMode === 'pixel' ? '8-bit' : 'Vector' }}
          </button>
          <button
            type="button"
            class="pet-mini-btn mono"
            :aria-pressed="accessory !== 'none'"
            aria-label="Ganti aksesori Antigravity Pet"
            :title="'Aksesori: ' + activeAccessoryMeta.label"
            @click="cycleAccessory"
          >
            Aks.
          </button>
        </div>
      </div>
    </div>

    <button
      v-else
      type="button"
      class="pet-restore-btn mono"
      aria-label="Tampilkan pendamping Antigravity Pet"
      @click="toggleDockMinimized"
    >
      <Bot :size="15" :stroke-width="1.5" class="restore-icon" aria-hidden="true" />
      <span>Pet</span>
    </button>
  </aside>
</template>

<style scoped>
.pet-corner-dock {
  position: fixed;
  right: 12px;
  bottom: calc(84px + env(safe-area-inset-bottom, 0px));
  z-index: 105;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  max-width: min(260px, calc(100vw - 24px));
}

@media (min-width: 768px) {
  .pet-corner-dock {
    right: 20px;
    bottom: 20px;
    z-index: 95;
    max-width: 260px;
  }
}

.pet-smart-bubble {
  padding: 8px 12px;
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-float);
  font-size: 12px;
  line-height: 1.45;
  color: var(--text-primary);
  max-width: min(236px, calc(100vw - 28px));
}

.bubble-text {
  display: block;
}

.pet-dock-card {
  display: flex;
  flex-direction: row-reverse;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border-radius: var(--radius-xl);
  background-color: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-float);
}

@media (min-width: 768px) {
  .pet-dock-card {
    flex-direction: row;
    gap: 10px;
    padding: 8px 10px 8px 8px;
    background-color: var(--bg-surface);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}

.pet-mobile-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 46px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  flex-shrink: 0;
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.pet-mobile-toggle:active {
  transform: scale(0.95);
}

.pet-mobile-toggle[aria-expanded="true"] {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.pet-dock-controls {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 112px;
}

.pet-dock-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pet-dock-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
}

.pet-min-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--text-muted);
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .pet-min-btn:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }
}

.pet-dock-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pet-mini-btn {
  font-size: 11px;
  height: 26px;
  padding: 0 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .pet-mini-btn:hover {
    border-color: var(--accent);
    color: var(--text-primary);
  }
}

.pet-mini-btn[aria-pressed="true"] {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.pet-restore-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background-color: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 12px;
  box-shadow: var(--shadow-float);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.restore-icon {
  color: var(--accent);
}

@media (hover: hover) and (pointer: fine) {
  .pet-restore-btn:hover {
    border-color: var(--accent);
    color: var(--text-primary);
  }
}

.bubble-pop-enter-active,
.bubble-pop-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.bubble-pop-enter-from,
.bubble-pop-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

@media (prefers-reduced-motion: reduce) {
  .bubble-pop-enter-from,
  .bubble-pop-leave-to {
    transform: none;
  }
}
</style>
