<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { FlaskConical, Droplets, TrainFront, X } from 'lucide-vue-next'
import SafeRailLab from './SafeRailLab.vue'
import SpiruTwinLab from './SpiruTwinLab.vue'
import { useSound } from '../composables/useSound.js'

const props = defineProps({
  lab: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['close', 'change-lab'])

const { playClick } = useSound()

const dialogRef = ref(null)
const displayedLab = ref(null)

let supportsDisplayTransition

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay())
}

async function closeTopLayer() {
  const el = dialogRef.value
  if (!el || !el.open) return

  if (!supportsTopLayerExit()) {
    el.setAttribute('data-closing', '')
    const animations = el.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 500))
      ])
    }
    if (!el.hasAttribute('data-closing')) return
    el.removeAttribute('data-closing')
  }

  el.close()
}

const handleCancel = (event) => {
  event.preventDefault()
  closeTopLayer()
}

const handleClose = () => {
  displayedLab.value = null
  emit('close')
}

const selectLab = (labId) => {
  if (displayedLab.value === labId) return
  playClick()
  displayedLab.value = labId
  emit('change-lab', labId)
}

watch(
  () => props.lab,
  async (val) => {
    if (val === 'spirutwin' || val === 'saferail') {
      displayedLab.value = val
      await nextTick()
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.removeAttribute('data-closing')
        dialogRef.value.showModal()
      }
    } else if (dialogRef.value?.open) {
      closeTopLayer()
    }
  }
)

let pressedOutside = false
const isOutside = (event, el) => {
  const r = el.getBoundingClientRect()
  return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom
}

const onPointerDown = (event) => {
  if (!dialogRef.value?.open) return
  pressedOutside = isOutside(event, dialogRef.value)
}

const onPointerUp = (event) => {
  if (!dialogRef.value?.open) return
  if (pressedOutside && isOutside(event, dialogRef.value)) {
    closeTopLayer()
  }
  pressedOutside = false
}

onMounted(() => {
  if (!('closedBy' in HTMLDialogElement.prototype) && dialogRef.value) {
    dialogRef.value.addEventListener('pointerdown', onPointerDown)
    dialogRef.value.addEventListener('pointerup', onPointerUp)
  }
})

onUnmounted(() => {
  if (dialogRef.value) {
    dialogRef.value.removeEventListener('pointerdown', onPointerDown)
    dialogRef.value.removeEventListener('pointerup', onPointerUp)
  }
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="lab-dialog"
    closedby="any"
    aria-labelledby="lab-modal-title"
    @cancel="handleCancel"
    @close="handleClose"
  >
    <template v-if="displayedLab">
      <div class="lab-modal-header">
        <div class="lab-modal-head-left">
          <div class="lab-modal-title-row">
            <FlaskConical :size="16" :stroke-width="1.6" class="lab-modal-icon" aria-hidden="true" />
            <h1 id="lab-modal-title" class="lab-modal-title">Simulasi Interaktif</h1>
          </div>

          <div class="lab-modal-tabs" role="tablist" aria-label="Pilih simulator IoT">
            <button
              type="button"
              role="tab"
              :aria-selected="displayedLab === 'spirutwin'"
              :class="['lab-modal-tab', { active: displayedLab === 'spirutwin' }]"
              @click="selectLab('spirutwin')"
            >
              <Droplets :size="14" :stroke-width="1.6" aria-hidden="true" />
              <span>SpiruTwin</span>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="displayedLab === 'saferail'"
              :class="['lab-modal-tab', { active: displayedLab === 'saferail' }]"
              @click="selectLab('saferail')"
            >
              <TrainFront :size="14" :stroke-width="1.6" aria-hidden="true" />
              <span>SafeRail IoT</span>
            </button>
          </div>
        </div>

        <div class="lab-modal-close-group">
          <kbd class="kbd modal-kbd" aria-hidden="true">Esc</kbd>
          <button
            type="button"
            class="lab-modal-close-btn"
            aria-label="Tutup simulasi"
            autofocus
            @click="closeTopLayer"
          >
            <X :size="18" :stroke-width="1.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div class="lab-modal-body" role="tabpanel">
        <SpiruTwinLab v-if="displayedLab === 'spirutwin'" />
        <SafeRailLab v-else-if="displayedLab === 'saferail'" />
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.lab-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
}

@media (min-width: 768px) {
  .lab-modal-header {
    align-items: center;
    padding: 16px 24px;
  }
}

.lab-modal-head-left {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

@media (min-width: 768px) {
  .lab-modal-head-left {
    flex-direction: row;
    align-items: center;
    gap: 16px;
  }
}

.lab-modal-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lab-modal-icon {
  color: var(--accent);
  flex-shrink: 0;
}

.lab-modal-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.lab-modal-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: var(--radius-md);
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  width: fit-content;
}

.lab-modal-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out);
}

.lab-modal-tab.active {
  background-color: var(--bg-surface);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

@media (hover: hover) and (pointer: fine) {
  .lab-modal-tab:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }
}

.lab-modal-close-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.modal-kbd {
  display: none;
}

@media (min-width: 768px) and (pointer: fine) {
  .modal-kbd {
    display: inline-flex;
  }
}

.lab-modal-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .lab-modal-close-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.lab-modal-body {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px 16px calc(20px + env(safe-area-inset-bottom, 0px));
  background-color: var(--bg-card);
}

@media (min-width: 768px) {
  .lab-modal-body {
    padding: 20px 24px;
  }
}
</style>
